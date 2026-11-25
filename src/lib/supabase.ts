import { createClient, SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

const getEffectiveAnonKey = (): string => {
  if (typeof window !== "undefined") {
    const override = localStorage.getItem("netrava_supabase_anon_key");
    if (override) {
      if (override.trim().startsWith("eyJ")) {
        return override.trim();
      }
      // Purge invalid/stale key
      localStorage.removeItem("netrava_supabase_anon_key");
    }
  }
  return import.meta.env.VITE_SUPABASE_ANON_KEY || "";
};

export const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || "";
export const supabaseAnonKey = getEffectiveAnonKey();

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn(
    "[Supabase] Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY in environment variables. " +
    "Please check your .env.local file. Database requests may fail until keys are configured."
  );
} else if (!supabaseAnonKey.startsWith("eyJ")) {
  console.error(
    "🚨 [Supabase PostgREST Alert] VITE_SUPABASE_ANON_KEY does not start with 'eyJ...'.\n" +
    "It appears to be a CLI secret or token instead of the public 'anon' JWT key from Supabase Dashboard -> Project Settings -> API.\n" +
    "PostgREST database queries will fail with 401 Unauthorized until the valid anon JWT is supplied."
  );
}

/**
 * Global typed Supabase Client instance for Cervical Pro.
 */
export const supabase: SupabaseClient<Database> = createClient<Database>(
  supabaseUrl || "https://placeholder-project.supabase.co",
  supabaseAnonKey || "placeholder-anon-key",
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      storageKey: "cervicalpro_auth_token",
    },
  }
);

/**
 * Type helper for obtaining Supabase typed tables.
 */
export type Tables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Row"];

export type TablesInsert<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Insert"];

export type TablesUpdate<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Update"];

export type Enums<T extends keyof Database["public"]["Enums"]> =
  Database["public"]["Enums"][T];
