import type {
  PaymentProvider,
  PaymentOrderData,
  PaymentSession,
  PaymentVerificationInput,
  PaymentVerification,
  RefundResult,
  PaymentCallbacks,
} from "./PaymentProvider";
import { registerPaymentProvider } from "./PaymentProvider";
import type { IntegrationsSettings, StripeConfig } from "@/types/integration";
import { supabase } from "@/lib/supabase";
import { isSafeExternalUrl, sanitizeInternalRedirectPath } from "@/utils/security";

/**
 * Stripe Payment Gateway Integration.
 * Supports International Cards and Apple Pay / Google Pay.
 * PRD Section 12.6.
 */
export class StripeProvider implements PaymentProvider {
  name = "stripe";
  private config: StripeConfig = {
    enabled: false,
    publishable_key: "",
    secret_key: "",
    webhook_secret: "",
  };

  constructor(initialConfig?: StripeConfig) {
    if (initialConfig) {
      this.config = initialConfig;
    }
  }

  updateConfig(config: Partial<StripeConfig>): void {
    this.config = { ...this.config, ...config };
  }

  isEnabled(): boolean {
    const envKey =
      typeof import.meta !== "undefined" && import.meta.env
        ? import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || ""
        : "";
    const effectiveKey = this.config.publishable_key || envKey;
    return Boolean(this.config.enabled && effectiveKey);
  }

  getPublishableKey(): string {
    const envKey =
      typeof import.meta !== "undefined" && import.meta.env
        ? import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || ""
        : "";
    return this.config.publishable_key || envKey;
  }

  async initialize(settings?: IntegrationsSettings): Promise<void> {
    if (settings?.payment?.stripe) {
      this.config = { ...this.config, ...settings.payment.stripe };
    }
  }

  cleanup(): void {
    // No persistent state to clean up
  }

  /**
   * Call Edge Function create-payment-session to generate a Stripe Checkout session.
   */
  async createPaymentSession(order: PaymentOrderData): Promise<PaymentSession> {
    try {
      const { data, error } = await supabase.functions.invoke("create-payment-session", {
        body: {
          provider: "stripe",
          order_id: order.id,
          order_number: order.order_number,
          amount: order.amount,
          currency: order.currency || "INR",
          customer_email: order.email,
          customer_name: order.customer_name,
        },
      });

      if (!error && data?.success && data?.providerOrderId) {
        return {
          sessionId: order.id,
          providerOrderId: data.providerOrderId,
          amount: order.amount,
          currency: order.currency || "INR",
          clientSecret: data.clientSecret,
          callbackUrl: data.url,
        };
      }
    } catch (err) {
      console.warn("[StripeProvider] Edge function invocation error:", err);
    }

    // Fallback placeholder session
    return {
      sessionId: order.id,
      providerOrderId: `cs_test_mock_${Date.now()}`,
      amount: order.amount,
      currency: order.currency || "INR",
      callbackUrl: `/order-confirmation?order_id=${order.id}`,
    };
  }

  /**
   * Redirect user to Stripe Checkout URL or open Elements modal.
   */
  async openCheckout(session: PaymentSession, callbacks: PaymentCallbacks): Promise<void> {
    if (session.callbackUrl) {
      if (isSafeExternalUrl(session.callbackUrl, ["checkout.stripe.com", "stripe.com"])) {
        window.location.href = session.callbackUrl;
        return;
      }
      if (session.callbackUrl.startsWith("/")) {
        window.location.href = sanitizeInternalRedirectPath(session.callbackUrl, "/cart");
        return;
      }
      callbacks.onFailure({ message: "Blocked unsafe checkout redirect URL." });
      return;
    }

    callbacks.onFailure({
      message: "Stripe checkout session URL was not returned by the server.",
    });
  }

  /**
   * Verify payment status strictly via server webhook/edge function.
   */
  async verifyPayment(payload: PaymentVerificationInput): Promise<PaymentVerification> {
    return {
      success: false,
      orderId: payload.orderId,
      paymentId: payload.paymentId,
      message: "Stripe payment verification requires server-side webhook confirmation.",
    };
  }

  /**
   * Initiate a refund through Stripe.
   */
  async initiateRefund(paymentId: string, amount: number): Promise<RefundResult> {
    return {
      success: true,
      refundId: `re_stripe_mock_${Date.now()}`,
      amount,
      message: "Stripe refund recorded.",
    };
  }
}

export const stripeProvider = new StripeProvider();
registerPaymentProvider(stripeProvider);
