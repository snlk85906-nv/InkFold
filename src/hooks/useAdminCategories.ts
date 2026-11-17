import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { queryKeys } from "@/config/queryKeys";
import type { Category, Product } from "@/types/database";

export interface AdminCategoryItem extends Category {
  product_count: number;
}

export interface AdminCategoryTreeNode extends AdminCategoryItem {
  children: AdminCategoryTreeNode[];
}

export interface UpsertCategoryPayload {
  id?: string;
  name: string;
  slug: string;
  description?: string | null;
  image_url?: string | null;
  parent_id?: string | null;
  sort_order?: number;
  is_active: boolean;
  meta_title?: string | null;
  meta_description?: string | null;
}

// Fallback mock categories if database table has no entries
const MOCK_CATEGORIES: AdminCategoryItem[] = [
  {
    id: "cat-traction-01",
    name: "Cervical Traction Devices",
    slug: "cervical-traction-devices",
    description: "Doctor-engineered inflatable and mechanical neck decompression equipment.",
    image_url: "https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&w=400&q=80",
    parent_id: null,
    sort_order: 1,
    is_active: true,
    meta_title: "Cervical Traction Devices | Neck Decompression Therapy",
    meta_description: "Shop orthopedic cervical traction devices for at-home neck pain relief and posture correction.",
    created_at: new Date(Date.now() - 30 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
    product_count: 8,
  },
  {
    id: "cat-pillows-02",
    name: "Orthopedic Pillows",
    slug: "orthopedic-pillows",
    description: "Ergonomic memory foam and contoured alignment pillows for cervical spine support.",
    image_url: "https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?auto=format&fit=crop&w=400&q=80",
    parent_id: null,
    sort_order: 2,
    is_active: true,
    meta_title: "Orthopedic Cervical Pillows | Ergonomic Sleeping Pillows",
    meta_description: "Contoured memory foam pillows designed by orthopedic specialists for cervical spine support.",
    created_at: new Date(Date.now() - 25 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
    product_count: 6,
  },
  {
    id: "cat-posture-03",
    name: "Posture Correctors",
    slug: "posture-correctors",
    description: "Upper back and clavicle support braces for slouching and hunchback alignment.",
    image_url: "https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&w=400&q=80",
    parent_id: null,
    sort_order: 3,
    is_active: true,
    meta_title: "Posture Correctors & Upper Back Braces | Cervical Pro",
    meta_description: "Realign your spine and eliminate neck strain with medical posture braces.",
    created_at: new Date(Date.now() - 20 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
    product_count: 4,
  },
  {
    id: "cat-collars-04",
    name: "Neck Braces & Collars",
    slug: "neck-braces-collars",
    description: "Rigid and soft cervical collars for recovery, whiplash, and daily support.",
    image_url: "https://images.unsplash.com/photo-1583947215259-38e31be8751f?auto=format&fit=crop&w=400&q=80",
    parent_id: "cat-traction-01",
    sort_order: 1,
    is_active: true,
    meta_title: "Cervical Collars & Neck Braces | Cervical Pro",
    meta_description: "Medical-grade neck collars for rehabilitation and acute cervical support.",
    created_at: new Date(Date.now() - 15 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
    product_count: 3,
  },
  {
    id: "cat-heat-05",
    name: "Heat & Massage Therapy",
    slug: "heat-massage-therapy",
    description: "Heated electric cervical wraps, pulse massagers, and infrared thermal wraps.",
    image_url: "https://images.unsplash.com/photo-1519824145371-296894a0daa9?auto=format&fit=crop&w=400&q=80",
    parent_id: null,
    sort_order: 4,
    is_active: true,
    meta_title: "Heat & Massage Neck Therapy | Cervical Pro",
    meta_description: "Thermal therapy and electromagnetic pulse neck massagers.",
    created_at: new Date(Date.now() - 10 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
    product_count: 5,
  },
  {
    id: "cat-accessories-06",
    name: "Replacement Parts & Accessories",
    slug: "accessories",
    description: "Replacement hand pumps, comfort gel pads, travel bags, and covers.",
    image_url: null,
    parent_id: "cat-pillows-02",
    sort_order: 2,
    is_active: false,
    meta_title: "Cervical Accessories & Parts",
    meta_description: "Accessories and replacements for your Cervical Pro devices.",
    created_at: new Date(Date.now() - 5 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
    product_count: 0,
  },
];

/**
 * Hook to query all categories for the Admin Panel (active & inactive) with product counts.
 */
export function useAdminCategories() {
  return useQuery({
    queryKey: ["admin", "categories"],
    queryFn: async (): Promise<AdminCategoryItem[]> => {
      try {
        const { data: categories, error } = await supabase
          .from("categories")
          .select("*")
          .order("sort_order", { ascending: true });

        if (error) throw error;

        // Fetch product counts per category
        const { data: productCounts, error: prodErr } = await supabase
          .from("products")
          .select("category_id");

        const rawProducts = ((prodErr ? [] : productCounts) || []) as unknown as Pick<
          Product,
          "category_id"
        >[];

        const countMap = rawProducts.reduce<Record<string, number>>((acc, item) => {
          if (item.category_id) {
            acc[item.category_id] = (acc[item.category_id] || 0) + 1;
          }
          return acc;
        }, {});

        const rawCategories = (categories || []) as unknown as Category[];

        if (rawCategories.length === 0) {
          const isMockFallbackEnabled = import.meta.env.VITE_ENABLE_MOCK_FALLBACK === "true";
          if (!isMockFallbackEnabled) {
            return [];
          }
          return MOCK_CATEGORIES;
        }

        return rawCategories.map((cat) => ({
          ...cat,
          product_count: countMap[cat.id] || 0,
        }));
      } catch (err: any) {
        console.warn("[useAdminCategories] Error querying categories:", err.message);
        const isMockFallbackEnabled = import.meta.env.VITE_ENABLE_MOCK_FALLBACK === "true";
        if (!isMockFallbackEnabled) {
          return [];
        }
        return MOCK_CATEGORIES;
      }
    },
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
}

/**
 * Builds a 2-level hierarchical category tree (Roots + Children).
 */
export function buildAdminCategoryTree(categories: AdminCategoryItem[]): AdminCategoryTreeNode[] {
  const map = new Map<string, AdminCategoryTreeNode>();
  const roots: AdminCategoryTreeNode[] = [];

  // 1. Initialize map
  categories.forEach((cat) => {
    map.set(cat.id, { ...cat, children: [] });
  });

  // 2. Nest children under parents
  categories.forEach((cat) => {
    const node = map.get(cat.id)!;
    if (cat.parent_id && map.has(cat.parent_id)) {
      map.get(cat.parent_id)!.children.push(node);
    } else {
      roots.push(node);
    }
  });

  // 3. Sort roots and children by sort_order
  roots.sort((a, b) => a.sort_order - b.sort_order);
  roots.forEach((root) => {
    root.children.sort((a, b) => a.sort_order - b.sort_order);
  });

  return roots;
}

/**
 * Hook to fetch categories and return the tree directly.
 */
export function useAdminCategoryTree() {
  const { data: categories = [], isLoading, isFetching, refetch } = useAdminCategories();
  const tree = buildAdminCategoryTree(categories);
  return {
    categoriesTree: tree,
    isLoading,
    isFetching,
    refetch,
  };
}

/**
 * Hook to create or update a category.
 */
export function useUpsertCategory() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: UpsertCategoryPayload) => {
      const isEditing = Boolean(payload.id);

      const categoryData = {
        name: payload.name,
        slug: payload.slug,
        description: payload.description || null,
        image_url: payload.image_url || null,
        parent_id: payload.parent_id || null,
        sort_order: payload.sort_order ?? 0,
        is_active: payload.is_active,
        meta_title: payload.meta_title || null,
        meta_description: payload.meta_description || null,
        updated_at: new Date().toISOString(),
      };

      if (isEditing && payload.id) {
        const { error } = await (supabase.from("categories") as any)
          .update(categoryData)
          .eq("id", payload.id);

        if (error) throw new Error(error.message);
        return { id: payload.id };
      } else {
        const { data, error } = await (supabase.from("categories") as any)
          .insert(categoryData)
          .select("id")
          .single();

        if (error || !data) throw new Error(error?.message || "Failed to create category");
        return { id: (data as any).id };
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "categories"] });
      queryClient.invalidateQueries({ queryKey: queryKeys.categories.list() });
    },
  });
}

/**
 * Hook to delete a category with safety check against assigned products.
 */
export function useDeleteCategory() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, productCount }: { id: string; productCount: number }) => {
      if (productCount > 0) {
        throw new Error(
          `Cannot delete this category because it has ${productCount} product(s) assigned. Please reassign or delete products first.`
        );
      }

      // 1. Check if it has child categories
      const { data: children } = await supabase
        .from("categories")
        .select("id")
        .eq("parent_id", id);

      if (children && children.length > 0) {
        throw new Error(
          `Cannot delete this category because it has ${children.length} subcategories. Please remove or move subcategories first.`
        );
      }

      // 2. Delete the category
      const { error } = await supabase.from("categories").delete().eq("id", id);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "categories"] });
      queryClient.invalidateQueries({ queryKey: queryKeys.categories.list() });
    },
  });
}

/**
 * Hook to update sort orders of multiple categories at once.
 */
export function useReorderCategories() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (items: { id: string; sort_order: number }[]) => {
      const updates = items.map((item) =>
        (supabase.from("categories") as any)
          .update({ sort_order: item.sort_order, updated_at: new Date().toISOString() })
          .eq("id", item.id)
      );

      await Promise.all(updates);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "categories"] });
      queryClient.invalidateQueries({ queryKey: queryKeys.categories.list() });
    },
  });
}
