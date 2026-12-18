// @ts-nocheck
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { handleOtpVerify } from "../_shared/otpService.ts";

serve((req: Request) =>
  handleOtpVerify(req, "COD_RTO_VERIFICATION", {
    allowedFlows: ["CHECKOUT", "COD_RTO_VERIFICATION"],
  })
);
