-- Unlicensed applicants can now have experience. SQLite can't drop the old CHECK that forced
-- them to 0 years, so this rebuilds the table. Everything else about it stays the same.
CREATE TABLE applications_new (
  id INTEGER PRIMARY KEY,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  state TEXT NOT NULL CHECK (length(state) = 2),
  licensed INTEGER NOT NULL CHECK (licensed IN (0, 1)),
  license_number TEXT,
  years_experience INTEGER NOT NULL CHECK (years_experience BETWEEN 0 AND 60),
  updated_at TEXT,
  status TEXT NOT NULL DEFAULT 'new'
    CHECK (status IN ('new', 'contacted', 'qualified', 'placed', 'closed')),
  -- ZIP code, city, and languages stay empty for people who applied before the form asked.
  zip TEXT CHECK (zip IS NULL OR length(zip) = 5),
  city TEXT,
  languages TEXT CHECK (languages IN ('en', 'es', 'en,es')),
  -- 0 means years_experience is only a placeholder. Licensed applicants were always asked.
  experience_asked INTEGER NOT NULL DEFAULT 0 CHECK (experience_asked IN (0, 1)),
  -- Their answer to "How did you hear about us?". The choices are in lib/source.ts.
  heard_from TEXT,
  -- From the link they arrived by. Anyone can put anything in a link.
  utm_source TEXT CHECK (length(utm_source) <= 100),
  utm_medium TEXT CHECK (length(utm_medium) <= 100),
  utm_campaign TEXT CHECK (length(utm_campaign) <= 100),
  CHECK (licensed = 1 OR license_number IS NULL)
);

INSERT INTO applications_new
  (id, created_at, name, email, phone, state, licensed, license_number, years_experience, updated_at, status, zip, city, languages, experience_asked)
SELECT id, created_at, name, email, phone, state, licensed, license_number, years_experience, updated_at, status, zip, city, languages, licensed
FROM applications;

DROP TABLE applications;
ALTER TABLE applications_new RENAME TO applications;

CREATE INDEX applications_by_license ON applications (licensed, state, years_experience);
-- The newest application for an email address is that person's current record.
CREATE INDEX applications_by_email ON applications (email, id);
