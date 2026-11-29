PRAGMA defer_foreign_keys = ON;

CREATE TEMP TABLE lesson_id_changes (
    old_id TEXT PRIMARY KEY,
    new_id TEXT NOT NULL UNIQUE
);

INSERT INTO lesson_id_changes (old_id, new_id) VALUES
    ('lesson-word-structure', 'lesson-u01'),
    ('lesson-nominal-predicate', 'lesson-u02'),
    ('lesson-events', 'lesson-u03'),
    ('lesson-particles', 'lesson-u04'),
    ('lesson-verb-forms', 'lesson-u05'),
    ('lesson-properties', 'lesson-u06'),
    ('lesson-locations', 'lesson-u07'),
    ('lesson-ability', 'lesson-u17'),
    ('lesson-intentions', 'lesson-u18'),
    ('lesson-conditions-intro', 'lesson-u19'),
    ('lesson-obligations', 'lesson-u20'),
    ('lesson-requests', 'lesson-u21'),
    ('lesson-benefit', 'lesson-u22'),
    ('lesson-voice', 'lesson-u23');

UPDATE lessons
SET id = change.new_id
FROM lesson_id_changes AS change
WHERE lessons.id = change.old_id;

UPDATE lesson_entity_refs
SET lesson_id = change.new_id
FROM lesson_id_changes AS change
WHERE lesson_entity_refs.lesson_id = change.old_id;

UPDATE lesson_progress
SET lesson_id = change.new_id
FROM lesson_id_changes AS change
WHERE lesson_progress.lesson_id = change.old_id;

UPDATE kanji_lesson_refs
SET lesson_id = change.new_id
FROM lesson_id_changes AS change
WHERE kanji_lesson_refs.lesson_id = change.old_id;

UPDATE reading_lists
SET steps_json = (
    SELECT json_group_array(
        json(CASE WHEN change.new_id IS NULL THEN step.value
                  ELSE json_set(step.value, '$.lessonId', change.new_id) END)
        ORDER BY step.key
    )
    FROM json_each(reading_lists.steps_json) AS step
    LEFT JOIN lesson_id_changes AS change ON change.old_id = json_extract(step.value, '$.lessonId')
)
WHERE EXISTS (
    SELECT 1
    FROM json_each(reading_lists.steps_json) AS step
    JOIN lesson_id_changes AS change ON change.old_id = json_extract(step.value, '$.lessonId')
);

DROP TABLE lesson_id_changes;
