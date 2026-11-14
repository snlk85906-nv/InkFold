import { useEffect } from "react";
import { useStoreSettings } from "@/hooks/useStoreSettings";
import type { IntegrationsConfig } from "@/types/storeSettings";

/**
 * CustomScriptInjector Component (PRD Section 11.3)
 *
 * Reads custom_scripts from Supabase `store_settings` (key = 'integrations').
 * - Injects head_scripts into <head>
 * - Injects body_end_scripts before </body>
 * - Injects body_start_scripts after <body> starts (if present)
 * - Safely handles script execution in SPAs by recreating script elements
 * - Cleans up on unmount / config change
 * - Handles empty strings gracefully
 */
export function CustomScriptInjector() {
  const { data: integrations } = useStoreSettings<IntegrationsConfig>("integrations");

  useEffect(() => {
    const customScripts = integrations?.custom_scripts;
    if (!customScripts) {
      // Clean up any remaining injected custom scripts if custom_scripts becomes undefined/empty
      document.querySelectorAll("[data-custom-script]").forEach((el) => el.remove());
      return;
    }

    const { head_scripts, body_start_scripts, body_end_scripts } = customScripts;

    // Helper to safely execute scripts parsed from innerHTML and append HTML nodes
    const injectHtmlNodes = (
      htmlString: string | undefined,
      target: HTMLElement,
      type: "head" | "body-start" | "body-end"
    ) => {
      if (!htmlString || !htmlString.trim()) return;

      const container = document.createElement("div");
      container.innerHTML = htmlString.trim();

      Array.from(container.childNodes).forEach((node) => {
        if (node.nodeName.toLowerCase() === "script") {
          const oldScript = node as HTMLScriptElement;
          const newScript = document.createElement("script");
          Array.from(oldScript.attributes).forEach((attr) => {
            newScript.setAttribute(attr.name, attr.value);
          });
          newScript.textContent = oldScript.textContent;
          newScript.setAttribute("data-custom-script", type);

          if (type === "body-start") {
            target.prepend(newScript);
          } else {
            target.appendChild(newScript);
          }
        } else if (node.nodeType === Node.ELEMENT_NODE) {
          const clone = (node as HTMLElement).cloneNode(true) as HTMLElement;
          clone.setAttribute("data-custom-script", type);
          if (type === "body-start") {
            target.prepend(clone);
          } else {
            target.appendChild(clone);
          }
        }
      });
    };

    // Remove any previously injected custom scripts before injecting new ones
    document.querySelectorAll("[data-custom-script]").forEach((el) => el.remove());

    // 1. Inject head_scripts into <head>
    if (typeof document !== "undefined" && document.head) {
      injectHtmlNodes(head_scripts, document.head, "head");
    }

    // 2. Inject body_start_scripts after opening <body>
    if (typeof document !== "undefined" && document.body) {
      injectHtmlNodes(body_start_scripts, document.body, "body-start");
    }

    // 3. Inject body_end_scripts before </body>
    if (typeof document !== "undefined" && document.body) {
      injectHtmlNodes(body_end_scripts, document.body, "body-end");
    }

    return () => {
      document.querySelectorAll("[data-custom-script]").forEach((el) => el.remove());
    };
  }, [
    integrations?.custom_scripts?.head_scripts,
    integrations?.custom_scripts?.body_start_scripts,
    integrations?.custom_scripts?.body_end_scripts,
  ]);

  return null;
}

export default CustomScriptInjector;
