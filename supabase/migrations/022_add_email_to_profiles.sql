-- 022_add_email_to_profiles.sql
-- Add email column to profiles table, update trigger, and backfill emails from auth.users & orders

-- 1. Add email column to profiles if it doesn't already exist
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS email TEXT;
CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles(email);

-- 2. Backfill profiles.email from auth.users
UPDATE public.profiles p
SET email = u.email
FROM auth.users u
WHERE p.id = u.id
  AND (p.email IS NULL OR p.email = '');

-- 3. Backfill profiles.email from orders for accounts where auth.users might be inaccessible
UPDATE public.profiles p
SET email = o.email
FROM (
  SELECT DISTINCT ON (user_id) user_id, email
  FROM public.orders
  WHERE user_id IS NOT NULL AND email IS NOT NULL AND email != ''
  ORDER BY user_id, created_at DESC
) o
WHERE p.id = o.user_id
  AND (p.email IS NULL OR p.email = '');

-- 4. Update the handle_new_user() trigger function to automatically set email and phone on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, phone, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', ''),
    COALESCE(NEW.raw_user_meta_data->>'phone', ''),
    'customer'
  )
  ON CONFLICT (id) DO UPDATE
  SET
    email = COALESCE(EXCLUDED.email, profiles.email),
    full_name = CASE 
      WHEN EXCLUDED.full_name IS NOT NULL AND EXCLUDED.full_name != '' THEN EXCLUDED.full_name 
      ELSE profiles.full_name 
    END,
    phone = CASE 
      WHEN EXCLUDED.phone IS NOT NULL AND EXCLUDED.phone != '' THEN EXCLUDED.phone 
      ELSE profiles.phone 
    END,
    updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
