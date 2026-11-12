import type { User } from "@supabase/supabase-js";
import type { Profile } from "@/types/database";

/**
 * Extracts the user's avatar URL from profile, Google OAuth metadata, or Supabase identities.
 * Supports:
 * - profile.avatar_url
 * - profile.google_avatar_url
 * - user.user_metadata.avatar_url (Supabase Google provider standard)
 * - user.user_metadata.picture (Google OAuth alias)
 * - user.identities[].identity_data.avatar_url / picture
 */
export function getUserAvatarUrl(
  user?: User | null,
  profile?: Partial<Profile> | null
): string | null {
  // 1. Explicit profile.avatar_url
  if (profile?.avatar_url && typeof profile.avatar_url === "string" && profile.avatar_url.trim() !== "") {
    return profile.avatar_url.trim();
  }

  // 2. Profile google_avatar_url
  if (profile?.google_avatar_url && typeof profile.google_avatar_url === "string" && profile.google_avatar_url.trim() !== "") {
    return profile.google_avatar_url.trim();
  }

  // 3. User metadata avatar_url (Supabase Google provider standard)
  const meta = user?.user_metadata;
  if (meta?.avatar_url && typeof meta.avatar_url === "string" && meta.avatar_url.trim() !== "") {
    return meta.avatar_url.trim();
  }

  // 4. User metadata picture (Google OAuth alias)
  if (meta?.picture && typeof meta.picture === "string" && meta.picture.trim() !== "") {
    return meta.picture.trim();
  }

  // 5. User identities identity_data
  if (Array.isArray(user?.identities)) {
    for (const identity of user.identities) {
      const idData = identity?.identity_data;
      if (idData?.avatar_url && typeof idData.avatar_url === "string" && idData.avatar_url.trim() !== "") {
        return idData.avatar_url.trim();
      }
      if (idData?.picture && typeof idData.picture === "string" && idData.picture.trim() !== "") {
        return idData.picture.trim();
      }
    }
  }

  return null;
}

/**
 * Derives a clean display name for the user.
 */
export function getUserDisplayName(
  user?: User | null,
  profile?: Partial<Profile> | null,
  defaultName: string = "User"
): string {
  const meta = user?.user_metadata;
  return (
    profile?.full_name?.trim() ||
    meta?.full_name?.trim() ||
    meta?.name?.trim() ||
    (user?.email ? user.email.split("@")[0] : "") ||
    defaultName
  );
}

/**
 * Derives user initials (1-2 uppercase letters) for avatar fallbacks.
 */
export function getUserInitials(name: string): string {
  if (!name || !name.trim()) return "U";
  return name
    .trim()
    .split(/\s+/)
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

