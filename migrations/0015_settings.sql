-- The business behind this site. Filled in on the setup page, and changed under Settings. See lib/settings.ts.
CREATE TABLE settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
) WITHOUT ROWID;

-- Who may sign in at /admin. The first one is made on the setup page.
CREATE TABLE admins (
  email TEXT PRIMARY KEY, -- lowercase
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
) WITHOUT ROWID;
