package httpapi

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"slices"
	"strings"
	"testing"

	"lexfold/internal/curriculum"
	"lexfold/internal/storage"
)

func TestReadImportedCourseAndLesson(t *testing.T) {
	db, err := storage.Open(filepath.Join(t.TempDir(), "curriculum.db"))
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()
	if err := db.RunMigrations("../../migrations"); err != nil {
		t.Fatal(err)
	}
	pkg, raw, hash, err := curriculum.ValidatePackage("../../../contracts/curriculum.schema.json", "../../../contracts/fixtures/curriculum-example.json")
	if err != nil {
		t.Fatal(err)
	}
	if _, err := db.Exec("INSERT INTO users (id, username, password_hash, role) VALUES ('test', 'test', '', 'admin')"); err != nil {
		t.Fatal(err)
	}
	tx, err := db.Begin()
	if err != nil {
		t.Fatal(err)
	}
	defer tx.Rollback()
	if err := curriculum.ImportPackageTx(tx, pkg, raw, hash, "test"); err != nil {
		t.Fatal(err)
	}
	if err := tx.Commit(); err != nil {
		t.Fatal(err)
	}

	const id = "lesson-reason-01"
	api := NewServer(db, "")

	read := func(path string, status int, dest any) {
		t.Helper()
		res := httptest.NewRecorder()
		api.Router.ServeHTTP(res, httptest.NewRequest(http.MethodGet, path, nil))
		if res.Code != status {
			t.Fatalf("%s status = %d, want %d: %s", path, res.Code, status, res.Body)
		}
		if dest != nil {
			if err := json.Unmarshal(res.Body.Bytes(), dest); err != nil {
				t.Fatalf("%s returned invalid JSON: %v", path, err)
			}
		}
	}

	var outline curriculum.CourseOutline
	read("/api/v1/courses/course-jp-foundations", http.StatusOK, &outline)
	if outline.Course.ID != "course-jp-foundations" || len(outline.Units) != 1 || len(outline.Units[0].Lessons) != 8 {
		t.Fatalf("unexpected outline: %+v", outline)
	}
	for i, lesson := range outline.Units[0].Lessons {
		if lesson.Order != i+1 {
			t.Fatalf("out of order: %+v", outline.Units[0].Lessons)
		}
	}

	var detail curriculum.LessonDetail
	read("/api/v1/lessons/"+id, http.StatusOK, &detail)
	if detail.Lesson.ID != id || detail.Lesson.Revision != 1 || len(detail.Lesson.EntityRefs) == 0 {
		t.Fatalf("unexpected lesson metadata: %+v", detail.Lesson)
	}
	if len(detail.Lesson.Blocks) == 0 || !strings.Contains(string(detail.Lesson.Blocks[0]), `"type":"prose"`) {
		t.Fatalf("expected original block objects: %s", detail.Lesson.Blocks)
	}
	if !slices.Equal(detail.Lesson.ExerciseIDs, []string{"ex-kara-connect", "ex-node-noun"}) || len(detail.Exercises) != 2 {
		t.Fatalf("unexpected exercises: %v / %s", detail.Lesson.ExerciseIDs, detail.Exercises)
	}
	if !hasRecord(detail.Words, "word-tsukareru") || hasRecord(detail.Words, "word-yotei") ||
		!hasRecord(detail.GrammarPoints, "grammar-kara") || !hasRecord(detail.Examples, "example-tired") {
		t.Fatalf("unexpected lesson references: words=%s, grammars=%s, examples=%s", detail.Words, detail.GrammarPoints, detail.Examples)
	}

	// Verify relation table lesson_entity_refs contains records for this lesson
	var refCount int
	if err := db.QueryRow("SELECT COUNT(*) FROM lesson_entity_refs WHERE lesson_id = ?", id).Scan(&refCount); err != nil {
		t.Fatalf("count lesson_entity_refs: %v", err)
	}
	if refCount == 0 {
		t.Fatalf("expected populated lesson_entity_refs, got 0")
	}

	read("/api/v1/courses/missing", http.StatusNotFound, nil)
	read("/api/v1/lessons/missing", http.StatusNotFound, nil)
}

func hasRecord(records []json.RawMessage, id string) bool {
	return slices.ContainsFunc(records, func(raw json.RawMessage) bool {
		var record struct {
			ID string `json:"id"`
		}
		return json.Unmarshal(raw, &record) == nil && record.ID == id
	})
}
