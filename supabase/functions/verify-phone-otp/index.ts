// @ts-nocheck
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { handleOtpVerify } from "../_shared/otpService.ts";

serve((req: Request) =>
  handleOtpVerify(req, "LOGIN", {
    allowedFlows: ["LOGIN", "SIGNUP", "PHONE_LINK"],
  })
);
