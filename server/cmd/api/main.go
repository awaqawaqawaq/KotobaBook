package main

import (
	"context"
	"flag"
	"fmt"
	"log"
	"net"
	"net/http"
	"net/url"
	"os"
	"os/signal"
	"path/filepath"
	"syscall"
	"time"

	"lexfold/internal/httpapi"
	"lexfold/internal/storage"
)

func main() {
	var (
		host          = flag.String("host", "", "HTTP server listening host")
		port          = flag.Int("port", 8080, "HTTP server listening port")
		dbPath        = flag.String("db", "data/lexfold.db", "SQLite database file path")
		migrationsDir = flag.String("migrations", "migrations", "Path to SQL migrations directory")
		origin        = flag.String("origin", "", "HTTPS origin for the deployed frontend (empty for localhost development)")
	)
	flag.Parse()
	if *origin != "" {
		site, err := url.Parse(*origin)
		if err != nil || site.Scheme != "https" || site.Hostname() == "" ||
			*origin != "https://"+site.Host {
			log.Fatal("-origin must be an HTTPS origin without a path, such as https://lexfold.example")
		}
	}

	// Ensure database directory exists
	if err := os.MkdirAll(filepath.Dir(*dbPath), 0755); err != nil {
		log.Fatalf("Failed to create db directory: %v", err)
	}

	// 1. Initialize SQLite storage
	db, err := storage.Open(*dbPath)
	if err != nil {
		log.Fatalf("Failed to initialize database: %v", err)
	}
	defer db.Close()

	// 2. Run migrations
	if _, err := os.Stat(*migrationsDir); err == nil {
		if err := db.RunMigrations(*migrationsDir); err != nil {
			log.Fatalf("Failed to apply migrations: %v", err)
		}
		log.Printf("Migrations applied successfully from %s", *migrationsDir)
	} else {
		log.Printf("Migrations directory not found at %s, skipping automatic migration", *migrationsDir)
	}

	// 3. Initialize HTTP API Server
	server := httpapi.NewServer(db, *origin)

	addr := net.JoinHostPort(*host, fmt.Sprint(*port))
	httpServer := &http.Server{
		Addr:         addr,
		Handler:      server.Router,
		ReadTimeout:  15 * time.Second,
		WriteTimeout: 15 * time.Second,
		IdleTimeout:  60 * time.Second,
	}

	// Graceful shutdown handling
	idleConnsClosed := make(chan struct{})
	go func() {
		sigint := make(chan os.Signal, 1)
		signal.Notify(sigint, os.Interrupt, syscall.SIGTERM)
		<-sigint

		log.Println("Shutting down HTTP server...")
		ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()

		if err := httpServer.Shutdown(ctx); err != nil {
			log.Printf("HTTP server shutdown error: %v", err)
		}
		close(idleConnsClosed)
	}()

	log.Printf("KotobaBook Go API Server running at http://localhost%s", addr)
	log.Printf("OpenAPI Documentation available at http://localhost%s/docs", addr)

	if err := httpServer.ListenAndServe(); err != http.ErrServerClosed {
		log.Fatalf("HTTP server ListenAndServe error: %v", err)
	}

	<-idleConnsClosed
	log.Println("Server gracefully stopped.")
}
