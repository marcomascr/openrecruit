ALTER TABLE applications ADD COLUMN updated_at TEXT;

-- Sign-in matches on lowercase addresses.
UPDATE applications SET email = lower(trim(email));

-- The newest application for an email address is that person's current record.
CREATE INDEX applications_by_email ON applications (email, id);

-- Sign-in limits. These need exact counts, which KV cannot guarantee.
CREATE TABLE login_counters (
  key TEXT PRIMARY KEY,
  count INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
) WITHOUT ROWID;
