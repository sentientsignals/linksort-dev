/*
  # LinkSort Database Schema

  ## Overview
  This migration creates the core database structure for LinkSort, a mobile-first link organization app.

  ## New Tables

  ### `profiles`
  - `id` (uuid, primary key, references auth.users)
  - `email` (text)
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

  ### `lists`
  - `id` (uuid, primary key)
  - `user_id` (uuid, references profiles)
  - `title` (text)
  - `description` (text, nullable)
  - `position` (integer) - for ordering lists
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

  ### `cards`
  - `id` (uuid, primary key)
  - `list_id` (uuid, references lists, nullable for global cards)
  - `user_id` (uuid, references profiles)
  - `url` (text, nullable) - original URL
  - `type` (text) - video, article, image, text, idea, profile, nested_list
  - `platform` (text, nullable) - youtube, vimeo, tiktok, twitter, instagram, etc.
  - `title` (text)
  - `description` (text, nullable)
  - `thumbnail_url` (text, nullable)
  - `embed_url` (text, nullable) - for embeddable content
  - `ai_generated_title` (boolean) - tracks if title was AI generated
  - `image_url` (text, nullable) - for DALL-E generated images or card images
  - `gradient_seed` (text, nullable) - for deterministic gradient fallback
  - `metadata` (jsonb) - flexible storage for platform-specific data
  - `position` (integer) - for ordering cards within lists
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

  ### `scrape_cache`
  - `id` (uuid, primary key)
  - `url` (text, unique) - the scraped URL
  - `og_title` (text, nullable)
  - `og_description` (text, nullable)
  - `og_image` (text, nullable)
  - `og_type` (text, nullable)
  - `og_video` (text, nullable)
  - `platform` (text, nullable)
  - `metadata` (jsonb, nullable)
  - `created_at` (timestamptz)

  ## Security

  ### Row Level Security (RLS)
  - All tables have RLS enabled
  - Users can only access their own data
  - Profiles are accessible by the owning user
  - Lists and cards are accessible only by their creator
  - Scrape cache is shared across all authenticated users (read-only after creation)

  ## Important Notes
  1. Cards can exist independently (list_id NULL) or within lists
  2. Scrape cache prevents duplicate scraping of the same URL
  3. AI generated content is tracked for caching
  4. Position fields allow drag-and-drop reordering
  5. JSONB metadata allows flexible platform-specific data storage
*/

-- Create profiles table
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Create lists table
CREATE TABLE IF NOT EXISTS lists (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  position integer NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE lists ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own lists"
  ON lists FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own lists"
  ON lists FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own lists"
  ON lists FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own lists"
  ON lists FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Create index for list ordering
CREATE INDEX IF NOT EXISTS idx_lists_user_position ON lists(user_id, position);

-- Create cards table
CREATE TABLE IF NOT EXISTS cards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  list_id uuid REFERENCES lists(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  url text,
  type text NOT NULL,
  platform text,
  title text NOT NULL,
  description text,
  thumbnail_url text,
  embed_url text,
  ai_generated_title boolean DEFAULT false,
  image_url text,
  gradient_seed text,
  metadata jsonb DEFAULT '{}'::jsonb,
  position integer NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE cards ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own cards"
  ON cards FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own cards"
  ON cards FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own cards"
  ON cards FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own cards"
  ON cards FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Create indexes for card queries
CREATE INDEX IF NOT EXISTS idx_cards_user ON cards(user_id);
CREATE INDEX IF NOT EXISTS idx_cards_list_position ON cards(list_id, position);
CREATE INDEX IF NOT EXISTS idx_cards_url ON cards(url);

-- Create scrape cache table
CREATE TABLE IF NOT EXISTS scrape_cache (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  url text UNIQUE NOT NULL,
  og_title text,
  og_description text,
  og_image text,
  og_type text,
  og_video text,
  platform text,
  metadata jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE scrape_cache ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read scrape cache"
  ON scrape_cache FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert scrape cache"
  ON scrape_cache FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Create index for scrape cache lookups
CREATE INDEX IF NOT EXISTS idx_scrape_cache_url ON scrape_cache(url);

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers for updated_at
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'update_profiles_updated_at'
  ) THEN
    CREATE TRIGGER update_profiles_updated_at
      BEFORE UPDATE ON profiles
      FOR EACH ROW
      EXECUTE FUNCTION update_updated_at_column();
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'update_lists_updated_at'
  ) THEN
    CREATE TRIGGER update_lists_updated_at
      BEFORE UPDATE ON lists
      FOR EACH ROW
      EXECUTE FUNCTION update_updated_at_column();
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'update_cards_updated_at'
  ) THEN
    CREATE TRIGGER update_cards_updated_at
      BEFORE UPDATE ON cards
      FOR EACH ROW
      EXECUTE FUNCTION update_updated_at_column();
  END IF;
END $$;
