-- Fix journal_entries table to have the correct date column
ALTER TABLE public.journal_entries 
ADD COLUMN IF NOT EXISTS date DATE DEFAULT CURRENT_DATE;

-- Update existing journal entries to have proper date values from created_at
UPDATE public.journal_entries 
SET date = created_at::date 
WHERE date IS NULL;

-- Make sure the date column is not null
ALTER TABLE public.journal_entries 
ALTER COLUMN date SET NOT NULL;

-- Create index for better performance
CREATE INDEX IF NOT EXISTS idx_journal_entries_date ON public.journal_entries(date);

-- Also ensure the table has all required columns
ALTER TABLE public.journal_entries 
ADD COLUMN IF NOT EXISTS location TEXT;

-- Create travel_entries table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.travel_entries (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT,
    location TEXT NOT NULL,
    latitude DECIMAL(10, 8),
    longitude DECIMAL(11, 8),
    start_date DATE NOT NULL,
    end_date DATE,
    budget DECIMAL(10, 2),
    currency TEXT DEFAULT 'USD',
    photos TEXT[],
    tags TEXT[],
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create gratitude_entries table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.gratitude_entries (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT,
    date DATE NOT NULL DEFAULT CURRENT_DATE,
    category TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.travel_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gratitude_entries ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Users can view own travel entries" ON public.travel_entries
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own travel entries" ON public.travel_entries
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own travel entries" ON public.travel_entries
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own travel entries" ON public.travel_entries
    FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "Users can view own gratitude entries" ON public.gratitude_entries
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own gratitude entries" ON public.gratitude_entries
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own gratitude entries" ON public.gratitude_entries
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own gratitude entries" ON public.gratitude_entries
    FOR DELETE USING (auth.uid() = user_id);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_travel_entries_user_id ON public.travel_entries(user_id);
CREATE INDEX IF NOT EXISTS idx_travel_entries_start_date ON public.travel_entries(start_date);
CREATE INDEX IF NOT EXISTS idx_gratitude_entries_user_id ON public.gratitude_entries(user_id);
CREATE INDEX IF NOT EXISTS idx_gratitude_entries_date ON public.gratitude_entries(date);
