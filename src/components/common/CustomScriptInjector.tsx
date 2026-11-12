import { useEffect } from "react";
import { useStoreSettings } from "@/hooks/useStoreSettings";
import type { IntegrationsConfig } from "@/types/storeSettings";

/**
 * Injects arbitrary administrative head/body scripts (e.g. MS Clarity, Hotjar, custom analytics, chat widgets)
 * into the DOM at runtime according to `integrations.custom_scripts`.
 */
export function CustomScriptInjector() {
  const { data: integrations } = useStoreSettings<IntegrationsConfig>("integrations");

  useEffect(() => {
    if (!integrations?.custom_scripts) return;

    const { head_scripts, body_start_scripts, body_end_scripts } = integrations.custom_scripts;

    // 1. Head Scripts
    const headContainerId = "custom-head-scripts";
    document.getElementById(headContainerId)?.remove();

    if (head_scripts?.trim()) {
      const container = document.createElement("div");
      container.id = headContainerId;
      container.innerHTML = head_scripts;

      Array.from(container.children).forEach((child) => {
        // If it's a script tag, create an executable script element
        if (child.tagName === "SCRIPT") {
          const script = document.createElement("script");
          Array.from(child.attributes).forEach((attr) => {
            script.setAttribute(attr.name, attr.value);
          });
          script.innerHTML = child.innerHTML;
          document.head.appendChild(script);
        } else {
          document.head.appendChild(child.cloneNode(true));
        }
      });
    }

    // 2. Body Start Scripts
    const bodyStartContainerId = "custom-body-start-scripts";
    document.getElementById(bodyStartContainerId)?.remove();

    if (body_start_scripts?.trim()) {
      const container = document.createElement("div");
      container.id = bodyStartContainerId;
      container.innerHTML = body_start_scripts;

      const firstChild = document.body.firstChild;
      Array.from(container.children).forEach((child) => {
        if (child.tagName === "SCRIPT") {
          const script = document.createElement("script");
          Array.from(child.attributes).forEach((attr) => {
            script.setAttribute(attr.name, attr.value);
          });
          script.innerHTML = child.innerHTML;
          document.body.insertBefore(script, firstChild);
        } else {
          document.body.insertBefore(child.cloneNode(true), firstChild);
        }
      });
    }

    // 3. Body End Scripts
    const bodyEndContainerId = "custom-body-end-scripts";
    document.getElementById(bodyEndContainerId)?.remove();

    if (body_end_scripts?.trim()) {
      const container = document.createElement("div");
      container.id = bodyEndContainerId;
      container.innerHTML = body_end_scripts;

      Array.from(container.children).forEach((child) => {
        if (child.tagName === "SCRIPT") {
          const script = document.createElement("script");
          Array.from(child.attributes).forEach((attr) => {
            script.setAttribute(attr.name, attr.value);
          });
          script.innerHTML = child.innerHTML;
          document.body.appendChild(script);
        } else {
          document.body.appendChild(child.cloneNode(true));
        }
      });
    }

    return () => {
      document.getElementById(headContainerId)?.remove();
      document.getElementById(bodyStartContainerId)?.remove();
      document.getElementById(bodyEndContainerId)?.remove();
    };
  }, [integrations?.custom_scripts]);

  return null;
}

export default CustomScriptInjector;

