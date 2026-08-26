import type { Profile, Address, UserRole } from "./database";
import type { User, Session } from "@supabase/supabase-js";

export type { UserRole };

/**
 * Extended user profile with aggregated customer account info.
 */
export interface UserProfile extends Profile {
  email: string;
  defaultShippingAddress?: Address | null;
  addresses?: Address[];
  totalOrders?: number;
  totalSpent?: number;
}

/**
 * Global authentication state structure managed by AuthContext.
 */
export interface AuthState {
  user: User | null;
  profile: Profile | null;
  session: Session | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isManager: boolean;
}

/**
 * Authentication context methods and properties.
 */
export interface AuthContextType extends AuthState {
  signInWithEmail: (email: string, password: string) => Promise<{ error: Error | null }>;
  signUpWithEmail: (
    email: string,
    password: string,
    fullName: string,
    phone?: string
  ) => Promise<{ error: Error | null; user: User | null }>;
  signOut: () => Promise<{ error: Error | null }>;
  sendPasswordResetEmail: (email: string) => Promise<{ error: Error | null }>;
  updatePassword: (newPassword: string) => Promise<{ error: Error | null }>;
  updateProfile: (updates: Partial<Omit<Profile, "id">>) => Promise<{ error: Error | null }>;
  refreshProfile: () => Promise<void>;
}

/**
 * Input schemas for authentication and profile management forms.
 */
export interface LoginFormData {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface RegisterFormData {
  fullName: string;
  email: string;
  phone?: string;
  password: string;
  confirmPassword: string;
  acceptTerms: boolean;
}

export interface ForgotPasswordFormData {
  email: string;
}

export interface ResetPasswordFormData {
  password: string;
  confirmPassword: string;
}

export interface UpdateProfileFormData {
  fullName: string;
  phone?: string;
  avatarUrl?: string;
}
