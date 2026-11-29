package dictionary

import (
	"context"
	"database/sql"
	"encoding/json"

	"golang.org/x/text/unicode/norm"
)

type Summary struct {
	EntryID  int64    `json:"entryId"`
	Surfaces []string `json:"surfaces"`
	Readings []string `json:"readings"`
	Gloss    *gloss   `json:"gloss,omitempty"`
}

type SearchPage struct {
	Items   []Summary `json:"items"`
	HasMore bool      `json:"hasMore"`
}

type Source struct {
	Name      string `json:"name"`
	ReleaseID int64  `json:"releaseId"`
	Filename  string `json:"filename"`
}

type EntryDetail struct {
	Entry             entry             `json:"entry"`
	Source            Source            `json:"source"`
	Labels            map[string]string `json:"labels"`
	ChineseExportedAt string            `json:"chineseExportedAt,omitempty"`
}

func Search(ctx context.Context, db *sql.DB, q string, limit, offset int) (SearchPage, error) {
	q = norm.NFC.String(q)
	hira, kata := romanReadings(q)
	rows, err := db.QueryContext(ctx, `
		WITH active_release AS (
			SELECT id FROM dictionary_releases WHERE source = ? AND active = 1
		), matches AS (
			SELECT entry_id, CASE kind WHEN 'surface' THEN 0 ELSE 1 END AS rank
			FROM dictionary_forms
			WHERE release_id = (SELECT id FROM active_release) AND form = ?
			UNION ALL
			SELECT entry_id, 2 AS rank FROM dictionary_forms
			WHERE release_id = (SELECT id FROM active_release) AND kind = 'reading' AND form IN (?, ?)
			UNION ALL
			SELECT entry_id, 3 AS rank FROM dictionary_kanji
			WHERE release_id = (SELECT id FROM active_release) AND kanji = ?
		), page AS (
			SELECT entry_id, MIN(rank) AS rank FROM matches
			GROUP BY entry_id
			ORDER BY rank, entry_id
			LIMIT ? OFFSET ?
		)
		SELECT e.payload_json, c.senses_json FROM page
		JOIN dictionary_entries e ON e.release_id = (SELECT id FROM active_release)
			AND e.entry_id = page.entry_id
		LEFT JOIN dictionary_chinese_glosses c ON c.release_id = e.release_id AND c.entry_id = e.entry_id
		ORDER BY page.rank, page.entry_id
	`, sourceJMdict, q, hira, kata, q, limit+1, offset)
	if err != nil {
		return SearchPage{}, err
	}
	defer rows.Close()

	page := SearchPage{Items: make([]Summary, 0, limit)}
	for rows.Next() {
		if len(page.Items) == limit {
			page.HasMore = true
			break
		}
		var payload, chineseJSON []byte
		if err := rows.Scan(&payload, &chineseJSON); err != nil {
			return SearchPage{}, err
		}
		word, err := decodeEntry(payload, chineseJSON)
		if err != nil {
			return SearchPage{}, err
		}
		page.Items = append(page.Items, word.summary())
	}
	return page, rows.Err()
}

func Detail(ctx context.Context, db *sql.DB, id int64) (EntryDetail, error) {
	var detail EntryDetail
	var payload, labelsJSON, chineseJSON []byte
	err := db.QueryRowContext(ctx, `
		SELECT e.payload_json, r.source, r.id, r.filename, r.labels_json,
			c.senses_json, COALESCE(c.exported_at, '')
		FROM dictionary_releases r
		JOIN dictionary_entries e ON e.release_id = r.id
		LEFT JOIN dictionary_chinese_glosses c ON c.release_id = e.release_id AND c.entry_id = e.entry_id
		WHERE r.source = ? AND r.active = 1 AND e.entry_id = ?
	`, sourceJMdict, id).Scan(&payload, &detail.Source.Name, &detail.Source.ReleaseID,
		&detail.Source.Filename, &labelsJSON, &chineseJSON, &detail.ChineseExportedAt)
	if err != nil {
		return EntryDetail{}, err
	}
	detail.Entry, err = decodeEntry(payload, chineseJSON)
	if err != nil {
		return EntryDetail{}, err
	}
	var labels map[string]string
	if err := json.Unmarshal(labelsJSON, &labels); err != nil {
		return EntryDetail{}, err
	}
	detail.Labels = detail.Entry.usedLabels(labels)
	return detail, nil
}

func decodeEntry(payload, chineseJSON []byte) (entry, error) {
	var word entry
	if err := json.Unmarshal(payload, &word); err != nil {
		return entry{}, err
	}
	if chineseJSON != nil {
		var translated chineseSenses
		if err := json.Unmarshal(chineseJSON, &translated); err != nil {
			return entry{}, err
		}
		for i, glosses := range translated {
			word.Senses[i].Glosses = append(glosses, word.Senses[i].Glosses...)
		}
	}
	return word, nil
}

func (word entry) summary() Summary {
	result := Summary{
		EntryID: word.ID, Surfaces: make([]string, 0, len(word.Surfaces)),
		Readings: make([]string, 0, len(word.Readings)),
	}
	for _, surface := range word.Surfaces {
		result.Surfaces = append(result.Surfaces, surface.Text)
	}
	for _, reading := range word.Readings {
		result.Readings = append(result.Readings, reading.Text)
	}
	for _, sense := range word.Senses {
		for i := range sense.Glosses {
			gloss := &sense.Glosses[i]
			if gloss.Language == chineseGlossLanguage {
				result.Gloss = gloss
				return result
			}
			if result.Gloss == nil {
				result.Gloss = gloss
			}
		}
	}
	return result
}

func (word entry) usedLabels(labels map[string]string) map[string]string {
	result := make(map[string]string)
	add := func(groups ...[]string) {
		for _, codes := range groups {
			for _, code := range codes {
				if label, ok := labels[code]; ok {
					result[code] = label
				}
			}
		}
	}
	for _, surface := range word.Surfaces {
		add(surface.Info)
	}
	for _, reading := range word.Readings {
		add(reading.Info)
	}
	for _, sense := range word.Senses {
		add(sense.POS, sense.Fields, sense.Misc, sense.Dialects)
	}
	return result
}
