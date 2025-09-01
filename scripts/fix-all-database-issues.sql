-- Fix all database issues in one comprehensive script

-- First, ensure the updated_at function exists
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Fix journal_entries table - add missing date column
DO $$ 
BEGIN
    -- Check if date column exists, if not add it
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'journal_entries' AND column_name = 'date') THEN
        ALTER TABLE journal_entries ADD COLUMN date DATE DEFAULT CURRENT_DATE;
        UPDATE journal_entries SET date = created_at::date WHERE date IS NULL;
    END IF;
    
    -- Ensure other required columns exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'journal_entries' AND column_name = 'mood') THEN
        ALTER TABLE journal_entries ADD COLUMN mood TEXT;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'journal_entries' AND column_name = 'location') THEN
        ALTER TABLE journal_entries ADD COLUMN location TEXT;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'journal_entries' AND column_name = 'gratitude_items') THEN
        ALTER TABLE journal_entries ADD COLUMN gratitude_items TEXT[];
    END IF;
END $$;

-- Create travel_entries table if it doesn't exist
CREATE TABLE IF NOT EXISTS travel_entries (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT,
    location TEXT NOT NULL,
    latitude DECIMAL(10, 8),
    longitude DECIMAL(11, 8),
    date DATE NOT NULL DEFAULT CURRENT_DATE,
    photos TEXT[],
    tags TEXT[],
    rating INTEGER CHECK (rating >= 1 AND rating <= 5),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create gratitude_entries table if it doesn't exist
CREATE TABLE IF NOT EXISTS gratitude_entries (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    items TEXT[] NOT NULL,
    date DATE NOT NULL DEFAULT CURRENT_DATE,
    mood TEXT,
    reflection TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create profiles table if it doesn't exist
CREATE TABLE IF NOT EXISTS profiles (
    id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    life_points INTEGER DEFAULT 0,
    level INTEGER DEFAULT 1,
    streak INTEGER DEFAULT 0,
    tasks_completed INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS on all tables
ALTER TABLE journal_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE travel_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE gratitude_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Drop existing policies to avoid conflicts
DROP POLICY IF EXISTS "Users can view their own journal entries" ON journal_entries;
DROP POLICY IF EXISTS "Users can insert their own journal entries" ON journal_entries;
DROP POLICY IF EXISTS "Users can update their own journal entries" ON journal_entries;
DROP POLICY IF EXISTS "Users can delete their own journal entries" ON journal_entries;

DROP POLICY IF EXISTS "Users can view their own travel entries" ON travel_entries;
DROP POLICY IF EXISTS "Users can insert their own travel entries" ON travel_entries;
DROP POLICY IF EXISTS "Users can update their own travel entries" ON travel_entries;
DROP POLICY IF EXISTS "Users can delete their own travel entries" ON travel_entries;

DROP POLICY IF EXISTS "Users can view their own gratitude entries" ON gratitude_entries;
DROP POLICY IF EXISTS "Users can insert their own gratitude entries" ON gratitude_entries;
DROP POLICY IF EXISTS "Users can update their own gratitude entries" ON gratitude_entries;
DROP POLICY IF EXISTS "Users can delete their own gratitude entries" ON gratitude_entries;

DROP POLICY IF EXISTS "Users can view their own profile" ON profiles;
DROP POLICY IF EXISTS "Users can insert their own profile" ON profiles;
DROP POLICY IF EXISTS "Users can update their own profile" ON profiles;

-- Create RLS policies for journal_entries
CREATE POLICY "Users can view their own journal entries" ON journal_entries
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own journal entries" ON journal_entries
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own journal entries" ON journal_entries
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own journal entries" ON journal_entries
    FOR DELETE USING (auth.uid() = user_id);

-- Create RLS policies for travel_entries
CREATE POLICY "Users can view their own travel entries" ON travel_entries
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own travel entries" ON travel_entries
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own travel entries" ON travel_entries
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own travel entries" ON travel_entries
    FOR DELETE USING (auth.uid() = user_id);

-- Create RLS policies for gratitude_entries
CREATE POLICY "Users can view their own gratitude entries" ON gratitude_entries
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own gratitude entries" ON gratitude_entries
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own gratitude entries" ON gratitude_entries
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own gratitude entries" ON gratitude_entries
    FOR DELETE USING (auth.uid() = user_id);

-- Create RLS policies for profiles
CREATE POLICY "Users can view their own profile" ON profiles
    FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can insert their own profile" ON profiles
    FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update their own profile" ON profiles
    FOR UPDATE USING (auth.uid() = id);

-- Create triggers for updated_at
DROP TRIGGER IF EXISTS update_journal_entries_updated_at ON journal_entries;
CREATE TRIGGER update_journal_entries_updated_at BEFORE UPDATE ON journal_entries
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_travel_entries_updated_at ON travel_entries;
CREATE TRIGGER update_travel_entries_updated_at BEFORE UPDATE ON travel_entries
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_gratitude_entries_updated_at ON gratitude_entries;
CREATE TRIGGER update_gratitude_entries_updated_at BEFORE UPDATE ON gratitude_entries
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_profiles_updated_at ON profiles;
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON profiles
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_journal_entries_user_id ON journal_entries(user_id);
CREATE INDEX IF NOT EXISTS idx_journal_entries_date ON journal_entries(date);
CREATE INDEX IF NOT EXISTS idx_travel_entries_user_id ON travel_entries(user_id);
CREATE INDEX IF NOT EXISTS idx_travel_entries_date ON travel_entries(date);
CREATE INDEX IF NOT EXISTS idx_gratitude_entries_user_id ON gratitude_entries(user_id);
CREATE INDEX IF NOT EXISTS idx_gratitude_entries_date ON gratitude_entries(date);

-- Create function to handle new user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, name, email, life_points, level, streak, tasks_completed)
    VALUES (
        NEW.id, 
        COALESCE(NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)), 
        NEW.email,
        150,
        1,
        0,
        0
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger for new user signup
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Insert some sample data for demo user (optional)
DO $$
BEGIN
    -- Only insert if demo data doesn't exist
    IF NOT EXISTS (SELECT 1 FROM journal_entries WHERE user_id = 'demo-user-id') THEN
        INSERT INTO journal_entries (id, user_id, title, content, date, mood, location, gratitude_items) VALUES
        ('demo-journal-1', 'demo-user-id', 'My First Day', 'Today was amazing! I started using LifeHub and I''m excited about this journey.', CURRENT_DATE, 'happy', 'Chennai', ARRAY['Good health', 'New opportunities', 'Family support']),
        ('demo-journal-2', 'demo-user-id', 'Learning Progress', 'Made good progress on my goals today. Feeling motivated!', CURRENT_DATE - 1, 'motivated', 'Home', ARRAY['Progress made', 'Supportive friends', 'Clear weather']);
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM travel_entries WHERE user_id = 'demo-user-id') THEN
        INSERT INTO travel_entries (id, user_id, title, description, location, latitude, longitude, date, rating) VALUES
        ('demo-travel-1', 'demo-user-id', 'Marina Beach Visit', 'Beautiful sunset at Marina Beach. Great evening with family.', 'Marina Beach, Chennai', 13.0475, 80.2824, CURRENT_DATE - 2, 5),
        ('demo-travel-2', 'demo-user-id', 'Mahabalipuram Trip', 'Explored the ancient temples and sculptures. Rich cultural heritage!', 'Mahabalipuram, Tamil Nadu', 12.6269, 80.1928, CURRENT_DATE - 7, 4);
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM gratitude_entries WHERE user_id = 'demo-user-id') THEN
        INSERT INTO gratitude_entries (id, user_id, items, date, mood, reflection) VALUES
        ('demo-gratitude-1', 'demo-user-id', ARRAY['Family time', 'Good food', 'Peaceful evening'], CURRENT_DATE, 'grateful', 'Feeling blessed for all the good things in life.'),
        ('demo-gratitude-2', 'demo-user-id', ARRAY['Learning opportunities', 'Health', 'Friends support'], CURRENT_DATE - 1, 'content', 'Grateful for the continuous growth and support system.');
    END IF;
END $$;
