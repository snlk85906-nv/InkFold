import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";
import type { GridColumn } from "@/pages/admin/AdminGstRegister";
import type { CustomFormulaColumn } from "@/lib/gst/gstFormula";

export type FilterOperator = "=" | "≠" | "contains" | ">" | "<" | "between" | "in" | "is_empty";

export interface FilterCondition {
  id: string;
  column: string;
  operator: FilterOperator;
  value: string;
  value2?: string; // used for "between" operator
}

export interface GstViewFilters {
  conditions: FilterCondition[];
  search?: string;
  statusFilter?: string;
  supplyTypeFilter?: string;
  dateRangePreset?: "all" | "today" | "7days" | "30days" | "this_fy" | "custom";
  customStart?: string;
  customEnd?: string;
}

export interface GstReportView {
  id: string;
  name: string;
  owner_id: string | null;
  is_store_default: boolean;
  columns: GridColumn[];
  filters: GstViewFilters | null;
  sorts: { field: string; direction: "asc" | "desc" } | null;
  custom_columns: CustomFormulaColumn[] | null;
  created_at: string;
}

const LOCAL_STORAGE_DEFAULT_VIEW_KEY = "cervicalpro_gst_default_view_id";

export function getPersonalDefaultViewId(): string | null {
  try {
    return localStorage.getItem(LOCAL_STORAGE_DEFAULT_VIEW_KEY);
  } catch {
    return null;
  }
}

export function setPersonalDefaultViewId(viewId: string | null): void {
  try {
    if (viewId) {
      localStorage.setItem(LOCAL_STORAGE_DEFAULT_VIEW_KEY, viewId);
    } else {
      localStorage.removeItem(LOCAL_STORAGE_DEFAULT_VIEW_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

/**
 * Fetch all accessible GST Report Views from Supabase
 */
export function useGstViews() {
  return useQuery({
    queryKey: ["gst_report_views"],
    queryFn: async (): Promise<GstReportView[]> => {
      const { data, error } = await supabase
        .from("gst_report_views")
        .select("*")
        .order("created_at", { ascending: true });

      if (error) {
        throw new Error(error.message);
      }

      return (data || []).map((row: any) => ({
        id: row.id,
        name: row.name,
        owner_id: row.owner_id,
        is_store_default: !!row.is_store_default,
        columns: Array.isArray(row.columns) ? row.columns : [],
        filters: row.filters || null,
        sorts: row.sorts || null,
        custom_columns: Array.isArray(row.custom_columns) ? row.custom_columns : [],
        created_at: row.created_at,
      }));
    },
    staleTime: 5 * 60 * 1000,
  });
}

/**
 * Create a new saved view
 */
export function useCreateGstView() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (newView: {
      name: string;
      owner_id?: string | null;
      is_store_default?: boolean;
      columns: GridColumn[];
      filters?: GstViewFilters | null;
      sorts?: { field: string; direction: "asc" | "desc" } | null;
      custom_columns?: CustomFormulaColumn[] | null;
    }): Promise<GstReportView> => {
      const { data, error } = await (supabase
        .from("gst_report_views") as any)
        .insert({
          name: newView.name,
          owner_id: newView.owner_id || null,
          is_store_default: !!newView.is_store_default,
          columns: newView.columns,
          filters: newView.filters || null,
          sorts: newView.sorts || null,
          custom_columns: newView.custom_columns || [],
        })
        .select()
        .single();

      if (error) throw new Error(error.message);
      return data as GstReportView;
    },
    onSuccess: (data: GstReportView) => {
      queryClient.invalidateQueries({ queryKey: ["gst_report_views"] });
      toast.success(`View "${data?.name || "View"}" saved successfully`);
    },
    onError: (err: any) => {
      toast.error(`Failed to save view: ${err.message}`);
    },
  });
}

/**
 * Update an existing saved view
 */
export function useUpdateGstView() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (view: {
      id: string;
      name?: string;
      is_store_default?: boolean;
      columns?: GridColumn[];
      filters?: GstViewFilters | null;
      sorts?: { field: string; direction: "asc" | "desc" } | null;
      custom_columns?: CustomFormulaColumn[] | null;
    }): Promise<GstReportView> => {
      const payload: Record<string, any> = {};
      if (view.name !== undefined) payload.name = view.name;
      if (view.is_store_default !== undefined) payload.is_store_default = view.is_store_default;
      if (view.columns !== undefined) payload.columns = view.columns;
      if (view.filters !== undefined) payload.filters = view.filters;
      if (view.sorts !== undefined) payload.sorts = view.sorts;
      if (view.custom_columns !== undefined) payload.custom_columns = view.custom_columns;

      const { data, error } = await (supabase
        .from("gst_report_views") as any)
        .update(payload)
        .eq("id", view.id)
        .select()
        .single();

      if (error) throw new Error(error.message);
      return data as GstReportView;
    },
    onSuccess: (data: GstReportView) => {
      queryClient.invalidateQueries({ queryKey: ["gst_report_views"] });
      toast.success(`View "${data?.name || "View"}" updated`);
    },
    onError: (err: any) => {
      toast.error(`Failed to update view: ${err.message}`);
    },
  });
}

/**
 * Delete a saved view
 */
export function useDeleteGstView() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (viewId: string) => {
      const { error } = await supabase.from("gst_report_views").delete().eq("id", viewId);
      if (error) throw new Error(error.message);
      return viewId;
    },
    onSuccess: (deletedId) => {
      queryClient.invalidateQueries({ queryKey: ["gst_report_views"] });
      if (getPersonalDefaultViewId() === deletedId) {
        setPersonalDefaultViewId(null);
      }
      toast.success("Saved view deleted");
    },
    onError: (err: any) => {
      toast.error(`Failed to delete view: ${err.message}`);
    },
  });
}
