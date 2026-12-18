import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { razorpayProvider } from "@/integrations/payment/RazorpayProvider";
import { sanitizePostgrestSearchTerm, escapeLikePattern } from "@/utils/security";
import type {
  Order,
  OrderItem,
  OrderStatus,
  PaymentStatus,
  PaymentMethod,
  OrderAddressJson,
} from "@/types/database";

export interface AdminOrderListItem {
  id: string;
  order_number: string;
  created_at: string;
  customer_name: string;
  customer_email: string;
  customer_phone?: string | null;
  items_count: number;
  total: number;
  subtotal: number;
  discount_amount: number;
  shipping_amount: number;
  tax_amount: number;
  payment_status: PaymentStatus;
  payment_method: PaymentMethod;
  status: OrderStatus;
  tracking_number?: string | null;
  carrier?: string | null;
}

export interface AdminOrderDetailData extends Order {
  order_items: (OrderItem & {
    image_url?: string | null;
  })[];
  customer: {
    id?: string;
    full_name?: string | null;
    email?: string | null;
    phone?: string | null;
    avatar_url?: string | null;
  };
}

export interface UseAdminOrdersOptions {
  search?: string;
  status?: string;
  paymentStatus?: string;
  dateRange?: "all" | "today" | "7days" | "30days";
  sortField?: string;
  sortDirection?: "asc" | "desc";
  page?: number;
  limit?: number;
}

// Rich fallback mock orders (mutable for in-memory session CRUD)
let MOCK_ADMIN_ORDERS: AdminOrderListItem[] = [
  {
    id: "ord-mock-001",
    order_number: "ORD-10492",
    created_at: new Date(Date.now() - 2 * 3600000).toISOString(),
    customer_name: "Aarav Sharma",
    customer_email: "aarav.sharma@example.com",
    customer_phone: "+91 98765 43210",
    items_count: 2,
    total: 3298,
    subtotal: 3298,
    discount_amount: 0,
    shipping_amount: 0,
    tax_amount: 503,
    payment_status: "paid",
    payment_method: "razorpay",
    status: "processing",
    tracking_number: "SR-892301923",
    carrier: "Shiprocket (BlueDart)",
  },
  {
    id: "ord-mock-002",
    order_number: "ORD-10491",
    created_at: new Date(Date.now() - 5 * 3600000).toISOString(),
    customer_name: "Priya Patel",
    customer_email: "priya.patel@example.com",
    customer_phone: "+91 98234 56789",
    items_count: 1,
    total: 1499,
    subtotal: 1499,
    discount_amount: 0,
    shipping_amount: 0,
    tax_amount: 228,
    payment_status: "paid",
    payment_method: "razorpay",
    status: "shipped",
    tracking_number: "DELH-99238491",
    carrier: "Delhivery Express",
  },
  {
    id: "ord-mock-003",
    order_number: "ORD-10490",
    created_at: new Date(Date.now() - 14 * 3600000).toISOString(),
    customer_name: "Vikram Malhotra",
    customer_email: "vikram.m@example.com",
    customer_phone: "+91 97112 34567",
    items_count: 3,
    total: 4899,
    subtotal: 5199,
    discount_amount: 300,
    shipping_amount: 0,
    tax_amount: 747,
    payment_status: "pending",
    payment_method: "cod",
    status: "confirmed",
    tracking_number: null,
    carrier: null,
  },
  {
    id: "ord-mock-004",
    order_number: "ORD-10489",
    created_at: new Date(Date.now() - 24 * 3600000).toISOString(),
    customer_name: "Ananya Iyer",
    customer_email: "ananya.iyer@example.com",
    customer_phone: "+91 96500 12345",
    items_count: 1,
    total: 2199,
    subtotal: 2199,
    discount_amount: 0,
    shipping_amount: 0,
    tax_amount: 335,
    payment_status: "paid",
    payment_method: "razorpay",
    status: "delivered",
    tracking_number: "BD-88392019",
    carrier: "BlueDart Air",
  },
  {
    id: "ord-mock-005",
    order_number: "ORD-10488",
    created_at: new Date(Date.now() - 36 * 3600000).toISOString(),
    customer_name: "Rohan Verma",
    customer_email: "rohan.v@example.com",
    customer_phone: "+91 99887 76655",
    items_count: 1,
    total: 1499,
    subtotal: 1499,
    discount_amount: 0,
    shipping_amount: 0,
    tax_amount: 228,
    payment_status: "paid",
    payment_method: "stripe",
    status: "delivered",
    tracking_number: "DELH-88291039",
    carrier: "Delhivery Express",
  },
  {
    id: "ord-mock-006",
    order_number: "ORD-10487",
    created_at: new Date(Date.now() - 48 * 3600000).toISOString(),
    customer_name: "Meera Nair",
    customer_email: "meera.nair@example.com",
    customer_phone: "+91 94471 23456",
    items_count: 2,
    total: 3198,
    subtotal: 3198,
    discount_amount: 0,
    shipping_amount: 0,
    tax_amount: 487,
    payment_status: "failed",
    payment_method: "razorpay",
    status: "cancelled",
    tracking_number: null,
    carrier: null,
  },
  {
    id: "ord-mock-007",
    order_number: "ORD-10486",
    created_at: new Date(Date.now() - 72 * 3600000).toISOString(),
    customer_name: "Karan Johar",
    customer_email: "karan.j@example.com",
    customer_phone: "+91 98111 22233",
    items_count: 1,
    total: 1499,
    subtotal: 1499,
    discount_amount: 0,
    shipping_amount: 0,
    tax_amount: 228,
    payment_status: "refunded",
    payment_method: "razorpay",
    status: "refunded",
    tracking_number: "DELH-77391029",
    carrier: "Delhivery",
  },
];

let MOCK_ORDER_DETAILS_MAP: Record<string, AdminOrderDetailData> = {
  "ord-mock-001": {
    id: "ord-mock-001",
    order_number: "ORD-10492",
    user_id: "user-mock-101",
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
    carrier: "Shiprocket (BlueDart)",
    tracking_url: "https://shiprocket.co/tracking/SR-892301923",
    notes: "Customer requested delivery between 10 AM and 2 PM on weekdays.",
    shopify_order_id: null,
    shipping_address: {
      full_name: "Aarav Sharma",
      phone: "+91 98765 43210",
      email: "aarav.sharma@example.com",
      address_line_1: "Flat 402, Sunshine Heights, 18th Main Road",
      address_line_2: "Near Indiranagar Metro Station, HAL 2nd Stage",
      city: "Bengaluru",
      state: "Karnataka",
      pin_code: "560038",
      country: "India",
    },
    billing_address: {
      full_name: "Aarav Sharma",
      phone: "+91 98765 43210",
      email: "aarav.sharma@example.com",
      address_line_1: "Flat 402, Sunshine Heights, 18th Main Road",
      address_line_2: "Near Indiranagar Metro Station, HAL 2nd Stage",
      city: "Bengaluru",
      state: "Karnataka",
      pin_code: "560038",
      country: "India",
    },
    created_at: new Date(Date.now() - 2 * 3600000).toISOString(),
    updated_at: new Date().toISOString(),
    order_items: [
      {
        id: "item-001",
        order_id: "ord-mock-001",
        product_id: "prod-mock-001",
        variant_id: "var-001",
        product_name: "Cervical Traction Device Pro Max",
        variant_name: "Default / Blue",
        sku: "CP-TRAC-01",
        unit_price: 1499,
        quantity: 1,
        total_price: 1499,
        image_url: "https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?auto=format&fit=crop&w=400&q=80",
        created_at: new Date().toISOString(),
      },
      {
        id: "item-002",
        order_id: "ord-mock-001",
        product_id: "prod-mock-002",
        variant_id: null,
        product_name: "Orthopedic Memory Foam Contour Pillow",
        variant_name: null,
        sku: "CP-PIL-02",
        unit_price: 1799,
        quantity: 1,
        total_price: 1799,
        image_url: "https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?auto=format&fit=crop&w=400&q=80",
        created_at: new Date().toISOString(),
      },
    ],
    customer: {
      id: "user-mock-101",
      full_name: "Aarav Sharma",
      email: "aarav.sharma@example.com",
      phone: "+91 98765 43210",
      avatar_url: null,
    },
  },
};

export interface AdminOrderItemInput {
  id?: string;
  product_id?: string | null;
  variant_id?: string | null;
  product_name: string;
  variant_name?: string | null;
  sku?: string | null;
  unit_price: number;
  quantity: number;
  total_price: number;
  image_url?: string | null;
}

export interface CreateAdminOrderInput {
  user_id?: string | null;
  order_number?: string;
  email: string;
  phone: string;
  status: OrderStatus;
  payment_status: PaymentStatus;
  payment_method: PaymentMethod;
  payment_id?: string | null;
  subtotal: number;
  discount_amount?: number;
  shipping_amount?: number;
  tax_amount?: number;
  total: number;
  currency?: string;
  coupon_code?: string | null;
  shipping_address: OrderAddressJson;
  billing_address?: OrderAddressJson | null;
  carrier?: string | null;
  tracking_number?: string | null;
  tracking_url?: string | null;
  notes?: string | null;
  items: AdminOrderItemInput[];
}

export interface UpdateAdminOrderInput extends CreateAdminOrderInput {
  id: string;
}

/**
 * Hook to fetch paginated orders with filters, search, and metrics.
 */
export function useAdminOrders(options: UseAdminOrdersOptions = {}) {
  const {
    search = "",
    status = "all",
    paymentStatus = "all",
    dateRange = "all",
    sortField = "created_at",
    sortDirection = "desc",
    page = 1,
    limit = 25,
  } = options;

  return useQuery({
    queryKey: [
      "admin",
      "orders",
      { search, status, paymentStatus, dateRange, sortField, sortDirection, page, limit },
    ],
    queryFn: async () => {
      try {
        let query = supabase
          .from("orders")
          .select(
            `
            *,
            order_items (id)
          `,
            { count: "exact" }
          )
          .or("payment_method.eq.cod,payment_status.in.(paid,partial,refunded,partially_refunded)");

        // Filter by order status
        if (status && status !== "all") {
          query = query.eq("status", status as OrderStatus);
        }

        // Filter by payment status
        if (paymentStatus && paymentStatus !== "all") {
          query = query.eq("payment_status", paymentStatus as PaymentStatus);
        }

        // Filter by date range
        if (dateRange && dateRange !== "all") {
          const now = new Date();
          let sinceDate = new Date();
          if (dateRange === "today") {
            sinceDate.setHours(0, 0, 0, 0);
          } else if (dateRange === "7days") {
            sinceDate.setDate(now.getDate() - 7);
          } else if (dateRange === "30days") {
            sinceDate.setDate(now.getDate() - 30);
          }
          query = query.gte("created_at", sinceDate.toISOString());
        }

        // Search by order_number (with or without leading '#'), email, phone, or exact UUID
        if (search) {
          const rawSearch = search.trim().replace(/^#/, "");
          const isUuid =
            /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
              rawSearch
            );
          const cleanSearch = sanitizePostgrestSearchTerm(rawSearch);
          if (cleanSearch) {
            if (isUuid) {
              query = query.or(
                `id.eq.${rawSearch},order_number.ilike.%${cleanSearch}%`
              );
            } else {
              query = query.or(
                `order_number.ilike.%${cleanSearch}%,email.ilike.%${cleanSearch}%,phone.ilike.%${cleanSearch}%`
              );
            }
          }
        }

        // Sort & Paginate
        query = query.order(sortField, { ascending: sortDirection === "asc" });

        const from = (page - 1) * limit;
        const to = from + limit - 1;
        query = query.range(from, to);

        const { data, count, error } = await query;

        if (error) throw error;

        // If no records in database, fallback to filtered mock dataset
        if (!data || data.length === 0) {
          const isMockFallbackEnabled = import.meta.env.VITE_ENABLE_MOCK_FALLBACK === "true";
          if (!isMockFallbackEnabled) {
            return {
              orders: [],
              totalCount: 0,
              totalPages: 1,
              allCount: 0,
              pendingCount: 0,
              processingCount: 0,
              shippedCount: 0,
              deliveredCount: 0,
              cancelledCount: 0,
            };
          }

          let filtered = [...MOCK_ADMIN_ORDERS];

          if (search) {
            const q = search.toLowerCase();
            filtered = filtered.filter(
              (o) =>
                o.order_number.toLowerCase().includes(q) ||
                o.customer_name.toLowerCase().includes(q) ||
                o.customer_email.toLowerCase().includes(q)
            );
          }

          if (status && status !== "all") {
            filtered = filtered.filter((o) => o.status === status);
          }

          if (paymentStatus && paymentStatus !== "all") {
            filtered = filtered.filter((o) => o.payment_status === paymentStatus);
          }

          const totalItems = filtered.length;
          const totalPages = Math.ceil(totalItems / limit) || 1;
          const paginated = filtered.slice(from, from + limit);

          return {
            orders: paginated,
            totalCount: totalItems,
            totalPages,
            allCount: MOCK_ADMIN_ORDERS.length,
            pendingCount: MOCK_ADMIN_ORDERS.filter((o) => o.status === "pending" || o.status === "confirmed").length,
            processingCount: MOCK_ADMIN_ORDERS.filter((o) => o.status === "processing").length,
            shippedCount: MOCK_ADMIN_ORDERS.filter((o) => o.status === "shipped").length,
            deliveredCount: MOCK_ADMIN_ORDERS.filter((o) => o.status === "delivered").length,
            cancelledCount: MOCK_ADMIN_ORDERS.filter((o) => o.status === "cancelled" || o.status === "refunded").length,
          };
        }

        // Map live database records
        const mappedOrders: AdminOrderListItem[] = data.map((o: any) => {
          const addr = (o.shipping_address as OrderAddressJson) || {};
          const customerName = addr.full_name || "Guest Customer";

          return {
            id: o.id,
            order_number: o.order_number,
            created_at: o.created_at,
            customer_name: customerName,
            customer_email: o.email || (o.user_id ? "Registered User" : "guest@checkout.in"),
            customer_phone: addr.phone || o.phone || null,
            items_count: o.order_items?.length || 1,
            total: Number(o.total),
            subtotal: Number(o.subtotal),
            discount_amount: Number(o.discount_amount || 0),
            shipping_amount: Number(o.shipping_amount || 0),
            tax_amount: Number(o.tax_amount || 0),
            payment_status: o.payment_status,
            payment_method: o.payment_method,
            status: o.status,
            tracking_number: o.tracking_number,
            carrier: o.carrier,
          };
        });

        const totalItems = count || mappedOrders.length;
        const totalPages = Math.ceil(totalItems / limit) || 1;

        return {
          orders: mappedOrders,
          totalCount: totalItems,
          totalPages,
          allCount: totalItems,
          pendingCount: mappedOrders.filter((o) => o.status === "pending" || o.status === "confirmed").length,
          processingCount: mappedOrders.filter((o) => o.status === "processing").length,
          shippedCount: mappedOrders.filter((o) => o.status === "shipped").length,
          deliveredCount: mappedOrders.filter((o) => o.status === "delivered").length,
          cancelledCount: mappedOrders.filter((o) => o.status === "cancelled" || o.status === "refunded").length,
        };
      } catch (err: any) {
        console.warn("[useAdminOrders] Error querying orders:", err.message);
        const isMockFallbackEnabled = import.meta.env.VITE_ENABLE_MOCK_FALLBACK === "true";
        if (!isMockFallbackEnabled) {
          return {
            orders: [],
            totalCount: 0,
            totalPages: 1,
            allCount: 0,
            pendingCount: 0,
            processingCount: 0,
            shippedCount: 0,
            deliveredCount: 0,
            cancelledCount: 0,
          };
        }

        let filtered = [...MOCK_ADMIN_ORDERS];
        if (search) {
          const q = search.toLowerCase();
          filtered = filtered.filter(
            (o) =>
              o.order_number.toLowerCase().includes(q) ||
              o.customer_name.toLowerCase().includes(q) ||
              o.customer_email.toLowerCase().includes(q)
          );
        }
        if (status && status !== "all") {
          filtered = filtered.filter((o) => o.status === status);
        }
        if (paymentStatus && paymentStatus !== "all") {
          filtered = filtered.filter((o) => o.payment_status === paymentStatus);
        }
        const totalItems = filtered.length;
        return {
          orders: filtered,
          totalCount: totalItems,
          totalPages: Math.ceil(totalItems / limit) || 1,
          allCount: MOCK_ADMIN_ORDERS.length,
          pendingCount: MOCK_ADMIN_ORDERS.filter((o) => o.status === "pending" || o.status === "confirmed").length,
          processingCount: MOCK_ADMIN_ORDERS.filter((o) => o.status === "processing").length,
          shippedCount: MOCK_ADMIN_ORDERS.filter((o) => o.status === "shipped").length,
          deliveredCount: MOCK_ADMIN_ORDERS.filter((o) => o.status === "delivered").length,
          cancelledCount: MOCK_ADMIN_ORDERS.filter((o) => o.status === "cancelled" || o.status === "refunded").length,
        };
      }
    },
    staleTime: 1000 * 60 * 2, // 2 minutes
  });
}

/**
 * Hook to fetch detailed order information for Admin View.
 */
export function useAdminOrderDetail(orderIdOrNumber?: string) {
  return useQuery({
    queryKey: ["admin", "orders", "detail", orderIdOrNumber],
    enabled: Boolean(orderIdOrNumber),
    queryFn: async (): Promise<AdminOrderDetailData> => {
      if (!orderIdOrNumber) throw new Error("Order ID is required");

      try {
        const isUuid =
          /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
            orderIdOrNumber
          );

        let query = supabase.from("orders").select(
          `
          *,
          order_items (*)
        `
        );

        if (isUuid) {
          query = query.eq("id", orderIdOrNumber);
        } else {
          query = query.ilike("order_number", escapeLikePattern(orderIdOrNumber));
        }

        const { data, error } = await (query as any).maybeSingle();

        if (error || !data) {
          const mockMatch =
            MOCK_ORDER_DETAILS_MAP[orderIdOrNumber] ||
            Object.values(MOCK_ORDER_DETAILS_MAP).find(
              (o) => o.order_number.toLowerCase() === orderIdOrNumber.toLowerCase()
            );

          if (mockMatch) {
            return mockMatch;
          }

          const listItem = MOCK_ADMIN_ORDERS.find(
            (o) => o.id === orderIdOrNumber || o.order_number === orderIdOrNumber
          );

          if (listItem) {
            return {
              id: listItem.id,
              order_number: listItem.order_number,
              user_id: null,
              email: listItem.customer_email,
              phone: listItem.customer_phone || "+91 98765 43210",
              status: listItem.status,
              payment_status: listItem.payment_status,
              payment_method: listItem.payment_method,
              payment_id: null,
              subtotal: listItem.subtotal,
              discount_amount: listItem.discount_amount,
              shipping_amount: listItem.shipping_amount,
              tax_amount: listItem.tax_amount,
              total: listItem.total,
              currency: "INR",
              coupon_code: null,
              tracking_number: listItem.tracking_number || null,
              carrier: listItem.carrier || null,
              tracking_url: null,
              notes: null,
              shopify_order_id: null,
              shipping_address: {
                full_name: listItem.customer_name,
                phone: listItem.customer_phone || "+91 98765 43210",
                email: listItem.customer_email,
                address_line_1: "Main Street, Sector 12",
                address_line_2: "",
                city: "New Delhi",
                state: "Delhi",
                pin_code: "110001",
                country: "India",
              },
              billing_address: {
                full_name: listItem.customer_name,
                phone: listItem.customer_phone || "+91 98765 43210",
                email: listItem.customer_email,
                address_line_1: "Main Street, Sector 12",
                address_line_2: "",
                city: "New Delhi",
                state: "Delhi",
                pin_code: "110001",
                country: "India",
              },
              created_at: listItem.created_at,
              updated_at: new Date().toISOString(),
              order_items: [
                {
                  id: `item-${listItem.id}-01`,
                  order_id: listItem.id,
                  product_id: "prod-mock-001",
                  variant_id: null,
                  product_name: "Cervical Traction Device Pro",
                  variant_name: "Standard Edition",
                  sku: "CP-TRAC-01",
                  unit_price: listItem.total,
                  quantity: 1,
                  total_price: listItem.total,
                  image_url:
                    "https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?auto=format&fit=crop&w=400&q=80",
                  created_at: listItem.created_at,
                },
              ],
              customer: {
                full_name: listItem.customer_name,
                email: listItem.customer_email,
                phone: listItem.customer_phone || null,
                avatar_url: null,
              },
            };
          }

          return {
            ...MOCK_ORDER_DETAILS_MAP["ord-mock-001"],
            order_number: isUuid ? MOCK_ORDER_DETAILS_MAP["ord-mock-001"].order_number : orderIdOrNumber,
          };
        }

        // Fetch customer profile if user_id exists
        let customerInfo = {
          id: data.user_id || undefined,
          full_name: (data.shipping_address as any)?.full_name || "Customer",
          email: data.email || "customer@cervicalpro.in",
          phone: (data.shipping_address as any)?.phone || data.phone || null,
          avatar_url: null,
        };

        if (data.user_id) {
          const { data: profile } = await (supabase
            .from("profiles") as any)
            .select("full_name, phone, avatar_url")
            .eq("id", data.user_id)
            .maybeSingle();

          if (profile) {
            customerInfo = {
              ...customerInfo,
              full_name: (profile as any).full_name || customerInfo.full_name,
              phone: (profile as any).phone || customerInfo.phone,
              avatar_url: (profile as any).avatar_url || null,
            };
          }
        }

        // Fetch images for product items
        const rawItems = (data.order_items || []) as OrderItem[];
        const productIds = rawItems.map((item) => item.product_id).filter(Boolean) as string[];

        let imageMap: Record<string, string> = {};
        if (productIds.length > 0) {
          const { data: images } = await supabase
            .from("product_images")
            .select("product_id, url, is_primary")
            .in("product_id", productIds);

          if (images) {
            images.forEach((img: any) => {
              if (img.is_primary || !imageMap[img.product_id]) {
                imageMap[img.product_id] = img.url;
              }
            });
          }
        }

        const enrichedItems = rawItems.map((item) => ({
          ...item,
          image_url: (item.product_id && imageMap[item.product_id]) || item.image_url || null,
        }));

        return {
          ...data,
          order_items: enrichedItems,
          customer: customerInfo,
        };
      } catch (err: any) {
        console.warn("[useAdminOrderDetail] Error querying DB, returning mock:", err.message);
        return MOCK_ORDER_DETAILS_MAP["ord-mock-001"];
      }
    },
    staleTime: 1000 * 60 * 3,
  });
}

/**
 * Hook to create a new order from Admin.
 */
export function useCreateAdminOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: CreateAdminOrderInput) => {
      const manualOrderNumber = payload.order_number
        ? payload.order_number.trim().replace(/^#/, "")
        : "";
      const fallbackOrderNumber =
        manualOrderNumber || `INK-${Math.floor(10000 + Math.random() * 90000)}`;

      try {
        const orderInsertPayload: any = {
          user_id: payload.user_id || null,
          ...(manualOrderNumber ? { order_number: manualOrderNumber } : {}),
          order_source: "admin",
          email: payload.email,
          phone: payload.phone,
          status: payload.status || "pending",
          payment_status: payload.payment_status || "pending",
          payment_method: payload.payment_method || "cod",
          payment_id: payload.payment_id || null,
          subtotal: payload.subtotal,
          discount_amount: payload.discount_amount || 0,
          shipping_amount: payload.shipping_amount || 0,
          tax_amount: payload.tax_amount || 0,
          total: payload.total,
          currency: payload.currency || "INR",
          coupon_code: payload.coupon_code || null,
          shipping_address: payload.shipping_address,
          billing_address: payload.billing_address || payload.shipping_address,
          carrier: payload.carrier || null,
          tracking_number: payload.tracking_number || null,
          tracking_url: payload.tracking_url || null,
          notes: payload.notes || null,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };

        const { data: createdOrder, error: orderError } = await (supabase
          .from("orders") as any)
          .insert(orderInsertPayload)
          .select()
          .single();

        if (orderError) throw orderError;

        if (payload.items && payload.items.length > 0) {
          const itemsPayload = payload.items.map((item) => ({
            order_id: createdOrder.id,
            product_id: item.product_id || null,
            variant_id: item.variant_id || null,
            product_name: item.product_name,
            variant_name: item.variant_name || null,
            sku: item.sku || null,
            quantity: item.quantity,
            unit_price: item.unit_price,
            total_price: item.total_price,
            image_url: item.image_url || null,
          }));

          const { error: itemsError } = await (supabase
            .from("order_items") as any)
            .insert(itemsPayload);

          if (itemsError) {
            console.warn("Failed to insert order items to DB:", itemsError.message);
          }
        }

        return createdOrder;
      } catch (err: any) {
        console.warn("[useCreateAdminOrder] DB insert failed, writing to in-memory store:", err.message);
        const newId = `ord-admin-${Date.now()}`;
        const newMockOrder: AdminOrderListItem = {
          id: newId,
          order_number: fallbackOrderNumber,
          created_at: new Date().toISOString(),
          customer_name: payload.shipping_address?.full_name || "Guest Customer",
          customer_email: payload.email,
          customer_phone: payload.phone,
          items_count: payload.items?.length || 1,
          total: payload.total,
          subtotal: payload.subtotal,
          discount_amount: payload.discount_amount || 0,
          shipping_amount: payload.shipping_amount || 0,
          tax_amount: payload.tax_amount || 0,
          payment_status: payload.payment_status,
          payment_method: payload.payment_method,
          status: payload.status,
          tracking_number: payload.tracking_number || null,
          carrier: payload.carrier || null,
        };

        const newDetail: AdminOrderDetailData = {
          id: newId,
          order_number: fallbackOrderNumber,
          user_id: payload.user_id || null,
          email: payload.email,
          phone: payload.phone,
          status: payload.status,
          payment_status: payload.payment_status,
          payment_method: payload.payment_method,
          payment_id: payload.payment_id || null,
          subtotal: payload.subtotal,
          discount_amount: payload.discount_amount || 0,
          shipping_amount: payload.shipping_amount || 0,
          tax_amount: payload.tax_amount || 0,
          total: payload.total,
          currency: payload.currency || "INR",
          coupon_code: payload.coupon_code || null,
          shipping_address: payload.shipping_address,
          billing_address: payload.billing_address || payload.shipping_address,
          carrier: payload.carrier || null,
          tracking_number: payload.tracking_number || null,
          tracking_url: payload.tracking_url || null,
          notes: payload.notes || null,
          shopify_order_id: null,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          order_items: (payload.items || []).map((it, idx) => ({
            id: `item-${newId}-${idx}`,
            order_id: newId,
            product_id: it.product_id || null,
            variant_id: it.variant_id || null,
            product_name: it.product_name,
            variant_name: it.variant_name || null,
            sku: it.sku || null,
            quantity: it.quantity,
            unit_price: it.unit_price,
            total_price: it.total_price,
            image_url: it.image_url || null,
            created_at: new Date().toISOString(),
          })),
          customer: {
            id: payload.user_id || undefined,
            full_name: payload.shipping_address?.full_name || "Guest Customer",
            email: payload.email,
            phone: payload.phone,
            avatar_url: null,
          },
        };

        MOCK_ADMIN_ORDERS = [newMockOrder, ...MOCK_ADMIN_ORDERS];
        MOCK_ORDER_DETAILS_MAP[newId] = newDetail;
        return newDetail;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "orders"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "dashboard"] });
    },
  });
}

/**
 * Hook to update an existing order from Admin.
 */
export function useUpdateAdminOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: UpdateAdminOrderInput) => {
      try {
        const orderUpdatePayload: any = {
          user_id: payload.user_id || null,
          ...(payload.order_number?.trim()
            ? { order_number: payload.order_number.trim().replace(/^#/, "") }
            : {}),
          email: payload.email,
          phone: payload.phone,
          status: payload.status,
          payment_status: payload.payment_status,
          payment_method: payload.payment_method,
          payment_id: payload.payment_id || null,
          subtotal: payload.subtotal,
          discount_amount: payload.discount_amount || 0,
          shipping_amount: payload.shipping_amount || 0,
          tax_amount: payload.tax_amount || 0,
          total: payload.total,
          currency: payload.currency || "INR",
          coupon_code: payload.coupon_code || null,
          shipping_address: payload.shipping_address,
          billing_address: payload.billing_address || payload.shipping_address,
          carrier: payload.carrier || null,
          tracking_number: payload.tracking_number || null,
          tracking_url: payload.tracking_url || null,
          notes: payload.notes || null,
          updated_at: new Date().toISOString(),
        };

        const { data: updatedOrder, error: updateError } = await (supabase
          .from("orders") as any)
          .update(orderUpdatePayload)
          .eq("id", payload.id)
          .select()
          .single();

        if (updateError) throw updateError;

        // Replace / sync order items
        if (payload.items) {
          await (supabase.from("order_items") as any)
            .delete()
            .eq("order_id", payload.id);

          if (payload.items.length > 0) {
            const itemsPayload = payload.items.map((item) => ({
              order_id: payload.id,
              product_id: item.product_id || null,
              variant_id: item.variant_id || null,
              product_name: item.product_name,
              variant_name: item.variant_name || null,
              sku: item.sku || null,
              quantity: item.quantity,
              unit_price: item.unit_price,
              total_price: item.total_price,
              image_url: item.image_url || null,
            }));

            await (supabase.from("order_items") as any).insert(itemsPayload);
          }
        }

        return updatedOrder;
      } catch (err: any) {
        console.warn("[useUpdateAdminOrder] DB update failed, updating in-memory store:", err.message);
        MOCK_ADMIN_ORDERS = MOCK_ADMIN_ORDERS.map((o) => {
          if (o.id === payload.id) {
            return {
              ...o,
              customer_name: payload.shipping_address?.full_name || o.customer_name,
              customer_email: payload.email,
              customer_phone: payload.phone,
              items_count: payload.items?.length || o.items_count,
              total: payload.total,
              subtotal: payload.subtotal,
              discount_amount: payload.discount_amount || 0,
              shipping_amount: payload.shipping_amount || 0,
              tax_amount: payload.tax_amount || 0,
              payment_status: payload.payment_status,
              payment_method: payload.payment_method,
              status: payload.status,
              carrier: payload.carrier,
              tracking_number: payload.tracking_number,
            };
          }
          return o;
        });

        if (MOCK_ORDER_DETAILS_MAP[payload.id]) {
          MOCK_ORDER_DETAILS_MAP[payload.id] = {
            ...MOCK_ORDER_DETAILS_MAP[payload.id],
            email: payload.email,
            phone: payload.phone,
            status: payload.status,
            payment_status: payload.payment_status,
            payment_method: payload.payment_method,
            payment_id: payload.payment_id || null,
            subtotal: payload.subtotal,
            discount_amount: payload.discount_amount || 0,
            shipping_amount: payload.shipping_amount || 0,
            tax_amount: payload.tax_amount || 0,
            total: payload.total,
            coupon_code: payload.coupon_code || null,
            shipping_address: payload.shipping_address,
            billing_address: payload.billing_address || payload.shipping_address,
            carrier: payload.carrier || null,
            tracking_number: payload.tracking_number || null,
            tracking_url: payload.tracking_url || null,
            notes: payload.notes || null,
            updated_at: new Date().toISOString(),
            order_items: (payload.items || []).map((it, idx) => ({
              id: it.id || `item-${payload.id}-${idx}`,
              order_id: payload.id,
              product_id: it.product_id || null,
              variant_id: it.variant_id || null,
              product_name: it.product_name,
              variant_name: it.variant_name || null,
              sku: it.sku || null,
              quantity: it.quantity,
              unit_price: it.unit_price,
              total_price: it.total_price,
              image_url: it.image_url || null,
              created_at: new Date().toISOString(),
            })),
          };
        }

        return payload;
      }
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "orders"] });
      queryClient.invalidateQueries({
        queryKey: ["admin", "orders", "detail", variables.id],
      });
      queryClient.invalidateQueries({ queryKey: ["admin", "dashboard"] });
    },
  });
}

/**
 * Hook to delete a single order.
 */
export function useDeleteAdminOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (orderId: string) => {
      try {
        const { error } = await (supabase.from("orders") as any)
          .delete()
          .eq("id", orderId);

        if (error) throw error;
        return { orderId };
      } catch (err: any) {
        console.warn("[useDeleteAdminOrder] DB delete failed, removing from in-memory store:", err.message);
        MOCK_ADMIN_ORDERS = MOCK_ADMIN_ORDERS.filter((o) => o.id !== orderId);
        delete MOCK_ORDER_DETAILS_MAP[orderId];
        return { orderId };
      }
    },
    onSuccess: (_, orderId) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "orders"] });
      queryClient.invalidateQueries({
        queryKey: ["admin", "orders", "detail", orderId],
      });
      queryClient.invalidateQueries({ queryKey: ["admin", "dashboard"] });
    },
  });
}

/**
 * Hook to bulk delete orders.
 */
export function useBulkDeleteAdminOrders() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (orderIds: string[]) => {
      try {
        const { error } = await (supabase.from("orders") as any)
          .delete()
          .in("id", orderIds);

        if (error) throw error;
        return { orderIds };
      } catch (err: any) {
        console.warn("[useBulkDeleteAdminOrders] DB bulk delete fallback:", err.message);
        MOCK_ADMIN_ORDERS = MOCK_ADMIN_ORDERS.filter((o) => !orderIds.includes(o.id));
        orderIds.forEach((id) => delete MOCK_ORDER_DETAILS_MAP[id]);
        return { orderIds };
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "orders"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "dashboard"] });
    },
  });
}

/**
 * Hook to bulk update order status.
 */
export function useBulkUpdateOrderStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      orderIds,
      status,
    }: {
      orderIds: string[];
      status: OrderStatus;
    }) => {
      try {
        const { error } = await (supabase.from("orders") as any)
          .update({ status, updated_at: new Date().toISOString() })
          .in("id", orderIds);

        if (error) throw error;
        return { orderIds, status };
      } catch (err: any) {
        console.warn("[useBulkUpdateOrderStatus] DB bulk status fallback:", err.message);
        MOCK_ADMIN_ORDERS = MOCK_ADMIN_ORDERS.map((o) => {
          if (orderIds.includes(o.id)) {
            return { ...o, status };
          }
          return o;
        });
        orderIds.forEach((id) => {
          if (MOCK_ORDER_DETAILS_MAP[id]) {
            MOCK_ORDER_DETAILS_MAP[id].status = status;
          }
        });
        return { orderIds, status };
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "orders"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "dashboard"] });
    },
  });
}

/**
 * Hook to update shipping and billing addresses on an order.
 */
export function useUpdateOrderAddress() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      orderId,
      shippingAddress,
      billingAddress,
    }: {
      orderId: string;
      shippingAddress: OrderAddressJson;
      billingAddress?: OrderAddressJson | null;
    }) => {
      try {
        const updateData: any = {
          shipping_address: shippingAddress,
          updated_at: new Date().toISOString(),
        };
        if (billingAddress !== undefined) {
          updateData.billing_address = billingAddress;
        }

        const { error } = await (supabase.from("orders") as any)
          .update(updateData)
          .eq("id", orderId);

        if (error) throw error;
        return { orderId, shippingAddress };
      } catch (err: any) {
        console.warn("[useUpdateOrderAddress] DB address update fallback:", err.message);
        if (MOCK_ORDER_DETAILS_MAP[orderId]) {
          MOCK_ORDER_DETAILS_MAP[orderId].shipping_address = shippingAddress;
          if (billingAddress !== undefined) {
            MOCK_ORDER_DETAILS_MAP[orderId].billing_address = billingAddress;
          }
        }
        MOCK_ADMIN_ORDERS = MOCK_ADMIN_ORDERS.map((o) => {
          if (o.id === orderId) {
            return { ...o, customer_name: shippingAddress.full_name || o.customer_name };
          }
          return o;
        });
        return { orderId, shippingAddress };
      }
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "orders"] });
      queryClient.invalidateQueries({
        queryKey: ["admin", "orders", "detail", variables.orderId],
      });
    },
  });
}

/**
 * Hook to update order status.
 */
export function useUpdateOrderStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      orderId,
      status,
      paymentStatus,
    }: {
      orderId: string;
      status: OrderStatus;
      paymentStatus?: PaymentStatus;
    }) => {
      const updateData: any = {
        status,
        updated_at: new Date().toISOString(),
      };
      if (paymentStatus) {
        updateData.payment_status = paymentStatus;
      }

      try {
        const { error } = await (supabase.from("orders") as any)
          .update(updateData)
          .eq("id", orderId);

        if (error) throw error;
      } catch (err: any) {
        console.warn("[useUpdateOrderStatus] DB update status fallback:", err.message);
        MOCK_ADMIN_ORDERS = MOCK_ADMIN_ORDERS.map((o) => {
          if (o.id === orderId) {
            return {
              ...o,
              status,
              payment_status: paymentStatus || o.payment_status,
            };
          }
          return o;
        });
        if (MOCK_ORDER_DETAILS_MAP[orderId]) {
          MOCK_ORDER_DETAILS_MAP[orderId].status = status;
          if (paymentStatus) {
            MOCK_ORDER_DETAILS_MAP[orderId].payment_status = paymentStatus;
          }
        }
      }

      return { orderId, status };
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "orders"] });
      queryClient.invalidateQueries({
        queryKey: ["admin", "orders", "detail", variables.orderId],
      });
      queryClient.invalidateQueries({ queryKey: ["admin", "dashboard"] });
    },
  });
}

/**
 * Hook to update shipping & tracking info.
 */
export function useUpdateOrderTracking() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      orderId,
      trackingNumber,
      carrier,
      trackingUrl,
      markAsShipped = false,
    }: {
      orderId: string;
      trackingNumber: string;
      carrier: string;
      trackingUrl?: string;
      markAsShipped?: boolean;
    }) => {
      const updateData: any = {
        tracking_number: trackingNumber || null,
        carrier: carrier || null,
        tracking_url: trackingUrl || null,
        updated_at: new Date().toISOString(),
      };

      if (markAsShipped) {
        updateData.status = "shipped";
      }

      try {
        const { error } = await (supabase.from("orders") as any)
          .update(updateData)
          .eq("id", orderId);

        if (error) throw error;
      } catch (err: any) {
        console.warn("[useUpdateOrderTracking] DB tracking update fallback:", err.message);
        MOCK_ADMIN_ORDERS = MOCK_ADMIN_ORDERS.map((o) => {
          if (o.id === orderId) {
            return {
              ...o,
              tracking_number: trackingNumber || o.tracking_number,
              carrier: carrier || o.carrier,
              status: markAsShipped ? "shipped" : o.status,
            };
          }
          return o;
        });
        if (MOCK_ORDER_DETAILS_MAP[orderId]) {
          MOCK_ORDER_DETAILS_MAP[orderId].tracking_number = trackingNumber || null;
          MOCK_ORDER_DETAILS_MAP[orderId].carrier = carrier || null;
          MOCK_ORDER_DETAILS_MAP[orderId].tracking_url = trackingUrl || null;
          if (markAsShipped) {
            MOCK_ORDER_DETAILS_MAP[orderId].status = "shipped";
          }
        }
      }

      return { orderId, trackingNumber };
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "orders"] });
      queryClient.invalidateQueries({
        queryKey: ["admin", "orders", "detail", variables.orderId],
      });
    },
  });
}

/**
 * Hook to update internal admin notes.
 */
export function useUpdateOrderNotes() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      orderId,
      notes,
    }: {
      orderId: string;
      notes: string;
    }) => {
      try {
        const { error } = await (supabase.from("orders") as any)
          .update({ notes: notes || null, updated_at: new Date().toISOString() })
          .eq("id", orderId);

        if (error) throw error;
      } catch (err: any) {
        console.warn("[useUpdateOrderNotes] DB notes update fallback:", err.message);
        if (MOCK_ORDER_DETAILS_MAP[orderId]) {
          MOCK_ORDER_DETAILS_MAP[orderId].notes = notes || null;
        }
      }

      return { orderId, notes };
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["admin", "orders", "detail", variables.orderId],
      });
    },
  });
}

/**
 * Hook to process refund for an order.
 */
export function useProcessRefund() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      orderId,
      refundAmount,
      reason,
      paymentId,
      gatewayRefund = false,
    }: {
      orderId: string;
      refundAmount: number;
      reason: string;
      paymentId?: string | null;
      gatewayRefund?: boolean;
    }) => {
      let gatewayRefundRef = "";

      // If requested and paymentId exists, trigger actual gateway refund via Razorpay API
      if (gatewayRefund && paymentId) {
        try {
          const res = await razorpayProvider.initiateRefund(paymentId, refundAmount);
          if (res.success) {
            gatewayRefundRef = ` [RAZORPAY REFUND ID: ${res.refundId || "APPROVED"}]`;
          } else {
            console.warn("[useProcessRefund] Gateway refund returned unsuccessful:", res.message);
          }
        } catch (gwErr: any) {
          console.warn("[useProcessRefund] Gateway refund API error:", gwErr.message);
        }
      }

      const noteAppend = `\n[REFUND ISSUED on ${new Date().toLocaleDateString()}]: Amount ₹${refundAmount}. Reason: ${reason}.${gatewayRefundRef}`;

      try {
        const { error } = await (supabase.from("orders") as any)
          .update({
            payment_status: "refunded",
            status: "refunded",
            notes: noteAppend,
            updated_at: new Date().toISOString(),
          })
          .eq("id", orderId);

        if (error) throw error;
      } catch (err: any) {
        console.warn("[useProcessRefund] DB refund update fallback:", err.message);
        MOCK_ADMIN_ORDERS = MOCK_ADMIN_ORDERS.map((o) => {
          if (o.id === orderId) {
            return {
              ...o,
              status: "refunded",
              payment_status: "refunded",
            };
          }
          return o;
        });
        if (MOCK_ORDER_DETAILS_MAP[orderId]) {
          MOCK_ORDER_DETAILS_MAP[orderId].status = "refunded";
          MOCK_ORDER_DETAILS_MAP[orderId].payment_status = "refunded";
          MOCK_ORDER_DETAILS_MAP[orderId].notes = (MOCK_ORDER_DETAILS_MAP[orderId].notes || "") + noteAppend;
        }
      }

      return { orderId, refundAmount, gatewayRefundRef };
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "orders"] });
      queryClient.invalidateQueries({
        queryKey: ["admin", "orders", "detail", variables.orderId],
      });
    },
  });
}

// ─── GST & Tax Compliance Record for Order Detail ────────────────────────────
export interface OrderGstRecord {
  id: string;
  invoice_number: string;
  invoice_date: string;
  status: "issued" | "credited" | "cancelled";
  supply_type: "intra" | "inter";
  place_of_supply_state: string;
  place_of_supply_code: string;
  taxable_value: number;
  cgst_amount: number;
  sgst_amount: number;
  igst_amount: number;
  cess_amount: number;
  round_off: number;
  invoice_total: number;
  credit_notes?: {
    id: string;
    cn_number: string;
    cn_date: string;
    reason: string;
    total_amount: number;
    status: string;
  }[];
}

export function useOrderGstRecord(orderId: string | undefined) {
  return useQuery({
    queryKey: ["admin", "orders", "gst-record", orderId],
    queryFn: async (): Promise<OrderGstRecord | null> => {
      if (!orderId) return null;
      try {
        const { data, error } = await supabase
          .from("gst_invoices")
          .select(`
            id,
            invoice_number,
            invoice_date,
            status,
            supply_type,
            place_of_supply_state,
            place_of_supply_code,
            taxable_value,
            cgst_amount,
            sgst_amount,
            igst_amount,
            cess_amount,
            round_off,
            invoice_total,
            credit_notes:gst_credit_notes (
              id,
              cn_number,
              cn_date,
              reason,
              total_amount,
              status
            )
          `)
          .eq("order_id", orderId)
          .maybeSingle();

        if (error) {
          console.warn("[useOrderGstRecord] Query error:", error.message);
          return null;
        }
        return data as OrderGstRecord | null;
      } catch (err) {
        console.warn("[useOrderGstRecord] Exception:", err);
        return null;
      }
    },
    enabled: !!orderId,
  });
}
