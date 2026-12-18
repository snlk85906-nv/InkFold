import React, { useState, useRef, useMemo } from "react";
import {
  Upload,
  FileJson,
  Download,
  CheckCircle2,
  AlertCircle,
  X,
  Star,
  ShieldCheck,
  Image as ImageIcon,
  Copy,
  Check,
  ChevronDown,
  Info,
  Package,
  Sparkles,
} from "lucide-react";
import { useAdminProducts } from "@/hooks/useAdminProducts";
import { useBulkImportReviews } from "@/hooks/useAdminReviews";
import type { BulkReviewImportItem, ParsedReviewItem } from "@/types/review";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { isSafeExternalUrl } from "@/utils/security";

interface BulkReviewUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  preselectedProductId?: string;
}

const SAMPLE_JSON_TEMPLATE: BulkReviewImportItem[] = [
  {
    reviewer_name: "Aarav Sharma",
    reviewer_location: "Bengaluru, KA",
    rating: 5,
    title: "Remarkable neck decompression & pain relief",
    body: "After 3 years of chronic radiculopathy and tingling in my right arm, using this traction collar 15 minutes twice daily has relieved 90% of my symptoms. Excellent build quality!",
    images: [
      "https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&w=400&q=80",
    ],
    is_verified: true,
    is_approved: true,
    helpful_count: 34,
    created_at: new Date(Date.now() - 5 * 86400000).toISOString(),
  },
  {
    reviewer_name: "Priya Patel",
    reviewer_location: "Ahmedabad, GJ",
    rating: 5,
    title: "Best ergonomic posture support",
    body: "The triple-tier air chamber holds pressure firmly without any leakages. Highly recommended by my orthopedic physiotherapist.",
    images: [],
    is_verified: true,
    is_approved: true,
    helpful_count: 18,
    created_at: new Date(Date.now() - 12 * 86400000).toISOString(),
  },
  {
    reviewer_name: "Vikram Malhotra",
    reviewer_location: "New Delhi, DL",
    rating: 4,
    title: "Very comfortable and effective",
    body: "Takes 2-3 days to get used to the pump traction, but once adjusted it provides instant tension relief after long desk hours.",
    images: [],
    is_verified: true,
    is_approved: true,
    helpful_count: 8,
    created_at: new Date(Date.now() - 20 * 86400000).toISOString(),
  },
];

export function BulkReviewUploadModal({
  isOpen,
  onClose,
  preselectedProductId,
}: BulkReviewUploadModalProps) {
  // Fetch products for product selector
  const { data: productsData } = useAdminProducts({ limit: 100 });
  const products = productsData?.products || [];

  // Selected Target Product
  const [selectedProductId, setSelectedProductId] = useState<string>(
    preselectedProductId || ""
  );
  const [productSearch, setProductSearch] = useState("");
  const [isProductDropdownOpen, setIsProductDropdownOpen] = useState(false);

  // File and Parsed Items State
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState<string>("");
  const [fileSize, setFileSize] = useState<string>("");
  const [parsedItems, setParsedItems] = useState<ParsedReviewItem[]>([]);
  const [jsonParseError, setJsonParseError] = useState<string | null>(null);
  const [showSchemaGuide, setShowSchemaGuide] = useState(false);
  const [copiedSchema, setCopiedSchema] = useState(false);
  const [activeTab, setActiveTab] = useState<"preview" | "errors" | "config">("preview");

  // Configuration Settings
  const [defaultApproval, setDefaultApproval] = useState<"approved" | "pending" | "from_json">("approved");
  const [defaultVerified, setDefaultVerified] = useState<"verified" | "unverified" | "from_json">("verified");
  const [dateHandling, setDateHandling] = useState<"spread_past_days" | "from_json" | "current">("spread_past_days");
  const [spreadDays] = useState<number>(60);
  const [overrideProduct] = useState<boolean>(true);

  // Auto-select first product if not set
  React.useEffect(() => {
    if (!selectedProductId && products.length > 0) {
      if (preselectedProductId) {
        setSelectedProductId(preselectedProductId);
      } else {
        setSelectedProductId(products[0].id);
      }
    }
  }, [products, preselectedProductId, selectedProductId]);

  const selectedProduct = useMemo(() => {
    return products.find((p) => p.id === selectedProductId) || products[0] || null;
  }, [products, selectedProductId]);

  const filteredProducts = useMemo(() => {
    if (!productSearch) return products;
    const q = productSearch.toLowerCase();
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.sku && p.sku.toLowerCase().includes(q))
    );
  }, [products, productSearch]);

  // Bulk import mutation
  const importMutation = useBulkImportReviews();

  if (!isOpen) return null;

  // Normalize single item from JSON
  const normalizeItem = (raw: any, index: number): ParsedReviewItem => {
    const errors: string[] = [];

    // Reviewer name
    const reviewerName =
      raw.reviewer_name ||
      raw.name ||
      raw.author ||
      raw.reviewer ||
      raw.customer ||
      raw.customer_name ||
      "";

    if (!reviewerName || typeof reviewerName !== "string" || reviewerName.trim().length === 0) {
      errors.push("Missing reviewer name");
    }

    // Body
    const body =
      raw.body ||
      raw.review ||
      raw.content ||
      raw.comment ||
      raw.text ||
      raw.feedback ||
      "";

    if (!body || typeof body !== "string" || body.trim().length === 0) {
      errors.push("Missing review feedback body");
    }

    // Rating
    const rawRating = raw.rating ?? raw.stars ?? raw.score ?? raw.rate ?? 5;
    const ratingNum = Number(rawRating);
    if (isNaN(ratingNum) || ratingNum < 1 || ratingNum > 5) {
      errors.push(`Invalid rating "${rawRating}" (must be between 1 and 5)`);
    }

    // Images (strictly allow safe http/https URLs)
    let images: string[] = [];
    const rawImages = raw.images || raw.photos || raw.image_urls || raw.pictures;
    if (Array.isArray(rawImages)) {
      images = rawImages
        .filter((img) => typeof img === "string" && isSafeExternalUrl(img.trim()))
        .map((img) => img.trim());
    } else if (typeof rawImages === "string" && isSafeExternalUrl(rawImages.trim())) {
      images = [rawImages.trim()];
    }

    // Boolean flags
    const isVerified =
      raw.is_verified ??
      raw.verified ??
      raw.verified_purchase ??
      raw.verified_buyer ??
      true;

    const isApproved =
      raw.is_approved ??
      raw.approved ??
      raw.published ??
      true;

    return {
      index: index + 1,
      reviewer_name: reviewerName.trim() || "Anonymous Customer",
      rating: Math.min(5, Math.max(1, Math.round(ratingNum || 5))),
      body: body.trim(),
      title: raw.title || raw.headline || raw.summary || null,
      reviewer_location: raw.reviewer_location || raw.location || raw.city || raw.state || null,
      images,
      is_verified: Boolean(isVerified),
      is_approved: Boolean(isApproved),
      helpful_count: typeof raw.helpful_count === "number" ? raw.helpful_count : (raw.helpful || 0),
      created_at: raw.created_at || raw.date || raw.timestamp || new Date().toISOString(),
      product_id: raw.product_id || raw.productId || raw.product_slug || undefined,
      errors,
      isValid: errors.length === 0,
    };
  };

  // Handle File Read
  const handleFileProcess = (file: File) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".json")) {
      toast.error("Please select a valid .json file format");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("JSON file size exceeds 5MB limit");
      return;
    }

    setFileName(file.name);
    setFileSize((file.size / 1024).toFixed(1) + " KB");
    setJsonParseError(null);

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = e.target?.result as string;
        const parsed = JSON.parse(text);

        let itemsArray: any[] = [];
        if (Array.isArray(parsed)) {
          itemsArray = parsed;
        } else if (parsed && typeof parsed === "object") {
          if (Array.isArray(parsed.reviews)) {
            itemsArray = parsed.reviews;
          } else if (Array.isArray(parsed.data)) {
            itemsArray = parsed.data;
          } else {
            itemsArray = [parsed];
          }
        }

        if (itemsArray.length === 0) {
          setJsonParseError("The JSON file does not contain any review records.");
          setParsedItems([]);
          return;
        }

        const normalized = itemsArray.map((item, idx) => normalizeItem(item, idx));
        setParsedItems(normalized);
        const validCount = normalized.filter((i) => i.isValid).length;
        toast.success(`Parsed ${normalized.length} reviews (${validCount} valid).`);
      } catch (err: any) {
        setJsonParseError(`JSON Syntax Error: ${err.message || "Invalid JSON syntax"}`);
        setParsedItems([]);
      }
    };
    reader.readAsText(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileProcess(e.dataTransfer.files[0]);
    }
  };

  // Download Sample JSON Template
  const handleDownloadSample = () => {
    const jsonStr = JSON.stringify(SAMPLE_JSON_TEMPLATE, null, 2);
    const blob = new Blob([jsonStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "cervicalpro_sample_reviews.json";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success("Sample reviews JSON template downloaded!");
  };

  // Copy Schema Snippet
  const handleCopySchema = () => {
    navigator.clipboard.writeText(JSON.stringify(SAMPLE_JSON_TEMPLATE, null, 2));
    setCopiedSchema(true);
    toast.success("JSON template copied to clipboard!");
    setTimeout(() => setCopiedSchema(false), 2000);
  };

  // Valid and Invalid items
  const validItems = parsedItems.filter((i) => i.isValid);
  const invalidItems = parsedItems.filter((i) => !i.isValid);

  // Submit Import
  const handleExecuteImport = async () => {
    if (!selectedProduct) {
      toast.error("Please select a target product for the reviews.");
      return;
    }

    if (validItems.length === 0) {
      toast.error("No valid reviews found to import.");
      return;
    }

    try {
      const result = await importMutation.mutateAsync({
        reviews: validItems,
        options: {
          targetProductId: selectedProduct.id,
          targetProductName: selectedProduct.name,
          defaultApproval,
          defaultVerified,
          dateHandling,
          spreadDays,
          overrideProduct,
        },
      });

      toast.success(
        `Successfully imported ${result.successCount} reviews for "${selectedProduct.name}"!`,
        { duration: 5000 }
      );
      onClose();
    } catch (err: any) {
      toast.error(err.message || "Failed to import bulk reviews.");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-3 sm:p-6 overflow-y-auto animate-in fade-in duration-150">
      <div className="relative w-full max-w-4xl rounded-2xl border border-slate-200 bg-white shadow-2xl flex flex-col max-h-[92vh] overflow-hidden">
        {/* ── 1. Modal Header ── */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 bg-slate-50/50">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-xs">
              <FileJson className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold font-heading text-slate-900 tracking-tight flex items-center gap-2">
                Bulk Import Reviews via JSON
                <span className="rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5">
                  Admin Tool
                </span>
              </h2>
              <p className="text-xs text-slate-500">
                Import customer testimonials in bulk, select target product, and configure moderation.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-200 hover:text-slate-700 transition cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* ── 2. Modal Body (Scrollable) ── */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Section A: Product Selector */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                <Package className="h-3.5 w-3.5 text-emerald-600" />
                1. Select Target Product for Imported Reviews
              </label>
              <span className="text-[11px] text-slate-500">
                {products.length} products available
              </span>
            </div>

            {/* Selected Product Card / Combobox */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setIsProductDropdownOpen(!isProductDropdownOpen)}
                className="w-full flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-2.5 text-left shadow-xs hover:border-emerald-500 transition cursor-pointer"
              >
                {selectedProduct ? (
                  <div className="flex items-center gap-3 overflow-hidden">
                    <div className="h-11 w-11 rounded-lg border border-slate-200 bg-slate-100 overflow-hidden flex-shrink-0">
                      {selectedProduct.primary_image ? (
                        <img
                          src={selectedProduct.primary_image}
                          alt={selectedProduct.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-slate-400">
                          <Package className="h-5 w-5" />
                        </div>
                      )}
                    </div>
                    <div className="truncate">
                      <h4 className="text-xs font-bold text-slate-900 truncate">
                        {selectedProduct.name}
                      </h4>
                      <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-0.5">
                        <span className="font-mono text-[10px]">SKU: {selectedProduct.sku || "N/A"}</span>
                        <span>•</span>
                        <span className="flex items-center gap-0.5 text-amber-500 font-semibold">
                          <Star className="h-3 w-3 fill-amber-400" />
                          {selectedProduct.avg_rating || "5.0"} ({selectedProduct.review_count || 0} reviews)
                        </span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <span className="text-xs text-slate-400">Select a product...</span>
                )}
                <ChevronDown className={cn("h-4 w-4 text-slate-400 transition-transform", isProductDropdownOpen && "rotate-180")} />
              </button>

              {/* Dropdown Menu */}
              {isProductDropdownOpen && (
                <div className="absolute left-0 right-0 top-full z-20 mt-1.5 max-h-56 overflow-y-auto rounded-xl border border-slate-200 bg-white p-2 shadow-xl space-y-1">
                  <input
                    type="text"
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    placeholder="Search product name or SKU..."
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:border-emerald-500 focus:outline-hidden mb-1"
                    onClick={(e) => e.stopPropagation()}
                    autoFocus
                  />
                  {filteredProducts.map((prod) => (
                    <button
                      key={prod.id}
                      type="button"
                      onClick={() => {
                        setSelectedProductId(prod.id);
                        setIsProductDropdownOpen(false);
                      }}
                      className={cn(
                        "w-full flex items-center justify-between gap-2 rounded-lg p-2 text-left text-xs transition cursor-pointer",
                        prod.id === selectedProductId
                          ? "bg-emerald-50 text-emerald-950 font-bold"
                          : "hover:bg-slate-100 text-slate-700"
                      )}
                    >
                      <div className="flex items-center gap-2 truncate">
                        <div className="h-7 w-7 rounded bg-slate-100 overflow-hidden flex-shrink-0">
                          {prod.primary_image && (
                            <img src={prod.primary_image} alt="" className="h-full w-full object-cover" />
                          )}
                        </div>
                        <span className="truncate">{prod.name}</span>
                      </div>
                      {prod.id === selectedProductId && (
                        <Check className="h-3.5 w-3.5 text-emerald-600 flex-shrink-0" />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Section B: File Dropzone & Template */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                <Upload className="h-3.5 w-3.5 text-emerald-600" />
                2. Upload JSON File
              </label>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowSchemaGuide(!showSchemaGuide)}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:text-emerald-800 hover:underline cursor-pointer"
                >
                  <Info className="h-3 w-3" />
                  {showSchemaGuide ? "Hide Format Guide" : "Format Guide & Schema"}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadSample}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-50 transition cursor-pointer shadow-2xs"
                >
                  <Download className="h-3 w-3 text-emerald-600" />
                  Download Sample JSON
                </button>
              </div>
            </div>

            {/* Schema Guide Accordion */}
            {showSchemaGuide && (
              <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-3.5 space-y-2 text-xs animate-in slide-in-from-top-2 duration-150">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-emerald-950 flex items-center gap-1">
                    <Sparkles className="h-3.5 w-3.5 text-emerald-600" /> Supported JSON Schema & Key Synonyms
                  </span>
                  <button
                    type="button"
                    onClick={handleCopySchema}
                    className="inline-flex items-center gap-1 rounded-md bg-white border border-emerald-200 px-2 py-0.5 text-[10px] font-semibold text-emerald-800 hover:bg-emerald-100/60 cursor-pointer"
                  >
                    {copiedSchema ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                    {copiedSchema ? "Copied" : "Copy Template"}
                  </button>
                </div>
                <p className="text-[11px] text-emerald-800">
                  Upload an array of review objects. Supported keys: <code className="font-mono bg-white px-1 py-0.5 rounded text-emerald-900 font-bold">reviewer_name</code> (or <code className="font-mono">name</code>), <code className="font-mono bg-white px-1 py-0.5 rounded text-emerald-900 font-bold">rating</code> (1-5), <code className="font-mono bg-white px-1 py-0.5 rounded text-emerald-900 font-bold">body</code> (or <code className="font-mono">comment</code>), <code className="font-mono">title</code>, <code className="font-mono">reviewer_location</code>, <code className="font-mono">images</code> (array of URLs), and <code className="font-mono">is_verified</code>.
                </p>
              </div>
            )}

            {/* Dropzone Box */}
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={cn(
                "relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center transition cursor-pointer",
                fileName
                  ? "border-emerald-300 bg-emerald-50/20"
                  : "border-slate-200 bg-slate-50/50 hover:border-emerald-400 hover:bg-emerald-50/10"
              )}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                className="hidden"
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    handleFileProcess(e.target.files[0]);
                  }
                }}
              />

              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white border border-slate-200 text-emerald-600 shadow-2xs mb-3">
                <FileJson className="h-6 w-6" />
              </div>

              {fileName ? (
                <div>
                  <p className="text-xs font-bold text-slate-900 flex items-center justify-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    {fileName}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {fileSize} • Click or drag to replace file
                  </p>
                </div>
              ) : (
                <div>
                  <p className="text-xs font-bold text-slate-800">
                    Click to browse or drag & drop your <span className="text-emerald-700">.json</span> file here
                  </p>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Accepts structured review lists up to 10MB
                  </p>
                </div>
              )}
            </div>

            {/* JSON Parse Error Box */}
            {jsonParseError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 flex items-start gap-2">
                <AlertCircle className="h-4 w-4 text-rose-600 flex-shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <p className="font-bold">File Parsing Failed</p>
                  <p className="text-[11px] text-rose-700">{jsonParseError}</p>
                </div>
              </div>
            )}
          </div>

          {/* Section C: Validation Summary & Live Preview */}
          {parsedItems.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveTab("preview")}
                    className={cn(
                      "px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1.5",
                      activeTab === "preview"
                        ? "bg-slate-900 text-white"
                        : "text-slate-600 hover:bg-slate-100"
                    )}
                  >
                    <span>Valid Reviews</span>
                    <span className="rounded-full bg-emerald-500 text-white text-[10px] px-1.5 py-0.2 font-mono">
                      {validItems.length}
                    </span>
                  </button>

                  {invalidItems.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setActiveTab("errors")}
                      className={cn(
                        "px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1.5",
                        activeTab === "errors"
                          ? "bg-rose-600 text-white"
                          : "text-rose-600 hover:bg-rose-50"
                      )}
                    >
                      <span>Issues / Skipped</span>
                      <span className="rounded-full bg-rose-200 text-rose-900 text-[10px] px-1.5 py-0.2 font-mono">
                        {invalidItems.length}
                      </span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setActiveTab("config")}
                    className={cn(
                      "px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1.5",
                      activeTab === "config"
                        ? "bg-slate-900 text-white"
                        : "text-slate-600 hover:bg-slate-100"
                    )}
                  >
                    <span>Import Settings</span>
                  </button>
                </div>

                <span className="text-[11px] text-slate-400 font-medium">
                  Total {parsedItems.length} records parsed
                </span>
              </div>

              {/* Tab 1: Preview Cards */}
              {activeTab === "preview" && (
                <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
                  {validItems.length === 0 ? (
                    <div className="p-4 text-center text-xs text-slate-400">
                      No valid review records to display.
                    </div>
                  ) : (
                    validItems.map((item, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl border border-slate-200 bg-white p-3 shadow-2xs space-y-1.5 hover:border-slate-300 transition"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-xs text-slate-900">
                              {item.reviewer_name}
                            </span>
                            {item.is_verified && (
                              <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded-md">
                                <ShieldCheck className="h-3 w-3" /> Verified
                              </span>
                            )}
                            {item.reviewer_location && (
                              <span className="text-[10px] text-slate-400">
                                • {item.reviewer_location}
                              </span>
                            )}
                          </div>

                          <div className="flex items-center text-amber-400">
                            {[...Array(5)].map((_, i) => (
                              <Star
                                key={i}
                                className={cn(
                                  "h-3 w-3",
                                  i < item.rating ? "fill-amber-400" : "text-slate-200"
                                )}
                              />
                            ))}
                          </div>
                        </div>

                        {item.title && (
                          <p className="text-xs font-bold text-slate-800">
                            "{item.title}"
                          </p>
                        )}

                        <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                          {item.body}
                        </p>

                        {item.images && item.images.length > 0 && (
                          <div className="flex items-center gap-1.5 pt-1">
                            {item.images.slice(0, 3).map((imgUrl, imgIdx) => (
                              <img
                                key={imgIdx}
                                src={imgUrl}
                                alt="Customer upload"
                                className="h-8 w-8 rounded-md object-cover border border-slate-200"
                              />
                            ))}
                            {item.images.length > 3 && (
                              <span className="text-[10px] text-slate-400 font-medium">
                                +{item.images.length - 3} more
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* Tab 2: Errors and Skipped Items */}
              {activeTab === "errors" && (
                <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
                  {invalidItems.map((item, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-rose-200 bg-rose-50/40 p-3 space-y-1"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-rose-900">
                          Row #{item.index}: {item.reviewer_name || "Unknown"}
                        </span>
                        <span className="text-[10px] font-bold text-rose-600 uppercase">
                          Skipped
                        </span>
                      </div>
                      <ul className="list-disc list-inside text-[11px] text-rose-700 space-y-0.5">
                        {item.errors.map((err, errIdx) => (
                          <li key={errIdx}>{err}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              )}

              {/* Tab 3: Import Settings */}
              {activeTab === "config" && (
                <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-4 text-xs">
                  {/* Setting 1: Moderation Status */}
                  <div className="space-y-1.5">
                    <label className="font-bold text-slate-800">
                      Default Moderation Status
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { id: "approved", label: "Auto-Approve Immediately", desc: "Live on product page" },
                        { id: "pending", label: "Mark as Pending", desc: "Requires manual approval" },
                        { id: "from_json", label: "Respect JSON Value", desc: "Use item is_approved flag" },
                      ].map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setDefaultApproval(opt.id as any)}
                          className={cn(
                            "rounded-xl border p-2.5 text-left transition cursor-pointer",
                            defaultApproval === opt.id
                              ? "border-emerald-600 bg-emerald-50/50 text-emerald-950 font-bold"
                              : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100/70"
                          )}
                        >
                          <div className="text-xs">{opt.label}</div>
                          <div className="text-[10px] text-slate-500 font-normal mt-0.5">{opt.desc}</div>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Setting 2: Verified Buyer Badge */}
                  <div className="space-y-1.5">
                    <label className="font-bold text-slate-800">
                      Verified Buyer Badge
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { id: "verified", label: "Verified Buyer", desc: "Show green check badge" },
                        { id: "unverified", label: "Unverified", desc: "No verified badge" },
                        { id: "from_json", label: "Respect JSON", desc: "Use item is_verified flag" },
                      ].map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setDefaultVerified(opt.id as any)}
                          className={cn(
                            "rounded-xl border p-2.5 text-left transition cursor-pointer",
                            defaultVerified === opt.id
                              ? "border-emerald-600 bg-emerald-50/50 text-emerald-950 font-bold"
                              : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100/70"
                          )}
                        >
                          <div className="text-xs">{opt.label}</div>
                          <div className="text-[10px] text-slate-500 font-normal mt-0.5">{opt.desc}</div>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Setting 3: Review Timestamps */}
                  <div className="space-y-1.5">
                    <label className="font-bold text-slate-800">
                      Review Date Distribution
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { id: "spread_past_days", label: "Natural Distribution", desc: "Spread across past 60 days" },
                        { id: "from_json", label: "Keep JSON Dates", desc: "Use created_at from JSON" },
                        { id: "current", label: "Current Timestamp", desc: "All set to today" },
                      ].map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setDateHandling(opt.id as any)}
                          className={cn(
                            "rounded-xl border p-2.5 text-left transition cursor-pointer",
                            dateHandling === opt.id
                              ? "border-emerald-600 bg-emerald-50/50 text-emerald-950 font-bold"
                              : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100/70"
                          )}
                        >
                          <div className="text-xs">{opt.label}</div>
                          <div className="text-[10px] text-slate-500 font-normal mt-0.5">{opt.desc}</div>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* ── 3. Modal Footer ── */}
        <div className="flex items-center justify-between border-t border-slate-200 px-6 py-4 bg-slate-50/80">
          <div className="text-xs text-slate-500">
            {validItems.length > 0 && selectedProduct && (
              <span>
                Ready to import <strong className="text-slate-900 font-bold">{validItems.length}</strong> reviews to <strong className="text-slate-900 font-bold">"{selectedProduct.name}"</strong>
              </span>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={importMutation.isPending}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={handleExecuteImport}
              disabled={validItems.length === 0 || !selectedProduct || importMutation.isPending}
              className="rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white hover:bg-emerald-700 transition cursor-pointer shadow-xs disabled:opacity-50 flex items-center gap-2"
            >
              {importMutation.isPending ? (
                <>
                  <div className="h-3.5 w-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Importing Reviews...</span>
                </>
              ) : (
                <>
                  <Upload className="h-3.5 w-3.5" />
                  <span>Import {validItems.length > 0 ? `${validItems.length} Reviews` : "Reviews"}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
