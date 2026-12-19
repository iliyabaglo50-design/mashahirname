CREATE TABLE IF NOT EXISTS quiz_attempts (
 id TEXT PRIMARY KEY,
 display_name TEXT NOT NULL DEFAULT 'ناشناس',
 score INTEGER NOT NULL DEFAULT 0 CHECK(score BETWEEN 0 AND 24),
 total_questions INTEGER NOT NULL DEFAULT 8 CHECK(total_questions BETWEEN 1 AND 8),
 status TEXT NOT NULL CHECK(status IN ('started','completed')),
 started_at TEXT NOT NULL,
 completed_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_quiz_attempts_completed ON quiz_attempts(status,completed_at,score DESC);
