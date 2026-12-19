-- ============================================================================
-- Sava Archive - Complete Supabase PostgreSQL Schema, Auth Triggers & RLS
-- ============================================================================

-- 1. Extensions
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 2. Shared updated_at trigger function
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = timezone('utc', now());
  RETURN NEW;
END;
$$;

-- ============================================================================
-- 3. Tables
-- ============================================================================

-- User Profiles (linked 1:1 with auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL DEFAULT '',
  full_name TEXT NOT NULL DEFAULT '',
  avatar_url TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- Categories
CREATE TABLE IF NOT EXISTS public.sava_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (char_length(trim(name)) BETWEEN 1 AND 60),
  icon TEXT NOT NULL DEFAULT 'lucide:folder' CHECK (char_length(trim(icon)) >= 1),
  color TEXT NOT NULL DEFAULT '#EAE3D5' CHECK (color ~ '^#[0-9A-Fa-f]{6}$'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- Tags
CREATE TABLE IF NOT EXISTS public.sava_tags (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (char_length(trim(name)) BETWEEN 1 AND 40),
  color TEXT NOT NULL DEFAULT '#EAE3D5' CHECK (color ~ '^#[0-9A-Fa-f]{6}$'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT sava_tags_user_name_unique UNIQUE (user_id, name)
);

-- Saved Links (Web & YouTube Tickets)
CREATE TABLE IF NOT EXISTS public.sava_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  serial_number TEXT NOT NULL DEFAULT 'SV-0001',
  url TEXT NOT NULL CHECK (url ~* '^https?://'),
  title TEXT NOT NULL CHECK (char_length(trim(title)) BETWEEN 1 AND 240),
  type TEXT NOT NULL DEFAULT 'web' CHECK (type IN ('web', 'youtube')),
  domain TEXT NOT NULL DEFAULT '',
  favicon_url TEXT NOT NULL DEFAULT '',
  preview_image_url TEXT NOT NULL DEFAULT '',
  category_id UUID REFERENCES public.sava_categories(id) ON DELETE SET NULL,
  tag_ids UUID[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- User Preferences / Settings
CREATE TABLE IF NOT EXISTS public.sava_user_settings (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  auto_fetch_metadata BOOLEAN NOT NULL DEFAULT true,
  confirm_before_delete BOOLEAN NOT NULL DEFAULT true,
  card_density TEXT NOT NULL DEFAULT 'comfortable' CHECK (card_density IN ('comfortable', 'compact')),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- ============================================================================
-- 4. Indexes
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_sava_categories_user_id ON public.sava_categories (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_sava_tags_user_id ON public.sava_tags (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_sava_links_user_id ON public.sava_links (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_sava_links_category_id ON public.sava_links (category_id);
CREATE INDEX IF NOT EXISTS idx_sava_links_type ON public.sava_links (user_id, type);
CREATE INDEX IF NOT EXISTS idx_sava_links_tag_ids ON public.sava_links USING GIN (tag_ids);

-- ============================================================================
-- 5. Triggers (updated_at + automatic user provisioning on Auth signup)
-- ============================================================================

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_sava_categories_updated_at ON public.sava_categories;
CREATE TRIGGER trg_sava_categories_updated_at
  BEFORE UPDATE ON public.sava_categories
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_sava_tags_updated_at ON public.sava_tags;
CREATE TRIGGER trg_sava_tags_updated_at
  BEFORE UPDATE ON public.sava_tags
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_sava_links_updated_at ON public.sava_links;
CREATE TRIGGER trg_sava_links_updated_at
  BEFORE UPDATE ON public.sava_links
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_sava_user_settings_updated_at ON public.sava_user_settings;
CREATE TRIGGER trg_sava_user_settings_updated_at
  BEFORE UPDATE ON public.sava_user_settings
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Automatically create profile & default settings row when a user signs up via Supabase Auth
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, avatar_url)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', ''),
    COALESCE(NEW.raw_user_meta_data ->> 'avatar_url', '')
  )
  ON CONFLICT (id) DO UPDATE
  SET email = EXCLUDED.email,
      full_name = CASE WHEN EXCLUDED.full_name <> '' THEN EXCLUDED.full_name ELSE public.profiles.full_name END;

  INSERT INTO public.sava_user_settings (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- ============================================================================
-- 6. Row Level Security (RLS)
-- ============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sava_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sava_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sava_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sava_user_settings ENABLE ROW LEVEL SECURITY;

-- Profiles RLS
DROP POLICY IF EXISTS "profiles_select_own" ON public.profiles;
CREATE POLICY "profiles_select_own"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_insert_own" ON public.profiles;
CREATE POLICY "profiles_insert_own"
  ON public.profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Categories RLS
DROP POLICY IF EXISTS "sava_categories_select_own" ON public.sava_categories;
CREATE POLICY "sava_categories_select_own"
  ON public.sava_categories FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "sava_categories_insert_own" ON public.sava_categories;
CREATE POLICY "sava_categories_insert_own"
  ON public.sava_categories FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "sava_categories_update_own" ON public.sava_categories;
CREATE POLICY "sava_categories_update_own"
  ON public.sava_categories FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "sava_categories_delete_own" ON public.sava_categories;
CREATE POLICY "sava_categories_delete_own"
  ON public.sava_categories FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Tags RLS
DROP POLICY IF EXISTS "sava_tags_select_own" ON public.sava_tags;
CREATE POLICY "sava_tags_select_own"
  ON public.sava_tags FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "sava_tags_insert_own" ON public.sava_tags;
CREATE POLICY "sava_tags_insert_own"
  ON public.sava_tags FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "sava_tags_update_own" ON public.sava_tags;
CREATE POLICY "sava_tags_update_own"
  ON public.sava_tags FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "sava_tags_delete_own" ON public.sava_tags;
CREATE POLICY "sava_tags_delete_own"
  ON public.sava_tags FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Links RLS (also verifies owned category if category_id is set)
DROP POLICY IF EXISTS "sava_links_select_own" ON public.sava_links;
CREATE POLICY "sava_links_select_own"
  ON public.sava_links FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "sava_links_insert_own" ON public.sava_links;
CREATE POLICY "sava_links_insert_own"
  ON public.sava_links FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND (
      category_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.sava_categories c
        WHERE c.id = category_id AND c.user_id = auth.uid()
      )
    )
  );

DROP POLICY IF EXISTS "sava_links_update_own" ON public.sava_links;
CREATE POLICY "sava_links_update_own"
  ON public.sava_links FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (
    auth.uid() = user_id
    AND (
      category_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.sava_categories c
        WHERE c.id = category_id AND c.user_id = auth.uid()
      )
    )
  );

DROP POLICY IF EXISTS "sava_links_delete_own" ON public.sava_links;
CREATE POLICY "sava_links_delete_own"
  ON public.sava_links FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- User Settings RLS
DROP POLICY IF EXISTS "sava_user_settings_select_own" ON public.sava_user_settings;
CREATE POLICY "sava_user_settings_select_own"
  ON public.sava_user_settings FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "sava_user_settings_insert_own" ON public.sava_user_settings;
CREATE POLICY "sava_user_settings_insert_own"
  ON public.sava_user_settings FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "sava_user_settings_update_own" ON public.sava_user_settings;
CREATE POLICY "sava_user_settings_update_own"
  ON public.sava_user_settings FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ============================================================================
-- 7. Grants
-- ============================================================================

GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.sava_categories TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.sava_tags TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.sava_links TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.sava_user_settings TO authenticated;
