package curriculum

import (
	"context"
	"database/sql"
	"encoding/json"
	"fmt"
)

type Course struct {
	ID          string `json:"id"`
	Title       string `json:"title"`
	Description string `json:"description"`
}

type LessonSummary struct {
	ID     string `json:"id"`
	UnitID string `json:"unitId"`
	Order  int    `json:"order"`
	Type   string `json:"type"`
	Title  string `json:"title"`
}

type UnitOutline struct {
	ID          string          `json:"id"`
	CourseID    string          `json:"courseId"`
	Order       int             `json:"order"`
	Title       string          `json:"title"`
	Description string          `json:"description"`
	Lessons     []LessonSummary `json:"lessons"`
}

type CourseOutline struct {
	Course Course        `json:"course"`
	Units  []UnitOutline `json:"units"`
}

type EntityRef struct {
	Kind    string `json:"kind"`
	ID      string `json:"id"`
	BlockID string `json:"blockId,omitempty"`
	Role    string `json:"role,omitempty"`
}

type Lesson struct {
	LessonSummary
	Objectives  []string          `json:"objectives"`
	Blocks      []json.RawMessage `json:"blocks"`
	ExerciseIDs []string          `json:"exerciseIds"`
	EntityRefs  []EntityRef       `json:"entityRefs"`
	Revision    int               `json:"revision"`
}

type LessonDetail struct {
	Lesson        Lesson            `json:"lesson"`
	Words         []json.RawMessage `json:"words"`
	GrammarPoints []json.RawMessage `json:"grammarPoints"`
	Examples      []json.RawMessage `json:"examples"`
	Exercises     []json.RawMessage `json:"exercises"`
}

func ReadCourse(ctx context.Context, db *sql.DB, id string) (CourseOutline, error) {
	tx, err := db.BeginTx(ctx, &sql.TxOptions{ReadOnly: true})
	if err != nil {
		return CourseOutline{}, err
	}
	defer tx.Rollback()

	outline := CourseOutline{Units: []UnitOutline{}}
	err = tx.QueryRowContext(ctx, "SELECT id, title, description FROM courses WHERE id = ?", id).
		Scan(&outline.Course.ID, &outline.Course.Title, &outline.Course.Description)
	if err != nil {
		return CourseOutline{}, err
	}

	rows, err := tx.QueryContext(ctx, `
		SELECT u.id, u.order_no, u.title, u.description, l.id, l.order_no, l.type, l.title
		FROM units u LEFT JOIN lessons l ON l.unit_id = u.id
		WHERE u.course_id = ?
		ORDER BY u.order_no, l.order_no
	`, id)
	if err != nil {
		return CourseOutline{}, err
	}
	defer rows.Close()

	for rows.Next() {
		var unit UnitOutline
		var lessonID, lessonType, lessonTitle sql.NullString
		var lessonOrder sql.NullInt64
		if err := rows.Scan(&unit.ID, &unit.Order, &unit.Title, &unit.Description, &lessonID, &lessonOrder, &lessonType, &lessonTitle); err != nil {
			return CourseOutline{}, err
		}
		index := len(outline.Units) - 1
		if index < 0 || outline.Units[index].ID != unit.ID {
			unit.CourseID = id
			unit.Lessons = []LessonSummary{}
			outline.Units = append(outline.Units, unit)
			index++
		}
		if lessonID.Valid {
			current := &outline.Units[index]
			current.Lessons = append(current.Lessons, LessonSummary{
				ID:     lessonID.String,
				UnitID: unit.ID,
				Order:  int(lessonOrder.Int64),
				Type:   lessonType.String,
				Title:  lessonTitle.String,
			})
		}
	}
	return outline, rows.Err()
}

func ReadLesson(ctx context.Context, db *sql.DB, id string) (LessonDetail, error) {
	tx, err := db.BeginTx(ctx, &sql.TxOptions{ReadOnly: true})
	if err != nil {
		return LessonDetail{}, err
	}
	defer tx.Rollback()

	detail := LessonDetail{}
	lesson := &detail.Lesson
	var objectivesJSON, blocksJSON, exercisesJSON, entityRefsJSON []byte

	err = tx.QueryRowContext(ctx, `
		SELECT id, unit_id, order_no, type, title, objectives_json, blocks_json, exercise_ids_json, entity_refs_json, revision
		FROM lessons WHERE id = ?
	`, id).Scan(&lesson.ID, &lesson.UnitID, &lesson.Order, &lesson.Type, &lesson.Title,
		&objectivesJSON, &blocksJSON, &exercisesJSON, &entityRefsJSON, &lesson.Revision)
	if err != nil {
		return LessonDetail{}, err
	}

	for _, field := range []struct {
		name string
		raw  []byte
		dest any
	}{
		{"objectives", objectivesJSON, &lesson.Objectives},
		{"blocks", blocksJSON, &lesson.Blocks},
		{"exercise IDs", exercisesJSON, &lesson.ExerciseIDs},
		{"entity references", entityRefsJSON, &lesson.EntityRefs},
	} {
		if err := json.Unmarshal(field.raw, field.dest); err != nil {
			return LessonDetail{}, fmt.Errorf("decode lesson %s: %w", field.name, err)
		}
	}

	// Group entity IDs directly from compiler-extracted references (zero regex, zero guessing)
	var wordIDs, grammarIDs, exampleIDs, exerciseIDs []string
	for _, ref := range lesson.EntityRefs {
		switch ref.Kind {
		case "word":
			wordIDs = append(wordIDs, ref.ID)
		case "grammar":
			grammarIDs = append(grammarIDs, ref.ID)
		case "example":
			exampleIDs = append(exampleIDs, ref.ID)
		case "exercise":
			exerciseIDs = append(exerciseIDs, ref.ID)
		}
	}
	exerciseIDs = append(exerciseIDs, lesson.ExerciseIDs...)

	detail.Words, err = readPayloads(ctx, tx, "words", wordIDs)
	if err != nil {
		return LessonDetail{}, err
	}
	detail.GrammarPoints, err = readPayloads(ctx, tx, "grammars", grammarIDs)
	if err != nil {
		return LessonDetail{}, err
	}
	detail.Examples, err = readPayloads(ctx, tx, "examples", exampleIDs)
	if err != nil {
		return LessonDetail{}, err
	}
	detail.Exercises, err = readPayloads(ctx, tx, "exercises", exerciseIDs)
	if err != nil {
		return LessonDetail{}, err
	}

	return detail, nil
}

func readPayloads(ctx context.Context, tx *sql.Tx, table string, ids []string) ([]json.RawMessage, error) {
	records := []json.RawMessage{}
	if len(ids) == 0 {
		return records, nil
	}
	input, err := json.Marshal(orderedUniqueIDs(ids))
	if err != nil {
		return nil, err
	}
	rows, err := tx.QueryContext(ctx, "SELECT payload_json FROM "+table+" WHERE id IN (SELECT value FROM json_each(?)) ORDER BY id", string(input))
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	for rows.Next() {
		var payload []byte
		if err := rows.Scan(&payload); err != nil {
			return nil, err
		}
		records = append(records, json.RawMessage(payload))
	}
	return records, rows.Err()
}

func orderedUniqueIDs(ids []string) []string {
	result := make([]string, 0, len(ids))
	seen := make(map[string]struct{}, len(ids))
	for _, id := range ids {
		if _, ok := seen[id]; !ok {
			seen[id] = struct{}{}
			result = append(result, id)
		}
	}
	return result
}
