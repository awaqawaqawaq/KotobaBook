package main

import (
	"flag"
	"fmt"
	"log"
	"os"
	"path/filepath"

	"lexfold/internal/curriculum"
	"lexfold/internal/storage"
)

func main() {
	if len(os.Args) < 2 {
		printUsage()
		os.Exit(1)
	}

	switch os.Args[1] {
	case "import":
		cmdImport(os.Args[2:])
	case "import-jmdict":
		if err := cmdImportJMdict(os.Args[2:]); err != nil {
			log.Fatal(err)
		}
	case "import-tomoshi":
		if err := cmdImportTomoshi(os.Args[2:]); err != nil {
			log.Fatal(err)
		}
	case "migrate":
		cmdMigrate(os.Args[2:])
	default:
		fmt.Printf("Unknown command: %s\n", os.Args[1])
		printUsage()
		os.Exit(1)
	}
}

func printUsage() {
	fmt.Println("KotobaBook Admin CLI")
	fmt.Println()
	fmt.Println("Usage:")
	fmt.Println("  admin import -file <curriculum.json> [-schema <schema.json>] [-db <path>]")
	fmt.Println("  admin import-jmdict -file <JMdict XML or gzip> [-migrations <dir>] [-db <path>]")
	fmt.Println("  admin import-tomoshi -file <Tomoshi SQLite database> [-migrations <dir>] [-db <path>]")
	fmt.Println("  admin migrate [-migrations <dir>] [-db <path>]")
}

func cmdImport(args []string) {
	fs := flag.NewFlagSet("import", flag.ExitOnError)
	file := fs.String("file", "../contracts/fixtures/curriculum-example.json", "Curriculum JSON file")
	schema := fs.String("schema", "../contracts/curriculum.schema.json", "Schema JSON file")
	dbPath := fs.String("db", "data/lexfold.db", "Database path")
	adminId := fs.String("admin", "admin-cli", "Admin user ID performing import")
	fs.Parse(args)

	// Fallback path resolution if run from repo root vs server directory
	resolvedFile := *file
	if _, err := os.Stat(resolvedFile); err != nil {
		if alt := filepath.Join("content", filepath.Base(resolvedFile)); fileExists(alt) {
			resolvedFile = alt
		}
	}
	resolvedSchema := *schema
	if _, err := os.Stat(resolvedSchema); err != nil {
		if alt := filepath.Join("contracts", filepath.Base(resolvedSchema)); fileExists(alt) {
			resolvedSchema = alt
		}
	}

	fmt.Printf("Validating %s against schema %s...\n", resolvedFile, resolvedSchema)
	pkg, rawBytes, hash, err := curriculum.ValidatePackage(resolvedSchema, resolvedFile)
	if err != nil {
		log.Fatalf("Validation error: %v", err)
	}
	fmt.Printf("Validation passed! Package: %s, Hash: %s\n", pkg.PackageId, hash)

	db, err := storage.Open(*dbPath)
	if err != nil {
		log.Fatalf("Failed to open database: %v", err)
	}
	defer db.Close()

	// Ensure admin user exists for foreign key constraint
	_, err = db.Exec(`
		INSERT OR IGNORE INTO users (id, username, password_hash, role)
		VALUES (?, 'admin_cli', '', 'admin')
	`, *adminId)
	if err != nil {
		log.Fatalf("Failed to prepare admin user record: %v", err)
	}

	tx, err := db.Begin()
	if err != nil {
		log.Fatalf("Failed to begin transaction: %v", err)
	}
	defer tx.Rollback()

	if err := curriculum.ImportPackageTx(tx, pkg, rawBytes, hash, *adminId); err != nil {
		log.Fatalf("Failed to import package: %v", err)
	}

	if err := tx.Commit(); err != nil {
		log.Fatalf("Failed to commit transaction: %v", err)
	}

	fmt.Printf("Successfully imported %d lessons, %d words, %d grammars, %d exercises into %s!\n",
		len(pkg.Lessons), len(pkg.Words), len(pkg.GrammarPoints), len(pkg.Exercises), *dbPath)
}

func cmdMigrate(args []string) {
	fs := flag.NewFlagSet("migrate", flag.ExitOnError)
	migrationsDir := fs.String("migrations", "migrations", "Migrations directory")
	dbPath := fs.String("db", "data/lexfold.db", "Database path")
	fs.Parse(args)

	db, err := storage.Open(*dbPath)
	if err != nil {
		log.Fatalf("Failed to open database: %v", err)
	}
	defer db.Close()

	if err := db.RunMigrations(*migrationsDir); err != nil {
		log.Fatalf("Migration failed: %v", err)
	}

	fmt.Printf("Migrations applied successfully from %s to %s\n", *migrationsDir, *dbPath)
}

func fileExists(p string) bool {
	_, err := os.Stat(p)
	return err == nil
}
