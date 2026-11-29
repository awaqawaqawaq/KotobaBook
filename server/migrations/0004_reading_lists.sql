CREATE TABLE reading_lists (
    course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    id TEXT NOT NULL,
    title TEXT NOT NULL,
    steps_json TEXT NOT NULL CHECK (json_type(steps_json) = 'array'),
    PRIMARY KEY (course_id, id)
);
