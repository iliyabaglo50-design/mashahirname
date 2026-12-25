CREATE TABLE quiz_attempts_new (
 id TEXT PRIMARY KEY,
 display_name TEXT NOT NULL DEFAULT 'ناشناس',
 score INTEGER NOT NULL DEFAULT 0 CHECK(score BETWEEN 0 AND 27),
 total_questions INTEGER NOT NULL DEFAULT 8 CHECK(total_questions BETWEEN 1 AND 8),
 answered_questions INTEGER NOT NULL DEFAULT 0 CHECK(answered_questions BETWEEN 0 AND 8),
 discipline_bonus REAL NOT NULL DEFAULT 0 CHECK(discipline_bonus BETWEEN 0 AND 1),
 status TEXT NOT NULL CHECK(status IN ('started','completed')),
 started_at TEXT NOT NULL,
 completed_at TEXT
);
INSERT INTO quiz_attempts_new (id,display_name,score,total_questions,answered_questions,discipline_bonus,status,started_at,completed_at)
SELECT id,display_name,score,total_questions,0,0,status,started_at,completed_at FROM quiz_attempts;
DROP TABLE quiz_attempts;
ALTER TABLE quiz_attempts_new RENAME TO quiz_attempts;
CREATE INDEX idx_quiz_attempts_completed ON quiz_attempts(status,completed_at,score DESC);