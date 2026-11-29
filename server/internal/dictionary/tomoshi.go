package dictionary

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"net/url"
	"path/filepath"
	"slices"
	"strings"
)

const chineseGlossLanguage = "zh-CN"

type ChineseImportResult struct {
	ReleaseID       int64
	ExportedAt      string
	Entries         int
	Senses          int
	UnmatchedSenses int
}

type tomoshiEntry struct {
	Senses []struct {
		Glosses []struct {
			Text string `json:"text"`
			Lang string `json:"lang"`
			Type string `json:"gloss_type"`
		} `json:"glosses"`
	} `json:"senses"`
}

type tomoshiDefinitions struct {
	Senses map[int]struct {
		Glosses []gloss `json:"glosses"`
	} `json:"senses"`
}

type chineseSenses map[int][]gloss

// ImportTomoshi replaces the Chinese glosses for the active JMdict release in one transaction.
func ImportTomoshi(ctx context.Context, db *sql.DB, path string) (ChineseImportResult, error) {
	path, err := filepath.Abs(path)
	if err != nil {
		return ChineseImportResult{}, err
	}
	uri := url.URL{Scheme: "file", Path: path, RawQuery: "mode=ro"}
	source, err := sql.Open("sqlite", uri.String())
	if err != nil {
		return ChineseImportResult{}, err
	}
	defer source.Close()

	var result ChineseImportResult
	if err := source.QueryRowContext(ctx, `SELECT value FROM meta WHERE key = 'exported_at'`).Scan(&result.ExportedAt); err != nil {
		return result, fmt.Errorf("read Tomoshi export date: %w", err)
	}
	rows, err := source.QueryContext(ctx, `
		SELECT d.entry_id, e.data, d.data FROM zh_defs d
		JOIN entries e ON e.id = d.entry_id
		WHERE d.locale = ?
	`, chineseGlossLanguage)
	if err != nil {
		return result, err
	}
	defer rows.Close()

	tx, err := db.BeginTx(ctx, nil)
	if err != nil {
		return result, err
	}
	defer tx.Rollback()
	err = tx.QueryRowContext(ctx, `
		SELECT id FROM dictionary_releases WHERE source = ? AND active = 1
	`, sourceJMdict).Scan(&result.ReleaseID)
	if errors.Is(err, sql.ErrNoRows) {
		return result, fmt.Errorf("import JMdict before importing Tomoshi glosses")
	}
	if err != nil {
		return result, err
	}
	if _, err := tx.ExecContext(ctx, `DELETE FROM dictionary_chinese_glosses WHERE release_id = ?`, result.ReleaseID); err != nil {
		return result, err
	}

	lookup, err := tx.PrepareContext(ctx, `SELECT payload_json FROM dictionary_entries WHERE release_id = ? AND entry_id = ?`)
	if err != nil {
		return result, err
	}
	defer lookup.Close()
	insert, err := tx.PrepareContext(ctx, `
		INSERT INTO dictionary_chinese_glosses (release_id, entry_id, exported_at, senses_json)
		VALUES (?, ?, ?, ?)
	`)
	if err != nil {
		return result, err
	}
	defer insert.Close()

	var sourceSenseCount int
	for rows.Next() {
		var id int64
		var sourceEntry, definitionsJSON, targetEntry []byte
		if err := rows.Scan(&id, &sourceEntry, &definitionsJSON); err != nil {
			return result, err
		}
		var definitions tomoshiDefinitions
		if err := json.Unmarshal(definitionsJSON, &definitions); err != nil {
			return result, fmt.Errorf("decode Tomoshi definitions for %d: %w", id, err)
		}
		for _, definition := range definitions.Senses {
			if len(definition.Glosses) > 0 {
				sourceSenseCount++
			}
		}
		err := lookup.QueryRowContext(ctx, result.ReleaseID, id).Scan(&targetEntry)
		if err != nil && !errors.Is(err, sql.ErrNoRows) {
			return result, err
		}
		var matched chineseSenses
		if err == nil {
			var original tomoshiEntry
			var target entry
			if err := json.Unmarshal(sourceEntry, &original); err != nil {
				return result, fmt.Errorf("decode Tomoshi entry %d: %w", id, err)
			}
			if err := json.Unmarshal(targetEntry, &target); err != nil {
				return result, fmt.Errorf("decode local JMdict entry %d: %w", id, err)
			}
			matched = matchChineseSenses(original, target, definitions)
		}
		if len(matched) == 0 {
			continue
		}
		payload, err := json.Marshal(matched)
		if err != nil {
			return result, err
		}
		if _, err := insert.ExecContext(ctx, result.ReleaseID, id, result.ExportedAt, string(payload)); err != nil {
			return result, fmt.Errorf("save Chinese glosses for %d: %w", id, err)
		}
		result.Entries++
		result.Senses += len(matched)
	}
	if err := rows.Err(); err != nil {
		return result, err
	}
	result.UnmatchedSenses = sourceSenseCount - result.Senses
	if result.Senses == 0 {
		return result, fmt.Errorf("no Tomoshi glosses matched the active JMdict release")
	}
	return result, tx.Commit()
}

func matchChineseSenses(original tomoshiEntry, target entry, definitions tomoshiDefinitions) chineseSenses {
	sourceKeys := make([]string, len(original.Senses))
	for i, sense := range original.Senses {
		var parts []string
		for _, gloss := range sense.Glosses {
			if gloss.Lang == "eng" {
				parts = append(parts, gloss.Text+"\x00"+gloss.Type)
			}
		}
		sourceKeys[i] = glossKey(parts)
	}
	targetKeys := make([]string, len(target.Senses))
	for i, sense := range target.Senses {
		var parts []string
		for _, gloss := range sense.Glosses {
			if gloss.Language == "eng" {
				parts = append(parts, gloss.Text+"\x00"+gloss.Type)
			}
		}
		targetKeys[i] = glossKey(parts)
	}
	sourceIndexes := uniqueSenseIndexes(sourceKeys)
	targetIndexes := uniqueSenseIndexes(targetKeys)

	matched := make(chineseSenses)
	for i, key := range sourceKeys {
		j, ok := targetIndexes[key]
		if !ok || j < 0 || sourceIndexes[key] < 0 {
			continue
		}
		for _, translated := range definitions.Senses[i].Glosses {
			if text := strings.TrimSpace(translated.Text); text != "" {
				matched[j] = append(matched[j], gloss{Text: text, Language: chineseGlossLanguage})
			}
		}
	}
	return matched
}

func glossKey(parts []string) string {
	// These separators cannot appear in JMdict XML. Sorting ignores synonym order.
	slices.Sort(parts)
	return strings.Join(parts, "\x01")
}

func uniqueSenseIndexes(keys []string) map[string]int {
	indexes := make(map[string]int, len(keys))
	for i, key := range keys {
		if key == "" {
			continue
		}
		if _, exists := indexes[key]; exists {
			indexes[key] = -1
		} else {
			indexes[key] = i
		}
	}
	return indexes
}
