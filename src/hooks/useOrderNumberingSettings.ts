import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import {
  DEFAULT_ORDER_NUMBER_SETTINGS,
  getScopeKeyForCadence,
} from "@/lib/orderNumbering";
import type {
  OrderNumberSettings,
  OrderNumberCounter,
  OrderNumberAuditEntry,
  OrderChannelKey,
} from "@/types/orderNumbering";

export const ORDER_NUMBER_SETTINGS_KEY = ["order-numbering", "settings"] as const;
export const ORDER_NUMBER_COUNTERS_KEY = ["order-numbering", "counters"] as const;
export const ORDER_NUMBER_AUDIT_KEY = ["order-numbering", "audit"] as const;

export function useOrderNumberSettings() {
  return useQuery<OrderNumberSettings, Error>({
    queryKey: ORDER_NUMBER_SETTINGS_KEY,
    queryFn: async (): Promise<OrderNumberSettings> => {
      try {
        const { data, error } = await (supabase as any)
          .from("order_number_settings")
          .select("*")
          .limit(1)
          .maybeSingle();

        if (error || !data) {
          return DEFAULT_ORDER_NUMBER_SETTINGS;
        }

        return {
          ...DEFAULT_ORDER_NUMBER_SETTINGS,
          ...data,
          channel_overrides: {
            ...DEFAULT_ORDER_NUMBER_SETTINGS.channel_overrides,
            ...(data.channel_overrides || {}),
          },
        };
      } catch {
        return DEFAULT_ORDER_NUMBER_SETTINGS;
      }
    },
    staleTime: 2 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    placeholderData: DEFAULT_ORDER_NUMBER_SETTINGS,
  });
}

export function useOrderNumberCounters() {
  return useQuery<OrderNumberCounter[], Error>({
    queryKey: ORDER_NUMBER_COUNTERS_KEY,
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("order_number_counters")
        .select("*")
        .order("updated_at", { ascending: false });

      if (error) return [];
      return (data || []) as OrderNumberCounter[];
    },
    staleTime: 30 * 1000,
  });
}

export function useOrderNumberAuditLog(limit = 20) {
  return useQuery<OrderNumberAuditEntry[], Error>({
    queryKey: [...ORDER_NUMBER_AUDIT_KEY, limit],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("order_number_audit_log")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(limit);

      if (error) return [];
      return (data || []) as OrderNumberAuditEntry[];
    },
    staleTime: 30 * 1000,
  });
}

export function useUpdateOrderNumberSettings() {
  const queryClient = useQueryClient();

  return useMutation<OrderNumberSettings, Error, Partial<OrderNumberSettings>>({
    mutationFn: async (updates) => {
      const current =
        queryClient.getQueryData<OrderNumberSettings>(ORDER_NUMBER_SETTINGS_KEY) ||
        DEFAULT_ORDER_NUMBER_SETTINGS;

      const targetId = current.id || DEFAULT_ORDER_NUMBER_SETTINGS.id;
      const { id: _ignoreCurrentId, ...currentRest } = current;
      const { id: _ignoreId, ...restUpdates } = updates as any;

      const payload = {
        ...currentRest,
        ...restUpdates,
        id: targetId,
        updated_at: new Date().toISOString(),
      };

      const { data, error } = await (supabase as any)
        .from("order_number_settings")
        .upsert(payload, { onConflict: "id" })
        .select()
        .single();

      if (error) {
        throw new Error(error.message || "Failed to save order numbering settings.");
      }

      // Non-blocking audit log entry
      try {
        const { data: userData } = await supabase.auth.getUser();
        await (supabase as any).from("order_number_audit_log").insert({
          action: "settings_updated",
          actor_id: userData?.user?.id || null,
          actor_email: userData?.user?.email || null,
          before_config: current,
          after_config: data,
          reason: "Admin updated Order ID configuration",
        });
      } catch {
        // Non-blocking
      }

      return data as OrderNumberSettings;
    },
    onSuccess: (saved) => {
      queryClient.setQueryData(ORDER_NUMBER_SETTINGS_KEY, saved);
      queryClient.invalidateQueries({ queryKey: ORDER_NUMBER_COUNTERS_KEY });
      queryClient.invalidateQueries({ queryKey: ORDER_NUMBER_AUDIT_KEY });
    },
  });
}

export function useResetOrderNumberCounter() {
  const queryClient = useQueryClient();

  return useMutation<
    { success: boolean; scope_key: string; next_number: number },
    Error,
    { scopeKey: string; nextNumber: number; reason?: string }
  >({
    mutationFn: async ({ scopeKey, nextNumber, reason }) => {
      const { data, error } = await (supabase.rpc as any)(
        "reset_order_number_counter",
        {
          p_scope_key: scopeKey,
          p_next_number: nextNumber,
          p_reason: reason || null,
        }
      );

      if (error) {
        throw new Error(error.message || "Failed to update sequence counter.");
      }
      if (!data?.success) {
        throw new Error(data?.error || "Counter update rejected.");
      }

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ORDER_NUMBER_COUNTERS_KEY });
      queryClient.invalidateQueries({ queryKey: ORDER_NUMBER_AUDIT_KEY });
    },
  });
}

export function useNextOrderNumberEstimate(
  settings: OrderNumberSettings,
  counters: OrderNumberCounter[],
  channel: OrderChannelKey = "checkout"
): number {
  const chCfg = settings.channel_overrides?.[channel];
  const scopeKey = getScopeKeyForCadence(
    settings.reset_cadence,
    channel,
    Boolean(chCfg?.enabled && chCfg?.separate_sequence)
  );
  const matching = counters.find((c) => c.scope_key === scopeKey);
  if (matching) {
    return Number(matching.last_value) + (settings.increment_step || 1);
  }
  return settings.start_number || 1;
}
