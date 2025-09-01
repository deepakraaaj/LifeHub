-- Adds `location` and `weather` columns to journal_entries if they don't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'journal_entries' AND column_name = 'location'
  ) THEN
    ALTER TABLE public.journal_entries
      ADD COLUMN location TEXT;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'journal_entries' AND column_name = 'weather'
  ) THEN
    ALTER TABLE public.journal_entries
      ADD COLUMN weather TEXT;
  END IF;
END$$;
