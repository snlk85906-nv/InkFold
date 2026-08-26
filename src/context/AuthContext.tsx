import React, { createContext, useEffect, useState, useCallback, useMemo } from "react";
import type { User, Session, Provider } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import type { Profile } from "@/types/database";

export interface AuthContextType {
  user: User | null;
  profile: Profile | null;
  session: Session | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isManager: boolean;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signUp: (
    email: string,
    password: string,
    fullName: string,
    phone?: string
  ) => Promise<{ error: Error | null; user: User | null }>;
  signOut: () => Promise<{ error: Error | null }>;
  signInWithOAuth: (provider: Provider) => Promise<{ error: Error | null }>;
  resetPassword: (email: string) => Promise<{ error: Error | null }>;
  updatePassword: (newPassword: string) => Promise<{ error: Error | null }>;
  updateProfile: (data: Partial<Omit<Profile, "id">>) => Promise<{ error: Error | null }>;
  refreshProfile: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Helper to fetch user's profile from the database
  const fetchProfile = useCallback(async (userId: string): Promise<Profile | null> => {
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .maybeSingle();

      if (error) {
        console.warn("[AuthContext] Error fetching profile:", error.message);
        return null;
      }

      return (data as unknown as Profile) || null;
    } catch (err) {
      console.error("[AuthContext] Unexpected error fetching profile:", err);
      return null;
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!user?.id) {
      setProfile(null);
      return;
    }
    const userProfile = await fetchProfile(user.id);
    if (userProfile) {
      setProfile(userProfile);
    }
  }, [user?.id, fetchProfile]);

  useEffect(() => {
    let isMounted = true;

    // 1. Initial session check
    supabase.auth.getSession().then(async ({ data: { session: initialSession } }) => {
      if (!isMounted) return;

      setSession(initialSession);
      setUser(initialSession?.user ?? null);

      if (initialSession?.user) {
        const userProfile = await fetchProfile(initialSession.user.id);
        if (isMounted) {
          setProfile(userProfile);
        }
      }

      if (isMounted) {
        setIsLoading(false);
      }
    });

    // 2. Realtime auth state listener
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, currentSession) => {
      if (!isMounted) return;

      setSession(currentSession);
      setUser(currentSession?.user ?? null);

      if (currentSession?.user) {
        // Fetch or refetch profile
        const userProfile = await fetchProfile(currentSession.user.id);
        if (isMounted) {
          setProfile(userProfile);
        }
      } else {
        if (isMounted) {
          setProfile(null);
        }
      }

      if (isMounted) {
        setIsLoading(false);
      }
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, [fetchProfile]);

  // Sign In with Email & Password
  const signIn = useCallback(async (email: string, password: string) => {
    try {
      setIsLoading(true);
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        return { error };
      }

      if (data.user) {
        setUser(data.user);
        setSession(data.session);
        const userProfile = await fetchProfile(data.user.id);
        setProfile(userProfile);
      }

      return { error: null };
    } catch (err: unknown) {
      return { error: err as Error };
    } finally {
      setIsLoading(false);
    }
  }, [fetchProfile]);

  // Sign Up with Email, Password & Full Name
  const signUp = useCallback(
    async (email: string, password: string, fullName: string, phone?: string) => {
      try {
        setIsLoading(true);
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: fullName,
              phone: phone || "",
            },
          },
        });

        if (error) {
          return { error, user: null };
        }

        if (data.user) {
          setUser(data.user);
          setSession(data.session);
          const userProfile = await fetchProfile(data.user.id);
          setProfile(userProfile);
        }

        return { error: null, user: data.user };
      } catch (err: unknown) {
        return { error: err as Error, user: null };
      } finally {
        setIsLoading(false);
      }
    },
    [fetchProfile]
  );

  // Sign Out
  const signOut = useCallback(async () => {
    try {
      setIsLoading(true);
      const { error } = await supabase.auth.signOut();
      setUser(null);
      setSession(null);
      setProfile(null);
      return { error: error ? new Error(error.message) : null };
    } catch (err: unknown) {
      return { error: err as Error };
    } finally {
      setIsLoading(false);
    }
  }, []);

  // OAuth Sign In (Google, etc.)
  const signInWithOAuth = useCallback(async (provider: Provider) => {
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: `${window.location.origin}/`,
        },
      });
      return { error: error ? new Error(error.message) : null };
    } catch (err: unknown) {
      return { error: err as Error };
    }
  }, []);

  // Send Password Reset Email
  const resetPassword = useCallback(async (email: string) => {
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      return { error: error ? new Error(error.message) : null };
    } catch (err: unknown) {
      return { error: err as Error };
    }
  }, []);

  // Update Password (logged-in user)
  const updatePassword = useCallback(async (newPassword: string) => {
    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });
      return { error: error ? new Error(error.message) : null };
    } catch (err: unknown) {
      return { error: err as Error };
    }
  }, []);

  // Update User Profile
  const updateProfile = useCallback(
    async (updates: Partial<Omit<Profile, "id">>) => {
      if (!user?.id) {
        return { error: new Error("User is not authenticated") };
      }

      try {
        const { error } = await (supabase
          .from("profiles") as any)
          .update(updates as Record<string, unknown>)
          .eq("id", user.id);

        if (error) {
          return { error: new Error(error.message) };
        }

        // Update local state
        setProfile((prev) => (prev ? { ...prev, ...updates } : null));
        return { error: null };
      } catch (err: unknown) {
        return { error: err as Error };
      }
    },
    [user?.id]
  );

  const isAdmin = useMemo(() => profile?.role === "admin", [profile?.role]);
  const isManager = useMemo(
    () => profile?.role === "manager" || profile?.role === "admin",
    [profile?.role]
  );
  const isAuthenticated = useMemo(() => Boolean(user && session), [user, session]);

  const contextValue: AuthContextType = useMemo(
    () => ({
      user,
      profile,
      session,
      isLoading,
      isAuthenticated,
      isAdmin,
      isManager,
      signIn,
      signUp,
      signOut,
      signInWithOAuth,
      resetPassword,
      updatePassword,
      updateProfile,
      refreshProfile,
    }),
    [
      user,
      profile,
      session,
      isLoading,
      isAuthenticated,
      isAdmin,
      isManager,
      signIn,
      signUp,
      signOut,
      signInWithOAuth,
      resetPassword,
      updatePassword,
      updateProfile,
      refreshProfile,
    ]
  );

  return <AuthContext.Provider value={contextValue}>{children}</AuthContext.Provider>;
}
