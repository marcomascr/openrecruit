-- Stays empty for people who applied before the form asked.
ALTER TABLE applications ADD COLUMN languages TEXT CHECK (languages IN ('en', 'es', 'en,es'));
