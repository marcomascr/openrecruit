ALTER TABLE applications ADD COLUMN status TEXT NOT NULL DEFAULT 'new'
  CHECK (status IN ('new', 'contacted', 'qualified', 'placed', 'closed'));

-- Notes and history, kept per person so they carry over if someone applies again.
CREATE TABLE activity (
  id INTEGER PRIMARY KEY,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  email TEXT NOT NULL,
  admin TEXT, -- null when the applicant made the change
  kind TEXT NOT NULL CHECK (kind IN ('note', 'status', 'edit')),
  body TEXT NOT NULL
);

CREATE INDEX activity_by_email ON activity (email, id);
