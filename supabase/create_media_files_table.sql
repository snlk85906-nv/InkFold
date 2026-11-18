-- ============================================================================
-- NETRAVA / CERVICAL PRO — MEDIA FILES TABLE SCHEMA
-- Provides industry-grade metadata storage, search indexes, and RLS policies
-- for all media uploaded via Admin Media Files Library.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- 1. Create Media Files Table
CREATE TABLE IF NOT EXISTS public.media_files (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    file_name TEXT NOT NULL,
    url TEXT NOT NULL UNIQUE,
    storage_path TEXT,
    storage_bucket TEXT DEFAULT 'media',
    file_type TEXT NOT NULL DEFAULT 'image' CHECK (file_type IN ('image', 'video', 'document', 'audio', 'other')),
    mime_type TEXT NOT NULL DEFAULT 'image/jpeg',
    file_size BIGINT DEFAULT 0,
    width INTEGER,
    height INTEGER,
    duration INTEGER,
    folder TEXT NOT NULL DEFAULT 'general',
    alt_text TEXT,
    caption TEXT,
    tags TEXT[] DEFAULT '{}',
    source TEXT DEFAULT 'upload' CHECK (source IN ('upload', 'storage', 'catalog', 'url')),
    product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- 2. Indexes for High Performance Queries
CREATE INDEX IF NOT EXISTS idx_media_files_folder ON public.media_files(folder);
CREATE INDEX IF NOT EXISTS idx_media_files_file_type ON public.media_files(file_type);
CREATE INDEX IF NOT EXISTS idx_media_files_created_at ON public.media_files(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_media_files_name ON public.media_files(name);
CREATE INDEX IF NOT EXISTS idx_media_files_tags ON public.media_files USING gin (tags);

-- Optional fuzzy trigram search index (guarded so it succeeds on all PostgreSQL/Supabase instances)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_opclass WHERE opcname = 'gin_trgm_ops') THEN
    CREATE INDEX IF NOT EXISTS idx_media_files_name_trgm ON public.media_files USING gin (name gin_trgm_ops);
  END IF;
EXCEPTION
  WHEN OTHERS THEN
    NULL;
END $$;

-- 3. Row Level Security Policies
ALTER TABLE public.media_files ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if re-running script to avoid duplicate policy error
DROP POLICY IF EXISTS "Allow public read access to media_files" ON public.media_files;
DROP POLICY IF EXISTS "Allow staff CRUD on media_files" ON public.media_files;

-- Allow public read access (for storefront rendering of images, videos, banners)
CREATE POLICY "Allow public read access to media_files"
    ON public.media_files FOR SELECT
    USING (true);

-- Allow authenticated admins and managers full CRUD
CREATE POLICY "Allow staff CRUD on media_files"
    ON public.media_files FOR ALL
    TO authenticated
    USING (
      EXISTS (
        SELECT 1 FROM public.profiles
        WHERE profiles.id = auth.uid()
        AND profiles.role IN ('admin', 'manager', 'super_admin')
      )
    )
    WITH CHECK (
      EXISTS (
        SELECT 1 FROM public.profiles
        WHERE profiles.id = auth.uid()
        AND profiles.role IN ('admin', 'manager', 'super_admin')
      )
    );
