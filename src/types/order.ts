import type {
  Order,
  OrderItem,
  OrderStatus,
  PaymentStatus,
  PaymentMethod,
  OrderAddressJson,
  Profile,
} from "./database";

export type { OrderStatus, PaymentStatus, PaymentMethod, OrderAddressJson };

/**
 * Complete Order entity with associated line items and optional profile details.
 */
export interface OrderWithItems extends Order {
  items: OrderItem[];
  profile?: Profile | null;
}

export type OrderDetail = OrderWithItems;

/**
 * Payload required to initialize and place a new order.
 */
export interface CreateOrderItemInput {
  product_id: string;
  variant_id?: string | null;
  product_name: string;
  variant_name?: string | null;
  sku?: string | null;
  quantity: number;
  unit_price: number;
  total_price: number;
  image_url?: string | null;
}

export interface CreateOrderInput {
  user_id?: string | null;
  email: string;
  phone: string;
  shipping_address: OrderAddressJson;
  billing_address?: OrderAddressJson | null;
  payment_method: PaymentMethod;
  payment_id?: string | null;
  subtotal: number;
  discount_amount: number;
  shipping_amount: number;
  tax_amount: number;
  total: number;
  currency?: string;
  coupon_code?: string | null;
  notes?: string | null;
  items: CreateOrderItemInput[];
}

/**
 * Order filter parameters for user account history and admin order listings.
 */
export interface OrderFilterParams {
  status?: OrderStatus;
  payment_status?: PaymentStatus;
  search?: string; // Search order_number, email, phone, name
  dateFrom?: string;
  dateTo?: string;
  userId?: string;
  page?: number;
  limit?: number;
  sortBy?: "created_at" | "total" | "status";
  sortOrder?: "asc" | "desc";
}

/**
 * Single step in the customer-facing Order Tracking status timeline.
 */
export interface OrderTimelineStep {
  status: OrderStatus;
  title: string;
  description: string;
  timestamp?: string;
  isCompleted: boolean;
  isCurrent: boolean;
}

/**
 * Response payload from order creation or payment initiation.
 */
export interface OrderPlacementResponse {
  success: boolean;
  order: OrderWithItems;
  paymentSession?: {
    gateway: PaymentMethod;
    orderId: string;
    razorpayOrderId?: string;
    razorpayKeyId?: string;
    amount: number;
    currency: string;
  };
  redirectUrl?: string;
  errorMessage?: string;
}

// ─── RTO & Risk Control Types (PRD Section 18.7) ─────────────
export type {
  RiskTier,
  RtoAction,
  VerificationType,
  VerificationStatus,
  NdrEvent,
} from "./rto";
