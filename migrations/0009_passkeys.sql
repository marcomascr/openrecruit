-- Passkeys admins add for themselves. Only the public half is here, which can't be used to sign in.
CREATE TABLE passkeys (
  id TEXT PRIMARY KEY, -- the credential id
  email TEXT NOT NULL,
  public_key TEXT NOT NULL, -- base64url
  counter INTEGER NOT NULL,
  transports TEXT NOT NULL, -- JSON list
  name TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  last_used_at TEXT
);
CREATE INDEX passkeys_by_email ON passkeys (email);
