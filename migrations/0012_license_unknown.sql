-- 0 means nobody has asked about a license yet, and `licensed` is only a placeholder.
ALTER TABLE applications ADD COLUMN license_known INTEGER NOT NULL DEFAULT 1 CHECK (license_known IN (0, 1));
