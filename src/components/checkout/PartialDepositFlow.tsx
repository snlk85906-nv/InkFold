import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { ShieldCheck, X, Banknote, CreditCard, ArrowRight, Zap, AlertTriangle, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { getPaymentProvider } from "@/integrations";
import { supabase } from "@/lib/supabase";
import { formatPrice, cn } from "@/lib/utils";
import type { CartItem } from "@/types/cart";
import { useSwipeToClose } from "@/hooks/useSwipeToClose";
import { toast } from "sonner";

export interface PartialDepositCheckoutPayload {
  email: string;
  phone: string;
  shippingAddress: Record<string, any>;
  items: Array<{
    productId: string;
    variantId?: string | null;
    bundleId?: string | null;
    quantity: number;
  }>;
  couponCode?: string | null;
  sessionToken: string;
  verificationId?: string | null;
  verificationProof?: string | null;
  saveToAddressBook?: boolean;
  whatsappOptIn?: boolean;
  checkoutUrl?: string;
}

export interface PartialDepositFlowProps {
  isOpen: boolean;
  depositAmount: number;
  totalPayable: number;
  phone: string;
  email: string;
  fullName: string;
  cartItems: CartItem[];
  checkoutPayload?: PartialDepositCheckoutPayload | null;
  onClose: () => void;
  onDepositSuccess: (paymentDetails: any) => void;
  onPaymentCancelled?: () => void;
  onPaymentFailed?: (reason: string) => void;
  onSwitchToFullPrepaid?: () => void;
  prepaidDiscount?: number;
}

export const PartialDepositFlow: React.FC<PartialDepositFlowProps> = ({
  isOpen,
  depositAmount = 99,
  totalPayable,
  phone,
  email,
  fullName,
  cartItems,
  checkoutPayload,
  onClose,
  onDepositSuccess,
  onPaymentCancelled,
  onPaymentFailed,
  onSwitchToFullPrepaid,
  prepaidDiscount = 50,
}) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [isPaidSuccess, setIsPaidSuccess] = useState(false);
  const { dragStyle, touchHandlers } = useSwipeToClose({
    onClose,
    disabled: !isOpen || isProcessing,
  });

  // Lock background page scroll while drawer/modal is open
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  if (!isOpen || typeof document === "undefined") return null;

  const remainingBalance = Math.max(0, totalPayable - depositAmount);

  const handlePayDeposit = async () => {
    setIsProcessing(true);
    setPaymentError(null);

    const provider = getPaymentProvider("razorpay");
    if (!provider) {
      setPaymentError("Payment gateway is temporarily unavailable. Please retry or choose full online payment.");
      setIsProcessing(false);
      return;
    }

    try {
      if (!checkoutPayload) {
        throw new Error("Checkout details are missing. Please re-submit the checkout form.");
      }

      const { data: sessionData, error: sessionErr } = await supabase.functions.invoke(
        "create-checkout-order",
        {
          body: {
            mode: "partial_deposit",
            ...checkoutPayload,
          },
        }
      );

      if (sessionErr || !sessionData?.success || !sessionData?.providerOrderId) {
        throw new Error(sessionData?.error || sessionErr?.message || "Could not create deposit payment session.");
      }

      const authoritativeDeposit = Number(sessionData.amount) || depositAmount;
      const authoritativeTotal = Number(sessionData.totalOrderAmount) || totalPayable;
      const authoritativeBalance = Math.max(0, authoritativeTotal - authoritativeDeposit);

      const session = {
        sessionId: sessionData.abandonedCartId,
        abandonedCartId: sessionData.abandonedCartId,
        providerOrderId: sessionData.providerOrderId,
        amount: authoritativeDeposit,
        currency: sessionData.currency || "INR",
        keyId: sessionData.keyId,
        notes: {
          customer_name: fullName || "Valued Customer",
          customer_email: email || "",
          customer_phone: phone || "",
          order_number: sessionData.orderNumber || "",
        },
      };

      await provider.openCheckout(session, {
        onSuccess: async (paymentRes) => {
          let verifiedOrderId = "";
          let verifiedOrderNumber = sessionData.orderNumber || "";
          try {
            const verification = await provider.verifyPayment({
              ...paymentRes,
              abandonedCartId: sessionData.abandonedCartId,
            });
            if (!verification.success || !verification.orderId) {
              throw new Error(verification.message || "Deposit payment verification failed.");
            }
            verifiedOrderId = verification.orderId;
            verifiedOrderNumber = verification.orderNumber || verifiedOrderNumber;
          } catch (vErr: any) {
            setIsProcessing(false);
            const errorMsg = vErr.message || "Unable to verify deposit payment.";
            setPaymentError(errorMsg);
            toast.error("Deposit Verification Failed", { description: errorMsg });
            return;
          }

          setIsProcessing(false);
          setIsPaidSuccess(true);
          toast.success("Advance Deposit Received!", {
            description: `₹${authoritativeDeposit} shipping advance received. COD order #${verifiedOrderNumber} confirmed!`,
          });

          setTimeout(() => {
            onDepositSuccess({
              orderId: verifiedOrderId,
              orderNumber: verifiedOrderNumber,
              depositAmount: authoritativeDeposit,
              paymentId: paymentRes.paymentId,
              remainingBalance: authoritativeBalance,
              summary: sessionData.summary,
              items: sessionData.items,
            });
          }, 1200);
        },
        onFailure: (err) => {
          setIsProcessing(false);
          const errorMsg = err.message || err.description || "Deposit payment failed or was declined.";
          setPaymentError(errorMsg);
          onPaymentFailed?.(errorMsg);
          toast.error("Payment Failed", { description: errorMsg });
        },
        onDismiss: () => {
          setIsProcessing(false);
          onPaymentCancelled?.();
          toast.info("Deposit payment window was closed.");
        },
      });
    } catch (err: any) {
      setIsProcessing(false);
      const errMsg = err.message || "Could not initiate advance deposit payment.";
      setPaymentError(errMsg);
      toast.error(errMsg);
    }
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="deposit-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isProcessing) {
          onClose();
        }
      }}
      className="fixed inset-0 z-[9999] flex items-end sm:items-center justify-center bg-[var(--color-bg-dark-secondary)]/60 p-0 sm:p-4 backdrop-blur-xs animate-fade-in"
    >
      <div
        {...touchHandlers}
        style={dragStyle}
        className="relative w-full sm:max-w-md rounded-t-3xl sm:rounded-[var(--radius-card)] bg-white px-5 pt-3 pb-7 sm:p-8 shadow-2xl border-t sm:border border-slate-100 space-y-5 sm:space-y-6 max-h-[90vh] overflow-y-auto touch-pan-y"
      >
        {/* Mobile bottom-drawer handle */}
        <div className="mx-auto h-1.5 w-12 rounded-full bg-slate-200 sm:hidden" aria-hidden="true" />

        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-100 text-blue-700 shadow-2xs">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h3 id="deposit-modal-title" className="font-heading text-lg font-bold text-[var(--color-text-primary)]">
                Confirm COD Delivery
              </h3>
              <p className="text-xs text-[var(--color-text-secondary)]">Shipping advance deposit required</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="hidden sm:inline-flex rounded-full p-2 text-[var(--color-text-muted)] hover:bg-slate-100 hover:text-slate-600 transition cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Paid Confirmation Screen */}
        {isPaidSuccess ? (
          <div className="py-6 text-center space-y-4 animate-scale-in">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-blue-100 text-blue-600 shadow-md">
              <CheckCircle2 className="h-10 w-10 animate-bounce" />
            </div>
            <div className="space-y-1">
              <h4 className="font-heading text-lg font-bold text-[var(--color-text-primary)]">
                Deposit Received (₹{depositAmount})!
              </h4>
              <p className="text-xs text-[var(--color-text-secondary)]">
                Creating your confirmed order. Balance of {formatPrice(remainingBalance)} due on delivery.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              To prioritize courier dispatch and ensure parcel delivery, a nominal{" "}
              <strong className="text-[var(--color-text-primary)] font-bold">
                advance shipping deposit of ₹{depositAmount}
              </strong>{" "}
              is required for Cash on Delivery.
            </p>

            {/* Price Breakdown Card */}
            <div className="rounded-2xl bg-blue-50/80 border border-blue-200/80 p-4 space-y-2.5 text-xs text-blue-950">
              <div className="flex items-center justify-between font-medium">
                <span className="flex items-center gap-1.5 text-blue-800">
                  <CreditCard className="h-3.5 w-3.5" />
                  <span>Pay Now (Advance Deposit):</span>
                </span>
                <span className="font-bold text-blue-900 text-sm">₹{depositAmount}</span>
              </div>

              <div className="flex items-center justify-between font-medium">
                <span className="flex items-center gap-1.5 text-slate-700">
                  <Banknote className="h-3.5 w-3.5 text-slate-500" />
                  <span>Pay Later on Delivery (COD Balance):</span>
                </span>
                <span className="font-bold text-[var(--color-text-primary)] text-sm">{formatPrice(remainingBalance)}</span>
              </div>

              <div className="border-t border-blue-200/70 pt-2 flex items-center justify-between font-extrabold text-sm text-[var(--color-text-primary)]">
                <span>Total Order Value:</span>
                <span>{formatPrice(totalPayable)}</span>
              </div>
            </div>

            {/* Error Message */}
            {paymentError && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 p-2.5 text-xs text-rose-800 flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
                <span className="font-medium">{paymentError}</span>
              </div>
            )}

            {/* Modal Actions */}
            <div className="space-y-2.5 pt-2 border-t border-slate-100">
              <Button
                type="button"
                variant="primary"
                fullWidth
                size="lg"
                loading={isProcessing}
                onClick={handlePayDeposit}
                className="py-3.5 font-bold shadow-md shadow-blue-600/20 bg-blue-600 hover:bg-blue-700 text-white rounded-[var(--radius-button)]"
              >
                <span>Pay ₹{depositAmount} Advance via UPI / Card</span>
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>

              {onSwitchToFullPrepaid && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onSwitchToFullPrepaid();
                  }}
                  className="w-full text-center text-xs font-bold text-[var(--color-primary)] hover:text-[var(--color-primary-hover)] hover:underline py-1.5 flex items-center justify-center gap-1.5"
                >
                  <Zap className="h-3.5 w-3.5 text-[var(--color-accent)] fill-[var(--color-accent)]" />
                  <span>Or pay full amount online now & save ₹{prepaidDiscount} →</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
};

export default PartialDepositFlow;
