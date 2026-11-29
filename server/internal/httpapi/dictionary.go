package httpapi

import (
	"context"
	"database/sql"
	"errors"
	"net/http"
	"strings"

	"lexfold/internal/dictionary"

	"github.com/danielgtaylor/huma/v2"
)

type DictionarySearchInput struct {
	Query  string `query:"q" required:"true" doc:"Written form, kana or romanized reading, or one kanji" example:"予定"`
	Limit  int    `query:"limit" default:"20" minimum:"1" maximum:"100"`
	Offset int    `query:"offset" minimum:"0"`
}

type DictionarySearchOutput struct {
	Body dictionary.SearchPage
}

type DictionaryDetailInput struct {
	EntryID int64 `path:"id" minimum:"1" example:"1483740"`
}

type DictionaryDetailOutput struct {
	Body dictionary.EntryDetail
}

func (s *Server) registerDictionaryRoutes() {
	huma.Register(s.Huma, huma.Operation{
		OperationID: "search-dictionary-entries",
		Method:      http.MethodGet,
		Path:        "/api/v1/dictionary/entries",
		Summary:     "Search dictionary entries",
		Tags:        []string{"Dictionary"},
	}, func(ctx context.Context, input *DictionarySearchInput) (*DictionarySearchOutput, error) {
		q := strings.TrimSpace(input.Query)
		if q == "" {
			return nil, huma.Error400BadRequest("q is required")
		}
		page, err := dictionary.Search(ctx, s.DB.DB, q, input.Limit, input.Offset)
		if err != nil {
			return nil, huma.Error500InternalServerError("failed to search dictionary", err)
		}
		return &DictionarySearchOutput{Body: page}, nil
	})

	huma.Register(s.Huma, huma.Operation{
		OperationID: "get-dictionary-entry",
		Method:      http.MethodGet,
		Path:        "/api/v1/dictionary/entries/{id}",
		Summary:     "Get dictionary entry",
		Tags:        []string{"Dictionary"},
	}, func(ctx context.Context, input *DictionaryDetailInput) (*DictionaryDetailOutput, error) {
		detail, err := dictionary.Detail(ctx, s.DB.DB, input.EntryID)
		if errors.Is(err, sql.ErrNoRows) {
			return nil, huma.Error404NotFound("dictionary entry not found")
		}
		if err != nil {
			return nil, huma.Error500InternalServerError("failed to read dictionary entry", err)
		}
		return &DictionaryDetailOutput{Body: detail}, nil
	})
}
