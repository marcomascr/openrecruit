-- Everything here is kept per person, like activity.

-- A call appears under each applicant who uses that phone number.
CREATE TABLE calls (
  id TEXT NOT NULL, -- Quo's call id
  email TEXT NOT NULL,
  started_at TEXT NOT NULL,
  duration INTEGER NOT NULL, -- seconds
  lines TEXT NOT NULL, -- JSON: [{ speaker, text }]
  PRIMARY KEY (id, email)
);
CREATE INDEX calls_by_email ON calls (email, started_at);

CREATE TABLE resumes (
  email TEXT PRIMARY KEY,
  body TEXT NOT NULL, -- what the team sees and edits
  findings TEXT NOT NULL, -- JSON: what the AI found and the lines that prove it
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  approved_at TEXT, -- cleared by every change
  approved_by TEXT
);

CREATE TABLE scheduled_calls (
  id INTEGER PRIMARY KEY,
  email TEXT NOT NULL,
  at TEXT NOT NULL, -- UTC
  note TEXT,
  admin TEXT NOT NULL,
  done_at TEXT
);
CREATE INDEX scheduled_calls_by_email ON scheduled_calls (email, at);
