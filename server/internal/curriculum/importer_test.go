package curriculum

import (
	"encoding/json"
	"os"
	"path/filepath"
	"strings"
	"testing"

	"lexfold/internal/storage"
)

func findRepoRoot(t *testing.T) string {
	t.Helper()
	dir, err := os.Getwd()
	if err != nil {
		t.Fatalf("getwd: %v", err)
	}
	for {
		if _, err := os.Stat(filepath.Join(dir, "contracts", "curriculum.schema.json")); err == nil {
			return dir
		}
		parent := filepath.Dir(dir)
		if parent == dir {
			t.Fatal("could not find repository root containing contracts/curriculum.schema.json")
		}
		dir = parent
	}
}

func TestValidatePackage_ExampleFile(t *testing.T) {
	root := findRepoRoot(t)
	schemaPath := filepath.Join(root, "contracts", "curriculum.schema.json")
	packagePath := filepath.Join(root, "contracts", "fixtures", "curriculum-example.json")

	pkg, rawBytes, hash, err := ValidatePackage(schemaPath, packagePath)
	if err != nil {
		t.Fatalf("ValidatePackage failed on example curriculum: %v", err)
	}

	if pkg.PackageId != "jp-foundations-unit-01" {
		t.Errorf("expected packageId 'jp-foundations-unit-01', got '%s'", pkg.PackageId)
	}

	if len(pkg.Lessons) != 8 {
		t.Errorf("expected 8 lessons in unit, got %d", len(pkg.Lessons))
	}

	if len(rawBytes) == 0 {
		t.Fatal("expected non-empty raw bytes")
	}

	if len(hash) != 64 {
		t.Errorf("expected sha256 hex string of length 64, got length %d", len(hash))
	}
}

func TestImportPackageTx_Idempotency(t *testing.T) {
	root := findRepoRoot(t)
	tmpDir := t.TempDir()
	dbPath := filepath.Join(tmpDir, "test_import.db")
	migrationsDir := filepath.Join(root, "server", "migrations")

	db, err := storage.Open(dbPath)
	if err != nil {
		t.Fatalf("open sqlite db: %v", err)
	}
	defer db.Close()

	if err := db.RunMigrations(migrationsDir); err != nil {
		t.Fatalf("run migrations: %v", err)
	}

	// Prepare admin user for foreign key constraint
	adminId := "admin-test"
	if _, err := db.Exec(`INSERT INTO users (id, username, password_hash, role) VALUES (?, 'admin', 'hash', 'admin')`, adminId); err != nil {
		t.Fatalf("insert admin: %v", err)
	}

	schemaPath := filepath.Join(root, "contracts", "curriculum.schema.json")
	packagePath := filepath.Join(root, "contracts", "fixtures", "curriculum-example.json")
	pkg, rawBytes, hash, err := ValidatePackage(schemaPath, packagePath)
	if err != nil {
		t.Fatalf("validate package: %v", err)
	}

	// First Import
	tx1, err := db.Begin()
	if err != nil {
		t.Fatalf("begin tx1: %v", err)
	}
	if err := ImportPackageTx(tx1, pkg, rawBytes, hash, adminId); err != nil {
		tx1.Rollback()
		t.Fatalf("ImportPackageTx 1 failed: %v", err)
	}
	if err := tx1.Commit(); err != nil {
		t.Fatalf("commit tx1: %v", err)
	}

	// Verify imported entity counts
	var lessonCount, wordCount int
	if err := db.QueryRow("SELECT COUNT(*) FROM lessons").Scan(&lessonCount); err != nil {
		t.Fatalf("count lessons: %v", err)
	}
	if err := db.QueryRow("SELECT COUNT(*) FROM words").Scan(&wordCount); err != nil {
		t.Fatalf("count words: %v", err)
	}
	if lessonCount != 8 {
		t.Errorf("expected 8 lessons, got %d", lessonCount)
	}
	if wordCount != 17 {
		t.Errorf("expected 17 words, got %d", wordCount)
	}

	// Second Import (Must be idempotent and not duplicate data)
	tx2, err := db.Begin()
	if err != nil {
		t.Fatalf("begin tx2: %v", err)
	}
	if err := ImportPackageTx(tx2, pkg, rawBytes, hash, adminId); err != nil {
		tx2.Rollback()
		t.Fatalf("ImportPackageTx 2 (idempotent) failed: %v", err)
	}
	if err := tx2.Commit(); err != nil {
		t.Fatalf("commit tx2: %v", err)
	}

	// Re-verify counts haven't changed
	var lessonCountAfter int
	if err := db.QueryRow("SELECT COUNT(*) FROM lessons").Scan(&lessonCountAfter); err != nil {
		t.Fatalf("count lessons after: %v", err)
	}
	if lessonCountAfter != lessonCount {
		t.Errorf("expected lesson count %d to remain unchanged after second import, got %d", lessonCount, lessonCountAfter)
	}
}

func TestValidatePackage_InvalidSchema(t *testing.T) {
	root := findRepoRoot(t)
	tmpDir := t.TempDir()
	schemaPath := filepath.Join(root, "contracts", "curriculum.schema.json")
	invalidPkgPath := filepath.Join(tmpDir, "invalid.json")

	// Missing required fields
	invalidContent := `{"schemaVersion": 1, "packageId": "broken"}`
	if err := os.WriteFile(invalidPkgPath, []byte(invalidContent), 0644); err != nil {
		t.Fatalf("write invalid pkg: %v", err)
	}

	_, _, _, err := ValidatePackage(schemaPath, invalidPkgPath)
	if err == nil {
		t.Fatal("expected schema validation error for incomplete curriculum package, got nil")
	}
}

func TestValidatePackage_BlockFields(t *testing.T) {
	root := findRepoRoot(t)
	schemaPath := filepath.Join(root, "contracts", "curriculum.schema.json")
	example, err := os.ReadFile(filepath.Join(root, "contracts", "fixtures", "curriculum-example.json"))
	if err != nil {
		t.Fatal(err)
	}

	cases := []struct {
		name         string
		block        string
		missingField string
	}{
		{"heading without optional level", `{"id":"heading","type":"heading","text":"小节"}`, ""},
		{"exercise missing reference", `{"id":"exercise","type":"exercise"}`, "exerciseId"},
		{"nested example missing reference", `{"id":"more","type":"columns","children":[{"id":"example","type":"example"}]}`, "exampleId"},
		{"comparison item missing text", `{"id":"compare","type":"comparison","title":"对照","items":[{"title":"から"}]}`, "text"},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			var pkg map[string]json.RawMessage
			if err := json.Unmarshal(example, &pkg); err != nil {
				t.Fatal(err)
			}
			var lessons []map[string]json.RawMessage
			if err := json.Unmarshal(pkg["lessons"], &lessons); err != nil {
				t.Fatal(err)
			}
			lessons[0]["blocks"] = json.RawMessage("[" + tc.block + "]")
			pkg["lessons"], err = json.Marshal(lessons)
			if err != nil {
				t.Fatal(err)
			}
			data, err := json.Marshal(pkg)
			if err != nil {
				t.Fatal(err)
			}
			packagePath := filepath.Join(t.TempDir(), "curriculum.json")
			if err := os.WriteFile(packagePath, data, 0644); err != nil {
				t.Fatal(err)
			}

			_, _, _, err = ValidatePackage(schemaPath, packagePath)
			if tc.missingField == "" {
				if err != nil {
					t.Fatalf("expected valid block, got %v", err)
				}
			} else if err == nil || !strings.Contains(err.Error(), tc.missingField) {
				t.Fatalf("expected missing %s, got %v", tc.missingField, err)
			}
		})
	}
}
