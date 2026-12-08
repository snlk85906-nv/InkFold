import type { Integration } from "../IntegrationManager";
import type { PaymentIntegrationConfig } from "@/types/integration";

/**
 * Standardized order data passed to payment providers.
 */
export interface PaymentOrderData {
  id: string;
  abandonedCartId?: string;
  order_number?: string;
  amount: number; // in INR (Rupees)
  currency?: string;
  email: string;
  phone: string;
  customer_name: string;
  items?: any[];
  shipping_address?: any;
  notes?: Record<string, string>;
}

/**
 * Standardized payment session created before opening payment gateway UI.
 */
export interface PaymentSession {
  sessionId: string;
  abandonedCartId?: string;
  providerOrderId: string;
  amount: number;
  currency: string;
  keyId?: string;
  clientSecret?: string;
  callbackUrl?: string;
  notes?: Record<string, any>;
  [key: string]: any;
}

/**
 * Verification input payload passed back from gateway modal or redirect.
 */
export interface PaymentVerificationInput {
  orderId: string;
  abandonedCartId?: string;
  paymentId: string;
  signature?: string;
  providerOrderId?: string;
  [key: string]: any;
}

/**
 * Standardized verification result after checking signature server-side.
 */
export interface PaymentVerification {
  success: boolean;
  orderId: string;
  orderNumber?: string;
  paymentId?: string;
  message?: string;
  raw?: any;
}

/**
 * Result from initiating a refund via payment gateway.
 */
export interface RefundResult {
  success: boolean;
  refundId?: string;
  amount?: number;
  message?: string;
  raw?: any;
}

/**
 * Callback handlers for modal/redirect-based payment gateways.
 */
export interface PaymentCallbacks {
  onSuccess: (response: PaymentVerificationInput) => Promise<void> | void;
  onFailure: (error: { code?: string; description?: string; message?: string }) => void;
  onDismiss?: () => void;
}

/**
 * Payment Gateway Provider interface.
 * PRD Section 12.6.
 */
export interface PaymentProvider extends Integration {
  /** Create a payment order/session on the gateway */
  createPaymentSession(order: PaymentOrderData): Promise<PaymentSession>;
  /** Open modal or redirect user to provider checkout */
  openCheckout(session: PaymentSession, callbacks: PaymentCallbacks): Promise<void> | void;
  /** Verify payment signature */
  verifyPayment(payload: PaymentVerificationInput | Record<string, any>): Promise<PaymentVerification>;
  /** Initiate a refund for an existing transaction */
  initiateRefund(paymentId: string, amount: number): Promise<RefundResult>;
}

// Registry for instantiated payment providers
const paymentProviders = new Map<string, PaymentProvider>();

/**
 * Register a payment provider instance.
 */
export function registerPaymentProvider(provider: PaymentProvider): void {
  paymentProviders.set(provider.name, provider);
}

/**
 * Retrieve a payment provider by name (e.g. 'razorpay', 'stripe', 'cod').
 */
export function getPaymentProvider(name: string): PaymentProvider | undefined {
  return paymentProviders.get(name);
}

/**
 * Get all registered payment providers.
 */
export function getAllPaymentProviders(): PaymentProvider[] {
  return Array.from(paymentProviders.values());
}
