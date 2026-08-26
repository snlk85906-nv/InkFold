import { useContext } from "react";
import { AuthContext, type AuthContextType } from "@/context/AuthContext";

/**
 * Custom hook to consume the Supabase authentication context.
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
