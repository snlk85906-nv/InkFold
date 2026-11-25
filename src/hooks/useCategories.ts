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
    name: "Pens & Writing",
    slug: "pens-writing",
    description: "Gel pens, fountain pens, markers & archival ink refills.",
    image_url: "https://images.unsplash.com/photo-1583485088034-697b5bc54ccd?w=800&q=80",
    parent_id: null,
    sort_order: 1,
    is_active: true,
    meta_title: "Pens & Writing Supplies",
    meta_description: "Discover smooth pens, rollerballs, and fine ink supplies.",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    product_count: 24,
  },
  {
    id: "00000000-0000-0000-0000-000000000002",
    name: "Notebooks & Journals",
    slug: "notebooks-journals",
    description: "160 GSM dotted bullet journals, planners & hardcover diaries.",
    image_url: "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=800&q=80",
    parent_id: null,
    sort_order: 2,
    is_active: true,
    meta_title: "Notebooks & Bullet Journals",
    meta_description: "Zero bleed-through journals for writing and planning.",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    product_count: 32,
  },
  {
    id: "00000000-0000-0000-0000-000000000003",
    name: "Art & Craft",
    slug: "art-craft",
    description: "Watercolors, sketchbooks, acrylics, brushes & craft materials.",
    image_url: "https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=800&q=80",
    parent_id: null,
    sort_order: 3,
    is_active: true,
    meta_title: "Art & Craft Supplies",
    meta_description: "Premium materials for artists, illustrators, and creators.",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    product_count: 18,
  },
  {
    id: "00000000-0000-0000-0000-000000000004",
    name: "Paper & Sticky Notes",
    slug: "paper-pads",
    description: "Pastel sticky flags, memo pads, grid memo cubes & index tabs.",
    image_url: "https://images.unsplash.com/photo-1586075010923-2dd4570fb338?w=800&q=80",
    parent_id: null,
    sort_order: 4,
    is_active: true,
    meta_title: "Paper, Sticky Notes & Memo Pads",
    meta_description: "Keep quick thoughts organized with colorful sticky pads.",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    product_count: 16,
  },
  {
    id: "00000000-0000-0000-0000-000000000005",
    name: "Office & Desk Essentials",
    slug: "office-essentials",
    description: "Brass rulers, paperclips, staplers, scissors & desktop tools.",
    image_url: "https://images.unsplash.com/photo-1507842229451-7f01be8610ce?w=800&q=80",
    parent_id: null,
    sort_order: 5,
    is_active: true,
    meta_title: "Office & Desk Essentials",
    meta_description: "Elevate daily productivity with durable brass & steel desk tools.",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    product_count: 22,
  },
  {
    id: "00000000-0000-0000-0000-000000000006",
    name: "School Supplies",
    slug: "school-supplies",
    description: "Geometry boxes, highlighters, erasers, pencil cases & backpacks.",
    image_url: "https://images.unsplash.com/photo-1503676260728-1c00da094a0b?w=800&q=80",
    parent_id: null,
    sort_order: 6,
    is_active: true,
    meta_title: "School Supplies & Study Gear",
    meta_description: "Vibrant and sturdy school essentials for every classroom.",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    product_count: 15,
  },
  {
    id: "00000000-0000-0000-0000-000000000007",
    name: "Desk Organization",
    slug: "desk-organization",
    description: "Pen stands, document trays, acrylic caddies & cable tidies.",
    image_url: "https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?w=800&q=80",
    parent_id: null,
    sort_order: 7,
    is_active: true,
    meta_title: "Desk Organization & Storage",
    meta_description: "Keep a tidy workspace with minimal desk organizers.",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    product_count: 14,
  },
  {
    id: "00000000-0000-0000-0000-000000000008",
    name: "Gifting & Hampers",
    slug: "gift-sets",
    description: "Curated gift boxes, wax seal kits, calligraphy sets & journals.",
    image_url: "https://images.unsplash.com/photo-1549465220-1a8b9238cd48?w=800&q=80",
    parent_id: null,
    sort_order: 8,
    is_active: true,
    meta_title: "Stationery Gifts & Hampers",
    meta_description: "Delightful gift hampers for paper lovers and creatives.",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    product_count: 10,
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
        let { data: categories, error } = await supabase
          .from("categories")
          .select("*")
          .or("is_active.eq.true,is_active.is.null")
          .order("sort_order", { ascending: true });

        if (error || !categories || categories.length === 0) {
          const plainRes = await supabase.from("categories").select("*");
          if (!plainRes.error && plainRes.data && plainRes.data.length > 0) {
            categories = plainRes.data as any;
            error = null;
          }
        }

        if (error || !categories || categories.length === 0) {
          console.warn("[useCategories] Failed to fetch categories, using fallback:", error);
          return FALLBACK_CATEGORIES;
        }

        // Fetch product counts per category
        const { data: productCounts } = await supabase
          .from("products")
          .select("category_id")
          .or("is_active.eq.true,is_active.is.null");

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

