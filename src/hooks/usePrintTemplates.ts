import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { queryKeys } from "@/config/queryKeys";
import { toast } from "sonner";
import type {
  PrintTemplate,
  PrintTemplateCategory,
  CreatePrintTemplateInput,
  UpdatePrintTemplateInput,
} from "@/types/printTemplate";

/**
 * Fetch custom HTML/CSS print templates from Supabase.
 * Gracefully returns an empty list if the migration hasn't been applied yet.
 */
export function usePrintTemplates(
  type?: PrintTemplateCategory,
  activeOnly: boolean = false
) {
  return useQuery<PrintTemplate[], Error>({
    queryKey: queryKeys.printTemplates.list(type, activeOnly),
    queryFn: async () => {
      let query = supabase
        .from("print_templates")
        .select("*")
        .order("is_default", { ascending: false })
        .order("created_at", { ascending: false });

      if (type) {
        query = query.eq("type", type);
      }
      if (activeOnly) {
        query = query.eq("is_active", true);
      }

      const { data, error } = await query;

      if (error) {
        // Gracefully degrade if table doesn't exist yet (42P01 / PGRST205)
        if (
          error.code === "42P01" ||
          error.code === "PGRST205" ||
          error.message?.includes("print_templates")
        ) {
          return [];
        }
        throw error;
      }

      return (data as PrintTemplate[]) || [];
    },
    staleTime: 2 * 60 * 1000,
    refetchOnWindowFocus: false,
  });
}

/**
 * Fetch a single print template by ID for the dedicated editor page.
 */
export function usePrintTemplate(id?: string) {
  return useQuery<PrintTemplate | null, Error>({
    queryKey: [...queryKeys.printTemplates.all, "detail", id] as const,
    enabled: Boolean(id),
    queryFn: async () => {
      if (!id) return null;
      const { data, error } = await supabase
        .from("print_templates")
        .select("*")
        .eq("id", id)
        .maybeSingle();

      if (error) throw error;
      return (data as PrintTemplate) || null;
    },
    staleTime: 60 * 1000,
  });
}

export function useCreatePrintTemplate() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: CreatePrintTemplateInput) => {
      const { data, error } = await supabase
        .from("print_templates")
        .insert({
          name: input.name.trim(),
          description: input.description?.trim() || "",
          type: input.type,
          html_content: input.html_content,
          css_content: input.css_content || "",
          default_page_size: input.default_page_size,
          is_default: input.is_default ?? false,
          is_active: input.is_active ?? true,
        })
        .select("*")
        .single();

      if (error) throw error;
      return data as PrintTemplate;
    },
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.printTemplates.all });
      toast.success(`Template "${created.name}" saved!`);
    },
    onError: (err: Error) => {
      toast.error(err.message || "Failed to create print template");
    },
  });
}

export function useUpdatePrintTemplate() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...updates }: UpdatePrintTemplateInput) => {
      const { data, error } = await supabase
        .from("print_templates")
        .update(updates)
        .eq("id", id)
        .select("*")
        .single();

      if (error) throw error;
      return data as PrintTemplate;
    },
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.printTemplates.all });
      toast.success(`Template "${updated.name}" updated!`);
    },
    onError: (err: Error) => {
      toast.error(err.message || "Failed to update print template");
    },
  });
}

export function useDeletePrintTemplate() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("print_templates")
        .delete()
        .eq("id", id);

      if (error) throw error;
      return id;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.printTemplates.all });
      toast.success("Template deleted");
    },
    onError: (err: Error) => {
      toast.error(err.message || "Failed to delete print template");
    },
  });
}
