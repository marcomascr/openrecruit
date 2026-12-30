CREATE TABLE applications (
  id INTEGER PRIMARY KEY,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  state TEXT NOT NULL CHECK (length(state) = 2),
  licensed INTEGER NOT NULL CHECK (licensed IN (0, 1)),
  license_number TEXT,
  -- Applicants without a license are tracked as having no experience.
  years_experience INTEGER NOT NULL CHECK (years_experience BETWEEN 0 AND 60),
  CHECK (licensed = 1 OR (years_experience = 0 AND license_number IS NULL))
);

CREATE INDEX applications_by_license ON applications (licensed, state, years_experience);
