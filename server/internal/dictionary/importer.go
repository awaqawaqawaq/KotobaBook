package dictionary

import (
	"bufio"
	"compress/gzip"
	"context"
	"crypto/sha256"
	"database/sql"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"os"
	"path/filepath"
	"unicode"

	"golang.org/x/text/unicode/norm"
)

const sourceJMdict = "jmdict"

type ImportResult struct {
	ReleaseID       int64
	Entries         int
	SHA256          string
	AlreadyImported bool
}

// ImportJMdict publishes a complete release after decoding every entry and index.
// The content hash is computed over the XML, so gzip and plain XML share a release.
func ImportJMdict(ctx context.Context, db *sql.DB, path string) (ImportResult, error) {
	file, err := os.Open(path)
	if err != nil {
		return ImportResult{}, err
	}
	defer file.Close()

	hash, err := xmlHash(file)
	if err != nil {
		return ImportResult{}, fmt.Errorf("read dictionary file: %w", err)
	}
	if _, err := file.Seek(0, io.SeekStart); err != nil {
		return ImportResult{}, err
	}
	input, err := xmlReader(file)
	if err != nil {
		return ImportResult{}, err
	}
	defer input.Close()

	tx, err := db.BeginTx(ctx, nil)
	if err != nil {
		return ImportResult{}, err
	}
	defer tx.Rollback()

	result := ImportResult{SHA256: hash}
	err = tx.QueryRowContext(ctx, `
		INSERT INTO dictionary_releases (source, filename, content_sha256)
		VALUES (?, ?, ?)
		ON CONFLICT (source, content_sha256) DO NOTHING
		RETURNING id
	`, sourceJMdict, filepath.Base(path), hash).Scan(&result.ReleaseID)
	if errors.Is(err, sql.ErrNoRows) {
		result.AlreadyImported = true
		err = tx.QueryRowContext(ctx, `
			SELECT id, entry_count FROM dictionary_releases WHERE source = ? AND content_sha256 = ?
		`, sourceJMdict, hash).Scan(&result.ReleaseID, &result.Entries)
		return result, err
	}
	if err != nil {
		return ImportResult{}, fmt.Errorf("register dictionary release: %w", err)
	}

	count, labels, err := saveEntries(ctx, tx, result.ReleaseID, input)
	if err != nil {
		return ImportResult{}, err
	}
	encodedLabels, err := json.Marshal(labels)
	if err != nil {
		return ImportResult{}, err
	}
	if _, err := tx.ExecContext(ctx, "UPDATE dictionary_releases SET active = 0 WHERE source = ? AND active = 1", sourceJMdict); err != nil {
		return ImportResult{}, fmt.Errorf("retire previous dictionary release: %w", err)
	}
	if _, err := tx.ExecContext(ctx, `
		UPDATE dictionary_releases SET active = 1, entry_count = ?, labels_json = ? WHERE id = ?
	`, count, string(encodedLabels), result.ReleaseID); err != nil {
		return ImportResult{}, fmt.Errorf("publish dictionary release: %w", err)
	}
	if err := tx.Commit(); err != nil {
		return ImportResult{}, fmt.Errorf("commit dictionary release: %w", err)
	}
	result.Entries = count
	return result, nil
}

func saveEntries(ctx context.Context, tx *sql.Tx, release int64, input io.Reader) (int, map[string]string, error) {
	entries, err := tx.PrepareContext(ctx, "INSERT INTO dictionary_entries (release_id, entry_id, payload_json) VALUES (?, ?, ?)")
	if err != nil {
		return 0, nil, err
	}
	defer entries.Close()

	forms, err := tx.PrepareContext(ctx, `
		INSERT INTO dictionary_forms (release_id, form, kind, entry_id) VALUES (?, ?, ?, ?) ON CONFLICT DO NOTHING
	`)
	if err != nil {
		return 0, nil, err
	}
	defer forms.Close()

	kanji, err := tx.PrepareContext(ctx, `
		INSERT INTO dictionary_kanji (release_id, kanji, entry_id) VALUES (?, ?, ?) ON CONFLICT DO NOTHING
	`)
	if err != nil {
		return 0, nil, err
	}
	defer kanji.Close()

	return decodeJMdict(input, func(word entry) error {
		payload, err := json.Marshal(word)
		if err != nil {
			return err
		}
		if _, err := entries.ExecContext(ctx, release, word.ID, string(payload)); err != nil {
			return err
		}
		for _, surface := range word.Surfaces {
			form := norm.NFC.String(surface.Text)
			if _, err := forms.ExecContext(ctx, release, form, "surface", word.ID); err != nil {
				return err
			}
			for _, char := range form {
				if unicode.Is(unicode.Han, char) {
					if _, err := kanji.ExecContext(ctx, release, string(char), word.ID); err != nil {
						return err
					}
				}
			}
		}
		for _, reading := range word.Readings {
			if _, err := forms.ExecContext(ctx, release, norm.NFC.String(reading.Text), "reading", word.ID); err != nil {
				return err
			}
		}
		return nil
	})
}

func xmlHash(file io.Reader) (string, error) {
	input, err := xmlReader(file)
	if err != nil {
		return "", err
	}
	defer input.Close()

	hash := sha256.New()
	if _, err := io.Copy(hash, input); err != nil {
		return "", err
	}
	return hex.EncodeToString(hash.Sum(nil)), nil
}

func xmlReader(input io.Reader) (io.ReadCloser, error) {
	buffer := bufio.NewReader(input)
	magic, err := buffer.Peek(2)
	if err != nil && err != io.EOF {
		return nil, err
	}
	if len(magic) == 2 && magic[0] == 0x1f && magic[1] == 0x8b {
		return gzip.NewReader(buffer)
	}
	return io.NopCloser(buffer), nil
}
