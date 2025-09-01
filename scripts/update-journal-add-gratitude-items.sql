-- Adds `gratitude_items` column to journal_entries if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_name = 'journal_entries'
      AND column_name = 'gratitude_items'
  ) THEN
    ALTER TABLE public.journal_entries
      ADD COLUMN gratitude_items JSONB NOT NULL DEFAULT '[]';
  END IF;
END$$;
