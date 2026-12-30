CREATE TABLE companies (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL COLLATE NOCASE UNIQUE,
  contact TEXT, -- the person to talk to
  phone TEXT,
  email TEXT,
  zip TEXT,
  city TEXT,
  state TEXT,
  work TEXT, -- such as "Commercial and industrial"
  stage TEXT NOT NULL DEFAULT 'lead' CHECK (stage IN ('lead', 'talking', 'client', 'paused')),
  follow_up TEXT, -- a day, such as 2027-01-15
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE TABLE company_notes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  company_id INTEGER NOT NULL REFERENCES companies (id) ON DELETE CASCADE,
  admin TEXT NOT NULL,
  body TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);
CREATE INDEX company_notes_by_company ON company_notes (company_id);

-- People a company is looking for. Only admins see these.
CREATE TABLE needs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  company_id INTEGER NOT NULL REFERENCES companies (id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  openings INTEGER NOT NULL DEFAULT 1 CHECK (openings BETWEEN 1 AND 999),
  zip TEXT NOT NULL,
  city TEXT,
  state TEXT NOT NULL,
  within INTEGER NOT NULL DEFAULT 50, -- miles
  license TEXT NOT NULL DEFAULT 'none' CHECK (license IN ('none', 'any', 'full')), -- "any" includes apprentices
  years INTEGER NOT NULL DEFAULT 0 CHECK (years BETWEEN 0 AND 60),
  keywords TEXT NOT NULL DEFAULT '[]', -- JSON list
  pay TEXT,
  starts TEXT, -- a day
  details TEXT,
  closed_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);
CREATE INDEX needs_by_company ON needs (company_id, closed_at);
