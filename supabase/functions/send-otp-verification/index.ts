// @ts-nocheck
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { handleOtpDispatch } from "../_shared/otpService.ts";

serve((req: Request) =>
  handleOtpDispatch(req, "COD_RTO_VERIFICATION", {
    allowedFlows: ["CHECKOUT", "COD_RTO_VERIFICATION"],
  })
);
