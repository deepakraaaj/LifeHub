-- Add missing columns to the goals table
-- Run this once in Supabase (or any Postgres client) before using /dashboard/goals

DO $$
BEGIN
  -- notes column -----------------------------------------------------------
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_name = 'goals' AND column_name = 'notes'
  ) THEN
    ALTER TABLE public.goals
      ADD COLUMN notes TEXT;
  END IF;

  -- status column ----------------------------------------------------------
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_name = 'goals' AND column_name = 'status'
  ) THEN
    ALTER TABLE public.goals
      ADD COLUMN status TEXT
        CHECK (status IN ('active','completed','paused'))
        DEFAULT 'active';
  END IF;
END$$;
