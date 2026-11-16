import { useStoreSettings } from "./useStoreSettings";
import { DEFAULT_CRO_CONFIG as FALLBACK_CRO_CONFIG } from "@/config/constants";
import type { CROSettings } from "./useAdminSettings";

export interface CROConfig {
  countdownEndTime?: string;
  countdownTimerMinutes: number;
  countdownEnabled: boolean;
  liveViewersMin: number;
  liveViewersMax: number;
  liveViewersEnabled: boolean;
  stockUrgencyThreshold: number;
  stickyBarEnabled: boolean;
  cartUpsellEnabled: boolean;
  exitIntent: {
    enabled: boolean;
    delaySeconds: number;
    discountText: string;
    couponCode: string;
  };
  freeShippingThreshold: number;
}

export const DEFAULT_CRO_CONFIG: CROConfig = {
  countdownEndTime: undefined,
  countdownTimerMinutes: FALLBACK_CRO_CONFIG.COUNTDOWN_TIMER_MINUTES || 15,
  countdownEnabled: true,
  liveViewersMin: FALLBACK_CRO_CONFIG.LIVE_VIEWER_MIN || 14,
  liveViewersMax: FALLBACK_CRO_CONFIG.LIVE_VIEWER_MAX || 38,
  liveViewersEnabled: true,
  stockUrgencyThreshold: FALLBACK_CRO_CONFIG.LOW_STOCK_THRESHOLD || 5,
  stickyBarEnabled: true,
  cartUpsellEnabled: true,
  exitIntent: {
    enabled: true,
    delaySeconds: 30,
    discountText: "Wait! Get 10% Off Your First Order",
    couponCode: "WELCOME10",
  },
  freeShippingThreshold: FALLBACK_CRO_CONFIG.FREE_SHIPPING_THRESHOLD || 999,
};

/**
 * Hook to retrieve resolved CRO configuration and admin toggles from Supabase store_settings.
 */
export function useCROSettings(): { cro: CROConfig; isLoading: boolean } {
  const { data: rawCro, isLoading: isCroLoading } = useStoreSettings<any>("cro");
  const { data: rawCroConfig } = useStoreSettings<any>("cro_config");
  const { data: rawShipping } = useStoreSettings<any>("shipping");
  const { data: rawGeneral } = useStoreSettings<any>("general");

  const croData: Partial<CROSettings> = rawCro || rawCroConfig || {};
  const shippingData = rawShipping || {};
  const generalData = rawGeneral || {};

  const resolvedConfig: CROConfig = {
    countdownEndTime:
      croData.countdown_end_time ||
      (croData as any)?.cro_countdown_end_time ||
      DEFAULT_CRO_CONFIG.countdownEndTime,
    countdownTimerMinutes:
      typeof croData.countdown_timer_minutes === "number"
        ? croData.countdown_timer_minutes
        : (croData as any)?.countdown_timer_minutes ?? DEFAULT_CRO_CONFIG.countdownTimerMinutes,
    countdownEnabled:
      typeof (croData as any)?.countdown_enabled === "boolean"
        ? (croData as any).countdown_enabled
        : true,
    liveViewersMin:
      typeof croData.live_viewers_min === "number"
        ? croData.live_viewers_min
        : (croData as any)?.live_viewer_min ?? DEFAULT_CRO_CONFIG.liveViewersMin,
    liveViewersMax:
      typeof croData.live_viewers_max === "number"
        ? croData.live_viewers_max
        : (croData as any)?.live_viewer_max ?? DEFAULT_CRO_CONFIG.liveViewersMax,
    liveViewersEnabled:
      typeof (croData as any)?.live_viewers_enabled === "boolean"
        ? (croData as any).live_viewers_enabled
        : true,
    stockUrgencyThreshold:
      typeof croData.stock_urgency_threshold === "number"
        ? croData.stock_urgency_threshold
        : (croData as any)?.low_stock_threshold ?? DEFAULT_CRO_CONFIG.stockUrgencyThreshold,
    stickyBarEnabled:
      typeof (croData as any)?.sticky_bar_enabled === "boolean"
        ? (croData as any).sticky_bar_enabled
        : true,
    cartUpsellEnabled:
      typeof (croData as any)?.cart_upsell_enabled === "boolean"
        ? (croData as any).cart_upsell_enabled
        : true,
    exitIntent: {
      enabled:
        typeof croData.exit_intent?.enabled === "boolean"
          ? croData.exit_intent.enabled
          : DEFAULT_CRO_CONFIG.exitIntent.enabled,
      delaySeconds:
        typeof croData.exit_intent?.delay_seconds === "number"
          ? croData.exit_intent.delay_seconds
          : DEFAULT_CRO_CONFIG.exitIntent.delaySeconds,
      discountText:
        croData.exit_intent?.discount_text || DEFAULT_CRO_CONFIG.exitIntent.discountText,
      couponCode:
        (croData.exit_intent as any)?.coupon_code || DEFAULT_CRO_CONFIG.exitIntent.couponCode,
    },
    freeShippingThreshold:
      shippingData.free_shipping_threshold ??
      generalData.free_shipping_threshold ??
      DEFAULT_CRO_CONFIG.freeShippingThreshold,
  };

  return {
    cro: resolvedConfig,
    isLoading: isCroLoading,
  };
}
