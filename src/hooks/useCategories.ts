import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { queryKeys } from "@/config/queryKeys";
import { isUUID } from "@/lib/utils";
import type { Category, Product } from "@/types/database";

export interface CategoryWithProductCount extends Category {
  product_count?: number;
}

export interface CategoryTreeNode extends CategoryWithProductCount {
  children: CategoryTreeNode[];
}

export const FALLBACK_CATEGORIES: CategoryWithProductCount[] = [
  {
    id: "00000000-0000-0000-0000-000000000001",
    name: "Cervical Devices",
    slug: "cervical-devices",
    description: "Orthopedic stretchers, traction collars, and decompression devices.",
    image_url: "https://cdn.shopify.com/s/files/1/0983/4705/7433/files/CervicalProNeckTractionPillow1.jpg?v=1770526158",
    parent_id: null,
    sort_order: 1,
    is_active: true,
    meta_title: "Cervical Traction & Spine Care Devices",
    meta_description: "Doctor-engineered cervical decompression and traction devices.",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    product_count: 3,
  },
  {
    id: "00000000-0000-0000-0000-000000000002",
    name: "Lumbar Support",
    slug: "lumbar-support",
    description: "Memory foam back cushions, posture seat supports, and lumbar belts.",
    image_url: "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=600&q=80",
    parent_id: null,
    sort_order: 2,
    is_active: true,
    meta_title: "Ergonomic Lumbar & Lower Back Support",
    meta_description: "Anatomical lumbar cushions and spinal support braces.",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    product_count: 2,
  },
  {
    id: "00000000-0000-0000-0000-000000000003",
    name: "Massage & Recovery",
    slug: "massage-tools",
    description: "Percussion massage guns, heated neck rollers, and trigger point tools.",
    image_url: "https://images.unsplash.com/photo-1519823551278-64ac92734fb1?w=600&q=80",
    parent_id: null,
    sort_order: 3,
    is_active: true,
    meta_title: "Muscle Recovery & Massage Therapy",
    meta_description: "Deep tissue percussion guns and thermal acupressure rollers.",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    product_count: 2,
  },
  {
    id: "00000000-0000-0000-0000-000000000004",
    name: "Ergonomic Pillows",
    slug: "ergonomic-pillows",
    description: "Cooling gel memory foam cervical contour pillows for restful sleep.",
    image_url: "https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?w=600&q=80",
    parent_id: null,
    sort_order: 4,
    is_active: true,
    meta_title: "Orthopedic & Cervical Contour Pillows",
    meta_description: "Ergonomic cervical pillows for restorative sleep and neck support.",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    product_count: 1,
  },
  {
    id: "00000000-0000-0000-0000-000000000005",
    name: "Posture Correctors",
    slug: "posture-correctors",
    description: "Adjustable clavicle braces and posture straps for slouch prevention.",
    image_url: "https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=600&q=80",
    parent_id: null,
    sort_order: 5,
    is_active: true,
    meta_title: "Posture Correctors & Upper Back Braces",
    meta_description: "Doctor-designed posture braces for effortless spinal alignment.",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    product_count: 1,
  },
];


/**
 * Hook to fetch all active categories ordered by sort_order.
 */
export function useCategories() {
  return useQuery({
    queryKey: queryKeys.categories.list(),
    queryFn: async (): Promise<CategoryWithProductCount[]> => {
      try {
        const { data: categories, error } = await supabase
          .from("categories")
          .select("*")
          .eq("is_active", true)
          .order("sort_order", { ascending: true });

        if (error) {
          console.warn("[useCategories] Failed to fetch categories, using fallback:", error);
          return FALLBACK_CATEGORIES;
        }

        // Fetch product counts per category
        const { data: productCounts } = await supabase
          .from("products")
          .select("category_id")
          .eq("is_active", true);

        const rawProducts = (productCounts || []) as unknown as Pick<Product, "category_id">[];

        const countMap = rawProducts.reduce<Record<string, number>>((acc, item) => {
          if (item.category_id) {
            acc[item.category_id] = (acc[item.category_id] || 0) + 1;
          }
          return acc;
        }, {});

        const rawCategories = (categories || []) as unknown as Category[];

        return rawCategories.map((cat) => ({
          ...cat,
          product_count: countMap[cat.id] || 0,
        }));
      } catch (err) {
        console.warn("[useCategories] Failed to fetch categories, using fallback:", err);
        return FALLBACK_CATEGORIES;
      }
    },
    staleTime: 1000 * 60 * 10, // 10 minutes cache
  });
}


/**
 * Hook to fetch categories and construct a hierarchical tree (parents and children) for mega-menus.
 */
export function useCategoryTree() {
  const { data: categories = [], isLoading, error, refetch } = useCategories();

  const tree = buildCategoryTree(categories);

  return {
    categoriesTree: tree,
    isLoading,
    error,
    refetch,
  };
}

function buildCategoryTree(categories: CategoryWithProductCount[]): CategoryTreeNode[] {
  const map = new Map<string, CategoryTreeNode>();
  const roots: CategoryTreeNode[] = [];

  // First pass: wrap all categories into tree nodes
  categories.forEach((cat) => {
    map.set(cat.id, { ...cat, children: [] });
  });

  // Second pass: associate children with parents or place in roots
  categories.forEach((cat) => {
    const node = map.get(cat.id)!;
    if (cat.parent_id && map.has(cat.parent_id)) {
      map.get(cat.parent_id)!.children.push(node);
    } else {
      roots.push(node);
    }
  });

  return roots;
}

/**
 * Hook to fetch a single category by slug.
 */
export function useCategory(slug: string | undefined) {
  return useQuery({
    queryKey: queryKeys.categories.detail(slug || ""),
    queryFn: async (): Promise<CategoryWithProductCount | null> => {
      if (!slug) return null;

      try {
        const { data, error } = await supabase
          .from("categories")
          .select("*")
          .eq("slug", slug)
          .eq("is_active", true)
          .maybeSingle();

        if (error || !data) {
          const fallback = FALLBACK_CATEGORIES.find((c) => c.slug === slug);
          return fallback || null;
        }

        const category = data as unknown as Category;

        // Count active products in this category only if id is a valid UUID
        let productCount = 0;
        if (isUUID(category.id)) {
          const { count } = await supabase
            .from("products")
            .select("id", { count: "exact", head: true })
            .eq("category_id", category.id)
            .eq("is_active", true);
          productCount = count || 0;
        }

        return {
          ...category,
          product_count: productCount,
        };
      } catch {
        const fallback = FALLBACK_CATEGORIES.find((c) => c.slug === slug);
        return fallback || null;
      }
    },
    enabled: Boolean(slug),
    staleTime: 1000 * 60 * 10,
  });
}

