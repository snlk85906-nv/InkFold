import React from "react";
import { OfflineStatusBanner } from "./OfflineStatusBanner";
import { PwaUpdatePrompt } from "./PwaUpdatePrompt";
import { PwaInstallBanner } from "./PwaInstallBanner";

/**
 * Orchestrates all PWA user-facing status & lifecycle prompts.
 * Mounted inside the router root so route-aware suppression works cleanly.
 */
export const PwaManager: React.FC = () => {
  return (
    <>
      <OfflineStatusBanner />
      <PwaUpdatePrompt />
      <PwaInstallBanner />
    </>
  );
};
