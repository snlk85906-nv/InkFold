import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { isConfirmedOrCodOrder } from "@/lib/utils";
import type { Order, Product, Profile, Category } from "@/types/database";

export interface DashboardStatTrend {
  value: number;
  isUp: boolean;
  label: string;
}

export interface DashboardStats {
  revenueToday: number;
  revenueTrend: DashboardStatTrend;
  ordersToday: number;
  ordersTrend: DashboardStatTrend;
  totalProducts: number;
  totalProductsActive: number;
  totalCustomers: number;
  pendingOrdersCount: number;
}

export interface DashboardOrderSummary {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  total: number;
  status: Order["status"];
  paymentStatus: Order["payment_status"];
  createdAt: string;
  itemsCount: number;
}

export interface LowStockProductAlert {
  id: string;
  name: string;
  slug: string;
  sku: string | null;
  categoryName: string | null;
  price: number;
  stockQuantity: number;
  lowStockThreshold: number;
  imageUrl?: string | null;
}

export interface TopSellingProduct {
  id: string;
  name: string;
  slug: string;
  salesCount: number;
  basePrice: number;
  categoryName: string | null;
  avgRating: number;
  reviewCount: number;
  imageUrl?: string | null;
}

export interface DailyRevenuePoint {
  date: string; // "2025-06-15"
  label: string; // "Mon", "Tue" etc.
  revenue: number;
  orders: number;
}

export interface AdminDashboardData {
  stats: DashboardStats;
  recentOrders: DashboardOrderSummary[];
  lowStockAlerts: LowStockProductAlert[];
  topSellingProducts: TopSellingProduct[];
  revenueChartData: DailyRevenuePoint[];
}

/**
 * Generates zeroed-out 7-day chart data with real date labels
 */
function getEmptyDailyRevenue(): DailyRevenuePoint[] {
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const points: DailyRevenuePoint[] = [];
  const today = new Date();

  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const dayName = days[d.getDay()];
    const dateStr = d.toISOString().split("T")[0];

    points.push({
      date: dateStr,
      label: i === 0 ? "Today" : dayName,
      revenue: 0,
      orders: 0,
    });
  }

  return points;
}

/**
 * Empty dataset when database has no records or during connection issues
 */
const EMPTY_DASHBOARD_DATA: AdminDashboardData = {
  stats: {
    revenueToday: 0,
    revenueTrend: { value: 0, isUp: true, label: "vs yesterday" },
    ordersToday: 0,
    ordersTrend: { value: 0, isUp: true, label: "vs yesterday" },
    totalProducts: 0,
    totalProductsActive: 0,
    totalCustomers: 0,
    pendingOrdersCount: 0,
  },
  recentOrders: [],
  lowStockAlerts: [],
  topSellingProducts: [],
  revenueChartData: getEmptyDailyRevenue(),
};

/**
 * Generates realistic fallback chart data for 7 days
 */
function getFallbackDailyRevenue(): DailyRevenuePoint[] {
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const points: DailyRevenuePoint[] = [];
  const today = new Date();

  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const dayName = days[d.getDay()];
    const dateStr = d.toISOString().split("T")[0];

    // Realistic fluctuating values
    const baseRevenue = 18000 + Math.floor(Math.sin(i * 1.5) * 8000) + (i === 0 ? 5000 : 0);
    const orderCount = Math.max(4, Math.floor(baseRevenue / 1800));

    points.push({
      date: dateStr,
      label: i === 0 ? "Today" : dayName,
      revenue: Math.max(6500, baseRevenue),
      orders: orderCount,
    });
  }

  return points;
}

/**
 * Fallback dataset when database is fresh or empty
 */
const FALLBACK_DASHBOARD_DATA: AdminDashboardData = {
  stats: {
    revenueToday: 24890,
    revenueTrend: { value: 14.8, isUp: true, label: "vs yesterday" },
    ordersToday: 18,
    ordersTrend: { value: 20.0, isUp: true, label: "vs yesterday" },
    totalProducts: 24,
    totalProductsActive: 21,
    totalCustomers: 142,
    pendingOrdersCount: 5,
  },
  recentOrders: [
    {
      id: "ord-1",
      orderNumber: "ORD-10492",
      customerName: "Aarav Sharma",
      customerEmail: "aarav.sharma@example.com",
      total: 2499,
      status: "confirmed",
      paymentStatus: "paid",
      createdAt: new Date(Date.now() - 1000 * 60 * 18).toISOString(),
      itemsCount: 2,
    },
    {
      id: "ord-2",
      orderNumber: "ORD-10491",
      customerName: "Priya Patel",
      customerEmail: "priya.patel@gmail.com",
      total: 3999,
      status: "processing",
      paymentStatus: "paid",
      createdAt: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
      itemsCount: 3,
    },
    {
      id: "ord-3",
      orderNumber: "ORD-10490",
      customerName: "Rohan Verma",
      customerEmail: "rohan.v@outlook.com",
      total: 1499,
      status: "shipped",
      paymentStatus: "paid",
      createdAt: new Date(Date.now() - 1000 * 60 * 120).toISOString(),
      itemsCount: 1,
    },
    {
      id: "ord-4",
      orderNumber: "ORD-10489",
      customerName: "Sneha Reddy",
      customerEmail: "sneha.reddy@yahoo.com",
      total: 4899,
      status: "delivered",
      paymentStatus: "paid",
      createdAt: new Date(Date.now() - 1000 * 60 * 240).toISOString(),
      itemsCount: 4,
    },
    {
      id: "ord-5",
      orderNumber: "ORD-10488",
      customerName: "Vikram Malhotra",
      customerEmail: "v.malhotra@corp.in",
      total: 1999,
      status: "pending",
      paymentStatus: "pending",
      createdAt: new Date(Date.now() - 1000 * 60 * 360).toISOString(),
      itemsCount: 1,
    },
    {
      id: "ord-6",
      orderNumber: "ORD-10487",
      customerName: "Ananya Iyer",
      customerEmail: "ananya.iyer@gmail.com",
      total: 3299,
      status: "confirmed",
      paymentStatus: "paid",
      createdAt: new Date(Date.now() - 1000 * 60 * 520).toISOString(),
      itemsCount: 2,
    },
    {
      id: "ord-7",
      orderNumber: "ORD-10486",
      customerName: "Karan Johar",
      customerEmail: "karan.j@domain.com",
      total: 1499,
      status: "delivered",
      paymentStatus: "paid",
      createdAt: new Date(Date.now() - 1000 * 60 * 720).toISOString(),
      itemsCount: 1,
    },
    {
      id: "ord-8",
      orderNumber: "ORD-10485",
      customerName: "Meera Nair",
      customerEmail: "meera.nair@icloud.com",
      total: 2799,
      status: "delivered",
      paymentStatus: "paid",
      createdAt: new Date(Date.now() - 1000 * 60 * 940).toISOString(),
      itemsCount: 2,
    },
    {
      id: "ord-9",
      orderNumber: "ORD-10484",
      customerName: "Aditya Roy",
      customerEmail: "aditya.roy@gmail.com",
      total: 1499,
      status: "cancelled",
      paymentStatus: "refunded",
      createdAt: new Date(Date.now() - 1000 * 60 * 1100).toISOString(),
      itemsCount: 1,
    },
    {
      id: "ord-10",
      orderNumber: "ORD-10483",
      customerName: "Divya Sengupta",
      customerEmail: "divya.s@gmail.com",
      total: 3999,
      status: "delivered",
      paymentStatus: "paid",
      createdAt: new Date(Date.now() - 1000 * 60 * 1350).toISOString(),
      itemsCount: 3,
    },
  ],
  lowStockAlerts: [
    {
      id: "prod-1",
      name: "Cervical Traction Device Pro Max",
      slug: "cervical-traction-device-pro-max",
      sku: "CP-TRAC-01",
      categoryName: "Cervical Devices",
      price: 1499,
      stockQuantity: 3,
      lowStockThreshold: 10,
      imageUrl: "https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=300&q=80",
    },
    {
      id: "prod-2",
      name: "Ergonomic Memory Foam Contour Pillow",
      slug: "ergonomic-memory-foam-contour-pillow",
      sku: "CP-PIL-02",
      categoryName: "Pillows & Sleep",
      price: 1999,
      stockQuantity: 5,
      lowStockThreshold: 15,
      imageUrl: "https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?w=300&q=80",
    },
    {
      id: "prod-3",
      name: "Deep Tissue Acupressure Neck Massager",
      slug: "deep-tissue-acupressure-neck-massager",
      sku: "CP-MASS-03",
      categoryName: "Massage Tools",
      price: 2499,
      stockQuantity: 2,
      lowStockThreshold: 8,
      imageUrl: "https://images.unsplash.com/photo-1519823551278-64ac92734fb1?w=300&q=80",
    },
    {
      id: "prod-4",
      name: "Adjustable Posture Corrector Brace",
      slug: "adjustable-posture-corrector-brace",
      sku: "CP-POST-04",
      categoryName: "Posture Correctors",
      price: 999,
      stockQuantity: 4,
      lowStockThreshold: 12,
      imageUrl: "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=300&q=80",
    },
  ],
  topSellingProducts: [
    {
      id: "prod-1",
      name: "Cervical Traction Device Pro Max",
      slug: "cervical-traction-device-pro-max",
      salesCount: 842,
      basePrice: 1499,
      categoryName: "Cervical Devices",
      avgRating: 4.9,
      reviewCount: 328,
      imageUrl: "https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=300&q=80",
    },
    {
      id: "prod-2",
      name: "Ergonomic Memory Foam Contour Pillow",
      slug: "ergonomic-memory-foam-contour-pillow",
      salesCount: 615,
      basePrice: 1999,
      categoryName: "Pillows & Sleep",
      avgRating: 4.8,
      reviewCount: 214,
      imageUrl: "https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?w=300&q=80",
    },
    {
      id: "prod-3",
      name: "Deep Tissue Acupressure Neck Massager",
      slug: "deep-tissue-acupressure-neck-massager",
      salesCount: 432,
      basePrice: 2499,
      categoryName: "Massage Tools",
      avgRating: 4.7,
      reviewCount: 156,
      imageUrl: "https://images.unsplash.com/photo-1519823551278-64ac92734fb1?w=300&q=80",
    },
    {
      id: "prod-4",
      name: "Adjustable Posture Corrector Brace",
      slug: "adjustable-posture-corrector-brace",
      salesCount: 388,
      basePrice: 999,
      categoryName: "Posture Correctors",
      avgRating: 4.6,
      reviewCount: 98,
      imageUrl: "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=300&q=80",
    },
    {
      id: "prod-5",
      name: "Lumbar Spine Support Cushion",
      slug: "lumbar-spine-support-cushion",
      salesCount: 294,
      basePrice: 1299,
      categoryName: "Lumbar Supports",
      avgRating: 4.8,
      reviewCount: 84,
      imageUrl: "https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?w=300&q=80",
    },
  ],
  revenueChartData: getFallbackDailyRevenue(),
};

/**
 * Central TanStack Query Hook for fetching full Admin Dashboard data from Supabase.
 */
export function useAdminDashboard() {
  return useQuery({
    queryKey: ["admin", "dashboard", "overview"],
    queryFn: async (): Promise<AdminDashboardData> => {
      try {
        const todayStart = new Date();
        todayStart.setHours(0, 0, 0, 0);

        const yesterdayStart = new Date(todayStart);
        yesterdayStart.setDate(yesterdayStart.getDate() - 1);

        // 1. Fetch Orders (try with order_items join, fallback to direct select)
        let ordersData: any[] = [];
        try {
          const { data, error } = await supabase
            .from("orders")
            .select("*, order_items(id)")
            .order("created_at", { ascending: false })
            .limit(50);

          if (error) {
            console.warn("[useAdminDashboard] orders join query failed, trying direct select:", error.message);
            const fallback = await supabase
              .from("orders")
              .select("*")
              .order("created_at", { ascending: false })
              .limit(50);
            if (!fallback.error && fallback.data) {
              ordersData = fallback.data;
            } else if (fallback.error) {
              console.warn("[useAdminDashboard] orders direct select error:", fallback.error.message);
            }
          } else if (data) {
            ordersData = data;
          }
        } catch (e) {
          console.warn("[useAdminDashboard] Error in orders query:", e);
        }

        // 2. Fetch Products (try with relations, fallback to direct select)
        let productsData: any[] = [];
        try {
          const { data, error } = await supabase
            .from("products")
            .select("*, categories(name), product_images(url, is_primary)")
            .order("sales_count", { ascending: false });

          if (error) {
            console.warn("[useAdminDashboard] products join query failed, trying direct select:", error.message);
            const fallback = await supabase
              .from("products")
              .select("*")
              .order("sales_count", { ascending: false });
            if (!fallback.error && fallback.data) {
              productsData = fallback.data;
            } else if (fallback.error) {
              console.warn("[useAdminDashboard] products direct select error:", fallback.error.message);
            }
          } else if (data) {
            productsData = data;
          }
        } catch (e) {
          console.warn("[useAdminDashboard] Error in products query:", e);
        }

        // 3. Fetch Customers count
        let totalCustomersCount = 0;
        try {
          const { count, error } = await supabase
            .from("profiles")
            .select("id", { count: "exact", head: true });

          if (!error && typeof count === "number") {
            totalCustomersCount = count;
          } else {
            // Count unique customer identifiers from orders if profiles has RLS or no rows
            const unique = new Set(
              ordersData.map((o: any) => o.email || o.phone || o.user_id).filter(Boolean)
            );
            totalCustomersCount = unique.size;
          }
        } catch (e) {
          const unique = new Set(
            ordersData.map((o: any) => o.email || o.phone || o.user_id).filter(Boolean)
          );
          totalCustomersCount = unique.size;
        }

        // Feature flag check: only return mock data if explicitly enabled via VITE_ENABLE_MOCK_FALLBACK="true"
        // and both orders and products are completely empty
        const isMockFallbackEnabled = import.meta.env.VITE_ENABLE_MOCK_FALLBACK === "true";
        if (isMockFallbackEnabled && ordersData.length === 0 && productsData.length === 0) {
          return FALLBACK_DASHBOARD_DATA;
        }

        const allOrders = ((ordersData || []) as (Order & { order_items?: { id: string }[] })[]).filter(
          isConfirmedOrCodOrder
        );
        const allProducts = (productsData || []) as (Product & {
          categories?: Category | null;
          product_images?: { url: string; is_primary: boolean }[];
        })[];

        // Filter Today's & Yesterday's Orders
        const todayOrders = allOrders.filter(
          (o) => new Date(o.created_at) >= todayStart && o.status !== "cancelled"
        );
        const yesterdayOrders = allOrders.filter((o) => {
          const d = new Date(o.created_at);
          return d >= yesterdayStart && d < todayStart && o.status !== "cancelled";
        });

        const revenueToday = todayOrders.reduce((sum, o) => sum + Number(o.total || 0), 0);
        const revenueYesterday = yesterdayOrders.reduce((sum, o) => sum + Number(o.total || 0), 0);
        const revenueTrendDiff =
          revenueYesterday > 0
            ? Math.round(((revenueToday - revenueYesterday) / revenueYesterday) * 1000) / 10
            : revenueToday > 0
            ? 100
            : 0;

        const ordersCountToday = todayOrders.length;
        const ordersCountYesterday = yesterdayOrders.length;
        const ordersTrendDiff =
          ordersCountYesterday > 0
            ? Math.round(
                ((ordersCountToday - ordersCountYesterday) / ordersCountYesterday) * 1000
              ) / 10
            : ordersCountToday > 0
            ? 100
            : 0;

        const pendingOrders = allOrders.filter(
          (o) => o.status === "pending" || o.status === "processing"
        ).length;

        // Recent 10 orders
        const recentOrders: DashboardOrderSummary[] = allOrders.slice(0, 10).map((o) => ({
          id: o.id,
          orderNumber: o.order_number || `ORD-${o.id.slice(0, 6)}`,
          customerName:
            o.shipping_address?.full_name || o.email?.split("@")[0] || "Customer",
          customerEmail: o.email || "No email",
          total: Number(o.total || 0),
          status: o.status,
          paymentStatus: o.payment_status,
          createdAt: o.created_at,
          itemsCount: o.order_items?.length || 1,
        }));

        // Low stock alerts (stock <= threshold)
        const lowStockAlerts: LowStockProductAlert[] = allProducts
          .filter((p) => p.is_active && Number(p.stock_quantity) <= Number(p.low_stock_threshold || 5))
          .sort((a, b) => Number(a.stock_quantity) - Number(b.stock_quantity))
          .slice(0, 6)
          .map((p) => {
            const primaryImg =
              p.product_images?.find((img) => img.is_primary)?.url ||
              p.product_images?.[0]?.url ||
              null;
            return {
              id: p.id,
              name: p.name,
              slug: p.slug,
              sku: p.sku,
              categoryName: p.categories?.name || null,
              price: Number(p.base_price),
              stockQuantity: Number(p.stock_quantity),
              lowStockThreshold: Number(p.low_stock_threshold || 5),
              imageUrl: primaryImg,
            };
          });

        // Top 5 selling products from real catalog
        const topSellingProducts: TopSellingProduct[] = allProducts
          .filter((p) => p.is_active)
          .slice(0, 5)
          .map((p) => {
            const primaryImg =
              p.product_images?.find((img) => img.is_primary)?.url ||
              p.product_images?.[0]?.url ||
              null;
            return {
              id: p.id,
              name: p.name,
              slug: p.slug,
              salesCount: Number(p.sales_count || 0),
              basePrice: Number(p.base_price),
              categoryName: p.categories?.name || null,
              avgRating: Number(p.avg_rating || 5.0),
              reviewCount: Number(p.review_count || 0),
              imageUrl: primaryImg,
            };
          });

        // 7-day revenue chart
        const daysMap = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
        const revenueChartData: DailyRevenuePoint[] = [];
        const now = new Date();

        for (let i = 6; i >= 0; i--) {
          const d = new Date(now);
          d.setDate(d.getDate() - i);
          d.setHours(0, 0, 0, 0);

          const nextD = new Date(d);
          nextD.setDate(nextD.getDate() + 1);

          const dayOrders = allOrders.filter((o) => {
            const ordDate = new Date(o.created_at);
            return ordDate >= d && ordDate < nextD && o.status !== "cancelled";
          });

          const dayRev = dayOrders.reduce((sum, o) => sum + Number(o.total || 0), 0);

          revenueChartData.push({
            date: d.toISOString().split("T")[0],
            label: i === 0 ? "Today" : daysMap[d.getDay()],
            revenue: dayRev,
            orders: dayOrders.length,
          });
        }

        return {
          stats: {
            revenueToday,
            revenueTrend: {
              value: Math.abs(revenueTrendDiff),
              isUp: revenueTrendDiff >= 0,
              label: "vs yesterday",
            },
            ordersToday: ordersCountToday,
            ordersTrend: {
              value: Math.abs(ordersTrendDiff),
              isUp: ordersTrendDiff >= 0,
              label: "vs yesterday",
            },
            totalProducts: allProducts.length,
            totalProductsActive: allProducts.filter((p) => p.is_active).length,
            totalCustomers: totalCustomersCount,
            pendingOrdersCount: pendingOrders,
          },
          recentOrders,
          lowStockAlerts,
          topSellingProducts,
          revenueChartData,
        };
      } catch (err) {
        console.error("[useAdminDashboard] Error fetching dashboard data:", err);
        const isMockFallbackEnabled = import.meta.env.VITE_ENABLE_MOCK_FALLBACK === "true";
        if (isMockFallbackEnabled) {
          return FALLBACK_DASHBOARD_DATA;
        }
        return EMPTY_DASHBOARD_DATA;
      }
    },
    staleTime: 1000 * 60 * 3, // 3 minutes cache
  });
}

export default useAdminDashboard;
