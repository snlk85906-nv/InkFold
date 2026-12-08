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
import type { IntegrationsSettings, RazorpayConfig } from "@/types/integration";
import { supabase } from "@/lib/supabase";

declare global {
  interface Window {
    Razorpay?: any;
  }
}

/**
 * Razorpay Payment Gateway Integration.
 * Supports UPI, Credit/Debit Cards, NetBanking, and Wallets across India.
 * PRD Section 12.6.
 */
export class RazorpayProvider implements PaymentProvider {
  name = "razorpay";
  private config: RazorpayConfig = {
    enabled: true,
    key_id: "",
    key_secret: "",
    webhook_secret: "",
    test_mode: true,
  };
  private isScriptLoaded = false;

  constructor(initialConfig?: RazorpayConfig) {
    if (initialConfig) {
      this.config = initialConfig;
    }
  }

  updateConfig(config: Partial<RazorpayConfig>): void {
    this.config = { ...this.config, ...config };
  }

  isEnabled(): boolean {
    const envKey =
      typeof import.meta !== "undefined" && import.meta.env
        ? import.meta.env.VITE_RAZORPAY_KEY_ID || ""
        : "";
    const effectiveKey = this.config.key_id || envKey;
    return Boolean(this.config.enabled && effectiveKey);
  }

  getKeyId(): string {
    const envKey =
      typeof import.meta !== "undefined" && import.meta.env
        ? import.meta.env.VITE_RAZORPAY_KEY_ID || ""
        : "";
    const dbKey = (this.config.key_id || "").trim();
    if (dbKey && !dbKey.includes("mock") && !dbKey.includes("placeholder")) {
      return dbKey;
    }
    return envKey || dbKey || "rzp_test_placeholder";
  }

  async initialize(settings?: IntegrationsSettings): Promise<void> {
    if (settings?.payment?.razorpay) {
      this.config = { ...this.config, ...settings.payment.razorpay };
    }
    await this.loadRazorpayScript();
  }

  cleanup(): void {
    // Razorpay SDK does not require persistent script removal, but state reset
    this.isScriptLoaded = false;
  }

  /**
   * Load Razorpay checkout.js SDK dynamically if not already in document.
   */
  private async loadRazorpayScript(): Promise<boolean> {
    if (typeof window === "undefined") return false;
    if (window.Razorpay) {
      this.isScriptLoaded = true;
      return true;
    }

    return new Promise((resolve) => {
      const existing = document.getElementById("razorpay-checkout-script");
      if (existing) {
        this.isScriptLoaded = true;
        resolve(true);
        return;
      }

      const script = document.createElement("script");
      script.id = "razorpay-checkout-script";
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.async = true;
      script.onload = () => {
        this.isScriptLoaded = true;
        resolve(true);
      };
      script.onerror = () => {
        console.warn("[RazorpayProvider] Failed to load Razorpay checkout.js SDK");
        resolve(false);
      };
      document.head.appendChild(script);
    });
  }

  private isLiveMode(keyId?: string): boolean {
    const appEnv =
      typeof import.meta !== "undefined" && import.meta.env
        ? import.meta.env.VITE_APP_ENV
        : "";
    const effectiveKey = keyId || this.getKeyId();
    return appEnv === "production" || effectiveKey.startsWith("rzp_live_");
  }

  /**
   * Extract the JSON error message from a Supabase FunctionsHttpError response.
   */
  private async extractEdgeFunctionError(
    error: any,
    data: any,
    fallback: string
  ): Promise<string> {
    if (data?.error) return String(data.error);
    try {
      const ctx = error?.context;
      if (ctx && typeof ctx.json === "function") {
        const body = await ctx.json();
        if (body?.error) return String(body.error);
        if (body?.message) return String(body.message);
      }
    } catch {
      // Ignore non-JSON error body
    }
    return error?.message || fallback;
  }

  /**
   * Call Edge Function create-payment-session to generate a Razorpay order.
   */
  async createPaymentSession(order: PaymentOrderData): Promise<PaymentSession> {
    const keyId = this.getKeyId();
    const liveMode = this.isLiveMode(keyId);

    try {
      // 1. Invoke Supabase Edge Function to create order with Razorpay API
      const { data, error } = await supabase.functions.invoke("create-payment-session", {
        body: {
          provider: "razorpay",
          order_id: order.id,
          abandoned_cart_id: order.abandonedCartId || undefined,
          order_number: order.order_number,
          amount: order.amount,
          currency: order.currency || "INR",
          customer_email: order.email,
          customer_phone: order.phone,
          customer_name: order.customer_name,
        },
      });

      if (!error && data?.success && data?.providerOrderId) {
        if (liveMode && data.providerOrderId.startsWith("order_rzp_mock_")) {
          throw new Error("Live payment gateway is not configured on the server.");
        }
        return {
          sessionId: order.id,
          abandonedCartId: data.abandonedCartId || order.abandonedCartId,
          providerOrderId: data.providerOrderId,
          amount: order.amount,
          currency: order.currency || "INR",
          keyId: data.keyId || keyId,
          notes: {
            customer_name: order.customer_name,
            customer_email: order.email,
            customer_phone: order.phone,
            order_number: data.orderNumber || order.order_number || "",
          },
        };
      }

      if (liveMode) {
        const errMsg = await this.extractEdgeFunctionError(
          error,
          data,
          "Unable to initialize live payment session."
        );
        throw new Error(errMsg);
      }
    } catch (edgeErr: any) {
      if (liveMode) {
        throw edgeErr;
      }
      console.warn("[RazorpayProvider] Edge Function unavailable, using direct client session:", edgeErr);
    }

    // 2. Fallback direct client session for local development / test mode only
    return {
      sessionId: order.id,
      abandonedCartId: order.abandonedCartId,
      providerOrderId: `order_rzp_mock_${Date.now()}`,
      amount: order.amount,
      currency: order.currency || "INR",
      keyId,
      notes: {
        customer_name: order.customer_name,
        customer_email: order.email,
        customer_phone: order.phone,
        order_number: order.order_number,
      },
    };
  }

  /**
   * Helper to determine if a key is a formatted, non-placeholder Razorpay Key ID
   */
  private isValidRazorpayKey(key?: string): boolean {
    if (!key || typeof key !== "string") return false;
    const trimmed = key.trim();
    if (
      trimmed === "rzp_test_placeholder" ||
      trimmed === "rzp_test_mock" ||
      trimmed.includes("mock") ||
      trimmed.includes("placeholder") ||
      trimmed.includes("...") ||
      trimmed.includes("xxx") ||
      trimmed.length < 18
    ) {
      return false;
    }
    return /^rzp_(test|live)_[a-zA-Z0-9]{10,}$/.test(trimmed);
  }

  /**
   * Open the Razorpay payment modal with customer details and handle callbacks.
   * If real keys are missing in development, provides an interactive Sandbox Simulator modal.
   */
  async openCheckout(session: PaymentSession, callbacks: PaymentCallbacks): Promise<void> {
    const key = session.keyId || this.getKeyId();

    // If key is a placeholder or invalid format, render the built-in Sandbox Simulator
    if (!this.isValidRazorpayKey(key)) {
      this.openSandboxSimulator(session, callbacks);
      return;
    }

    await this.loadRazorpayScript();

    if (!window.Razorpay) {
      callbacks.onFailure({
        message: "Razorpay payment SDK could not be loaded. Please check your internet connection.",
      });
      return;
    }

    const options = {
      key,
      amount: Math.round(session.amount * 100), // Amount in paise
      currency: session.currency || "INR",
      name: "NETRAVA",
      description: `Order #${session.notes?.order_number || session.providerOrderId}`,
      image: "https://netrava.com/favicon.ico",
      order_id: session.providerOrderId.startsWith("order_rzp_mock_")
        ? undefined
        : session.providerOrderId,
      handler: (response: any) => {
        callbacks.onSuccess({
          orderId: session.sessionId,
          abandonedCartId: session.abandonedCartId,
          paymentId: response.razorpay_payment_id || `pay_${Date.now()}`,
          signature: response.razorpay_signature || "mock_signature",
          providerOrderId: response.razorpay_order_id || session.providerOrderId,
        });
      },
      prefill: {
        name: session.notes?.customer_name || "",
        email: session.notes?.customer_email || "",
        contact: session.notes?.customer_phone || "",
      },
      theme: {
        color: "#059669", // emerald-600
      },
      modal: {
        ondismiss: () => {
          if (callbacks.onDismiss) {
            callbacks.onDismiss();
          }
        },
      },
    };

    try {
      const rzp = new window.Razorpay(options);
      rzp.on("payment.failed", (response: any) => {
        callbacks.onFailure({
          code: response.error?.code,
          description: response.error?.description,
          message: response.error?.reason || response.error?.description || "Payment failed",
        });
      });
      rzp.open();
    } catch (err: any) {
      console.error("[RazorpayProvider] Error opening checkout modal:", err);
      callbacks.onFailure({
        message: err.message || "Failed to initialize payment window",
      });
    }
  }

  /**
   * Interactive Razorpay Sandbox Simulator Modal for local development
   */
  private openSandboxSimulator(session: PaymentSession, callbacks: PaymentCallbacks): void {
    const modalId = "rzp-sandbox-modal-container";
    const existingModal = document.getElementById(modalId);
    if (existingModal) existingModal.remove();

    const formattedAmount = new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: session.currency || "INR",
      maximumFractionDigits: 0,
    }).format(session.amount);

    const orderNo = session.notes?.order_number || session.providerOrderId || "ORD-TEST";
    const customerName = session.notes?.customer_name || "Valued Customer";
    const customerPhone = session.notes?.customer_phone || "+91 98765 43210";
    const customerEmail = session.notes?.customer_email || "customer@example.com";

    const container = document.createElement("div");
    container.id = modalId;
    container.className = "fixed inset-0 z-[99999] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs animate-fade-in font-sans";
    container.innerHTML = `
      <div class="relative w-full max-w-md rounded-3xl bg-white shadow-2xl border border-slate-100 overflow-hidden text-slate-900">
        <!-- Razorpay Header Bar -->
        <div class="bg-gradient-to-r from-blue-700 to-indigo-800 p-5 text-white">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-2.5">
              <div class="h-9 w-9 rounded-xl bg-white/15 backdrop-blur-md flex items-center justify-center font-black text-white text-lg">
                ₹
              </div>
              <div>
                <div class="flex items-center gap-2">
                  <span class="font-extrabold text-base tracking-tight">Razorpay</span>
                  <span class="text-[10px] font-bold uppercase tracking-wider bg-amber-400 text-slate-950 px-2 py-0.5 rounded-full">
                    Sandbox Simulator
                  </span>
                </div>
                <p class="text-xs text-blue-100 font-medium">NETRAVA</p>
              </div>
            </div>
            <button id="rzp-close-btn" class="rounded-full p-1.5 text-blue-200 hover:text-white hover:bg-white/10 transition">
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path></svg>
            </button>
          </div>

          <div class="mt-4 pt-3 border-t border-white/15 flex items-center justify-between">
            <span class="text-xs text-blue-100 font-medium">Order: ${orderNo}</span>
            <span class="text-xl font-black text-white">${formattedAmount}</span>
          </div>
        </div>

        <!-- Body -->
        <div class="p-6 space-y-5">
          <!-- Customer Info Box -->
          <div class="rounded-2xl bg-slate-50 border border-slate-200/80 p-3.5 text-xs text-slate-600 space-y-1">
            <div class="flex justify-between font-semibold text-slate-800">
              <span>Customer:</span>
              <span>${customerName}</span>
            </div>
            <div class="flex justify-between">
              <span>Contact:</span>
              <span>${customerPhone}</span>
            </div>
            <div class="flex justify-between">
              <span>Email:</span>
              <span>${customerEmail}</span>
            </div>
          </div>

          <!-- Payment Options Simulator -->
          <div class="space-y-2">
            <p class="text-xs font-bold uppercase tracking-wider text-slate-400">Select Test Action</p>
            
            <button id="rzp-sim-success-btn" class="w-full group flex items-center justify-between rounded-2xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white p-3.5 transition shadow-lg shadow-emerald-600/20">
              <div class="flex items-center gap-3">
                <div class="h-8 w-8 rounded-xl bg-white/20 flex items-center justify-center font-bold text-sm">
                  ✓
                </div>
                <div class="text-left">
                  <div class="font-bold text-sm leading-tight">Simulate Successful Payment</div>
                  <div class="text-[11px] text-emerald-100">Simulate UPI / Card approval instantly</div>
                </div>
              </div>
              <span class="text-xs font-bold bg-white/20 px-2.5 py-1 rounded-lg">Pay Now →</span>
            </button>

            <button id="rzp-sim-fail-btn" class="w-full flex items-center justify-between rounded-2xl bg-rose-50 hover:bg-rose-100 active:scale-[0.99] text-rose-700 border border-rose-200 p-3 transition">
              <div class="flex items-center gap-2.5 text-left">
                <div class="h-7 w-7 rounded-lg bg-rose-200/70 text-rose-800 flex items-center justify-center font-bold text-xs">
                  ✕
                </div>
                <div class="text-xs font-semibold">Simulate Payment Failure / Decline</div>
              </div>
              <span class="text-[11px] text-rose-600 font-medium">Test Error</span>
            </button>
          </div>

          <!-- Developer Notice -->
          <div class="rounded-xl bg-amber-50 border border-amber-200/80 p-3 text-[11px] text-amber-900 leading-relaxed">
            <div class="font-bold flex items-center gap-1 text-amber-950 mb-0.5">
              <span>💡 Razorpay Credentials Notice</span>
            </div>
            <span>
              To accept live UPI and card payments, generate a Key ID in your <a href="https://dashboard.razorpay.com/#/access/api_keys" target="_blank" rel="noreferrer" class="font-bold underline text-blue-700">Razorpay Dashboard</a> and save it in <strong>.env</strong> as <code class="bg-amber-100/80 px-1 py-0.5 rounded font-mono">VITE_RAZORPAY_KEY_ID</code> or in <strong>Admin &gt; Settings &gt; Integrations</strong>.
            </span>
          </div>
        </div>

        <!-- Footer -->
        <div class="bg-slate-50 px-6 py-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
          <span class="flex items-center gap-1">
            <span class="inline-block h-2 w-2 rounded-full bg-emerald-500"></span>
            Test Mode Active
          </span>
          <button id="rzp-cancel-btn" class="font-semibold text-slate-600 hover:text-slate-900 underline">
            Cancel Transaction
          </button>
        </div>
      </div>
    `;

    document.body.appendChild(container);

    const cleanup = () => {
      const el = document.getElementById(modalId);
      if (el) el.remove();
    };

    // Success Handler
    document.getElementById("rzp-sim-success-btn")?.addEventListener("click", () => {
      cleanup();
      const mockPayId = `pay_sim_${Date.now()}`;
      callbacks.onSuccess({
        orderId: session.sessionId,
        abandonedCartId: session.abandonedCartId,
        paymentId: mockPayId,
        signature: `sig_sim_${Math.random().toString(36).substring(2)}`,
        providerOrderId: session.providerOrderId,
      });
    });

    // Failure Handler
    document.getElementById("rzp-sim-fail-btn")?.addEventListener("click", () => {
      cleanup();
      callbacks.onFailure({
        code: "PAYMENT_DECLINED_BY_USER",
        description: "Simulated payment failure triggered for test verification.",
        message: "Payment was declined in test simulator.",
      });
    });

    // Close / Dismiss Handlers
    document.getElementById("rzp-close-btn")?.addEventListener("click", () => {
      cleanup();
      if (callbacks.onDismiss) callbacks.onDismiss();
    });

    document.getElementById("rzp-cancel-btn")?.addEventListener("click", () => {
      cleanup();
      if (callbacks.onDismiss) callbacks.onDismiss();
    });
  }

  /**
   * Verify signature with server or edge function.
   */
  async verifyPayment(payload: PaymentVerificationInput): Promise<PaymentVerification> {
    // Allow simulated payments only outside live/production mode
    if (
      !this.isLiveMode() &&
      (payload.signature?.startsWith("sig_sim_") || payload.paymentId?.startsWith("pay_sim_"))
    ) {
      if (payload.abandonedCartId) {
        try {
          const { data: promoData, error: promoErr } = await (supabase.rpc as any)(
            "promote_abandoned_cart_to_order",
            {
              p_abandoned_cart_id: payload.abandonedCartId,
              p_payment_id: payload.paymentId,
              p_provider_order_id: payload.providerOrderId || null,
            }
          );

          if (!promoErr && promoData?.success) {
            return {
              success: true,
              orderId: promoData.order_id,
              orderNumber: promoData.order_number,
              paymentId: payload.paymentId,
              message: "Sandbox simulated payment approved.",
            };
          }
        } catch (simErr) {
          console.warn("[RazorpayProvider] Sandbox promote RPC fallback:", simErr);
        }
      }

      return {
        success: true,
        orderId: payload.orderId,
        paymentId: payload.paymentId,
        message: "Sandbox simulated payment approved.",
      };
    }

    try {
      const { data, error } = await supabase.functions.invoke("handle-payment-webhook", {
        body: {
          event: "payment.verify",
          payload,
        },
      });

      if (!error && data?.success && data?.verified) {
        return {
          success: true,
          orderId: data.orderId || payload.orderId,
          orderNumber: data.orderNumber,
          paymentId: payload.paymentId,
          message: "Payment signature verified successfully.",
        };
      }

      const errMsg = await this.extractEdgeFunctionError(
        error,
        data,
        "Payment signature verification failed."
      );

      return {
        success: false,
        orderId: payload.orderId,
        paymentId: payload.paymentId,
        message: errMsg,
      };
    } catch (err: any) {
      return {
        success: false,
        orderId: payload.orderId,
        paymentId: payload.paymentId,
        message: err.message || "Failed to communicate with payment verification server.",
      };
    }
  }

  /**
   * Initiate a refund through Razorpay.
   */
  async initiateRefund(paymentId: string, amount: number): Promise<RefundResult> {
    try {
      const { data, error } = await supabase.functions.invoke("create-payment-session", {
        body: {
          action: "refund",
          paymentId,
          amount,
        },
      });

      if (!error && data?.success) {
        return {
          success: true,
          refundId: data.refundId,
          amount,
          message: "Refund initiated successfully.",
        };
      }

      const errMsg = await this.extractEdgeFunctionError(
        error,
        data,
        "Refund initiation failed."
      );

      return {
        success: false,
        message: errMsg,
      };
    } catch (err: any) {
      return {
        success: false,
        message: err.message || "Refund failed",
      };
    }
  }
}

export const razorpayProvider = new RazorpayProvider();
registerPaymentProvider(razorpayProvider);
