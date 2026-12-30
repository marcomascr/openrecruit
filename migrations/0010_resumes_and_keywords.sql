-- The resume file someone sent. The file itself is in the RESUMES bucket under `key`.
CREATE TABLE resume_files (
  email TEXT PRIMARY KEY,
  key TEXT NOT NULL,
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('pdf', 'docx')),
  text TEXT NOT NULL, -- what the file says, for searching. Empty when it couldn't be read
  admin TEXT NOT NULL,
  uploaded_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE TABLE keywords (
  email TEXT NOT NULL,
  word TEXT NOT NULL COLLATE NOCASE,
  quote TEXT, -- the words that prove it. NULL when an admin added it
  removed INTEGER NOT NULL DEFAULT 0 CHECK (removed IN (0, 1)), -- kept, so the AI doesn't add it back
  PRIMARY KEY (email, word)
) WITHOUT ROWID;
CREATE INDEX keywords_by_word ON keywords (word, removed);
