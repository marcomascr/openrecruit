-- Both stay empty for people who applied before the form asked for a ZIP code.
-- City also stays empty when the ZIP code isn't in our list.
ALTER TABLE applications ADD COLUMN zip TEXT CHECK (zip IS NULL OR length(zip) = 5);
ALTER TABLE applications ADD COLUMN city TEXT;
