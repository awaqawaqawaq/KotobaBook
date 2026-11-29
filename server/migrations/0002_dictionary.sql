CREATE TABLE dictionary_releases (
    id INTEGER PRIMARY KEY,
    source TEXT NOT NULL,
    filename TEXT NOT NULL,
    content_sha256 TEXT NOT NULL,
    entry_count INTEGER NOT NULL DEFAULT 0,
    labels_json TEXT NOT NULL DEFAULT '{}',
    active INTEGER NOT NULL DEFAULT 0 CHECK (active IN (0, 1)),
    imported_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (source, content_sha256)
);

CREATE UNIQUE INDEX dictionary_active_release ON dictionary_releases(source) WHERE active = 1;

CREATE TABLE dictionary_entries (
    release_id INTEGER NOT NULL REFERENCES dictionary_releases(id) ON DELETE CASCADE,
    entry_id INTEGER NOT NULL CHECK (entry_id > 0),
    payload_json TEXT NOT NULL,
    PRIMARY KEY (release_id, entry_id)
) WITHOUT ROWID;

CREATE TABLE dictionary_forms (
    release_id INTEGER NOT NULL,
    form TEXT NOT NULL,
    kind TEXT NOT NULL CHECK (kind IN ('surface', 'reading')),
    entry_id INTEGER NOT NULL,
    PRIMARY KEY (release_id, form, kind, entry_id),
    FOREIGN KEY (release_id, entry_id) REFERENCES dictionary_entries(release_id, entry_id) ON DELETE CASCADE
) WITHOUT ROWID;

CREATE INDEX dictionary_forms_by_entry ON dictionary_forms(release_id, entry_id);

CREATE TABLE dictionary_kanji (
    release_id INTEGER NOT NULL,
    kanji TEXT NOT NULL,
    entry_id INTEGER NOT NULL,
    PRIMARY KEY (release_id, kanji, entry_id),
    FOREIGN KEY (release_id, entry_id) REFERENCES dictionary_entries(release_id, entry_id) ON DELETE CASCADE
) WITHOUT ROWID;

CREATE INDEX dictionary_kanji_by_entry ON dictionary_kanji(release_id, entry_id);
