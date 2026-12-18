import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { isConfirmedOrCodOrder } from "@/lib/utils";
import { sanitizePostgrestSearchTerm } from "@/utils/security";
import type { Profile, Address, Order, Review } from "@/types/database";

export interface AdminCustomerListItem {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  avatar_url?: string | null;
  role: string;
  total_orders: number;
  total_spent: number;
  joined_date: string;
  last_order_date: string | null;
}

export interface AdminCustomerDetailData {
  id: string;
  full_name: string | null;
  email: string;
  phone: string | null;
  avatar_url: string | null;
  role: string;
  admin_notes: string | null;
  joined_date: string;
  total_spent: number;
  total_orders: number;
  orders: Order[];
  addresses: Address[];
  reviews: (Review & { product_name?: string })[];
}

export interface UseAdminCustomersOptions {
  search?: string;
  page?: number;
  limit?: number;
  sortField?: string;
  sortDirection?: "asc" | "desc";
}

const MOCK_CUSTOMERS: AdminCustomerListItem[] = [
  {
    id: "a0000000-0000-0000-0000-000000000001",
    full_name: "Dr. Rajesh Sharma",
    email: "rajesh.sharma@mumbaiortho.com",
    phone: "+91 98201 12233",
    role: "admin",
    total_orders: 6,
    total_spent: 14990,
    joined_date: new Date(Date.now() - 340 * 86400000).toISOString(),
    last_order_date: new Date(Date.now() - 2 * 3600000).toISOString(),
  },
  {
    id: "a0000000-0000-0000-0000-000000000002",
    full_name: "Priya Nair",
    email: "priya.nair.blr@gmail.com",
    phone: "+91 98450 12345",
    role: "customer",
    total_orders: 4,
    total_spent: 9596,
    joined_date: new Date(Date.now() - 280 * 86400000).toISOString(),
    last_order_date: new Date(Date.now() - 5 * 3600000).toISOString(),
  },
  {
    id: "a0000000-0000-0000-0000-000000000003",
    full_name: "Amitabh Sen",
    email: "amitabh.sen.delhi@outlook.com",
    phone: "+91 98110 23456",
    role: "customer",
    total_orders: 5,
    total_spent: 11995,
    joined_date: new Date(Date.now() - 310 * 86400000).toISOString(),
    last_order_date: new Date(Date.now() - 14 * 3600000).toISOString(),
  },
  {
    id: "a0000000-0000-0000-0000-000000000004",
    full_name: "Sunita Deshmukh",
    email: "sunita.deshmukh@pune.ac.in",
    phone: "+91 98220 34567",
    role: "customer",
    total_orders: 3,
    total_spent: 6497,
    joined_date: new Date(Date.now() - 190 * 86400000).toISOString(),
    last_order_date: new Date(Date.now() - 24 * 3600000).toISOString(),
  },
  {
    id: "a0000000-0000-0000-0000-000000000005",
    full_name: "Karthik Sundaram",
    email: "karthik.sundaram@tcs.com",
    phone: "+91 98400 45678",
    role: "customer",
    total_orders: 4,
    total_spent: 8796,
    joined_date: new Date(Date.now() - 220 * 86400000).toISOString(),
    last_order_date: new Date(Date.now() - 36 * 3600000).toISOString(),
  },
  {
    id: "a0000000-0000-0000-0000-000000000006",
    full_name: "Ananya Mukherjee",
    email: "ananya.mukherjee@kolkata.gov.in",
    phone: "+91 98300 56789",
    role: "customer",
    total_orders: 3,
    total_spent: 6297,
    joined_date: new Date(Date.now() - 160 * 86400000).toISOString(),
    last_order_date: new Date(Date.now() - 48 * 3600000).toISOString(),
  },
  {
    id: "a0000000-0000-0000-0000-000000000007",
    full_name: "Vikram Rathore",
    email: "vikram.rathore.jpr@gmail.com",
    phone: "+91 98290 67890",
    role: "customer",
    total_orders: 2,
    total_spent: 4998,
    joined_date: new Date(Date.now() - 120 * 86400000).toISOString(),
    last_order_date: new Date(Date.now() - 72 * 3600000).toISOString(),
  },
  {
    id: "a0000000-0000-0000-0000-000000000008",
    full_name: "Gurpreet Singh",
    email: "gurpreet.singh.chd@yahoo.com",
    phone: "+91 98720 78901",
    role: "customer",
    total_orders: 3,
    total_spent: 7197,
    joined_date: new Date(Date.now() - 145 * 86400000).toISOString(),
    last_order_date: new Date(Date.now() - 96 * 3600000).toISOString(),
  },
  {
    id: "a0000000-0000-0000-0000-000000000009",
    full_name: "Rohan Mehta",
    email: "rohan.mehta.ahd@gmail.com",
    phone: "+91 87501 23456",
    role: "customer",
    total_orders: 2,
    total_spent: 3998,
    joined_date: new Date(Date.now() - 25 * 86400000).toISOString(),
    last_order_date: new Date(Date.now() - 120 * 3600000).toISOString(),
  },
  {
    id: "a0000000-0000-0000-0000-000000000010",
    full_name: "Neha Gupta",
    email: "neha.gupta.lko@yahoo.co.in",
    phone: "+91 87652 34567",
    role: "customer",
    total_orders: 3,
    total_spent: 5697,
    joined_date: new Date(Date.now() - 60 * 86400000).toISOString(),
    last_order_date: new Date(Date.now() - 140 * 3600000).toISOString(),
  },
  {
    id: "a0000000-0000-0000-0000-000000000011",
    full_name: "Suresh Reddy",
    email: "suresh.reddy.hyd@gmail.com",
    phone: "+91 87903 45678",
    role: "customer",
    total_orders: 4,
    total_spent: 8996,
    joined_date: new Date(Date.now() - 85 * 86400000).toISOString(),
    last_order_date: new Date(Date.now() - 160 * 3600000).toISOString(),
  },
  {
    id: "a0000000-0000-0000-0000-000000000012",
    full_name: "Divya Patel",
    email: "divya.patel.surat@outlook.com",
    phone: "+91 87004 56789",
    role: "customer",
    total_orders: 2,
    total_spent: 4298,
    joined_date: new Date(Date.now() - 45 * 86400000).toISOString(),
    last_order_date: new Date(Date.now() - 180 * 3600000).toISOString(),
  },
  {
    id: "a0000000-0000-0000-0000-000000000013",
    full_name: "Alok Tiwari",
    email: "alok.tiwari.knp@rediffmail.com",
    phone: "+91 87125 67890",
    role: "customer",
    total_orders: 3,
    total_spent: 6597,
    joined_date: new Date(Date.now() - 70 * 86400000).toISOString(),
    last_order_date: new Date(Date.now() - 200 * 3600000).toISOString(),
  },
  {
    id: "a0000000-0000-0000-0000-000000000014",
    full_name: "Meenakshi Joshi",
    email: "meenakshi.joshi.ddn@gmail.com",
    phone: "+91 87446 78901",
    role: "customer",
    total_orders: 1,
    total_spent: 2499,
    joined_date: new Date(Date.now() - 18 * 86400000).toISOString(),
    last_order_date: new Date(Date.now() - 220 * 3600000).toISOString(),
  },
  {
    id: "a0000000-0000-0000-0000-000000000015",
    full_name: "Vikas Yadav",
    email: "vikas.yadav.patna@gmail.com",
    phone: "+91 76123 45678",
    role: "customer",
    total_orders: 5,
    total_spent: 10495,
    joined_date: new Date(Date.now() - 40 * 86400000).toISOString(),
    last_order_date: new Date(Date.now() - 240 * 3600000).toISOString(),
  },
];

const MOCK_CUSTOMER_DETAIL: AdminCustomerDetailData = {
  id: "user-cust-001",
  full_name: "Aarav Sharma",
  email: "aarav.sharma@example.com",
  phone: "+91 98765 43210",
  avatar_url: null,
  role: "customer",
  admin_notes: "VIP customer. Frequently purchases decompression accessories and recommended to colleagues.",
  joined_date: new Date(Date.now() - 90 * 86400000).toISOString(),
  total_spent: 11496,
  total_orders: 4,
  orders: [
    {
      id: "ord-mock-001",
      user_id: "user-cust-001",
      order_number: "ORD-10492",
      email: "aarav.sharma@example.com",
      phone: "+91 98765 43210",
      status: "processing",
      payment_status: "paid",
      payment_method: "razorpay",
      payment_id: "pay_RzP9910492817",
      subtotal: 3298,
      discount_amount: 0,
      shipping_amount: 0,
      tax_amount: 503,
      total: 3298,
      currency: "INR",
      coupon_code: null,
      tracking_number: "SR-892301923",
      carrier: "Shiprocket",
      tracking_url: "https://shiprocket.co/tracking/SR-892301923",
      notes: null,
      shopify_order_id: null,
      shipping_address: {
        full_name: "Aarav Sharma",
        phone: "+91 98765 43210",
        address_line_1: "Flat 402, Sunshine Heights, 18th Main Road",
        address_line_2: "HAL 2nd Stage",
        city: "Bengaluru",
        state: "Karnataka",
        pin_code: "560038",
        country: "India",
      },
      billing_address: null,
      created_at: new Date(Date.now() - 2 * 3600000).toISOString(),
      updated_at: new Date().toISOString(),
    },
    {
      id: "ord-mock-002",
      user_id: "user-cust-001",
      order_number: "ORD-10380",
      email: "aarav.sharma@example.com",
      phone: "+91 98765 43210",
      status: "delivered",
      payment_status: "paid",
      payment_method: "razorpay",
      payment_id: "pay_RzP88291039",
      subtotal: 4499,
      discount_amount: 500,
      shipping_amount: 0,
      tax_amount: 686,
      total: 3999,
      currency: "INR",
      coupon_code: "PAINRELIEF10",
      tracking_number: "DELH-8829103",
      carrier: "Delhivery",
      tracking_url: null,
      notes: null,
      shopify_order_id: null,
      shipping_address: {
        full_name: "Aarav Sharma",
        phone: "+91 98765 43210",
        address_line_1: "Flat 402, Sunshine Heights, 18th Main Road",
        address_line_2: null,
        city: "Bengaluru",
        state: "Karnataka",
        pin_code: "560038",
        country: "India",
      },
      billing_address: null,
      created_at: new Date(Date.now() - 45 * 86400000).toISOString(),
      updated_at: new Date().toISOString(),
    },
  ],
  addresses: [
    {
      id: "addr-001",
      user_id: "user-cust-001",
      label: "Home",
      full_name: "Aarav Sharma",
      phone: "+91 98765 43210",
      address_line_1: "Flat 402, Sunshine Heights, 18th Main Road",
      address_line_2: "HAL 2nd Stage",
      city: "Bengaluru",
      state: "Karnataka",
      pin_code: "560038",
      country: "India",
      is_default: true,
      created_at: new Date(Date.now() - 90 * 86400000).toISOString(),
    },
  ],
  reviews: [
    {
      id: "rev-001",
      user_id: "user-cust-001",
      product_id: "prod-001",
      order_id: "ord-mock-001",
      rating: 5,
      title: "Incredible relief within 3 days!",
      body: "I suffer from C5-C6 cervical disc compression. This device took 80% of my morning stiffness away in 3 sessions.",
      images: [],
      is_verified: true,
      is_approved: true,
      helpful_count: 14,
      reviewer_name: "Aarav Sharma",
      reviewer_location: "Bengaluru",
      product_name: "Cervical Traction Device Pro Max",
      created_at: new Date(Date.now() - 30 * 86400000).toISOString(),
    },
  ],
};

/**
 * Hook to query all customers with order counts and spent totals.
 */
export function useAdminCustomers(options: UseAdminCustomersOptions = {}) {
  const { search = "", page = 1, limit = 25, sortField = "created_at", sortDirection = "desc" } = options;

  return useQuery({
    queryKey: ["admin", "customers", { search, page, limit, sortField, sortDirection }],
    queryFn: async () => {
      try {
        let query = (supabase.from("profiles") as any)
          .select("*", { count: "exact" });

        const safeSearch = sanitizePostgrestSearchTerm(search);
        if (safeSearch) {
          query = query.or(`full_name.ilike.%${safeSearch}%,phone.ilike.%${safeSearch}%,email.ilike.%${safeSearch}%`);
        }

        const from = (page - 1) * limit;
        const to = from + limit - 1;
        query = query.range(from, to);

        const { data: profiles, count, error } = await query;
        if (error) throw error;

        if (!profiles || profiles.length === 0) {
          const isMockFallbackEnabled = import.meta.env.VITE_ENABLE_MOCK_FALLBACK === "true";
          if (!isMockFallbackEnabled) {
            return {
              customers: [],
              totalCount: 0,
              totalPages: 1,
            };
          }

          let filtered = [...MOCK_CUSTOMERS];
          if (search) {
            const q = search.toLowerCase();
            filtered = filtered.filter(
              (c) =>
                c.full_name.toLowerCase().includes(q) ||
                c.email.toLowerCase().includes(q) ||
                (c.phone && c.phone.includes(q))
            );
          }
          return {
            customers: filtered,
            totalCount: filtered.length,
            totalPages: Math.ceil(filtered.length / limit) || 1,
          };
        }

        // Fetch orders for customer stats & contact info
        const userIds = profiles.map((p: any) => p.id);
        const { data: orders } = await supabase
          .from("orders")
          .select("user_id, total, created_at, email, phone, payment_method, payment_status")
          .in("user_id", userIds)
          .order("created_at", { ascending: false });

        const orderStatsMap: Record<
          string,
          { count: number; spent: number; lastOrder: string | null; latestEmail: string | null; latestPhone: string | null }
        > = {};
        (orders || []).filter(isConfirmedOrCodOrder).forEach((o: any) => {
          if (!orderStatsMap[o.user_id]) {
            orderStatsMap[o.user_id] = { count: 0, spent: 0, lastOrder: null, latestEmail: null, latestPhone: null };
          }
          orderStatsMap[o.user_id].count += 1;
          orderStatsMap[o.user_id].spent += Number(o.total || 0);
          if (!orderStatsMap[o.user_id].latestEmail && o.email) {
            orderStatsMap[o.user_id].latestEmail = o.email;
          }
          if (!orderStatsMap[o.user_id].latestPhone && o.phone) {
            orderStatsMap[o.user_id].latestPhone = o.phone;
          }
          if (!orderStatsMap[o.user_id].lastOrder || o.created_at > orderStatsMap[o.user_id].lastOrder!) {
            orderStatsMap[o.user_id].lastOrder = o.created_at;
          }
        });

        const mapped: AdminCustomerListItem[] = profiles.map((p: any) => {
          const stats = orderStatsMap[p.id] || { count: 0, spent: 0, lastOrder: null, latestEmail: null, latestPhone: null };
          const actualEmail = p.email || stats.latestEmail || "";
          const actualPhone = p.phone || stats.latestPhone || null;

          return {
            id: p.id,
            full_name: p.full_name || "Customer",
            email: actualEmail,
            phone: actualPhone,
            avatar_url: p.avatar_url || p.google_avatar_url || null,
            role: p.role || "customer",
            total_orders: stats.count,
            total_spent: stats.spent,
            joined_date: p.created_at,
            last_order_date: stats.lastOrder,
          };
        });

        return {
          customers: mapped,
          totalCount: count || mapped.length,
          totalPages: Math.ceil((count || mapped.length) / limit) || 1,
        };
      } catch (err: any) {
        console.warn("[useAdminCustomers] Error querying customers:", err.message);
        const isMockFallbackEnabled = import.meta.env.VITE_ENABLE_MOCK_FALLBACK === "true";
        if (!isMockFallbackEnabled) {
          return {
            customers: [],
            totalCount: 0,
            totalPages: 1,
          };
        }

        let filtered = [...MOCK_CUSTOMERS];
        if (search) {
          const q = search.toLowerCase();
          filtered = filtered.filter(
            (c) =>
              c.full_name.toLowerCase().includes(q) ||
              c.email.toLowerCase().includes(q) ||
              (c.phone && c.phone.includes(q))
          );
        }
        return {
          customers: filtered,
          totalCount: filtered.length,
          totalPages: Math.ceil(filtered.length / limit) || 1,
        };
      }
    },
    staleTime: 1000 * 60 * 3,
  });
}

/**
 * Hook to query full detail of a customer profile.
 */
export function useAdminCustomerDetail(customerId?: string) {
  return useQuery({
    queryKey: ["admin", "customers", "detail", customerId],
    enabled: Boolean(customerId),
    queryFn: async (): Promise<AdminCustomerDetailData> => {
      if (!customerId) throw new Error("Customer ID required");

      try {
        const { data: profile, error } = await (supabase.from("profiles") as any)
          .select("*")
          .eq("id", customerId)
          .maybeSingle();

        if (error || !profile) {
          return MOCK_CUSTOMER_DETAIL;
        }

        // Fetch customer's orders
        const { data: orders } = await supabase
          .from("orders")
          .select("*")
          .eq("user_id", customerId)
          .order("created_at", { ascending: false });

        // Fetch customer's addresses
        const { data: addresses } = await supabase
          .from("addresses")
          .select("*")
          .eq("user_id", customerId);

        // Fetch customer's reviews
        const { data: reviews } = await supabase
          .from("reviews")
          .select("*")
          .eq("user_id", customerId)
          .order("created_at", { ascending: false });

        const rawOrders = ((orders || []) as unknown as Order[]).filter(isConfirmedOrCodOrder);
        const rawReviews = (reviews || []) as unknown as Review[];

        const totalSpent = rawOrders.reduce((sum, o) => sum + Number(o.total || 0), 0);
        const latestOrderEmail = rawOrders.find((o) => o.email)?.email;
        const latestOrderPhone = rawOrders.find((o) => o.phone)?.phone;

        return {
          id: profile.id,
          full_name: profile.full_name || "Customer",
          email: profile.email || latestOrderEmail || "",
          phone: profile.phone || latestOrderPhone || null,
          avatar_url: profile.avatar_url,
          role: profile.role || "customer",
          admin_notes: profile.admin_notes || null,
          joined_date: profile.created_at,
          total_spent: totalSpent,
          total_orders: rawOrders.length,
          orders: rawOrders,
          addresses: (addresses || []) as unknown as Address[],
          reviews: rawReviews,
        };
      } catch (err: any) {
        console.warn("[useAdminCustomerDetail] Fallback to mock detail:", err.message);
        return MOCK_CUSTOMER_DETAIL;
      }
    },
    staleTime: 1000 * 60 * 3,
  });
}

/**
 * Hook to update admin notes for a customer.
 */
export function useUpdateCustomerNotes() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ customerId, notes }: { customerId: string; notes: string }) => {
      const { error } = await (supabase.from("profiles") as any)
        .update({ admin_notes: notes, updated_at: new Date().toISOString() })
        .eq("id", customerId);

      if (error) throw new Error(error.message);
      return { customerId, notes };
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["admin", "customers", "detail", variables.customerId],
      });
    },
  });
}
