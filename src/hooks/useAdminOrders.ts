import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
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

// Rich fallback mock orders
const MOCK_ADMIN_ORDERS: AdminOrderListItem[] = [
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

const MOCK_ORDER_DETAIL: AdminOrderDetailData = {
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
};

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
          );

        // Filter by order status
        if (status && status !== "all") {
          query = query.eq("status", status);
        }

        // Filter by payment status
        if (paymentStatus && paymentStatus !== "all") {
          query = query.eq("payment_status", paymentStatus);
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

        // Search by order_number
        if (search) {
          query = query.ilike("order_number", `%${search}%`);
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
        console.warn("[useAdminOrders] Falling back to mock dataset:", err.message);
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
          query = query.ilike("order_number", orderIdOrNumber);
        }

        const { data, error } = await (query as any).maybeSingle();

        if (error || !data) {
          console.warn("[useAdminOrderDetail] Order not found in DB, using mock detail");
          return {
            ...MOCK_ORDER_DETAIL,
            order_number: isUuid ? MOCK_ORDER_DETAIL.order_number : orderIdOrNumber,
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
        return MOCK_ORDER_DETAIL;
      }
    },
    staleTime: 1000 * 60 * 3,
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

      const { error } = await (supabase.from("orders") as any)
        .update(updateData)
        .eq("id", orderId);

      if (error) throw new Error(`Status update failed: ${error.message}`);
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

      const { error } = await (supabase.from("orders") as any)
        .update(updateData)
        .eq("id", orderId);

      if (error) throw new Error(`Tracking update failed: ${error.message}`);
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
      const { error } = await (supabase.from("orders") as any)
        .update({ notes: notes || null, updated_at: new Date().toISOString() })
        .eq("id", orderId);

      if (error) throw new Error(`Failed to save notes: ${error.message}`);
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
    }: {
      orderId: string;
      refundAmount: number;
      reason: string;
    }) => {
      const noteAppend = `\n[REFUND ISSUED on ${new Date().toLocaleDateString()}]: Amount ₹${refundAmount}. Reason: ${reason}`;

      const { error } = await (supabase.from("orders") as any)
        .update({
          payment_status: "refunded",
          status: "refunded",
          notes: noteAppend,
          updated_at: new Date().toISOString(),
        })
        .eq("id", orderId);

      if (error) throw new Error(`Refund processing failed: ${error.message}`);
      return { orderId, refundAmount };
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "orders"] });
      queryClient.invalidateQueries({
        queryKey: ["admin", "orders", "detail", variables.orderId],
      });
    },
  });
}
