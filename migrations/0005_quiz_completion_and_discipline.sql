ALTER TABLE quiz_attempts ADD COLUMN answered_questions INTEGER NOT NULL DEFAULT 0;
ALTER TABLE quiz_attempts ADD COLUMN discipline_bonus REAL NOT NULL DEFAULT 0;