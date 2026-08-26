import type { Integration } from "../IntegrationManager";
import type { IntegrationsSettings, GoogleSearchConsoleConfig } from "@/types/integration";

/**
 * Google Search Console Verification Meta Tag Integration.
 * PRD Section 12.4.
 */
export class SearchConsoleIntegration implements Integration {
  name = "google_search_console";
  private config: GoogleSearchConsoleConfig = {
    enabled: false,
    verification_code: "",
  };
  private metaElement: HTMLMetaElement | null = null;

  constructor(initialConfig?: GoogleSearchConsoleConfig) {
    if (initialConfig) {
      this.config = initialConfig;
    }
  }

  /**
   * Update internal configuration from store settings.
   */
  updateConfig(config: Partial<GoogleSearchConsoleConfig>): void {
    this.config = { ...this.config, ...config };
  }

  /**
   * Determine if Search Console verification is enabled and configured.
   */
  isEnabled(): boolean {
    const envCode =
      typeof import.meta !== "undefined" && import.meta.env
        ? import.meta.env.VITE_GOOGLE_SEARCH_CONSOLE_VERIFICATION || ""
        : "";
    const effectiveCode = this.config.verification_code || envCode;
    return Boolean(this.config.enabled && effectiveCode);
  }

  /**
   * Get cleaned verification token.
   */
  getVerificationCode(): string {
    const envCode =
      typeof import.meta !== "undefined" && import.meta.env
        ? import.meta.env.VITE_GOOGLE_SEARCH_CONSOLE_VERIFICATION || ""
        : "";
    const raw = (this.config.verification_code || envCode).trim();
    // Strip prefix if user pasted full tag "google-site-verification=XXXXX"
    return raw.replace(/^google-site-verification=/, "");
  }

  /**
   * Inject <meta name="google-site-verification" content="..."> into document head.
   */
  async initialize(settings?: IntegrationsSettings): Promise<void> {
    if (settings?.google_search_console) {
      this.config = { ...this.config, ...settings.google_search_console };
    }

    const code = this.getVerificationCode();

    if (!this.config.enabled || !code) {
      this.cleanup();
      return;
    }

    // Clean up any existing verification meta tag first
    this.cleanup();

    try {
      if (typeof document !== "undefined") {
        const meta = document.createElement("meta");
        meta.name = "google-site-verification";
        meta.content = code;
        meta.id = "gsc-verification-meta";
        document.head.appendChild(meta);
        this.metaElement = meta;
      }
    } catch (err) {
      console.warn("[SearchConsole] Failed to inject verification meta tag:", err);
    }
  }

  /**
   * Remove verification meta tag from DOM on teardown or disabling.
   */
  cleanup(): void {
    if (typeof document !== "undefined") {
      if (this.metaElement && this.metaElement.parentNode) {
        this.metaElement.parentNode.removeChild(this.metaElement);
        this.metaElement = null;
      }
      const existing = document.getElementById("gsc-verification-meta");
      if (existing && existing.parentNode) {
        existing.parentNode.removeChild(existing);
      }
    }
  }
}

export const searchConsole = new SearchConsoleIntegration();
