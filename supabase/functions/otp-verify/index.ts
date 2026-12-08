// @ts-nocheck
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { handleOtpVerify } from "../_shared/otpService.ts";

/**
 * Centralized OTP Verification Edge Function
 * Flows: LOGIN | SIGNUP | PHONE_LINK | CHECKOUT | COD_RTO_VERIFICATION
 */
serve((req: Request) => handleOtpVerify(req, "LOGIN"));
