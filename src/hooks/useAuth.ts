import { useContext } from "react";
import { AuthContext } from "@/context/AuthContext";
import type { AuthContextType, AuthState, AuthStep } from "@/types/user";

export type { AuthContextType, AuthState, AuthStep };

/**
 * Custom hook to consume the complete Mobile OTP + Google OAuth authentication context.
 *
 * @throws Error if used outside of an `<AuthProvider>`
 */
export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);

  if (context === undefined) {
    throw new Error("useAuth must be used within an <AuthProvider>");
  }

  return context;
}

export default useAuth;
