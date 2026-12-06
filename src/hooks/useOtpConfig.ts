import { useMemo } from "react";
import { useStoreSettings } from "@/hooks/useStoreSettings";
import {
  DEFAULT_OTP_WHATSAPP_CONFIG,
  type OtpWhatsappConfig,
  type OtpProviderId,
} from "@/types/otpMessaging";

/**
 * Fetches and merges public non-secret OTP & WhatsApp configuration from `store_settings`.
 */
export function useOtpConfig() {
  const { data: dbConfig, isLoading } =
    useStoreSettings<OtpWhatsappConfig>("otp_whatsapp_config");

  const config = useMemo<OtpWhatsappConfig>(() => {
    if (!dbConfig) return DEFAULT_OTP_WHATSAPP_CONFIG;
    return {
      auth_otp: {
        ...DEFAULT_OTP_WHATSAPP_CONFIG.auth_otp,
        ...(dbConfig.auth_otp || {}),
      },
      checkout_otp: {
        ...DEFAULT_OTP_WHATSAPP_CONFIG.checkout_otp,
        ...(dbConfig.checkout_otp || {}),
      },
      msg91: {
        ...DEFAULT_OTP_WHATSAPP_CONFIG.msg91,
        ...(dbConfig.msg91 || {}),
      },
      twofactor: {
        ...DEFAULT_OTP_WHATSAPP_CONFIG.twofactor,
        ...(dbConfig.twofactor || {}),
      },
      firebase: {
        ...DEFAULT_OTP_WHATSAPP_CONFIG.firebase,
        ...(dbConfig.firebase || {}),
      },
      whatsapp_marketing: {
        ...DEFAULT_OTP_WHATSAPP_CONFIG.whatsapp_marketing,
        ...(dbConfig.whatsapp_marketing || {}),
      },
    };
  }, [dbConfig]);

  const authProvider: OtpProviderId = config.auth_otp.primary_provider || "msg91";
  const checkoutProvider: OtpProviderId = config.checkout_otp.primary_provider || "msg91";

  // Firebase always issues 6-digit OTPs
  const authOtpLength: 6 = 6;
  const checkoutOtpLength: 4 | 6 =
    checkoutProvider === "firebase" ? 6 : config.checkout_otp.otp_length === 6 ? 6 : 4;

  return {
    config,
    isLoading,
    authProvider,
    checkoutProvider,
    authOtpLength,
    checkoutOtpLength,
    firebaseConfig: config.firebase,
  };
}
