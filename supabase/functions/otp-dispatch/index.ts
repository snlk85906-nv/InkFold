// @ts-nocheck
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { handleOtpDispatch } from "../_shared/otpService.ts";

/**
 * Centralized OTP Dispatch Edge Function
 * Flows: LOGIN | SIGNUP | PHONE_LINK | CHECKOUT | COD_RTO_VERIFICATION
 */
serve((req: Request) => handleOtpDispatch(req, "LOGIN"));
