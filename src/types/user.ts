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
 * Multi-step authentication state machine steps (PRD Section 19.6.1).
 */
export type AuthStep =
  | "idle"              // No auth action in progress
  | "choosing"          // Auth choice screen (phone vs Google)
  | "entering_phone"    // Phone number input
  | "sending_otp"       // OTP being sent (loading)
  | "verifying_otp"     // OTP input screen
  | "completing_profile" // New user: name/email input
  | "linking_phone"     // Google user: mandatory phone link
  | "linking_otp"       // Google user: OTP verification for phone link
  | "authenticated"     // Fully authenticated
  | "error";            // Error state

/**
 * Global authentication state structure managed by AuthContext (PRD Section 19.6.1).
 */
export interface AuthState {
  step: AuthStep;
  user: User | null;
  profile: Profile | null;
  session: Session | null;
  isLoading: boolean;
  isAuthInitializing: boolean;
  error: string | null;
  phone: string;
  otpAttempts: number;
  maxOtpAttempts: number;       // 3
  resendCooldown: number;       // seconds remaining
  redirectUrl: string | null;   // where to go after auth
  isCheckoutGate: boolean;      // was auth triggered from checkout?
  isAuthenticated: boolean;
  isAdmin: boolean;
  isManager: boolean;
  avatarUrl: string | null;
  displayName: string;
}

export type AuthOtpFlow = "LOGIN" | "SIGNUP";

/**
 * Authentication context methods and properties (PRD Section 19.6.1 & Prompt 5.5).
 */
export interface AuthContextType extends AuthState {
  startPhoneAuth: (
    phone: string,
    flow?: AuthOtpFlow
  ) => Promise<{ success: boolean; error?: string; rateLimited?: boolean; alreadyVerified?: boolean; errorCode?: string }>;
  verifyOtp: (
    code: string,
    flow?: AuthOtpFlow
  ) => Promise<{ success: boolean; error?: string; isNewUser?: boolean }>;
  startGoogleAuth: (options?: { redirectUrl?: string }) => Promise<{ error: Error | null }>;
  linkPhone: (
    phone: string
  ) => Promise<{ success: boolean; error?: string; rateLimited?: boolean; alreadyVerified?: boolean; errorCode?: string }>;
  verifyLinkedPhone: (code: string) => Promise<{ success: boolean; error?: string }>;
  completeProfile: (fullName: string, email?: string) => Promise<{ success: boolean; error?: string }>;
  resendOtp: () => Promise<{ success: boolean; error?: string }>;
  setRedirectUrl: (url: string | null) => void;
  setStep: (step: AuthStep) => void;
  setPhone: (phone: string) => void;
  clearError: () => void;
  setIsCheckoutGate: (isGate: boolean) => void;
  signOut: () => Promise<{ error: Error | null }>;

  // Helper & backward-compatibility methods
  signInWithOAuth: (provider: any) => Promise<{ error: Error | null }>;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signUp: (
    email: string,
    password: string,
    fullName: string,
    phone?: string
  ) => Promise<{ error: Error | null; user: User | null }>;
  resetPassword: (email: string) => Promise<{ error: Error | null }>;
  updatePassword: (newPassword: string) => Promise<{ error: Error | null }>;
  updateProfile: (updates: Partial<Omit<Profile, "id">>) => Promise<{ error: Error | null }>;
  refreshProfile?: () => Promise<void>;
  setAuthSession: (session: Session) => Promise<void>;
}

/**
 * Input schemas for authentication and profile management forms.
 */
export interface LoginFormData {
  email?: string;
  phone?: string;
  password?: string;
  rememberMe?: boolean;
}

export interface RegisterFormData {
  fullName: string;
  email?: string;
  phone: string;
  password?: string;
  confirmPassword?: string;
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
  email?: string;
  avatarUrl?: string;
}
