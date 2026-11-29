CREATE TABLE kanji_lesson_refs (
    kanji TEXT NOT NULL,
    lesson_id TEXT NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
    block_id TEXT,
    PRIMARY KEY (kanji, lesson_id)
);

CREATE INDEX idx_kanji_lesson_refs_lesson ON kanji_lesson_refs(lesson_id);
