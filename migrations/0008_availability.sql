-- What this call says about being available for work. JSON: { status, detail, quote }. NULL until it is checked.
ALTER TABLE calls ADD COLUMN availability TEXT;
