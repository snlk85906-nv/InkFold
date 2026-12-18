import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  Bold,
  Italic,
  Underline,
  Strikethrough,
  Heading1,
  Heading2,
  Heading3,
  List as ListIcon,
  ListOrdered,
  Quote,
  Table as TableIcon,
  Link as LinkIcon,
  Image as ImageIcon,
  Sparkles,
  HelpCircle,
  FileText,
  ShieldCheck,
  Truck,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  Info,
  Code,
  Eye,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Minus,
  RemoveFormatting,
  Undo,
  Redo,
  Layout,
  Plus,
  Trash2,
  MoveUp,
  MoveDown,
  Monitor,
  Tablet,
  Smartphone,
  Check,
  X,
  ExternalLink,
} from "lucide-react";
import { escapeHtml, sanitizeHtml } from "@/utils/sanitize";
import { isSafeExternalUrl } from "@/utils/security";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export interface VisualPageEditorProps {
  value: string;
  onChange: (htmlContent: string) => void;
  pageTitle?: string;
  pageCategory?: string;
}

type EditorMode = "wysiwyg" | "blocks" | "code" | "preview";
type PreviewDevice = "desktop" | "tablet" | "mobile";

interface BlockItem {
  id: string;
  type: "text" | "faq" | "callout" | "features" | "table";
  title?: string;
  content?: string;
  calloutType?: "info" | "success" | "warning" | "clinical";
  faqItems?: Array<{ q: string; a: string }>;
  featureItems?: Array<{ title: string; desc: string; icon?: string }>;
  tableData?: { headers: string[]; rows: string[][] };
}

export function VisualPageEditor({
  value,
  onChange,
  pageTitle = "Page Title",
  pageCategory = "policy",
}: VisualPageEditorProps) {
  const [editorMode, setEditorMode] = useState<EditorMode>("wysiwyg");
  const [previewDevice, setPreviewDevice] = useState<PreviewDevice>("desktop");
  const [activeFormat, setActiveFormat] = useState({
    bold: false,
    italic: false,
    underline: false,
    strike: false,
    ul: false,
    ol: false,
  });

  const editableRef = useRef<HTMLDivElement>(null);
  const isInternalUpdate = useRef(false);

  // Synchronize incoming value into contentEditable only when external or mode changes
  useEffect(() => {
    if (editableRef.current && !isInternalUpdate.current) {
      const safeValue = value ? sanitizeHtml(value) : "";
      if (editableRef.current.innerHTML !== safeValue) {
        editableRef.current.innerHTML = safeValue || "<p>Click here to begin writing your page content...</p>";
      }
    }
    isInternalUpdate.current = false;
  }, [value, editorMode]);

  // Handle content changes from contentEditable
  const handleEditableInput = useCallback(() => {
    if (!editableRef.current) return;
    isInternalUpdate.current = true;
    const newHtml = editableRef.current.innerHTML;
    onChange(newHtml);
    checkFormatStates();
  }, [onChange]);

  // Execute standard document command
  const execCmd = (command: string, value: string | undefined = undefined) => {
    if (!editableRef.current) return;
    editableRef.current.focus();
    document.execCommand(command, false, value);
    handleEditableInput();
  };

  // Check which formatting styles are currently active at cursor position
  const checkFormatStates = () => {
    setActiveFormat({
      bold: document.queryCommandState("bold"),
      italic: document.queryCommandState("italic"),
      underline: document.queryCommandState("underline"),
      strike: document.queryCommandState("strikethrough"),
      ul: document.queryCommandState("insertUnorderedList"),
      ol: document.queryCommandState("insertOrderedList"),
    });
  };

  // Insert Rich Styled HTML block into visual editor
  const insertVisualBlock = (htmlSnippet: string) => {
    if (!editableRef.current) return;
    editableRef.current.focus();

    // Use insertHTML command or fallback to append
    if (document.queryCommandSupported("insertHTML")) {
      document.execCommand("insertHTML", false, htmlSnippet);
    } else {
      editableRef.current.innerHTML += htmlSnippet;
    }
    handleEditableInput();
  };

  // Helper presets to insert visual UI components without typing any code
  const insertCalloutBox = (type: "clinical" | "guarantee" | "tip" | "warning") => {
    let html = "";
    if (type === "clinical") {
      html = `
<div class="rounded-2xl border border-emerald-200 bg-emerald-50/80 p-5 my-6 text-emerald-950 shadow-2xs">
  <div class="flex items-center gap-2.5 font-heading font-bold text-emerald-900 text-sm mb-1.5">
    <span class="inline-block h-2 w-2 rounded-full bg-emerald-500"></span>
    Doctor & Physiotherapist Clinical Note
  </div>
  <p class="text-xs text-emerald-800 leading-relaxed m-0">
    Cervical decompression should be performed for 10–15 minutes daily. Position the device so it cradles the occipital ridge and gently expands the C1–C7 intervertebral spacing.
  </p>
</div>
<p><br></p>`;
    } else if (type === "guarantee") {
      html = `
<div class="rounded-2xl border border-sky-200 bg-sky-50/80 p-5 my-6 text-sky-950 shadow-2xs">
  <div class="flex items-center gap-2.5 font-heading font-bold text-sky-900 text-sm mb-1.5">
    <span class="inline-block h-2 w-2 rounded-full bg-sky-500"></span>
    30-Day In-Home Risk-Free Guarantee
  </div>
  <p class="text-xs text-sky-800 leading-relaxed m-0">
    Experience natural relief in the comfort of your home. If you are not completely satisfied within 30 days of delivery, return your device for a 100% prompt refund.
  </p>
</div>
<p><br></p>`;
    } else if (type === "warning") {
      html = `
<div class="rounded-2xl border border-amber-200 bg-amber-50/80 p-5 my-6 text-amber-950 shadow-2xs">
  <div class="flex items-center gap-2.5 font-heading font-bold text-amber-900 text-sm mb-1.5">
    <span class="inline-block h-2 w-2 rounded-full bg-amber-500"></span>
    Important Medical Safety Notice
  </div>
  <p class="text-xs text-amber-800 leading-relaxed m-0">
    Do not use cervical traction devices if you suffer from acute cervical spinal fractures, severe osteoporosis, or unverified spinal tumors without consulting an orthopedic surgeon.
  </p>
</div>
<p><br></p>`;
    } else {
      html = `
<div class="rounded-2xl border border-slate-200 bg-slate-50 p-5 my-6 text-slate-800 shadow-2xs">
  <div class="flex items-center gap-2.5 font-heading font-bold text-slate-900 text-sm mb-1.5">
    Helpful Guideline
  </div>
  <p class="text-xs text-slate-600 leading-relaxed m-0">
    For expedited courier transit, ensure your contact phone number and landmark are verified before dispatch.
  </p>
</div>
<p><br></p>`;
    }

    insertVisualBlock(html);
    toast.success("Inserted visual callout block.");
  };

  const insertFaqBlock = () => {
    const html = `
<div class="rounded-2xl border border-slate-200 bg-white p-5 my-6 shadow-2xs space-y-3">
  <h3 class="font-heading text-sm font-bold text-slate-900 m-0">Frequently Asked Question Title?</h3>
  <p class="text-xs text-slate-600 leading-relaxed m-0">
    Provide a clear, patient-friendly answer detailing timelines, medical benefits, or official policy steps.
  </p>
</div>
<p><br></p>`;
    insertVisualBlock(html);
    toast.success("Inserted FAQ question & answer card.");
  };

  const insertComparisonTable = () => {
    const html = `
<div class="overflow-x-auto my-6">
  <table class="w-full text-left text-xs border border-slate-200 rounded-xl overflow-hidden shadow-2xs">
    <thead class="bg-slate-100/80 text-slate-900 font-bold">
      <tr>
        <th class="p-3 border-b border-slate-200">Specification / Feature</th>
        <th class="p-3 border-b border-slate-200">Cervical Pro Standard</th>
        <th class="p-3 border-b border-slate-200">Standard Generic Collars</th>
      </tr>
    </thead>
    <tbody class="divide-y divide-slate-100 bg-white text-slate-700">
      <tr>
        <td class="p-3 font-semibold">Traction Mechanics</td>
        <td class="p-3 text-emerald-700 font-bold">3-Way Clinical Vertical Expansion</td>
        <td class="p-3 text-slate-500">Horizontal squeezing only</td>
      </tr>
      <tr>
        <td class="p-3 font-semibold">Doctor Certification</td>
        <td class="p-3 text-emerald-700 font-bold">Physiotherapist Tested (C1–C7)</td>
        <td class="p-3 text-slate-500">Uncertified</td>
      </tr>
      <tr>
        <td class="p-3 font-semibold">Warranty & Trial</td>
        <td class="p-3 text-emerald-700 font-bold">30-Day Trial + 1-Year Warranty</td>
        <td class="p-3 text-slate-500">No trial guarantee</td>
      </tr>
    </tbody>
  </table>
</div>
<p><br></p>`;
    insertVisualBlock(html);
    toast.success("Inserted visual comparison table.");
  };

  const insertFeatureCardsGrid = () => {
    const html = `
<div class="grid grid-cols-1 sm:grid-cols-2 gap-4 my-6">
  <div class="rounded-2xl border border-slate-200/90 bg-slate-50/60 p-4 space-y-1.5">
    <div class="font-heading text-xs font-bold text-slate-900">1. Instant Spine Relief</div>
    <p class="text-[11px] text-slate-600 leading-relaxed m-0">Restores natural cervical curve alignment in under 15 minutes a day.</p>
  </div>
  <div class="rounded-2xl border border-slate-200/90 bg-slate-50/60 p-4 space-y-1.5">
    <div class="font-heading text-xs font-bold text-slate-900">2. Free Doorstep Express Shipping</div>
    <p class="text-[11px] text-slate-600 leading-relaxed m-0">Express courier transit with live tracking across India.</p>
  </div>
</div>
<p><br></p>`;
    insertVisualBlock(html);
    toast.success("Inserted 2-column feature cards.");
  };

  const insertLinkModal = () => {
    const url = prompt("Enter hyperlink destination (URL):", "https://cervicalpro.in/products");
    if (url) {
      const trimmed = url.trim();
      if (!isSafeExternalUrl(trimmed) && !(trimmed.startsWith("/") && !trimmed.startsWith("//"))) {
        toast.error("Please enter a valid http(s) or relative path URL.");
        return;
      }
      execCmd("createLink", trimmed);
    }
  };

  const insertImageModal = () => {
    const url = prompt("Enter Image URL:", "https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=800&q=80");
    if (url) {
      const trimmed = url.trim();
      if (!isSafeExternalUrl(trimmed) && !(trimmed.startsWith("/") && !trimmed.startsWith("//"))) {
        toast.error("Please enter a valid http(s) or relative image URL.");
        return;
      }
      const html = `<img src="${escapeHtml(trimmed)}" alt="Illustration" class="rounded-2xl my-5 shadow-xs max-w-full" /><p><br></p>`;
      insertVisualBlock(html);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white shadow-xs overflow-hidden">
      {/* ── 1. Top Mode Switcher Bar ── */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 bg-slate-50/60 px-4 py-3">
        <div className="flex items-center gap-1.5">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mr-2 flex items-center gap-1.5">
            <Layout className="h-3.5 w-3.5 text-emerald-600" />
            Authoring Mode:
          </span>

          <div className="flex items-center rounded-xl border border-slate-200 bg-white p-0.5 shadow-2xs">
            <button
              type="button"
              onClick={() => setEditorMode("wysiwyg")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer",
                editorMode === "wysiwyg"
                  ? "bg-emerald-600 text-white shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              )}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Visual WYSIWYG</span>
            </button>

            <button
              type="button"
              onClick={() => setEditorMode("preview")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer",
                editorMode === "preview"
                  ? "bg-emerald-600 text-white shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              )}
            >
              <Eye className="h-3.5 w-3.5" />
              <span>Storefront View</span>
            </button>

            <button
              type="button"
              onClick={() => setEditorMode("code")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition cursor-pointer",
                editorMode === "code"
                  ? "bg-slate-900 text-white shadow-xs"
                  : "text-slate-400 hover:text-slate-700"
              )}
              title="HTML Source Code (For Developers)"
            >
              <Code className="h-3.5 w-3.5" />
              <span className="text-[11px]">HTML Code</span>
            </button>
          </div>
        </div>

        {/* Device selector when in preview mode */}
        {editorMode === "preview" && (
          <div className="flex items-center rounded-xl border border-slate-200 bg-white p-0.5">
            <button
              type="button"
              onClick={() => setPreviewDevice("desktop")}
              className={cn(
                "p-1.5 rounded-lg text-slate-500 transition cursor-pointer",
                previewDevice === "desktop" && "bg-slate-100 text-slate-900"
              )}
              title="Desktop Screen (Full)"
            >
              <Monitor className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setPreviewDevice("tablet")}
              className={cn(
                "p-1.5 rounded-lg text-slate-500 transition cursor-pointer",
                previewDevice === "tablet" && "bg-slate-100 text-slate-900"
              )}
              title="Tablet Screen (768px)"
            >
              <Tablet className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setPreviewDevice("mobile")}
              className={cn(
                "p-1.5 rounded-lg text-slate-500 transition cursor-pointer",
                previewDevice === "mobile" && "bg-slate-100 text-slate-900"
              )}
              title="Mobile Screen (380px)"
            >
              <Smartphone className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      {/* ── 2. VISUAL FORMATTING TOOLBAR (Visible in WYSIWYG mode) ── */}
      {editorMode === "wysiwyg" && (
        <div className="flex flex-wrap items-center gap-1 border-b border-slate-200/80 bg-white p-2">
          {/* Paragraph / Headings Dropdown */}
          <select
            onChange={(e) => {
              const tag = e.target.value;
              if (tag === "p") execCmd("formatBlock", "<p>");
              else if (tag === "h2") execCmd("formatBlock", "<h2>");
              else if (tag === "h3") execCmd("formatBlock", "<h3>");
              else if (tag === "h4") execCmd("formatBlock", "<h4>");
              e.target.value = "";
            }}
            defaultValue=""
            className="rounded-lg border border-slate-200 bg-slate-50/80 px-2.5 py-1 text-xs font-bold text-slate-700 focus:outline-hidden focus:border-emerald-500 cursor-pointer"
          >
            <option value="" disabled>
              Style / Heading ▾
            </option>
            <option value="p">Normal Text</option>
            <option value="h2">Section Heading (H2)</option>
            <option value="h3">Subsection Heading (H3)</option>
            <option value="h4">Minor Heading (H4)</option>
          </select>

          <div className="h-4 w-px bg-slate-200 mx-1" />

          {/* Inline Text Styles */}
          <button
            type="button"
            onClick={() => execCmd("bold")}
            className={cn(
              "rounded-lg p-1.5 transition cursor-pointer",
              activeFormat.bold ? "bg-emerald-100 text-emerald-800" : "text-slate-600 hover:bg-slate-100"
            )}
            title="Bold (Ctrl+B)"
          >
            <Bold className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => execCmd("italic")}
            className={cn(
              "rounded-lg p-1.5 transition cursor-pointer",
              activeFormat.italic ? "bg-emerald-100 text-emerald-800" : "text-slate-600 hover:bg-slate-100"
            )}
            title="Italic (Ctrl+I)"
          >
            <Italic className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => execCmd("underline")}
            className={cn(
              "rounded-lg p-1.5 transition cursor-pointer",
              activeFormat.underline ? "bg-emerald-100 text-emerald-800" : "text-slate-600 hover:bg-slate-100"
            )}
            title="Underline (Ctrl+U)"
          >
            <Underline className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => execCmd("strikeThrough")}
            className={cn(
              "rounded-lg p-1.5 transition cursor-pointer",
              activeFormat.strike ? "bg-emerald-100 text-emerald-800" : "text-slate-600 hover:bg-slate-100"
            )}
            title="Strikethrough"
          >
            <Strikethrough className="h-4 w-4" />
          </button>

          <div className="h-4 w-px bg-slate-200 mx-1" />

          {/* Lists */}
          <button
            type="button"
            onClick={() => execCmd("insertUnorderedList")}
            className={cn(
              "rounded-lg p-1.5 transition cursor-pointer",
              activeFormat.ul ? "bg-emerald-100 text-emerald-800" : "text-slate-600 hover:bg-slate-100"
            )}
            title="Bullet List"
          >
            <ListIcon className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => execCmd("insertOrderedList")}
            className={cn(
              "rounded-lg p-1.5 transition cursor-pointer",
              activeFormat.ol ? "bg-emerald-100 text-emerald-800" : "text-slate-600 hover:bg-slate-100"
            )}
            title="Numbered List"
          >
            <ListOrdered className="h-4 w-4" />
          </button>

          <div className="h-4 w-px bg-slate-200 mx-1" />

          {/* Alignment */}
          <button
            type="button"
            onClick={() => execCmd("justifyLeft")}
            className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 transition cursor-pointer"
            title="Align Left"
          >
            <AlignLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => execCmd("justifyCenter")}
            className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 transition cursor-pointer"
            title="Align Center"
          >
            <AlignCenter className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => execCmd("justifyRight")}
            className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 transition cursor-pointer"
            title="Align Right"
          >
            <AlignRight className="h-4 w-4" />
          </button>

          <div className="h-4 w-px bg-slate-200 mx-1" />

          {/* Inserts: Links & Media */}
          <button
            type="button"
            onClick={insertLinkModal}
            className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 transition cursor-pointer"
            title="Insert Link"
          >
            <LinkIcon className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={insertImageModal}
            className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 transition cursor-pointer"
            title="Insert Image"
          >
            <ImageIcon className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => execCmd("insertHorizontalRule")}
            className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 transition cursor-pointer"
            title="Divider Line"
          >
            <Minus className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => execCmd("removeFormat")}
            className="rounded-lg p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
            title="Clear Formatting"
          >
            <RemoveFormatting className="h-4 w-4" />
          </button>

          <div className="h-4 w-px bg-slate-200 mx-1" />

          {/* Quick Smart Block Inserters */}
          <div className="flex items-center gap-1.5 ml-auto">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 hidden lg:inline">
              Insert Ready-Made Blocks:
            </span>

            <button
              type="button"
              onClick={() => insertCalloutBox("clinical")}
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2 py-1 text-[11px] font-bold text-emerald-700 hover:bg-emerald-100 transition cursor-pointer"
            >
              <ShieldCheck className="h-3 w-3" />
              <span>Doctor Tip</span>
            </button>

            <button
              type="button"
              onClick={() => insertCalloutBox("guarantee")}
              className="inline-flex items-center gap-1 rounded-lg bg-sky-50 px-2 py-1 text-[11px] font-bold text-sky-700 hover:bg-sky-100 transition cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Guarantee</span>
            </button>

            <button
              type="button"
              onClick={insertFaqBlock}
              className="inline-flex items-center gap-1 rounded-lg bg-purple-50 px-2 py-1 text-[11px] font-bold text-purple-700 hover:bg-purple-100 transition cursor-pointer"
            >
              <HelpCircle className="h-3 w-3" />
              <span>FAQ Item</span>
            </button>

            <button
              type="button"
              onClick={insertComparisonTable}
              className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2 py-1 text-[11px] font-bold text-amber-800 hover:bg-amber-100 transition cursor-pointer"
            >
              <TableIcon className="h-3 w-3" />
              <span>Table</span>
            </button>
          </div>
        </div>
      )}

      {/* ── 3. EDITOR CANVAS / PREVIEW / CODE VIEW ── */}
      <div className="p-6">
        {/* MODE A: TRUE VISUAL WYSIWYG CANVAS */}
        {editorMode === "wysiwyg" && (
          <div className="min-h-[420px] rounded-xl border border-dashed border-slate-200 bg-white p-6 focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-500/10 transition">
            <div
              ref={editableRef}
              contentEditable
              onInput={handleEditableInput}
              onKeyUp={checkFormatStates}
              onMouseUp={checkFormatStates}
              className="prose-storefront max-w-none min-h-[380px] focus:outline-hidden"
              style={{ minHeight: "380px" }}
            />
          </div>
        )}

        {/* MODE B: LIVE STOREFRONT SIMULATION */}
        {editorMode === "preview" && (
          <div className="flex justify-center bg-slate-100/60 p-4 sm:p-8 rounded-xl overflow-x-auto">
            <div
              className={cn(
                "rounded-3xl border border-slate-200 bg-white p-6 sm:p-10 shadow-sm transition-all",
                previewDevice === "desktop" && "w-full max-w-4xl",
                previewDevice === "tablet" && "w-[768px]",
                previewDevice === "mobile" && "w-[380px]"
              )}
            >
              <div className="mb-6 border-b border-slate-200/80 pb-6">
                <div className="flex items-center gap-3.5">
                  <div className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 shadow-2xs">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div>
                    <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-slate-900 leading-tight">
                      {pageTitle}
                    </h1>
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-700 mt-1">
                      <Sparkles className="h-2.5 w-2.5" />
                      {pageCategory.toUpperCase()}
                    </span>
                  </div>
                </div>
              </div>

              <div
                className="prose-storefront max-w-none"
                dangerouslySetInnerHTML={{ __html: sanitizeHtml(value) }}
              />
            </div>
          </div>
        )}

        {/* MODE C: RAW HTML CODE (ADVANCED DEVELOPER ONLY) */}
        {editorMode === "code" && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span className="font-mono text-[11px]">Direct HTML Source Markup:</span>
              <span className="text-[11px] text-slate-400">
                Any changes made here will update the visual editor automatically.
              </span>
            </div>
            <textarea
              rows={18}
              value={value}
              onChange={(e) => onChange(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-900 p-4 font-mono text-xs text-emerald-400 focus:outline-hidden leading-relaxed shadow-inner"
            />
          </div>
        )}
      </div>

      {/* ── 4. FOOTER STATUS BAR ── */}
      <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/50 px-4 py-2.5 text-xs text-slate-400">
        <div className="flex items-center gap-2">
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
          <span>Visual WYSIWYG Active — No HTML Knowledge Required</span>
        </div>
        <div className="flex items-center gap-3">
          <span>{value.replace(/<[^>]*>/g, " ").trim().split(/\s+/).filter(Boolean).length} Words</span>
          <span>•</span>
          <span>{Math.max(1, Math.ceil(value.replace(/<[^>]*>/g, " ").trim().split(/\s+/).filter(Boolean).length / 200))} min read</span>
        </div>
      </div>
    </div>
  );
}

export default VisualPageEditor;

