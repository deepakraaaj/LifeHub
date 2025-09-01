-- Create travel_entries table
CREATE TABLE IF NOT EXISTS public.travel_entries (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    location TEXT NOT NULL,
    latitude DECIMAL(10, 8),
    longitude DECIMAL(11, 8),
    date DATE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create gratitude_entries table with correct schema
CREATE TABLE IF NOT EXISTS public.gratitude_entries (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL,
    content TEXT NOT NULL,
    date DATE NOT NULL DEFAULT CURRENT_DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.travel_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gratitude_entries ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for travel_entries
CREATE POLICY "Users can view their own travel entries" ON public.travel_entries
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own travel entries" ON public.travel_entries
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own travel entries" ON public.travel_entries
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own travel entries" ON public.travel_entries
    FOR DELETE USING (auth.uid() = user_id);

-- Create RLS policies for gratitude_entries
CREATE POLICY "Users can view their own gratitude entries" ON public.gratitude_entries
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own gratitude entries" ON public.gratitude_entries
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own gratitude entries" ON public.gratitude_entries
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own gratitude entries" ON public.gratitude_entries
    FOR DELETE USING (auth.uid() = user_id);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_travel_entries_user_id ON public.travel_entries(user_id);
CREATE INDEX IF NOT EXISTS idx_travel_entries_date ON public.travel_entries(date);
CREATE INDEX IF NOT EXISTS idx_gratitude_entries_user_id ON public.gratitude_entries(user_id);
CREATE INDEX IF NOT EXISTS idx_gratitude_entries_date ON public.gratitude_entries(date);

-- Create triggers for updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_travel_entries_updated_at BEFORE UPDATE ON public.travel_entries
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_gratitude_entries_updated_at BEFORE UPDATE ON public.gratitude_entries
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
