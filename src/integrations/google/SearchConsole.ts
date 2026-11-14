import type { Integration } from "../IntegrationManager";
import type { IntegrationsConfig } from "@/types/storeSettings";
import type { GoogleSearchConsoleConfig } from "@/types/integration";

export interface SearchConsoleConfig {
  enabled: boolean;
  verification_token?: string;
  verification_code?: string;
}

/**
 * Google Search Console Verification Meta Tag Integration.
 * PRD Section 11.1, 11.2 & 12.4.
 */
export class SearchConsoleIntegration implements Integration {
  name = "google_search_console";
  private config: SearchConsoleConfig = {
    enabled: false,
    verification_token: "",
  };
  private metaElement: HTMLMetaElement | null = null;
  private currentToken: string = "";

  constructor(initialConfig?: SearchConsoleConfig | GoogleSearchConsoleConfig) {
    if (initialConfig) {
      this.config = {
        ...this.config,
        ...initialConfig,
      };
    }
  }

  /**
   * Update internal configuration from store settings.
   */
  updateConfig(config: Partial<SearchConsoleConfig>): void {
    this.config = { ...this.config, ...config };
  }

  /**
   * Determine if Search Console verification is enabled and configured.
   */
  isEnabled(): boolean {
    return Boolean(this.config.enabled && this.getVerificationToken());
  }

  /**
   * Get cleaned verification token (from config or environment variable).
   */
  getVerificationToken(): string {
    const envCode =
      typeof import.meta !== "undefined" && import.meta.env
        ? import.meta.env.VITE_GOOGLE_SEARCH_CONSOLE_VERIFICATION || ""
        : "";
    const raw = (
      this.config.verification_token ||
      this.config.verification_code ||
      envCode
    ).trim();

    // Strip prefix if user pasted full tag "google-site-verification=XXXXX"
    return raw.replace(/^google-site-verification=/, "").trim();
  }

  /**
   * Inject <meta name="google-site-verification" content="..."> into document head.
   */
  async initialize(settings?: IntegrationsConfig | any): Promise<void> {
    if (settings?.google_search_console) {
      this.config = { ...this.config, ...settings.google_search_console };
    }

    const token = this.getVerificationToken();

    // If disabled or empty token, clean up and return
    if (!this.config.enabled || !token) {
      this.cleanup();
      return;
    }

    // If token hasn't changed and tag already in DOM, keep it
    const existing = document.getElementById("gsc-verification-meta") as HTMLMetaElement | null;
    if (existing && this.currentToken === token && existing.content === token) {
      this.metaElement = existing;
      return;
    }

    // Remove existing tag when token changes or re-initializing
    this.cleanup();

    try {
      if (typeof document !== "undefined") {
        const meta = document.createElement("meta");
        meta.name = "google-site-verification";
        meta.content = token;
        meta.id = "gsc-verification-meta";
        document.head.appendChild(meta);
        this.metaElement = meta;
        this.currentToken = token;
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
      this.currentToken = "";
    }
  }
}

export const searchConsole = new SearchConsoleIntegration();
