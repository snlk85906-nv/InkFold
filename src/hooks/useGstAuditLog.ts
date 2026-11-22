import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";

export interface GstAuditLogItem {
  id: string;
  entity: "gst_settings" | "gst_invoices" | "gst_credit_notes" | "gst_exceptions";
  entity_id?: string;
  action: string;
  actor_id?: string;
  actor_name?: string;
  before?: Record<string, any>;
  after?: Record<string, any>;
  created_at: string;
}

export const GST_AUDIT_LOG_QUERY_KEY = ["gst", "audit_log"] as const;

export function useGstAuditLog(limit: number = 25) {
  return useQuery<GstAuditLogItem[]>({
    queryKey: [...GST_AUDIT_LOG_QUERY_KEY, limit],
    queryFn: async (): Promise<GstAuditLogItem[]> => {
      const { data, error } = await supabase
        .from("gst_audit_log")
        .select(`
          id,
          entity,
          entity_id,
          action,
          actor_id,
          before,
          after,
          created_at,
          profiles:actor_id (
            full_name,
            email,
            role
          )
        `)
        .order("created_at", { ascending: false })
        .limit(limit);

      if (error) {
        console.warn("[useGstAuditLog] Error fetching audit logs:", error.message);
        return [];
      }

      return (data || []).map((row: any) => ({
        id: row.id,
        entity: row.entity,
        entity_id: row.entity_id,
        action: row.action,
        actor_id: row.actor_id,
        actor_name: row.profiles?.full_name || row.profiles?.email || "System / Admin",
        before: row.before,
        after: row.after,
        created_at: row.created_at,
      }));
    },
    staleTime: 15 * 1000,
  });
}

export function useRecordGstAudit() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      entity,
      entityId,
      action,
      before,
      after,
    }: {
      entity: GstAuditLogItem["entity"];
      entityId?: string;
      action: string;
      before?: Record<string, any>;
      after?: Record<string, any>;
    }) => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      const { data, error } = await (supabase.from("gst_audit_log") as any).insert({
        entity,
        entity_id: entityId,
        action,
        actor_id: user?.id || null,
        before: before || null,
        after: after || null,
      });

      if (error) {
        console.warn("[useRecordGstAudit] Error inserting audit log:", error.message);
      }
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: GST_AUDIT_LOG_QUERY_KEY });
    },
  });
}
