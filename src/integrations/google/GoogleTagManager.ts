import type { Integration } from "../IntegrationManager";
import type { IntegrationsConfig } from "@/types/storeSettings";

export interface GoogleTagManagerConfig {
  enabled: boolean;
  container_id: string; // e.g. "GTM-XXXXXXX"
}

declare global {
  interface Window {
    dataLayer?: any[];
  }
}

/**
 * Google Tag Manager (GTM) Integration.
 * PRD Section 11.1 & 12.1.
 */
export class GoogleTagManagerIntegration implements Integration {
  name = "google_tag_manager";
  private config: GoogleTagManagerConfig = {
    enabled: false,
    container_id: "",
  };
  private scriptElement: HTMLScriptElement | null = null;
  private isScriptLoaded = false;

  constructor(initialConfig?: GoogleTagManagerConfig) {
    if (initialConfig) {
      this.config = initialConfig;
    }
  }

  /**
   * Update internal configuration from store settings.
   */
  updateConfig(config: Partial<GoogleTagManagerConfig>): void {
    this.config = { ...this.config, ...config };
  }

  /**
   * Determine if GTM is enabled and has a valid Container ID.
   */
  isEnabled(): boolean {
    return Boolean(this.config.enabled && this.getContainerId());
  }

  /**
   * Get active Container ID (from store settings or environment variable).
   */
  getContainerId(): string {
    const envId =
      typeof import.meta !== "undefined" && import.meta.env
        ? import.meta.env.VITE_GTM_CONTAINER_ID || ""
        : "";
    return (this.config.container_id || envId).trim();
  }

  /**
   * Dynamically inject Google Tag Manager snippet into document head.
   */
  async initialize(settings?: IntegrationsConfig | any): Promise<void> {
    if (settings?.google_tag_manager) {
      this.config = { ...this.config, ...settings.google_tag_manager };
    }

    const containerId = this.getContainerId();

    if (!this.config.enabled || !containerId) {
      this.cleanup();
      return;
    }

    // Check if script already injected with the same container ID
    const existingScript = document.getElementById("gtm-container-script") as HTMLScriptElement;
    if (existingScript && this.isScriptLoaded && existingScript.src.includes(containerId)) {
      return;
    }

    // Clean up any previous script if container ID changed
    this.cleanup();

    try {
      // 1. Initialize dataLayer
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({
        "gtm.start": new Date().getTime(),
        event: "gtm.js",
      });

      // 2. Inject GTM script
      const script = document.createElement("script");
      script.id = "gtm-container-script";
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtm.js?id=${containerId}`;
      document.head.appendChild(script);

      this.scriptElement = script;
      this.isScriptLoaded = true;
    } catch (err) {
      console.warn("[GoogleTagManager] Failed to inject GTM script:", err);
    }
  }

  /**
   * Remove GTM script from DOM on teardown or disabling.
   */
  cleanup(): void {
    if (this.scriptElement && this.scriptElement.parentNode) {
      this.scriptElement.parentNode.removeChild(this.scriptElement);
      this.scriptElement = null;
    }
    const existing = document.getElementById("gtm-container-script");
    if (existing && existing.parentNode) {
      existing.parentNode.removeChild(existing);
    }
    this.isScriptLoaded = false;
  }
}

export const googleTagManager = new GoogleTagManagerIntegration();

