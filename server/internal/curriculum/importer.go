package curriculum

import (
	"crypto/sha256"
	"database/sql"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"os"
	"strings"
	"unicode"
	"unicode/utf8"

	"github.com/santhosh-tekuri/jsonschema/v5"
	"golang.org/x/text/unicode/norm"
)

type Package struct {
	SchemaVersion int               `json:"schemaVersion"`
	PackageId     string            `json:"packageId"`
	Courses       []json.RawMessage `json:"courses"`
	Units         []json.RawMessage `json:"units"`
	Lessons       []json.RawMessage `json:"lessons"`
	Words         []json.RawMessage `json:"words"`
	GrammarPoints []json.RawMessage `json:"grammarPoints"`
	Examples      []json.RawMessage `json:"examples"`
	Exercises     []json.RawMessage `json:"exercises"`
}

type EntityHeader struct {
	ID          string `json:"id"`
	Title       string `json:"title,omitempty"`
	Description string `json:"description,omitempty"`
	CourseID    string `json:"courseId,omitempty"`
	UnitID      string `json:"unitId,omitempty"`
	Order       int    `json:"order,omitempty"`
	Type        string `json:"type,omitempty"`
	Surface     string `json:"surface,omitempty"`
	Reading     string `json:"reading,omitempty"`
	Pattern     string `json:"pattern,omitempty"`
}

type kanjiSource struct {
	Kanji   string  `json:"kanji"`
	BlockID *string `json:"blockId"`
}

// ValidatePackage validates the curriculum package against JSON Schema Draft 2020-12.
func ValidatePackage(schemaPath, packagePath string) (*Package, []byte, string, error) {
	// S: Signature takes schema and package paths
	// B: Binding reads inputs and compiles schema
	schemaData, err := os.ReadFile(schemaPath)
	if err != nil {
		return nil, nil, "", fmt.Errorf("read schema file: %w", err)
	}

	compiler := jsonschema.NewCompiler()
	compiler.Draft = jsonschema.Draft2020
	if err := compiler.AddResource("curriculum.schema.json", strings.NewReader(string(schemaData))); err != nil {
		return nil, nil, "", fmt.Errorf("register schema resource: %w", err)
	}

	sch, err := compiler.Compile("curriculum.schema.json")
	if err != nil {
		return nil, nil, "", fmt.Errorf("compile schema: %w", err)
	}

	packageBytes, err := os.ReadFile(packagePath)
	if err != nil {
		return nil, nil, "", fmt.Errorf("read package file: %w", err)
	}

	// C & D: Parse, validate against schema, and calculate hash
	var jsonVal interface{}
	if err := json.Unmarshal(packageBytes, &jsonVal); err != nil {
		return nil, nil, "", fmt.Errorf("parse json: %w", err)
	}

	if err := sch.Validate(jsonVal); err != nil {
		return nil, nil, "", fmt.Errorf("schema validation failed: %w", err)
	}

	var pkg Package
	if err := json.Unmarshal(packageBytes, &pkg); err != nil {
		return nil, nil, "", fmt.Errorf("decode package: %w", err)
	}

	hash := sha256.Sum256(packageBytes)
	canonicalHash := hex.EncodeToString(hash[:])

	return &pkg, packageBytes, canonicalHash, nil
}

// ImportPackageTx imports validated curriculum content into SQLite in a single transaction.
func ImportPackageTx(tx *sql.Tx, pkg *Package, rawBytes []byte, canonicalHash, adminId string) error {
	// 1. Check existing import batch for idempotency
	var existingBatch string
	err := tx.QueryRow("SELECT id FROM import_batches WHERE package_id = ? AND canonical_hash = ?", pkg.PackageId, canonicalHash).Scan(&existingBatch)
	if err == nil {
		return nil // already imported with identical hash
	} else if err != sql.ErrNoRows {
		return fmt.Errorf("query existing batch: %w", err)
	}

	// Published positions start at 1. Free the incoming records' slots inside
	// this transaction so a new chapter can take a position before its old
	// occupant is updated. Records outside this package keep their positions.
	if _, err := tx.Exec(`
		UPDATE units SET order_no = -order_no
		WHERE id IN (SELECT json_extract(value, '$.id') FROM json_each(?, '$.units'))
	`, string(rawBytes)); err != nil {
		return fmt.Errorf("prepare unit ordering: %w", err)
	}
	if _, err := tx.Exec(`
		UPDATE lessons SET order_no = -order_no
		WHERE id IN (SELECT json_extract(value, '$.id') FROM json_each(?, '$.lessons'))
	`, string(rawBytes)); err != nil {
		return fmt.Errorf("prepare lesson ordering: %w", err)
	}

	// 2. Insert Courses
	for _, cRaw := range pkg.Courses {
		var h EntityHeader
		if err := json.Unmarshal(cRaw, &h); err != nil {
			return err
		}
		_, err := tx.Exec(`
			INSERT INTO courses (id, title, description)
			VALUES (?, ?, ?)
			ON CONFLICT(id) DO UPDATE SET title=excluded.title, description=excluded.description
		`, h.ID, h.Title, h.Description)
		if err != nil {
			return fmt.Errorf("insert course %s: %w", h.ID, err)
		}
	}

	// 3. Insert Units
	for _, uRaw := range pkg.Units {
		var h EntityHeader
		if err := json.Unmarshal(uRaw, &h); err != nil {
			return err
		}
		_, err := tx.Exec(`
			INSERT INTO units (id, course_id, order_no, title, description)
			VALUES (?, ?, ?, ?, ?)
			ON CONFLICT(id) DO UPDATE SET
				course_id=excluded.course_id, order_no=excluded.order_no,
				title=excluded.title, description=excluded.description
		`, h.ID, h.CourseID, h.Order, h.Title, h.Description)
		if err != nil {
			return fmt.Errorf("insert unit %s: %w", h.ID, err)
		}
	}

	// 4. Insert Words
	for _, wRaw := range pkg.Words {
		var h EntityHeader
		if err := json.Unmarshal(wRaw, &h); err != nil {
			return err
		}
		_, err := tx.Exec(`
			INSERT INTO words (id, surface, reading, normalized_surface, normalized_reading, payload_json, revision)
			VALUES (?, ?, ?, ?, ?, ?, 1)
			ON CONFLICT(id) DO UPDATE SET
				surface=excluded.surface, reading=excluded.reading,
				normalized_surface=excluded.normalized_surface, normalized_reading=excluded.normalized_reading,
				payload_json=excluded.payload_json, revision=words.revision + 1
		`, h.ID, h.Surface, h.Reading, norm.NFC.String(strings.TrimSpace(h.Surface)),
			norm.NFC.String(strings.TrimSpace(h.Reading)), string(wRaw))
		if err != nil {
			return fmt.Errorf("insert word %s: %w", h.ID, err)
		}
	}

	// 5. Insert Grammars
	for _, gRaw := range pkg.GrammarPoints {
		var h EntityHeader
		if err := json.Unmarshal(gRaw, &h); err != nil {
			return err
		}
		_, err := tx.Exec(`
			INSERT INTO grammars (id, pattern, payload_json, revision)
			VALUES (?, ?, ?, 1)
			ON CONFLICT(id) DO UPDATE SET
				pattern=excluded.pattern, payload_json=excluded.payload_json, revision=grammars.revision + 1
		`, h.ID, h.Pattern, string(gRaw))
		if err != nil {
			return fmt.Errorf("insert grammar %s: %w", h.ID, err)
		}
	}

	// 6. Insert Examples
	for _, eRaw := range pkg.Examples {
		var h EntityHeader
		if err := json.Unmarshal(eRaw, &h); err != nil {
			return err
		}
		_, err := tx.Exec(`
			INSERT INTO examples (id, payload_json, revision)
			VALUES (?, ?, 1)
			ON CONFLICT(id) DO UPDATE SET
				payload_json=excluded.payload_json, revision=examples.revision + 1
		`, h.ID, string(eRaw))
		if err != nil {
			return fmt.Errorf("insert example %s: %w", h.ID, err)
		}
	}

	// 7. Insert Exercises
	for _, exRaw := range pkg.Exercises {
		var h EntityHeader
		if err := json.Unmarshal(exRaw, &h); err != nil {
			return err
		}
		_, err := tx.Exec(`
			INSERT INTO exercises (id, type, payload_json, revision)
			VALUES (?, ?, ?, 1)
			ON CONFLICT(id) DO UPDATE SET
				type=excluded.type, payload_json=excluded.payload_json, revision=exercises.revision + 1
		`, h.ID, h.Type, string(exRaw))
		if err != nil {
			return fmt.Errorf("insert exercise %s: %w", h.ID, err)
		}
	}

	// 8. Insert Lessons
	for _, lRaw := range pkg.Lessons {
		var item struct {
			ID           string            `json:"id"`
			UnitID       string            `json:"unitId"`
			Order        int               `json:"order"`
			Type         string            `json:"type"`
			Title        string            `json:"title"`
			Objectives   []string          `json:"objectives"`
			Blocks       []json.RawMessage `json:"blocks"`
			ExerciseIDs  []string          `json:"exerciseIds"`
			EntityRefs   []EntityRef       `json:"entityRefs"`
			KanjiSources []kanjiSource     `json:"kanjiSources"`
		}
		if err := json.Unmarshal(lRaw, &item); err != nil {
			return err
		}
		objsJson, _ := json.Marshal(item.Objectives)
		blocksJson, _ := json.Marshal(item.Blocks)
		exercisesJSON, _ := json.Marshal(item.ExerciseIDs)
		entityRefsJSON, _ := json.Marshal(item.EntityRefs)

		_, err := tx.Exec(`
			INSERT INTO lessons (id, unit_id, order_no, type, title, objectives_json, blocks_json, exercise_ids_json, entity_refs_json, revision)
			VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
			ON CONFLICT(id) DO UPDATE SET
				unit_id=excluded.unit_id, order_no=excluded.order_no, type=excluded.type,
				title=excluded.title, objectives_json=excluded.objectives_json,
				blocks_json=excluded.blocks_json, exercise_ids_json=excluded.exercise_ids_json,
				entity_refs_json=excluded.entity_refs_json, revision=lessons.revision + 1
		`, item.ID, item.UnitID, item.Order, item.Type, item.Title, string(objsJson), string(blocksJson), string(exercisesJSON), string(entityRefsJSON))
		if err != nil {
			return fmt.Errorf("insert lesson %s: %w", item.ID, err)
		}

		if _, err := tx.Exec(`DELETE FROM lesson_entity_refs WHERE lesson_id = ?`, item.ID); err != nil {
			return fmt.Errorf("delete old lesson_entity_refs for %s: %w", item.ID, err)
		}

		for _, ref := range item.EntityRefs {
			role := ref.Role
			if role == "" {
				role = "teach"
			}
			_, err := tx.Exec(`
				INSERT INTO lesson_entity_refs (lesson_id, kind, entity_id, block_id, role)
				VALUES (?, ?, ?, ?, ?)
				ON CONFLICT(lesson_id, kind, entity_id, block_id) DO UPDATE SET role=excluded.role
			`, item.ID, ref.Kind, ref.ID, ref.BlockID, role)
			if err != nil {
				return fmt.Errorf("insert entity ref for lesson %s (%s:%s): %w", item.ID, ref.Kind, ref.ID, err)
			}
		}
		if item.KanjiSources != nil {
			if err := replaceKanjiSources(tx, item.ID, string(blocksJson), item.KanjiSources); err != nil {
				return err
			}
		}
	}

	// 9. Record Batch
	batchId := "batch-" + pkg.PackageId + "-" + canonicalHash
	_, err = tx.Exec(`
		INSERT INTO import_batches (id, package_id, canonical_hash, applied_at, admin_id)
		VALUES (?, ?, ?, CURRENT_TIMESTAMP, ?)
	`, batchId, pkg.PackageId, canonicalHash, adminId)
	if err != nil {
		return fmt.Errorf("insert batch record: %w", err)
	}

	return nil
}

func replaceKanjiSources(tx *sql.Tx, lessonID, blocksJSON string, sources []kanjiSource) error {
	if _, err := tx.Exec("DELETE FROM kanji_lesson_refs WHERE lesson_id = ?", lessonID); err != nil {
		return fmt.Errorf("clear kanji sources for %s: %w", lessonID, err)
	}
	for _, source := range sources {
		character, width := utf8.DecodeRuneInString(source.Kanji)
		if width != len(source.Kanji) || !unicode.Is(unicode.Han, character) {
			return fmt.Errorf("lesson %s: expected one kanji, got %q", lessonID, source.Kanji)
		}
		result, err := tx.Exec(`
			INSERT INTO kanji_lesson_refs (kanji, lesson_id, block_id)
			SELECT ?, ?, ?
			WHERE ? IS NULL OR EXISTS (
				SELECT 1 FROM json_each(?)
				WHERE json_extract(value, '$.type') = 'heading' AND json_extract(value, '$.id') = ?
			)
		`, source.Kanji, lessonID, source.BlockID, source.BlockID, blocksJSON, source.BlockID)
		if err != nil {
			return fmt.Errorf("write kanji source %s in %s: %w", source.Kanji, lessonID, err)
		}
		count, err := result.RowsAffected()
		if err != nil {
			return err
		}
		if count == 0 {
			return fmt.Errorf("lesson %s: kanji %s points to unknown heading %s", lessonID, source.Kanji, *source.BlockID)
		}
	}
	return nil
}
