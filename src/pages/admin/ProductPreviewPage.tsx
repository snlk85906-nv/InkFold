import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import {
  Monitor,
  Tablet,
  Smartphone,
  Eye,
  X,
  ArrowLeft,
  Radio,
} from "lucide-react";
import { useProductPreviewReceiver } from "@/hooks/useProductPreview";
import { cn } from "@/lib/utils";

type ViewportMode = "desktop" | "tablet" | "mobile";

export default function ProductPreviewPage() {
  const { previewId } = useParams<{ previewId: string }>();
  const { payload, connectionStatus, lastSyncedAt } =
    useProductPreviewReceiver(previewId);
  const [viewport, setViewport] = useState<ViewportMode>("desktop");
  const [relativeTime, setRelativeTime] = useState<string>("just now");

  useEffect(() => {
    if (!lastSyncedAt) return;
    const update = () => {
      const diffSec = Math.max(0, Math.floor((Date.now() - lastSyncedAt) / 1000));
      if (diffSec < 5) setRelativeTime("just now");
      else if (diffSec < 60) setRelativeTime(`${diffSec}s ago`);
      else setRelativeTime(`${Math.floor(diffSec / 60)}m ago`);
    };
    update();
    const timer = setInterval(update, 5000);
    return () => clearInterval(timer);
  }, [lastSyncedAt]);

  if (!payload) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
            <Eye className="h-6 w-6" />
          </div>
          <div className="space-y-1.5">
            <h1 className="font-heading text-xl font-bold text-slate-900">
              No Active Preview Session
            </h1>
            <p className="text-sm text-slate-600">
              This preview session has expired or was opened directly. Click{" "}
              <span className="font-semibold text-slate-800">Live Preview</span>{" "}
              inside the Product Editor to stream real-time updates here.
            </p>
          </div>
          <div className="pt-2">
            <Link
              to="/admin/products"
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-bold text-white hover:bg-indigo-600 transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Go to Products</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-100">
      {/* ── Sticky Industry-Grade Preview Toolbar ── */}
      <header className="sticky top-0 z-50 border-b border-slate-800 bg-slate-950 text-white px-4 py-2.5 shadow-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
          {/* Left: Mode & Connection Status */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 rounded-lg bg-slate-900 border border-slate-800 px-2.5 py-1">
              <Eye className="h-3.5 w-3.5 text-indigo-400" />
              <span className="text-xs font-bold tracking-wide">
                {payload.mode === "create" ? "Draft Preview" : "Live Edit Preview"}
              </span>
            </div>

            <div
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold border",
                connectionStatus === "connected"
                  ? "bg-emerald-500/10 text-emerald-300 border-emerald-500/30"
                  : connectionStatus === "disconnected"
                    ? "bg-rose-500/10 text-rose-300 border-rose-500/30"
                    : "bg-amber-500/10 text-amber-300 border-amber-500/30"
              )}
            >
              <Radio
                className={cn(
                  "h-3 w-3",
                  connectionStatus === "connected" && "animate-pulse"
                )}
              />
              <span>
                {connectionStatus === "connected"
                  ? `Live Synced • ${relativeTime}`
                  : connectionStatus === "disconnected"
                    ? "Editor Tab Closed"
                    : `Snapshot • ${relativeTime}`}
              </span>
            </div>

            <span className="hidden md:inline-block text-xs text-slate-400 truncate max-w-[260px]">
              {payload.product.name}
            </span>
          </div>

          {/* Center: Responsive Viewport Switcher */}
          <div className="flex items-center gap-1 rounded-lg bg-slate-900 border border-slate-800 p-0.5">
            {(
              [
                { id: "desktop", label: "Desktop", icon: Monitor },
                { id: "tablet", label: "Tablet", icon: Tablet },
                { id: "mobile", label: "Mobile", icon: Smartphone },
              ] as const
            ).map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setViewport(id)}
                title={`${label} viewport`}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer",
                  viewport === id
                    ? "bg-indigo-600 text-white shadow-xs"
                    : "text-slate-400 hover:text-white hover:bg-slate-800"
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{label}</span>
              </button>
            ))}
          </div>

          {/* Right: Close Preview */}
          <button
            type="button"
            onClick={() => window.close()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
            <span>Close</span>
          </button>
        </div>
      </header>

      {/* ── Responsive Preview Frame (real iframe so CSS breakpoints respond) ── */}
      <main className="flex-1 flex justify-center overflow-auto bg-slate-200/70">
        <div
          className={cn(
            "transition-all duration-300 bg-white flex flex-col",
            viewport === "desktop" && "w-full min-h-[calc(100vh-53px)]",
            viewport === "tablet" &&
              "w-[768px] h-[calc(100vh-96px)] my-5 rounded-2xl border border-slate-300 shadow-xl overflow-hidden shrink-0",
            viewport === "mobile" &&
              "w-[390px] h-[min(844px,calc(100vh-96px))] my-5 rounded-[2rem] border-[6px] border-slate-900 shadow-2xl overflow-hidden shrink-0"
          )}
        >
          <iframe
            title="Product Live Preview"
            src={`/preview/product-frame/${encodeURIComponent(previewId || "")}`}
            className="w-full h-full flex-1 border-0 bg-white"
          />
        </div>
      </main>
    </div>
  );
}
