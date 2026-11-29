CREATE TABLE dictionary_chinese_glosses (
    release_id INTEGER NOT NULL,
    entry_id INTEGER NOT NULL,
    exported_at TEXT NOT NULL,
    senses_json TEXT NOT NULL,
    PRIMARY KEY (release_id, entry_id),
    FOREIGN KEY (release_id, entry_id) REFERENCES dictionary_entries(release_id, entry_id) ON DELETE CASCADE
) WITHOUT ROWID;
