-- 020_sync_google_profile_avatar.sql
-- Ensure profile avatar_url and google_avatar_url are synced from auth.users raw_user_meta_data for Google OAuth users

CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  v_avatar TEXT;
  v_google_email TEXT;
BEGIN
  -- Extract avatar URL from user metadata (Google OAuth provides avatar_url or picture)
  v_avatar := COALESCE(
    NEW.raw_user_meta_data->>'avatar_url',
    NEW.raw_user_meta_data->>'picture',
    NULL
  );

  IF NEW.raw_app_meta_data->>'provider' = 'google' THEN
    v_google_email := NEW.email;
  END IF;

  INSERT INTO profiles (
    id,
    email,
    full_name,
    avatar_url,
    google_avatar_url,
    google_email,
    auth_provider,
    role
  )
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', 'Customer'),
    v_avatar,
    v_avatar,
    v_google_email,
    CASE WHEN NEW.raw_app_meta_data->>'provider' = 'google' THEN 'google' ELSE 'phone' END,
    'customer'
  )
  ON CONFLICT (id) DO UPDATE SET
    email = COALESCE(profiles.email, EXCLUDED.email),
    full_name = COALESCE(profiles.full_name, EXCLUDED.full_name),
    avatar_url = COALESCE(profiles.avatar_url, EXCLUDED.avatar_url),
    google_avatar_url = COALESCE(profiles.google_avatar_url, EXCLUDED.google_avatar_url),
    google_email = COALESCE(profiles.google_email, EXCLUDED.google_email),
    updated_at = NOW();

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

