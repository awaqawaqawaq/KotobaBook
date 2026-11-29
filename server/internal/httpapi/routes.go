package httpapi

import (
	"context"
	"net/http"
	"time"

	"lexfold/internal/curriculum"
	"lexfold/internal/storage"

	"github.com/danielgtaylor/huma/v2"
	"github.com/danielgtaylor/huma/v2/adapters/humachi"
	"github.com/go-chi/chi/v5"
	"github.com/go-chi/chi/v5/middleware"
	"github.com/go-chi/cors"
)

type Server struct {
	Router *chi.Mux
	Huma   huma.API
	DB     *storage.DB
}

type HealthOutput struct {
	Body struct {
		Status   string `json:"status" example:"ok" doc:"Health status"`
		Version  string `json:"version" example:"0.1.0" doc:"Application version"`
		Database string `json:"database" example:"connected" doc:"Database status"`
		Time     string `json:"time" example:"2026-11-21T07:00:00Z" doc:"Server timestamp"`
	}
}

type CoursesOutput struct {
	Body []curriculum.Course
}

func NewServer(db *storage.DB, frontendOrigin string) *Server {
	r := chi.NewRouter()
	origins := []string{"http://localhost:3000", "http://127.0.0.1:3000"}
	if frontendOrigin != "" {
		origins = []string{frontendOrigin}
	}

	// Middlewares
	r.Use(middleware.RequestID)
	r.Use(middleware.Logger)
	r.Use(middleware.Recoverer)
	r.Use(middleware.Timeout(60 * time.Second))

	// CORS for frontend dev
	r.Use(cors.Handler(cors.Options{
		AllowedOrigins: origins,
		AllowedMethods: []string{"GET", "OPTIONS"},
		AllowedHeaders: []string{"Accept"},
		ExposedHeaders: []string{"Link"},
		MaxAge:         300,
	}))

	humaConfig := huma.DefaultConfig("KotobaBook API", "0.1.0")
	humaConfig.DocsPath = "/docs"
	humaConfig.OpenAPIPath = "/openapi.json"
	api := humachi.New(r, humaConfig)

	s := &Server{
		Router: r,
		Huma:   api,
		DB:     db,
	}

	s.registerRoutes()
	s.registerCurriculumRoutes()
	s.registerDictionaryRoutes()
	return s
}

func (s *Server) registerRoutes() {
	// Health endpoint
	huma.Register(s.Huma, huma.Operation{
		OperationID: "get-health",
		Method:      http.MethodGet,
		Path:        "/api/v1/health",
		Summary:     "Health check",
		Description: "Returns status of the server and database connectivity.",
		Tags:        []string{"System"},
	}, func(ctx context.Context, input *struct{}) (*HealthOutput, error) {
		dbStatus := "connected"
		if err := s.DB.PingContext(ctx); err != nil {
			dbStatus = "disconnected"
		}

		resp := &HealthOutput{}
		resp.Body.Status = "ok"
		resp.Body.Version = "0.1.0"
		resp.Body.Database = dbStatus
		resp.Body.Time = time.Now().UTC().Format(time.RFC3339)
		return resp, nil
	})

	// Courses list endpoint
	huma.Register(s.Huma, huma.Operation{
		OperationID: "list-courses",
		Method:      http.MethodGet,
		Path:        "/api/v1/courses",
		Summary:     "List courses",
		Tags:        []string{"Curriculum"},
	}, func(ctx context.Context, input *struct{}) (*CoursesOutput, error) {
		rows, err := s.DB.QueryContext(ctx, "SELECT id, title, description FROM courses ORDER BY id")
		if err != nil {
			return nil, huma.Error500InternalServerError("failed to query courses", err)
		}
		defer rows.Close()
		courses := []curriculum.Course{}
		for rows.Next() {
			var c curriculum.Course
			if err := rows.Scan(&c.ID, &c.Title, &c.Description); err != nil {
				return nil, huma.Error500InternalServerError("failed to scan course", err)
			}
			courses = append(courses, c)
		}
		if err := rows.Err(); err != nil {
			return nil, huma.Error500InternalServerError("failed to iterate courses", err)
		}
		resp := &CoursesOutput{Body: courses}
		return resp, nil
	})
}
