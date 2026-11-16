import { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";

export interface StickyBarState {
  visible: boolean;
  height: number;
}

const STICKY_BAR_EVENT = "cervicalpro:sticky-buy-bar-change";

let currentStickyBarState: StickyBarState = {
  visible: false,
  height: 0,
};

/**
 * Broadcasts sticky buy bar visibility and height to floating UI components (e.g. WhatsAppFloat).
 */
export function notifyStickyBuyBar(detail: StickyBarState) {
  currentStickyBarState = detail;
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent<StickyBarState>(STICKY_BAR_EVENT, { detail })
    );
  }
}

/**
 * Hook to listen for sticky buy bar visibility and height changes.
 * Automatically clears state on route navigation to prevent stale offsets.
 */
export function useStickyBuyBar(): StickyBarState {
  const [stickyState, setStickyState] = useState<StickyBarState>(() => currentStickyBarState);
  const location = useLocation();

  useEffect(() => {
    const handleStickyBarChange = (e: Event) => {
      const customEvent = e as CustomEvent<StickyBarState>;
      if (customEvent.detail) {
        setStickyState(customEvent.detail);
      }
    };

    window.addEventListener(STICKY_BAR_EVENT, handleStickyBarChange);

    return () => {
      window.removeEventListener(STICKY_BAR_EVENT, handleStickyBarChange);
    };
  }, []);

  // Reset state when navigating to another page
  useEffect(() => {
    currentStickyBarState = { visible: false, height: 0 };
    setStickyState({ visible: false, height: 0 });
  }, [location.pathname]);

  return stickyState;
}
