-- WARNING: This schema is for context only and is not meant to be run.
-- Table order and constraints may not be valid for execution.

CREATE TABLE public.finance_entries (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  user_id uuid,
  title text NOT NULL,
  amount numeric NOT NULL,
  type text NOT NULL CHECK (type = ANY (ARRAY['income'::text, 'expense'::text, 'investment'::text, 'savings'::text])),
  category text NOT NULL,
  description text,
  date date NOT NULL,
  tags ARRAY DEFAULT '{}'::text[],
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT finance_entries_pkey PRIMARY KEY (id),
  CONSTRAINT finance_entries_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id)
);
CREATE TABLE public.goals (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  user_id uuid,
  title text NOT NULL,
  description text,
  category text,
  target_date date,
  status text DEFAULT 'not_started'::text CHECK (status = ANY (ARRAY['not_started'::text, 'in_progress'::text, 'completed'::text, 'paused'::text])),
  progress integer DEFAULT 0,
  notes text,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT goals_pkey PRIMARY KEY (id),
  CONSTRAINT goals_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id)
);
CREATE TABLE public.gratitude_entries (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  user_id uuid,
  title text NOT NULL,
  description text,
  category text,
  date date NOT NULL,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT gratitude_entries_pkey PRIMARY KEY (id),
  CONSTRAINT gratitude_entries_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id)
);
CREATE TABLE public.habit_completions (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  habit_id uuid,
  date date NOT NULL,
  completed boolean DEFAULT true,
  notes text,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT habit_completions_pkey PRIMARY KEY (id),
  CONSTRAINT habit_completions_habit_id_fkey FOREIGN KEY (habit_id) REFERENCES public.habits(id)
);
CREATE TABLE public.habits (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  user_id uuid,
  name text NOT NULL,
  description text,
  category text DEFAULT 'other'::text CHECK (category = ANY (ARRAY['health'::text, 'productivity'::text, 'personal'::text, 'fitness'::text, 'learning'::text, 'mindfulness'::text, 'social'::text, 'other'::text])),
  frequency text DEFAULT 'daily'::text CHECK (frequency = ANY (ARRAY['daily'::text, 'weekly'::text, 'monthly'::text])),
  target_count integer DEFAULT 1,
  current_streak integer DEFAULT 0,
  best_streak integer DEFAULT 0,
  total_completions integer DEFAULT 0,
  difficulty text DEFAULT 'medium'::text CHECK (difficulty = ANY (ARRAY['easy'::text, 'medium'::text, 'hard'::text])),
  reminder_time time without time zone,
  notes text,
  color text DEFAULT '#3b82f6'::text,
  is_active boolean DEFAULT true,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT habits_pkey PRIMARY KEY (id),
  CONSTRAINT habits_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id)
);
CREATE TABLE public.health_entries (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  user_id uuid,
  date date NOT NULL,
  weight numeric,
  calories_consumed integer,
  calories_burned integer,
  water_intake numeric,
  sleep_hours numeric,
  exercise_minutes integer,
  mood text,
  notes text,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT health_entries_pkey PRIMARY KEY (id),
  CONSTRAINT health_entries_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id)
);
CREATE TABLE public.journal_entries (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  user_id uuid,
  title text NOT NULL,
  content text NOT NULL,
  date date NOT NULL,
  location text,
  weather text CHECK (weather = ANY (ARRAY['sunny'::text, 'cloudy'::text, 'rainy'::text, 'snowy'::text, 'windy'::text, 'stormy'::text])),
  mood text DEFAULT 'neutral'::text CHECK (mood = ANY (ARRAY['very_happy'::text, 'happy'::text, 'neutral'::text, 'sad'::text, 'very_sad'::text, 'anxious'::text, 'excited'::text, 'grateful'::text, 'frustrated'::text, 'peaceful'::text])),
  energy_level integer DEFAULT 5 CHECK (energy_level >= 1 AND energy_level <= 10),
  sleep_quality integer DEFAULT 5 CHECK (sleep_quality >= 1 AND sleep_quality <= 10),
  gratitude_items ARRAY DEFAULT '{}'::text[],
  challenges ARRAY DEFAULT '{}'::text[],
  achievements ARRAY DEFAULT '{}'::text[],
  lessons_learned text,
  tomorrow_goals ARRAY DEFAULT '{}'::text[],
  tags ARRAY DEFAULT '{}'::text[],
  privacy_level text DEFAULT 'private'::text CHECK (privacy_level = ANY (ARRAY['private'::text, 'friends'::text, 'public'::text])),
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT journal_entries_pkey PRIMARY KEY (id),
  CONSTRAINT journal_entries_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id)
);
CREATE TABLE public.notes (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  user_id uuid,
  title text NOT NULL,
  content text NOT NULL,
  category text,
  tags ARRAY DEFAULT '{}'::text[],
  is_favorite boolean DEFAULT false,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT notes_pkey PRIMARY KEY (id),
  CONSTRAINT notes_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id)
);
CREATE TABLE public.profiles (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  email text NOT NULL UNIQUE,
  name text NOT NULL,
  life_points integer DEFAULT 0,
  level integer DEFAULT 1,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT profiles_pkey PRIMARY KEY (id)
);
CREATE TABLE public.resource_groups (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  user_id uuid,
  name text NOT NULL,
  description text,
  color text DEFAULT '#3b82f6'::text,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT resource_groups_pkey PRIMARY KEY (id),
  CONSTRAINT resource_groups_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id)
);
CREATE TABLE public.resources (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  user_id uuid,
  title text NOT NULL,
  description text,
  url text NOT NULL,
  type text NOT NULL CHECK (type = ANY (ARRAY['article'::text, 'video'::text, 'book'::text, 'course'::text, 'tool'::text, 'website'::text])),
  category text NOT NULL CHECK (category = ANY (ARRAY['programming'::text, 'design'::text, 'business'::text, 'personal'::text, 'health'::text, 'education'::text, 'other'::text])),
  tags ARRAY DEFAULT '{}'::text[],
  rating integer DEFAULT 5 CHECK (rating >= 1 AND rating <= 5),
  notes text,
  group_id uuid,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT resources_pkey PRIMARY KEY (id),
  CONSTRAINT resources_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id),
  CONSTRAINT resources_group_id_fkey FOREIGN KEY (group_id) REFERENCES public.resource_groups(id)
);
CREATE TABLE public.tasks (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  user_id uuid,
  title text NOT NULL,
  description text,
  completed boolean DEFAULT false,
  priority text DEFAULT 'medium'::text CHECK (priority = ANY (ARRAY['low'::text, 'medium'::text, 'high'::text])),
  category text,
  due_date timestamp with time zone,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT tasks_pkey PRIMARY KEY (id),
  CONSTRAINT tasks_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id)
);
CREATE TABLE public.travel_entries (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  user_id uuid,
  title text NOT NULL,
  description text,
  location text NOT NULL,
  latitude numeric,
  longitude numeric,
  date date NOT NULL,
  photos ARRAY DEFAULT '{}'::text[],
  tags ARRAY DEFAULT '{}'::text[],
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT travel_entries_pkey PRIMARY KEY (id),
  CONSTRAINT travel_entries_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id)
);