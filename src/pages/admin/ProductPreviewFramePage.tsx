import React from "react";
import { useParams } from "react-router-dom";
import { toast } from "sonner";
import ProductDetailPage from "@/pages/storefront/ProductDetailPage";
import { useProductPreviewReceiver } from "@/hooks/useProductPreview";

/**
 * Isolated storefront frame rendered inside the ProductPreviewPage iframe
 * so Tailwind viewport breakpoints (sm, md, lg) respond accurately to
 * Desktop, Tablet (768px), and Mobile (390px) frame widths.
 */
export default function ProductPreviewFramePage() {
  const { previewId } = useParams<{ previewId: string }>();
  const { payload } = useProductPreviewReceiver(previewId);

  const handleClickCapture = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement | null;
    const anchor = target?.closest("a");
    if (anchor) {
      e.preventDefault();
      e.stopPropagation();
      toast.info("Navigation links are disabled in Live Preview", {
        id: "preview-link-disabled",
      });
    }
  };

  if (!payload) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center p-6 text-sm text-slate-500">
        Waiting for preview data...
      </div>
    );
  }

  return (
    <div onClickCapture={handleClickCapture}>
      <ProductDetailPage previewProduct={payload.product} isPreview />
    </div>
  );
}
