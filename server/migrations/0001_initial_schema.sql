-- KotobaBook Initial Schema
-- SQLite with WAL mode and foreign keys enabled

PRAGMA foreign_keys = ON;

-- 1. Users & Sessions
CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    username TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'user', -- 'admin' | 'user'
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON sessions(expires_at);

-- 2. Content Hierarchy: Courses, Units & Lessons
CREATE TABLE IF NOT EXISTS courses (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS units (
    id TEXT PRIMARY KEY,
    course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    order_no INTEGER NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    UNIQUE(course_id, order_no)
);

CREATE TABLE IF NOT EXISTS lessons (
    id TEXT PRIMARY KEY,
    unit_id TEXT NOT NULL REFERENCES units(id) ON DELETE CASCADE,
    order_no INTEGER NOT NULL,
    type TEXT NOT NULL, -- grammar, vocabulary, reading, practice, review, assessment
    title TEXT NOT NULL,
    objectives_json TEXT NOT NULL,
    blocks_json TEXT NOT NULL,
    exercise_ids_json TEXT NOT NULL DEFAULT '[]',
    entity_refs_json TEXT NOT NULL DEFAULT '[]',
    revision INTEGER NOT NULL DEFAULT 1,
    UNIQUE(unit_id, order_no)
);

CREATE INDEX IF NOT EXISTS idx_lessons_unit_id ON lessons(unit_id);

-- 3. Core Knowledge Entities
CREATE TABLE IF NOT EXISTS words (
    id TEXT PRIMARY KEY,
    surface TEXT NOT NULL,
    reading TEXT NOT NULL,
    normalized_surface TEXT NOT NULL,
    normalized_reading TEXT NOT NULL,
    payload_json TEXT NOT NULL,
    revision INTEGER NOT NULL DEFAULT 1
);

CREATE INDEX IF NOT EXISTS idx_words_normalized_reading ON words(normalized_reading);
CREATE INDEX IF NOT EXISTS idx_words_normalized_surface ON words(normalized_surface);

CREATE TABLE IF NOT EXISTS grammars (
    id TEXT PRIMARY KEY,
    pattern TEXT NOT NULL,
    payload_json TEXT NOT NULL,
    revision INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS examples (
    id TEXT PRIMARY KEY,
    payload_json TEXT NOT NULL,
    revision INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS exercises (
    id TEXT PRIMARY KEY,
    type TEXT NOT NULL,
    payload_json TEXT NOT NULL,
    revision INTEGER NOT NULL DEFAULT 1
);

-- 4. Entity References (Extracted by compiler, zero regex at runtime)
CREATE TABLE IF NOT EXISTS lesson_entity_refs (
    lesson_id TEXT NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
    kind TEXT NOT NULL,                  -- 'word' | 'grammar' | 'example' | 'exercise'
    entity_id TEXT NOT NULL,
    block_id TEXT NOT NULL DEFAULT '',
    role TEXT NOT NULL DEFAULT 'teach',  -- 'teach' | 'review' | 'mention'
    PRIMARY KEY(lesson_id, kind, entity_id, block_id)
);

CREATE INDEX IF NOT EXISTS idx_lesson_entity_refs_lookup ON lesson_entity_refs(entity_id, kind);

-- 5. User Learning State & Activity
CREATE TABLE IF NOT EXISTS lesson_progress (
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    lesson_id TEXT NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'not_started', -- not_started, in_progress, completed
    last_block_id TEXT,
    started_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY(user_id, lesson_id)
);
CREATE INDEX IF NOT EXISTS idx_lesson_progress_user_updated ON lesson_progress(user_id, updated_at);

CREATE TABLE IF NOT EXISTS exercise_attempts (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    exercise_id TEXT NOT NULL REFERENCES exercises(id) ON DELETE CASCADE,
    revision INTEGER NOT NULL,
    request_id TEXT NOT NULL,
    answer_json TEXT NOT NULL,
    result TEXT NOT NULL, -- correct, partial, wrong
    knowledge_snapshot_json TEXT,
    submitted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, request_id)
);
CREATE INDEX IF NOT EXISTS idx_attempts_user_submitted ON exercise_attempts(user_id, submitted_at);
CREATE INDEX IF NOT EXISTS idx_attempts_user_exercise ON exercise_attempts(user_id, exercise_id, submitted_at);

CREATE TABLE IF NOT EXISTS bookmarks (
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    kind TEXT NOT NULL, -- word, grammar
    entity_id TEXT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY(user_id, kind, entity_id)
);
CREATE INDEX IF NOT EXISTS idx_bookmarks_user ON bookmarks(user_id, kind);

CREATE TABLE IF NOT EXISTS user_settings (
    user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    settings_json TEXT NOT NULL,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 6. Content Importer & Versioning Batches
CREATE TABLE IF NOT EXISTS import_batches (
    id TEXT PRIMARY KEY,
    package_id TEXT NOT NULL,
    canonical_hash TEXT NOT NULL,
    applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    admin_id TEXT NOT NULL REFERENCES users(id),
    UNIQUE(package_id, canonical_hash)
);
