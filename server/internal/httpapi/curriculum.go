package httpapi

import (
	"context"
	"database/sql"
	"errors"
	"net/http"

	"lexfold/internal/curriculum"

	"github.com/danielgtaylor/huma/v2"
)

type CurriculumDetailInput struct {
	ID string `path:"id"`
}

type CourseOutlineOutput struct {
	Body curriculum.CourseOutline
}

type LessonDetailOutput struct {
	Body curriculum.LessonDetail
}

func (s *Server) registerCurriculumRoutes() {
	huma.Register(s.Huma, huma.Operation{
		OperationID: "get-course-outline",
		Method:      http.MethodGet,
		Path:        "/api/v1/courses/{id}",
		Summary:     "Get the ordered units and chapters in a course",
		Tags:        []string{"Curriculum"},
	}, func(ctx context.Context, input *CurriculumDetailInput) (*CourseOutlineOutput, error) {
		outline, err := curriculum.ReadCourse(ctx, s.DB.DB, input.ID)
		if errors.Is(err, sql.ErrNoRows) {
			return nil, huma.Error404NotFound("course not found")
		}
		if err != nil {
			return nil, huma.Error500InternalServerError("failed to read course outline", err)
		}
		return &CourseOutlineOutput{Body: outline}, nil
	})

	huma.Register(s.Huma, huma.Operation{
		OperationID: "get-lesson",
		Method:      http.MethodGet,
		Path:        "/api/v1/lessons/{id}",
		Summary:     "Get a chapter and the content it references",
		Tags:        []string{"Curriculum"},
	}, func(ctx context.Context, input *CurriculumDetailInput) (*LessonDetailOutput, error) {
		detail, err := curriculum.ReadLesson(ctx, s.DB.DB, input.ID)
		if errors.Is(err, sql.ErrNoRows) {
			return nil, huma.Error404NotFound("lesson not found")
		}
		if err != nil {
			return nil, huma.Error500InternalServerError("failed to read lesson", err)
		}
		return &LessonDetailOutput{Body: detail}, nil
	})
}
