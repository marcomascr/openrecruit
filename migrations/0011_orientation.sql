-- Progress through the Day One Ready orientation. A person can have one row for their account and one for each device.
CREATE TABLE orientation (
  id INTEGER PRIMARY KEY,
  token_hash TEXT UNIQUE, -- the device's cookie, scrambled. NULL for the row that belongs to a signed-in account
  email TEXT, -- the applicant, once we know who it is
  linked_by TEXT CHECK (linked_by IN ('account', 'applied', 'phone')), -- 'phone' is a guess from a matching name and number, so admins see it as unconfirmed
  name TEXT,
  phone TEXT,
  zip TEXT,
  language TEXT NOT NULL CHECK (language IN ('en', 'es')),
  sections TEXT NOT NULL DEFAULT '{}', -- JSON: section id to the time it was completed
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  CHECK ((email IS NULL) = (linked_by IS NULL)),
  CHECK (token_hash IS NOT NULL OR linked_by = 'account')
);
CREATE UNIQUE INDEX orientation_account ON orientation (email) WHERE token_hash IS NULL;
CREATE INDEX orientation_by_email ON orientation (email);
