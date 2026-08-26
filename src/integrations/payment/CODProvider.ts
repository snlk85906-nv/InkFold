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
import type { IntegrationsSettings } from "@/types/integration";

/**
 * Cash on Delivery (COD) Payment Provider.
 * Allows customers to pay with cash or doorstep UPI upon delivery.
 * PRD Section 12.6.
 */
export class CODProvider implements PaymentProvider {
  name = "cod";

  isEnabled(): boolean {
    return true; // Always available unless store admin disables COD
  }

  async initialize(_settings?: IntegrationsSettings): Promise<void> {
    // No external scripts needed for Cash on Delivery
  }

  cleanup(): void {
    // No cleanup required
  }

  /**
   * Return instant session without third-party network call.
   */
  async createPaymentSession(order: PaymentOrderData): Promise<PaymentSession> {
    return {
      sessionId: order.id,
      providerOrderId: `COD-${order.order_number}`,
      amount: order.amount,
      currency: order.currency || "INR",
      notes: {
        payment_method: "cod",
        order_number: order.order_number,
      },
    };
  }

  /**
   * Immediate success for COD checkout without launching any modal.
   */
  async openCheckout(session: PaymentSession, callbacks: PaymentCallbacks): Promise<void> {
    callbacks.onSuccess({
      orderId: session.sessionId,
      paymentId: "COD-PENDING-COLLECTION",
      providerOrderId: session.providerOrderId,
    });
  }

  /**
   * Verify COD status.
   */
  async verifyPayment(payload: PaymentVerificationInput): Promise<PaymentVerification> {
    return {
      success: true,
      orderId: payload.orderId,
      paymentId: payload.paymentId || "COD",
      message: "Cash on delivery confirmed.",
    };
  }

  /**
   * Refund handling for COD (manual bank transfer / store credit).
   */
  async initiateRefund(_paymentId: string, amount: number): Promise<RefundResult> {
    return {
      success: true,
      refundId: `cod_refund_${Date.now()}`,
      amount,
      message: "COD refund recorded for manual payout.",
    };
  }
}

export const codProvider = new CODProvider();
registerPaymentProvider(codProvider);
