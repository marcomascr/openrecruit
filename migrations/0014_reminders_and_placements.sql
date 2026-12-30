-- A reminder to follow up is kept with the calls, because it is finished, moved, and deleted the same way.
ALTER TABLE scheduled_calls ADD COLUMN kind TEXT NOT NULL DEFAULT 'call' CHECK (kind IN ('call', 'reminder'));

-- Who was sent to which contractor, and what came of it.
CREATE TABLE placements (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL,
  company_id INTEGER NOT NULL REFERENCES companies (id) ON DELETE CASCADE,
  need_id INTEGER REFERENCES needs (id) ON DELETE SET NULL,
  job TEXT NOT NULL, -- the need's title, kept in case the need is deleted
  stage TEXT NOT NULL DEFAULT 'sent' CHECK (stage IN ('sent', 'interviewed', 'hired', 'declined')),
  admin TEXT NOT NULL, -- who sent them
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  UNIQUE (email, need_id)
);
CREATE INDEX placements_by_company ON placements (company_id);
CREATE INDEX placements_by_need ON placements (need_id);
