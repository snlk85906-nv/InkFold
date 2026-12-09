import { useCallback, useEffect, useRef, useState } from "react";
import {
  clearPreviewSnapshot,
  getPreviewChannelName,
  getPreviewStorageKey,
  readPreviewSnapshot,
  writePreviewSnapshot,
  type PreviewChannelMessage,
  type ProductPreviewPayload,
} from "@/utils/productPreview";

export type PreviewConnectionStatus = "waiting" | "connected" | "disconnected";

interface UseProductPreviewSenderOptions {
  previewId: string;
  buildPayload: () => ProductPreviewPayload;
}

/**
 * Used by AdminProductForm to broadcast real-time form changes to an open
 * ProductPreviewPage tab via BroadcastChannel + localStorage snapshot fallback.
 */
export function useProductPreviewSender({
  previewId,
  buildPayload,
}: UseProductPreviewSenderOptions) {
  const [isPreviewConnected, setIsPreviewConnected] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null);
  const channelRef = useRef<BroadcastChannel | null>(null);
  const buildPayloadRef = useRef(buildPayload);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  buildPayloadRef.current = buildPayload;

  const publishNow = useCallback(() => {
    if (!previewId) return;
    const payload = buildPayloadRef.current();
    writePreviewSnapshot(previewId, payload);
    setLastSyncedAt(payload.updatedAt);

    if (channelRef.current) {
      const msg: PreviewChannelMessage = {
        type: "PREVIEW_SYNC",
        previewId,
        payload,
      };
      channelRef.current.postMessage(msg);
    }
  }, [previewId]);

  const scheduleSync = useCallback(() => {
    if (!previewId) return;
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    debounceTimerRef.current = setTimeout(() => {
      publishNow();
    }, 120);
  }, [previewId, publishNow]);

  useEffect(() => {
    if (!previewId || typeof window === "undefined") return;

    const channel =
      typeof BroadcastChannel !== "undefined"
        ? new BroadcastChannel(getPreviewChannelName(previewId))
        : null;
    channelRef.current = channel;

    if (channel) {
      channel.onmessage = (event: MessageEvent<PreviewChannelMessage>) => {
        const msg = event.data;
        if (!msg || msg.previewId !== previewId) return;
        if (msg.type === "PREVIEW_READY") {
          setIsPreviewConnected(true);
          publishNow();
        }
      };
    }

    const handleBeforeUnload = () => {
      if (channelRef.current) {
        const msg: PreviewChannelMessage = {
          type: "EDITOR_CLOSED",
          previewId,
        };
        channelRef.current.postMessage(msg);
      }
      clearPreviewSnapshot(previewId);
    };

    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
      handleBeforeUnload();
      if (channel) {
        channel.close();
      }
      channelRef.current = null;
    };
  }, [previewId, publishNow]);

  const openPreviewTab = useCallback(() => {
    if (!previewId || typeof window === "undefined") return;
    publishNow();
    const url = `/preview/product/${encodeURIComponent(previewId)}`;
    const win = window.open(url, `netrava_preview_${previewId}`);
    if (win) {
      win.focus();
    }
  }, [previewId, publishNow]);

  return {
    isPreviewConnected,
    lastSyncedAt,
    scheduleSync,
    publishNow,
    openPreviewTab,
  };
}

/**
 * Used by ProductPreviewPage to hydrate from localStorage and subscribe
 * to real-time BroadcastChannel updates from AdminProductForm.
 */
export function useProductPreviewReceiver(previewId: string | undefined) {
  const [payload, setPayload] = useState<ProductPreviewPayload | null>(() =>
    previewId ? readPreviewSnapshot(previewId) : null
  );
  const [connectionStatus, setConnectionStatus] =
    useState<PreviewConnectionStatus>(() =>
      previewId && readPreviewSnapshot(previewId) ? "waiting" : "waiting"
    );
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(() =>
    previewId ? readPreviewSnapshot(previewId)?.updatedAt ?? null : null
  );

  useEffect(() => {
    if (!previewId || typeof window === "undefined") return;

    // Re-hydrate in case previewId changed
    const initial = readPreviewSnapshot(previewId);
    if (initial) {
      setPayload(initial);
      setLastSyncedAt(initial.updatedAt);
    }

    const channel =
      typeof BroadcastChannel !== "undefined"
        ? new BroadcastChannel(getPreviewChannelName(previewId))
        : null;

    if (channel) {
      channel.onmessage = (event: MessageEvent<PreviewChannelMessage>) => {
        const msg = event.data;
        if (!msg || msg.previewId !== previewId) return;

        if (msg.type === "PREVIEW_SYNC") {
          setPayload(msg.payload);
          setLastSyncedAt(msg.payload.updatedAt);
          setConnectionStatus("connected");
        } else if (msg.type === "EDITOR_CLOSED") {
          setConnectionStatus("disconnected");
        }
      };

      // Announce readiness so the editor tab immediately pushes fresh state
      const readyMsg: PreviewChannelMessage = {
        type: "PREVIEW_READY",
        previewId,
      };
      channel.postMessage(readyMsg);
    }

    // Fallback for browsers or contexts relying on storage events
    const storageKey = getPreviewStorageKey(previewId);
    const handleStorage = (e: StorageEvent) => {
      if (e.key === storageKey && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue) as ProductPreviewPayload;
          if (parsed?.product) {
            setPayload(parsed);
            setLastSyncedAt(parsed.updatedAt);
            setConnectionStatus("connected");
          }
        } catch {
          // ignore malformed JSON
        }
      } else if (e.key === storageKey && e.newValue === null) {
        setConnectionStatus("disconnected");
      }
    };

    window.addEventListener("storage", handleStorage);

    return () => {
      window.removeEventListener("storage", handleStorage);
      if (channel) {
        channel.close();
      }
    };
  }, [previewId]);

  return {
    payload,
    connectionStatus,
    lastSyncedAt,
  };
}
