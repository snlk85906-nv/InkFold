import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";
import { isUUID } from "@/lib/utils";
import type { Address } from "@/types/database";

export type AddressInput = Omit<Address, "id" | "user_id" | "created_at">;

/**
 * Hook to fetch all saved addresses for the authenticated user.
 */
export function useUserAddresses() {
  const { user, isAuthenticated, isAuthInitializing } = useAuth();

  return useQuery({
    queryKey: ["user-addresses", user?.id],
    enabled: !isAuthInitializing && isAuthenticated && Boolean(user?.id) && isUUID(user?.id),
    queryFn: async (): Promise<Address[]> => {
      if (!user?.id || !isUUID(user.id)) return [];


      const { data, error } = await supabase
        .from("addresses")
        .select("*")
        .eq("user_id", user.id)
        .order("is_default", { ascending: false })
        .order("created_at", { ascending: false });

      if (error) {
        console.warn("[useUserAddresses] Error fetching addresses:", error.message);
        throw error;
      }

      return (data as unknown as Address[]) || [];
    },
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
}

/**
 * Hook to add a new address.
 */
export function useAddAddress() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (newAddress: AddressInput) => {
      if (!user?.id) throw new Error("User not authenticated");

      // If marked as default, unset other defaults first
      if (newAddress.is_default) {
        await (supabase
          .from("addresses") as any)
          .update({ is_default: false })
          .eq("user_id", user.id);
      }

      const { data, error } = await (supabase
        .from("addresses") as any)
        .insert({
          ...newAddress,
          user_id: user.id,
        })
        .select()
        .single();

      if (error) throw error;
      return data as Address;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["user-addresses", user?.id] });
    },
  });
}

/**
 * Hook to update an existing address.
 */
export function useUpdateAddress() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({
      id,
      ...updates
    }: Partial<AddressInput> & { id: string }) => {
      if (!user?.id) throw new Error("User not authenticated");

      // If setting as default, unset others first
      if (updates.is_default) {
        await (supabase
          .from("addresses") as any)
          .update({ is_default: false })
          .eq("user_id", user.id)
          .neq("id", id);
      }

      const { data, error } = await (supabase
        .from("addresses") as any)
        .update(updates)
        .eq("id", id)
        .eq("user_id", user.id)
        .select()
        .single();

      if (error) throw error;
      return data as Address;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["user-addresses", user?.id] });
    },
  });
}

/**
 * Hook to delete an address.
 */
export function useDeleteAddress() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (addressId: string) => {
      if (!user?.id) throw new Error("User not authenticated");

      const { error } = await (supabase
        .from("addresses") as any)
        .delete()
        .eq("id", addressId)
        .eq("user_id", user.id);

      if (error) throw error;
      return { success: true };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["user-addresses", user?.id] });
    },
  });
}

/**
 * Hook to set an address as default.
 */
export function useSetDefaultAddress() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (addressId: string) => {
      if (!user?.id) throw new Error("User not authenticated");

      // Unset all first
      await (supabase
        .from("addresses") as any)
        .update({ is_default: false })
        .eq("user_id", user.id);

      // Set target as default
      const { data, error } = await (supabase
        .from("addresses") as any)
        .update({ is_default: true })
        .eq("id", addressId)
        .eq("user_id", user.id)
        .select()
        .single();

      if (error) throw error;
      return data as Address;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["user-addresses", user?.id] });
    },
  });
}
