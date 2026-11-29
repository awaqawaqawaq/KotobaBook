package main

import (
	"context"
	"flag"
	"fmt"
	"os"
	"os/signal"

	"lexfold/internal/dictionary"
	"lexfold/internal/storage"
)

func cmdImportJMdict(args []string) error {
	fs := flag.NewFlagSet("import-jmdict", flag.ExitOnError)
	file := fs.String("file", "", "JMdict XML or gzip file")
	dbPath := fs.String("db", "data/lexfold.db", "Database path")
	migrations := fs.String("migrations", "migrations", "Migrations directory")
	fs.Parse(args)
	if *file == "" || fs.NArg() != 0 {
		return fmt.Errorf("usage: admin import-jmdict -file <JMdict XML or gzip> [-migrations <dir>] [-db <path>]")
	}
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt)
	defer stop()
	db, err := storage.Open(*dbPath)
	if err != nil {
		return err
	}
	defer db.Close()
	if err := db.RunMigrations(*migrations); err != nil {
		return err
	}

	fmt.Printf("Reading JMdict from %s\n", *file)
	result, err := dictionary.ImportJMdict(ctx, db.DB, *file)
	if err != nil {
		return fmt.Errorf("import JMdict: %w", err)
	}
	if result.AlreadyImported {
		fmt.Printf("JMdict release %d already imported (%d entries)\n", result.ReleaseID, result.Entries)
	} else {
		fmt.Printf("Published JMdict release %d with %d entries in %s\n", result.ReleaseID, result.Entries, *dbPath)
	}
	fmt.Printf("XML SHA-256: %s\n", result.SHA256)
	return nil
}

func cmdImportTomoshi(args []string) error {
	fs := flag.NewFlagSet("import-tomoshi", flag.ExitOnError)
	file := fs.String("file", "", "Tomoshi SQLite database")
	dbPath := fs.String("db", "data/lexfold.db", "Database path")
	migrations := fs.String("migrations", "migrations", "Migrations directory")
	fs.Parse(args)
	if *file == "" || fs.NArg() != 0 {
		return fmt.Errorf("usage: admin import-tomoshi -file <Tomoshi SQLite database> [-migrations <dir>] [-db <path>]")
	}
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt)
	defer stop()
	db, err := storage.Open(*dbPath)
	if err != nil {
		return err
	}
	defer db.Close()
	if err := db.RunMigrations(*migrations); err != nil {
		return err
	}
	result, err := dictionary.ImportTomoshi(ctx, db.DB, *file)
	if err != nil {
		return fmt.Errorf("import Tomoshi: %w", err)
	}
	fmt.Printf("Imported Tomoshi export %s into JMdict release %d in %s\n", result.ExportedAt, result.ReleaseID, *dbPath)
	fmt.Printf("Chinese glosses: %d entries, %d senses matched, %d Tomoshi senses unmatched\n", result.Entries, result.Senses, result.UnmatchedSenses)
	return nil
}
