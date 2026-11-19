import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  FileSpreadsheet,
  Search,
  Filter,
  Download,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Eye,
  Check,
  X,
  Copy,
  ChevronDown,
  RefreshCw,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  AlertCircle,
  FileText,
  Clock,
  Calendar,
  Layers,
  ArrowDownCircle,
  Sparkles,
  TableProperties,
  MoreHorizontal,
  Plus,
  Bookmark,
  BookmarkCheck,
  Edit2,
  Trash2,
  RotateCcw,
  Star,
  CheckCheck,
} from "lucide-react";
import { GstSubNav } from "@/components/admin/GstSubNav";
import {
  useGstInvoices,
  useUpdateInvoiceNotes,
  type GstRegisterRow,
} from "@/hooks/useGstInvoices";
import {
  useGstViews,
  useCreateGstView,
  useUpdateGstView,
  useDeleteGstView,
  getPersonalDefaultViewId,
  setPersonalDefaultViewId,
  type GstReportView,
  type FilterCondition,
} from "@/hooks/useGstViews";
import {
  GstFilterBuilderModal,
  GstActiveFilterChips,
  matchesFilterConditions,
} from "@/components/admin/gst/GstFilterBuilder";
import { GstColumnManagerDrawer } from "@/components/admin/gst/GstColumnManagerDrawer";
import {
  type CustomFormulaColumn,
  FORMULA_PRESETS,
  evaluateFormula,
  formatFormulaValue,
} from "@/lib/gst/gstFormula";
import {
  exportGstToCsv,
  exportGstToXlsx,
  exportGstToJson,
  type ExportColumnDef,
} from "@/lib/gst/gstExports";
import { formatFY, getCurrentFY } from "@/lib/gst/gstUtils";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

// ── Column Definition Structure ──
export interface GridColumn {
  id: string;
  label: string;
  width: number;
  minWidth?: number;
  pinned?: "left" | "right";
  visible: boolean;
  align?: "left" | "center" | "right";
  isNumeric?: boolean;
  formatOverride?: string;
}

const LOCAL_STORAGE_GRID_KEY = "cervicalpro_gst_grid_state";
const SYSTEM_ALL_VIEW_ID = "system_all";

// ── 30 Default Columns Definition (GST-PRD.md Section 4 F3) ──
const INITIAL_COLUMNS: GridColumn[] = [
  { id: "invoice_number", label: "Invoice No", width: 170, minWidth: 140, pinned: "left", visible: true },
  { id: "invoice_date", label: "Invoice Date", width: 120, minWidth: 110, pinned: "left", visible: true },
  { id: "order_number", label: "Order ID", width: 130, minWidth: 110, visible: true },
  { id: "order_date", label: "Order Date", width: 140, minWidth: 120, visible: true },
  { id: "customer_name", label: "Customer", width: 170, minWidth: 140, visible: true },
  { id: "customer_phone", label: "Phone", width: 130, minWidth: 110, visible: true },
  { id: "customer_email", label: "Email", width: 180, minWidth: 140, visible: false },
  { id: "buyer_gstin", label: "Customer GSTIN", width: 160, minWidth: 140, visible: true },
  { id: "billing_state", label: "Billing State", width: 140, minWidth: 120, visible: false },
  { id: "place_of_supply_state", label: "Place of Supply", width: 150, minWidth: 120, visible: true },
  { id: "place_of_supply_code", label: "POS Code", width: 90, minWidth: 80, align: "center", visible: true },
  { id: "supply_type", label: "Supply Type", width: 120, minWidth: 100, align: "center", visible: true },
  { id: "items_summary", label: "Items Summary", width: 220, minWidth: 160, visible: true },
  { id: "total_qty", label: "Qty", width: 75, minWidth: 60, align: "right", isNumeric: true, visible: true },
  { id: "hsn_summary", label: "HSN", width: 110, minWidth: 90, align: "center", visible: true },
  { id: "taxable_value", label: "Taxable Value (₹)", width: 140, minWidth: 120, align: "right", isNumeric: true, visible: true },
  { id: "gst_rate_display", label: "GST Rate %", width: 100, minWidth: 90, align: "center", visible: true },
  { id: "cgst_amount", label: "CGST Amt (₹)", width: 120, minWidth: 100, align: "right", isNumeric: true, visible: true },
  { id: "sgst_amount", label: "SGST Amt (₹)", width: 120, minWidth: 100, align: "right", isNumeric: true, visible: true },
  { id: "igst_amount", label: "IGST Amt (₹)", width: 120, minWidth: 100, align: "right", isNumeric: true, visible: true },
  { id: "cess_amount", label: "Cess (₹)", width: 90, minWidth: 80, align: "right", isNumeric: true, visible: false },
  { id: "round_off", label: "Round Off (₹)", width: 110, minWidth: 90, align: "right", isNumeric: true, visible: false },
  { id: "total_tax", label: "Total Tax (₹)", width: 130, minWidth: 110, align: "right", isNumeric: true, visible: true },
  { id: "invoice_total", label: "Invoice Total (₹)", width: 150, minWidth: 130, align: "right", isNumeric: true, visible: true },
  { id: "payment_method", label: "Payment Method", width: 130, minWidth: 110, align: "center", visible: true },
  { id: "payment_status", label: "Payment Status", width: 130, minWidth: 110, align: "center", visible: true },
  { id: "order_status", label: "Order Status", width: 120, minWidth: 100, align: "center", visible: true },
  { id: "credit_note_number", label: "Credit Note", width: 140, minWidth: 110, align: "center", visible: true },
  { id: "notes", label: "Notes", width: 180, minWidth: 140, visible: true },
  { id: "actions", label: "Actions", width: 90, minWidth: 80, align: "center", pinned: "right", visible: true },
];

export default function AdminGstRegister() {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const isAdmin = profile?.role === "admin";

  // ── 1. Filter, Search & Pagination State ──
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [supplyTypeFilter, setSupplyTypeFilter] = useState("all");
  const [dateRangePreset, setDateRangePreset] = useState<"all" | "today" | "7days" | "30days" | "this_fy" | "custom">("all");
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 200;

  // Sorting State
  const [sortField, setSortField] = useState<string>("invoice_date");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");

  // Selection & UI State
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [density, setDensity] = useState<"comfortable" | "compact">("comfortable");
  const [isColumnDrawerOpen, setIsColumnDrawerOpen] = useState(false);
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [isExportMenuOpen, setIsExportMenuOpen] = useState(false);
  const [exportScope, setExportScope] = useState<"view" | "selected" | "all">("view");

  // Realtime Arrival & Floating Pill State
  const [newArrivalCount, setNewArrivalCount] = useState(0);
  const [flashingRowId, setFlashingRowId] = useState<string | null>(null);
  const tableContainerRef = useRef<HTMLDivElement>(null);
  const [isScrolledDown, setIsScrolledDown] = useState(false);

  // ── 2. Phase P5: Saved Views & Custom Columns State ──
  const { data: savedViews = [], isLoading: isLoadingViews } = useGstViews();
  const createViewMutation = useCreateGstView();
  const updateViewMutation = useUpdateGstView();
  const deleteViewMutation = useDeleteGstView();

  const [activeViewId, setActiveViewId] = useState<string>(() => {
    return getPersonalDefaultViewId() || SYSTEM_ALL_VIEW_ID;
  });
  const [personalDefaultId, setPersonalDefaultId] = useState<string | null>(getPersonalDefaultViewId);

  // View Modals State
  const [isSaveViewModalOpen, setIsSaveViewModalOpen] = useState(false);
  const [saveViewName, setSaveViewName] = useState("");
  const [saveViewIsStoreDefault, setSaveViewIsStoreDefault] = useState(false);
  const [viewMenuTargetId, setViewMenuTargetId] = useState<string | null>(null);
  const [renamingView, setRenamingView] = useState<GstReportView | null>(null);
  const [renameViewText, setRenameViewText] = useState("");

  // Advanced Filter Builder Conditions
  const [filterConditions, setFilterConditions] = useState<FilterCondition[]>([]);

  // Custom Formula Columns
  const [customColumns, setCustomColumns] = useState<CustomFormulaColumn[]>([]);

  // Grid Columns State
  const [columns, setColumns] = useState<GridColumn[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_GRID_KEY);
      if (saved) {
        const parsed: GridColumn[] = JSON.parse(saved);
        return INITIAL_COLUMNS.map((col) => {
          const match = parsed.find((p) => p.id === col.id);
          return match ? { ...col, ...match } : col;
        });
      }
    } catch {}
    return INITIAL_COLUMNS;
  });

  // Persist column changes to localStorage
  const saveColumnState = useCallback((newCols: GridColumn[]) => {
    setColumns(newCols);
    try {
      localStorage.setItem(LOCAL_STORAGE_GRID_KEY, JSON.stringify(newCols));
    } catch {}
  }, []);

  // Baseline Signature for detecting unsaved changes against active view
  const [baselineSignature, setBaselineSignature] = useState<string>("");

  const computeCurrentSignature = useCallback(() => {
    return JSON.stringify({
      cols: columns.map((c) => ({ id: c.id, visible: c.visible, width: c.width, pinned: c.pinned, fmt: c.formatOverride })),
      conds: filterConditions.map((c) => ({ col: c.column, op: c.operator, v: c.value, v2: c.value2 })),
      sort: { f: sortField, d: sortDirection },
      custom: customColumns.map((cc) => ({ id: cc.id, name: cc.name, expr: cc.expr, fmt: cc.format })),
      datePreset: dateRangePreset,
      status: statusFilter,
      supply: supplyTypeFilter,
    });
  }, [columns, filterConditions, sortField, sortDirection, customColumns, dateRangePreset, statusFilter, supplyTypeFilter]);

  const hasUnsavedChanges = useMemo(() => {
    if (!baselineSignature) return false;
    return computeCurrentSignature() !== baselineSignature;
  }, [computeCurrentSignature, baselineSignature]);

  // ── Load a Saved View ──
  const applyViewDefinition = useCallback((view: GstReportView | null) => {
    if (!view || view.id === SYSTEM_ALL_VIEW_ID) {
      setActiveViewId(SYSTEM_ALL_VIEW_ID);
      setColumns(INITIAL_COLUMNS);
      setCustomColumns([]);
      setFilterConditions([]);
      setDateRangePreset("all");
      setStatusFilter("all");
      setSupplyTypeFilter("all");
      setSortField("invoice_date");
      setSortDirection("desc");

      const sysSig = JSON.stringify({
        cols: INITIAL_COLUMNS.map((c) => ({ id: c.id, visible: c.visible, width: c.width, pinned: c.pinned, fmt: c.formatOverride })),
        conds: [],
        sort: { f: "invoice_date", d: "desc" },
        custom: [],
        datePreset: "all",
        status: "all",
        supply: "all",
      });
      setBaselineSignature(sysSig);
      return;
    }

    setActiveViewId(view.id);

    // Columns
    if (Array.isArray(view.columns) && view.columns.length > 0) {
      setColumns(view.columns);
    } else {
      setColumns(INITIAL_COLUMNS);
    }

    // Custom Formula Columns
    if (Array.isArray(view.custom_columns)) {
      setCustomColumns(view.custom_columns);
    } else {
      setCustomColumns([]);
    }

    // Filters
    if (view.filters) {
      setFilterConditions(view.filters.conditions || []);
      if (view.filters.dateRangePreset) setDateRangePreset(view.filters.dateRangePreset);
      if (view.filters.statusFilter) setStatusFilter(view.filters.statusFilter);
      if (view.filters.supplyTypeFilter) setSupplyTypeFilter(view.filters.supplyTypeFilter);
    } else {
      setFilterConditions([]);
    }

    // Sorts
    if (view.sorts) {
      setSortField(view.sorts.field || "invoice_date");
      setSortDirection(view.sorts.direction || "desc");
    }

    // Record baseline signature
    const sig = JSON.stringify({
      cols: (view.columns || INITIAL_COLUMNS).map((c: any) => ({ id: c.id, visible: c.visible, width: c.width, pinned: c.pinned, fmt: c.formatOverride })),
      conds: (view.filters?.conditions || []).map((c: any) => ({ col: c.column, op: c.operator, v: c.value, v2: c.value2 })),
      sort: view.sorts ? { f: view.sorts.field, d: view.sorts.direction } : { f: "invoice_date", d: "desc" },
      custom: (view.custom_columns || []).map((cc: any) => ({ id: cc.id, name: cc.name, expr: cc.expr, fmt: cc.format })),
      datePreset: view.filters?.dateRangePreset || "all",
      status: view.filters?.statusFilter || "all",
      supply: view.filters?.supplyTypeFilter || "all",
    });
    setBaselineSignature(sig);
  }, []);

  // Initial View Auto-Activation
  const initialViewAppliedRef = useRef(false);
  useEffect(() => {
    if (initialViewAppliedRef.current || isLoadingViews) return;
    initialViewAppliedRef.current = true;

    const personalDefault = getPersonalDefaultViewId();
    if (personalDefault) {
      const match = savedViews.find((v) => v.id === personalDefault);
      if (match) {
        applyViewDefinition(match);
        return;
      }
    }

    // Fallback: Check store default view
    const storeDefault = savedViews.find((v) => v.is_store_default);
    if (storeDefault) {
      applyViewDefinition(storeDefault);
      return;
    }

    // Fallback: System all view
    applyViewDefinition(null);
  }, [savedViews, isLoadingViews, applyViewDefinition]);

  // ── 3. Data Query with Realtime Callback ──
  const handleRealtimeNewInvoice = useCallback((newInvoice: GstRegisterRow) => {
    if (isScrolledDown) {
      setNewArrivalCount((prev) => prev + 1);
    } else {
      setFlashingRowId(newInvoice.id);
      setTimeout(() => setFlashingRowId(null), 3000);
    }
  }, [isScrolledDown]);

  const { data, isLoading, isFetching, refetch } = useGstInvoices({
    page: currentPage,
    limit: pageSize,
    search,
    status: statusFilter,
    supplyType: supplyTypeFilter,
    dateRange: dateRangePreset,
    startDate: customStart || undefined,
    endDate: customEnd || undefined,
    sortField: sortField.startsWith("calc_") ? "invoice_date" : sortField, // if sorting custom column, backend sorts by invoice_date
    sortDirection,
    onNewInvoiceRealtime: handleRealtimeNewInvoice,
  });

  const updateNotesMutation = useUpdateInvoiceNotes();

  const rawRows = data?.rows || [];
  const totalCount = data?.totalCount || 0;
  const totalPages = data?.totalPages || 1;

  // ── 4. Evaluate Custom Formula Columns & Apply Advanced Filter Conditions ──
  const computedRows = useMemo(() => {
    if (customColumns.length === 0) return rawRows;
    return rawRows.map((r) => {
      const copy: any = { ...r };
      customColumns.forEach((cc) => {
        copy[cc.id] = evaluateFormula(cc.expr, copy);
      });
      return copy;
    });
  }, [rawRows, customColumns]);

  // Filter conditions application
  const filteredRows = useMemo(() => {
    if (filterConditions.length === 0) return computedRows;
    return computedRows.filter((row) => matchesFilterConditions(row, filterConditions));
  }, [computedRows, filterConditions]);

  // Client-side sort if sorting by a custom computed column
  const rows = useMemo(() => {
    if (!sortField || !sortField.startsWith("calc_")) return filteredRows;
    return [...filteredRows].sort((a: any, b: any) => {
      const valA = Number(a[sortField] ?? 0);
      const valB = Number(b[sortField] ?? 0);
      return sortDirection === "asc" ? valA - valB : valB - valA;
    });
  }, [filteredRows, sortField, sortDirection]);

  // Real-time aggregations over visible rows
  const aggregations = useMemo(() => {
    if (filterConditions.length === 0 && (!data?.aggregations || data.aggregations.count === 0)) {
      return data?.aggregations || {
        totalTaxable: 0,
        totalCgst: 0,
        totalSgst: 0,
        totalIgst: 0,
        totalTax: 0,
        totalInvoiceAmount: 0,
        count: 0,
      };
    }

    let totalTaxable = 0;
    let totalCgst = 0;
    let totalSgst = 0;
    let totalIgst = 0;
    let totalTax = 0;
    let totalInvoiceAmount = 0;

    rows.forEach((r) => {
      totalTaxable += Number(r.taxable_value || 0);
      totalCgst += Number(r.cgst_amount || 0);
      totalSgst += Number(r.sgst_amount || 0);
      totalIgst += Number(r.igst_amount || 0);
      totalTax += Number(r.total_tax || 0);
      totalInvoiceAmount += Number(r.invoice_total || 0);
    });

    return {
      totalTaxable,
      totalCgst,
      totalSgst,
      totalIgst,
      totalTax,
      totalInvoiceAmount,
      count: rows.length,
    };
  }, [data?.aggregations, filterConditions, rows]);

  // Scroll Detection for Floating Pill
  const handleTableScroll = () => {
    if (tableContainerRef.current) {
      const { scrollTop } = tableContainerRef.current;
      setIsScrolledDown(scrollTop > 100);
      if (scrollTop <= 20) {
        setNewArrivalCount(0);
      }
    }
  };

  const scrollToTop = () => {
    if (tableContainerRef.current) {
      tableContainerRef.current.scrollTo({ top: 0, behavior: "smooth" });
      setNewArrivalCount(0);
    }
  };

  // ── Column Resize Handling ──
  const [resizingColId, setResizingColId] = useState<string | null>(null);
  const resizeStartX = useRef(0);
  const resizeStartWidth = useRef(0);

  const startResize = (e: React.MouseEvent, colId: string, currentWidth: number) => {
    e.preventDefault();
    e.stopPropagation();
    setResizingColId(colId);
    resizeStartX.current = e.clientX;
    resizeStartWidth.current = currentWidth;

    const handleMouseMove = (moveEvent: MouseEvent) => {
      const delta = moveEvent.clientX - resizeStartX.current;
      const newWidth = Math.max(60, resizeStartWidth.current + delta);
      setColumns((prev) =>
        prev.map((c) => (c.id === colId ? { ...c, width: newWidth } : c))
      );
    };

    const handleMouseUp = () => {
      setResizingColId(null);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
      setColumns((latest) => {
        try {
          localStorage.setItem(LOCAL_STORAGE_GRID_KEY, JSON.stringify(latest));
        } catch {}
        return latest;
      });
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
  };

  // ── Inline Notes Editing ──
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState("");

  const startEditNote = (row: GstRegisterRow) => {
    setEditingNoteId(row.id);
    setNoteDraft(row.notes || "");
  };

  const commitNoteEdit = async (invoiceId: string) => {
    setEditingNoteId(null);
    try {
      await updateNotesMutation.mutateAsync({ invoiceId, notes: noteDraft.trim() });
    } catch {}
  };

  // ── Row Selection Helpers ──
  const toggleSelectAll = () => {
    if (selectedIds.size === rows.length && rows.length > 0) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(rows.map((r) => r.id)));
    }
  };

  const toggleSelectRow = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  // ── Copy to TSV / Clipboard ──
  const copyCell = (text: string | number) => {
    navigator.clipboard.writeText(String(text));
    toast.success("Copied to clipboard");
  };

  // ── Export Trigger ──
  const handleExport = (format: "csv" | "xlsx" | "json") => {
    setIsExportMenuOpen(false);

    let exportRows = rows;
    if (exportScope === "selected") {
      if (selectedIds.size === 0) {
        toast.error("No rows selected for export.");
        return;
      }
      exportRows = rows.filter((r: any) => selectedIds.has(r.id));
    }

    const exportCols: ExportColumnDef[] = visibleColumns
      .filter((c) => c.id !== "actions")
      .map((c) => {
        const customCol = customColumns.find((cc) => cc.id === c.id);
        const formatType = customCol?.format || c.formatOverride;

        return {
          key: c.id,
          label: c.label,
          formatter: (val, row) => {
            if (formatType) {
              return formatFormulaValue(val, formatType as any);
            }
            if (c.id === "invoice_date" || c.id === "order_date") {
              return val ? String(val).split("T")[0] : "";
            }
            if (typeof val === "number") return val;
            return val || "";
          },
        };
      });

    const activeViewName = savedViews.find((v) => v.id === activeViewId)?.name || "register";
    const cleanViewName = activeViewName.toLowerCase().replace(/[^a-z0-9]/g, "_");
    const dateStr = new Date().toISOString().split("T")[0];
    const filename = `gst_${cleanViewName}_${dateStr}.${format}`;

    if (format === "csv") {
      exportGstToCsv(exportRows, exportCols, filename);
    } else if (format === "xlsx") {
      exportGstToXlsx(exportRows, exportCols, filename);
    } else {
      exportGstToJson(exportRows, exportCols, filename);
    }

    toast.success(`Exported ${exportRows.length} rows to ${format.toUpperCase()}`);
  };

  // ── View Management Handlers ──
  const handleSelectView = (viewId: string) => {
    if (viewId === SYSTEM_ALL_VIEW_ID) {
      applyViewDefinition(null);
      return;
    }
    const target = savedViews.find((v) => v.id === viewId);
    if (target) {
      applyViewDefinition(target);
    }
  };

  const handleSaveNewView = async () => {
    if (!saveViewName.trim()) return;

    try {
      const created = await createViewMutation.mutateAsync({
        name: saveViewName.trim(),
        owner_id: user?.id || null,
        is_store_default: isAdmin ? saveViewIsStoreDefault : false,
        columns,
        filters: {
          conditions: filterConditions,
          search,
          statusFilter,
          supplyTypeFilter,
          dateRangePreset,
          customStart,
          customEnd,
        },
        sorts: { field: sortField, direction: sortDirection },
        custom_columns: customColumns,
      });

      setIsSaveViewModalOpen(false);
      setSaveViewName("");
      setSaveViewIsStoreDefault(false);
      applyViewDefinition(created);
    } catch {}
  };

  const handleUpdateActiveView = async () => {
    const activeView = savedViews.find((v) => v.id === activeViewId);
    if (!activeView) {
      setIsSaveViewModalOpen(true);
      return;
    }

    // Check permissions
    if (activeView.is_store_default && !isAdmin) {
      toast.error("Only Administrators can modify Store Default views.");
      return;
    }

    try {
      const updated = await updateViewMutation.mutateAsync({
        id: activeView.id,
        columns,
        filters: {
          conditions: filterConditions,
          search,
          statusFilter,
          supplyTypeFilter,
          dateRangePreset,
          customStart,
          customEnd,
        },
        sorts: { field: sortField, direction: sortDirection },
        custom_columns: customColumns,
      });

      applyViewDefinition(updated);
    } catch {}
  };

  const handleRevertView = () => {
    const activeView = savedViews.find((v) => v.id === activeViewId);
    applyViewDefinition(activeView || null);
    toast.info("Reverted view to saved state");
  };

  const handleSetPersonalDefault = (viewId: string) => {
    if (personalDefaultId === viewId) {
      setPersonalDefaultViewId(null);
      setPersonalDefaultId(null);
      toast.info("Cleared personal default view");
    } else {
      setPersonalDefaultViewId(viewId);
      setPersonalDefaultId(viewId);
      toast.success("Set as your personal default view on page open");
    }
    setViewMenuTargetId(null);
  };

  const handleToggleStoreDefault = async (view: GstReportView) => {
    if (!isAdmin) {
      toast.error("Only Administrators can set Store Default views.");
      return;
    }
    try {
      await updateViewMutation.mutateAsync({
        id: view.id,
        is_store_default: !view.is_store_default,
      });
      setViewMenuTargetId(null);
    } catch {}
  };

  const handleDuplicateView = async (view: GstReportView) => {
    try {
      const dup = await createViewMutation.mutateAsync({
        name: `${view.name} (Copy)`,
        owner_id: user?.id || null,
        is_store_default: false,
        columns: view.columns,
        filters: view.filters,
        sorts: view.sorts,
        custom_columns: view.custom_columns,
      });
      setViewMenuTargetId(null);
      applyViewDefinition(dup);
    } catch {}
  };

  const handleDeleteView = async (view: GstReportView) => {
    if (view.is_store_default && !isAdmin) {
      toast.error("Only Administrators can delete Store Default views.");
      return;
    }
    if (confirm(`Are you sure you want to delete view "${view.name}"?`)) {
      try {
        await deleteViewMutation.mutateAsync(view.id);
        setViewMenuTargetId(null);
        applyViewDefinition(null);
      } catch {}
    }
  };

  const handleRenameView = async () => {
    if (!renamingView || !renameViewText.trim()) return;
    try {
      await updateViewMutation.mutateAsync({
        id: renamingView.id,
        name: renameViewText.trim(),
      });
      setRenamingView(null);
      setRenameViewText("");
    } catch {}
  };

  const activeView = savedViews.find((v) => v.id === activeViewId);
  const canEditActiveView = activeView && (!activeView.is_store_default || isAdmin);

  // Visible columns memo
  const visibleColumns = useMemo(() => columns.filter((c) => c.visible), [columns]);

  // Total table width calculation (40px checkbox column + sum of all visible column widths)
  const totalTableWidth = useMemo(() => {
    return 40 + visibleColumns.reduce((sum, col) => sum + col.width, 0);
  }, [visibleColumns]);

  // Compute sticky offsets for left-pinned columns
  const leftPinnedOffsets = useMemo(() => {
    const offsets: Record<string, number> = {};
    let accumulated = 40; // width of selection checkbox column
    columns.forEach((col) => {
      if (col.pinned === "left" && col.visible) {
        offsets[col.id] = accumulated;
        accumulated += col.width;
      }
    });
    return offsets;
  }, [columns]);

  return (
    <div className="w-full min-w-0 max-w-full space-y-4">
      {/* ── SubNav Header ── */}
      <GstSubNav
        activeTab="register"
        title="Live GST Register"
        description="Auto-populating Excel-style tax invoice ledger with realtime order insertion, 30 columns, and multi-format exports."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => refetch()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
              title="Refresh register"
            >
              <RefreshCw className={cn("h-3.5 w-3.5", isFetching && "animate-spin text-emerald-600")} />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            {/* Density Toggle */}
            <button
              type="button"
              onClick={() => setDensity((d) => (d === "comfortable" ? "compact" : "comfortable"))}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
              title={`Switch to ${density === "comfortable" ? "Compact" : "Comfortable"} density`}
            >
              <TableProperties className="h-3.5 w-3.5 text-slate-500" />
              <span className="capitalize hidden sm:inline">{density}</span>
            </button>

            {/* Column Manager Drawer Trigger */}
            <button
              type="button"
              onClick={() => setIsColumnDrawerOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-slate-500" />
              <span>
                Columns ({visibleColumns.length}/{columns.length})
                {customColumns.length > 0 && ` +${customColumns.length} f(x)`}
              </span>
            </button>

            {/* Export Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setIsExportMenuOpen((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-slate-800 transition cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Export</span>
                <ChevronDown className="h-3 w-3" />
              </button>

              {isExportMenuOpen && (
                <div className="absolute right-0 top-full mt-2 z-50 w-56 rounded-2xl border border-slate-200 bg-white p-3 shadow-2xl space-y-2 animate-in fade-in duration-150">
                  <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider px-2 pt-1">
                    Export Scope (WYSIWYG)
                  </div>
                  <div className="space-y-1 px-1">
                    <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                      <input
                        type="radio"
                        name="exportScope"
                        checked={exportScope === "view"}
                        onChange={() => setExportScope("view")}
                      />
                      <span>Active Filtered View ({rows.length})</span>
                    </label>
                    <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                      <input
                        type="radio"
                        name="exportScope"
                        checked={exportScope === "selected"}
                        onChange={() => setExportScope("selected")}
                      />
                      <span>Selected Rows ({selectedIds.size})</span>
                    </label>
                  </div>

                  <div className="border-t border-slate-100 pt-2 space-y-1">
                    <button
                      type="button"
                      onClick={() => handleExport("csv")}
                      className="w-full text-left rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-emerald-50 hover:text-emerald-800 transition cursor-pointer"
                    >
                      Download CSV (.csv)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleExport("xlsx")}
                      className="w-full text-left rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-emerald-50 hover:text-emerald-800 transition cursor-pointer"
                    >
                      Download Excel (.xlsx)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleExport("json")}
                      className="w-full text-left rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-emerald-50 hover:text-emerald-800 transition cursor-pointer"
                    >
                      Download JSON (.json)
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        }
      />

      {/* ── 5. SAVED VIEWS SWITCHER BAR (Phase P5 Section 4 F4) ── */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-slate-200/90 bg-white px-3 py-2.5 shadow-2xs w-full min-w-0">
        {/* Left: View Tabs List */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5 min-w-0">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mr-1 shrink-0">
            Views:
          </span>

          {/* System Default View: All Invoices */}
          <button
            type="button"
            onClick={() => handleSelectView(SYSTEM_ALL_VIEW_ID)}
            className={cn(
              "flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition cursor-pointer shrink-0",
              activeViewId === SYSTEM_ALL_VIEW_ID
                ? "bg-slate-900 text-white shadow-xs font-bold"
                : "bg-slate-50 text-slate-700 hover:bg-slate-100"
            )}
          >
            <Layers className="h-3.5 w-3.5" />
            <span>All Invoices</span>
          </button>

          {/* Saved User & Store Views */}
          {savedViews.map((v) => {
            const isActive = activeViewId === v.id;
            const isPersonalDefault = personalDefaultId === v.id;

            return (
              <div key={v.id} className="relative flex items-center group shrink-0">
                <button
                  type="button"
                  onClick={() => handleSelectView(v.id)}
                  className={cn(
                    "flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition cursor-pointer pr-7",
                    isActive
                      ? "bg-slate-900 text-white shadow-xs font-bold"
                      : "bg-slate-50 text-slate-700 hover:bg-slate-100"
                  )}
                >
                  {v.is_store_default ? (
                    <Sparkles className="h-3 w-3 text-amber-400 shrink-0" />
                  ) : isPersonalDefault ? (
                    <Bookmark className="h-3 w-3 text-emerald-400 shrink-0" />
                  ) : (
                    <FileSpreadsheet className="h-3 w-3 text-slate-400 shrink-0" />
                  )}
                  <span className="truncate max-w-[140px]">{v.name}</span>
                  {v.is_store_default && (
                    <span className="rounded bg-amber-400/20 px-1 py-0.2 text-[9px] font-bold text-amber-500 uppercase shrink-0">
                      Store
                    </span>
                  )}
                </button>

                {/* View Menu Button */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setViewMenuTargetId((prev) => (prev === v.id ? null : v.id));
                  }}
                  className={cn(
                    "absolute right-1.5 p-1 rounded-md transition cursor-pointer",
                    isActive
                      ? "text-slate-300 hover:text-white"
                      : "text-slate-400 hover:text-slate-800"
                  )}
                  title="View options"
                >
                  <MoreHorizontal className="h-3.5 w-3.5" />
                </button>

                {/* Dropdown Menu for View Options */}
                {viewMenuTargetId === v.id && (
                  <div className="absolute left-0 top-full mt-1.5 z-50 w-48 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl text-xs space-y-0.5 animate-in fade-in duration-100">
                    <button
                      type="button"
                      onClick={() => handleSetPersonalDefault(v.id)}
                      className="w-full flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      {isPersonalDefault ? (
                        <>
                          <CheckCheck className="h-3.5 w-3.5 text-emerald-600" />
                          <span>Clear Personal Default</span>
                        </>
                      ) : (
                        <>
                          <Bookmark className="h-3.5 w-3.5 text-slate-400" />
                          <span>Set as My Default</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setRenamingView(v);
                        setRenameViewText(v.name);
                        setViewMenuTargetId(null);
                      }}
                      className="w-full flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      <Edit2 className="h-3.5 w-3.5 text-slate-400" />
                      <span>Rename View</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDuplicateView(v)}
                      className="w-full flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      <Copy className="h-3.5 w-3.5 text-slate-400" />
                      <span>Duplicate View</span>
                    </button>

                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => handleToggleStoreDefault(v)}
                        className="w-full flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        <Star className="h-3.5 w-3.5 text-amber-500" />
                        <span>{v.is_store_default ? "Remove Store Default" : "Set as Store Default"}</span>
                      </button>
                    )}

                    <div className="border-t border-slate-100 my-1" />

                    <button
                      type="button"
                      disabled={v.is_store_default && !isAdmin}
                      onClick={() => handleDeleteView(v)}
                      className="w-full flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-rose-600 hover:bg-rose-50 disabled:opacity-30 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Delete View</span>
                    </button>
                  </div>
                )}
              </div>
            );
          })}

          {/* + Save View Button */}
          <button
            type="button"
            onClick={() => {
              setSaveViewName("");
              setSaveViewIsStoreDefault(false);
              setIsSaveViewModalOpen(true);
            }}
            className="inline-flex items-center gap-1 rounded-xl border border-dashed border-slate-300 bg-white/60 px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:border-emerald-500 hover:text-emerald-700 transition cursor-pointer shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Save View</span>
          </button>
        </div>

        {/* Right: Unsaved changes indicator */}
        {hasUnsavedChanges && (
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-1 text-[11px] font-bold text-amber-800">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse" />
              <span>Unsaved Changes</span>
            </span>

            {canEditActiveView && (
              <button
                type="button"
                onClick={handleUpdateActiveView}
                className="rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-emerald-700 shadow-2xs transition cursor-pointer"
              >
                Save
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setSaveViewName("");
                setSaveViewIsStoreDefault(false);
                setIsSaveViewModalOpen(true);
              }}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
            >
              Save as New
            </button>

            <button
              type="button"
              onClick={handleRevertView}
              className="rounded-lg px-2 py-1 text-xs font-semibold text-slate-500 hover:text-rose-600 transition cursor-pointer"
              title="Revert grid to view baseline"
            >
              Revert
            </button>
          </div>
        )}
      </div>

      {/* ── Filter Toolbar ── */}
      <div className="flex flex-col 2xl:flex-row items-stretch 2xl:items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white p-3 sm:p-4 shadow-xs w-full min-w-0 max-w-full">
        {/* Left: Search input & Advanced Filter button */}
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 flex-1 min-w-[200px]">
          <div className="relative flex-1 min-w-[180px]">
            <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search invoice no, order ID, customer name, state..."
              className="w-full rounded-xl border border-slate-200 pl-10 pr-4 py-2 text-xs sm:text-sm focus:border-emerald-500 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Advanced Filter Builder Trigger */}
          <button
            type="button"
            onClick={() => setIsFilterModalOpen(true)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition cursor-pointer shrink-0 whitespace-nowrap",
              filterConditions.length > 0
                ? "border-emerald-500 bg-emerald-50 text-emerald-800 font-bold"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            )}
          >
            <Filter className="h-3.5 w-3.5" />
            <span>Filter Builder {filterConditions.length > 0 && `(${filterConditions.length})`}</span>
          </button>
        </div>

        {/* Right: Quick Date Filter Pills & Status Dropdowns */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Date Range Pills */}
          <div className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50 p-1 text-xs">
            {(["all", "today", "7days", "30days", "this_fy"] as const).map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  setDateRangePreset(preset);
                  setCurrentPage(1);
                }}
                className={cn(
                  "rounded-lg px-2.5 py-1 font-semibold transition cursor-pointer capitalize",
                  dateRangePreset === preset
                    ? "bg-white text-emerald-800 shadow-xs font-bold"
                    : "text-slate-600 hover:text-slate-900"
                )}
              >
                {preset === "all"
                  ? "All"
                  : preset === "today"
                  ? "Today"
                  : preset === "7days"
                  ? "7D"
                  : preset === "30days"
                  ? "30D"
                  : `FY ${formatFY(getCurrentFY()).replace("FY 20", "")}`}
              </button>
            ))}
          </div>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-emerald-500 focus:outline-hidden cursor-pointer"
          >
            <option value="all">All Statuses</option>
            <option value="issued">Issued</option>
            <option value="credited">Credited (CN)</option>
            <option value="cancelled">Cancelled</option>
          </select>

          {/* Supply Type Filter */}
          <select
            value={supplyTypeFilter}
            onChange={(e) => {
              setSupplyTypeFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-emerald-500 focus:outline-hidden cursor-pointer"
          >
            <option value="all">All Supplies</option>
            <option value="intra">Intra (CGST+SGST)</option>
            <option value="inter">Inter (IGST)</option>
          </select>
        </div>
      </div>

      {/* ── Active Filter Chips (Removable Pills) ── */}
      <GstActiveFilterChips
        conditions={filterConditions}
        columns={columns}
        customColumns={customColumns}
        onRemoveCondition={(condId) =>
          setFilterConditions((prev) => prev.filter((c) => c.id !== condId))
        }
        onClearAll={() => setFilterConditions([])}
        onOpenBuilder={() => setIsFilterModalOpen(true)}
      />

      {/* ── FLOATING PILL: "N NEW INVOICES" (Realtime Requirement 4) ── */}
      {newArrivalCount > 0 && (
        <div className="fixed top-24 left-1/2 -translate-x-1/2 z-40 animate-bounce">
          <button
            type="button"
            onClick={scrollToTop}
            className="inline-flex items-center gap-2 rounded-full bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-xl hover:bg-emerald-700 transition cursor-pointer"
          >
            <ArrowDownCircle className="h-4 w-4" />
            <span>
              {newArrivalCount} new {newArrivalCount === 1 ? "invoice" : "invoices"} arrived ↓ (Click to view)
            </span>
          </button>
        </div>
      )}

      {/* ── MAIN SPREADSHEET GRID ── */}
      <div className="relative rounded-2xl border border-slate-200/90 bg-white shadow-xs overflow-hidden flex flex-col w-full min-w-0 max-w-full">
        {/* Table Virtual Scroll Container */}
        <div
          ref={tableContainerRef}
          onScroll={handleTableScroll}
          className="overflow-x-auto overflow-y-auto max-h-[68vh] w-full min-w-0 max-w-full [scrollbar-width:thin]"
        >
          <table
            style={{
              width: `${totalTableWidth}px`,
              minWidth: "100%",
              tableLayout: "fixed",
            }}
            className="text-left text-xs border-collapse"
          >
            {/* Sticky Header */}
            <thead className="sticky top-0 z-30 bg-slate-900 text-slate-200 text-[11px] font-bold uppercase tracking-wider select-none shadow-sm">
              <tr>
                {/* Row Selector Checkbox Header */}
                <th className="sticky left-0 z-40 bg-slate-900 w-10 px-3 py-3 text-center border-r border-slate-800">
                  <input
                    type="checkbox"
                    checked={selectedIds.size === rows.length && rows.length > 0}
                    onChange={toggleSelectAll}
                    className="rounded text-emerald-500 focus:ring-emerald-500"
                  />
                </th>

                {visibleColumns.map((col) => {
                  const isPinned = col.pinned === "left";
                  const leftOffset = isPinned ? leftPinnedOffsets[col.id] || 0 : undefined;
                  const isSorted = sortField === col.id;
                  const isCustom = col.id.startsWith("calc_");

                  return (
                    <th
                      key={col.id}
                      style={{
                        width: `${col.width}px`,
                        minWidth: `${col.minWidth || 80}px`,
                        left: isPinned ? `${leftOffset}px` : undefined,
                      }}
                      className={cn(
                        "relative px-3 py-3 border-r border-slate-800 transition-colors whitespace-nowrap",
                        isPinned && "sticky z-35 bg-slate-900 shadow-md",
                        col.id === "invoice_date" && isPinned && "shadow-[4px_0_6px_-2px_rgba(0,0,0,0.4)]",
                        col.align === "right" && "text-right",
                        col.align === "center" && "text-center"
                      )}
                    >
                      <div
                        onClick={() => {
                          if (sortField === col.id) {
                            setSortDirection((d) => (d === "asc" ? "desc" : "asc"));
                          } else {
                            setSortField(col.id);
                            setSortDirection("desc");
                          }
                        }}
                        className="flex items-center gap-1.5 cursor-pointer hover:text-white"
                      >
                        <span className="truncate">{col.label}</span>
                        {isCustom && (
                          <span className="rounded bg-emerald-500/20 px-1 py-0.2 text-[8px] font-bold text-emerald-400">
                            f(x)
                          </span>
                        )}
                        {isSorted ? (
                          sortDirection === "asc" ? (
                            <ArrowUp className="h-3 w-3 text-emerald-400 shrink-0" />
                          ) : (
                            <ArrowDown className="h-3 w-3 text-emerald-400 shrink-0" />
                          )
                        ) : (
                          <ArrowUpDown className="h-3 w-3 text-slate-600 opacity-40 hover:opacity-100 shrink-0" />
                        )}
                      </div>

                      {/* Column Resize Handle */}
                      <div
                        onMouseDown={(e) => startResize(e, col.id, col.width)}
                        className={cn(
                          "absolute right-0 top-0 bottom-0 w-1.5 cursor-col-resize hover:bg-emerald-500 transition-colors",
                          resizingColId === col.id && "bg-emerald-500"
                        )}
                      />
                    </th>
                  );
                })}
              </tr>
            </thead>

            {/* Table Body */}
            <tbody className="divide-y divide-slate-100">
              {rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={visibleColumns.length + 1}
                    className="py-16 text-center text-slate-500"
                  >
                    <FileSpreadsheet className="h-10 w-10 text-slate-300 mx-auto mb-2" />
                    <p className="font-semibold text-slate-700">No Invoices Found</p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {search || filterConditions.length > 0
                        ? "No records match your active query or filter rules."
                        : "Invoices auto-populate here upon order placement."}
                    </p>
                  </td>
                </tr>
              ) : (
                rows.map((row: any) => {
                  const isSelected = selectedIds.has(row.id);
                  const isFlashing = flashingRowId === row.id;
                  const isCredited = row.status === "credited";
                  const isCancelled = row.status === "cancelled";

                  return (
                    <tr
                      key={row.id}
                      className={cn(
                        "group transition-colors duration-150",
                        density === "compact" ? "leading-tight" : "leading-normal",
                        isFlashing && "bg-emerald-100/80 animate-pulse",
                        isCredited && "bg-amber-50/50 hover:bg-amber-100/50",
                        isCancelled && "bg-rose-50/50 hover:bg-rose-100/50 text-slate-400 line-through",
                        !isCredited && !isCancelled && (isSelected ? "bg-emerald-50/60" : "hover:bg-slate-50/80")
                      )}
                    >
                      {/* Row Checkbox */}
                      <td className="sticky left-0 z-20 bg-inherit w-10 px-3 py-2 text-center border-r border-slate-100">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelectRow(row.id)}
                          className="rounded text-emerald-600 focus:ring-emerald-500"
                        />
                      </td>

                      {/* Visible Cells */}
                      {visibleColumns.map((col) => {
                        const isPinned = col.pinned === "left";
                        const leftOffset = isPinned ? leftPinnedOffsets[col.id] || 0 : undefined;
                        const cellVal = row[col.id];
                        const customCol = customColumns.find((cc) => cc.id === col.id);
                        const formatType = customCol?.format || col.formatOverride;

                        return (
                          <td
                            key={col.id}
                            style={{
                              width: `${col.width}px`,
                              left: isPinned ? `${leftOffset}px` : undefined,
                            }}
                            className={cn(
                              "border-r border-slate-100 whitespace-nowrap",
                              density === "compact" ? "px-2.5 py-1.5" : "px-3 py-2.5",
                              isPinned && "sticky z-20 bg-inherit",
                              col.id === "invoice_date" && isPinned && "shadow-[4px_0_6px_-2px_rgba(0,0,0,0.06)]",
                              col.align === "right" && "text-right font-mono",
                              col.align === "center" && "text-center"
                            )}
                          >
                            {/* Format Override or Custom Computed Column */}
                            {formatType ? (
                              <span className="font-mono font-bold text-slate-800 truncate block">
                                {formatFormulaValue(cellVal, formatType as any)}
                              </span>
                            ) : col.id === "invoice_number" ? (
                              <div className="flex items-center justify-between gap-1">
                                <Link
                                  to={`/admin/gst/invoices/${row.id}`}
                                  className="font-mono font-bold text-emerald-700 hover:underline"
                                >
                                  {row.invoice_number}
                                </Link>
                                <button
                                  type="button"
                                  onClick={() => copyCell(row.invoice_number)}
                                  className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-slate-700 p-0.5"
                                  title="Copy Invoice #"
                                >
                                  <Copy className="h-3 w-3" />
                                </button>
                              </div>
                            ) : col.id === "invoice_date" ? (
                              <span className="text-slate-600">
                                {new Date(row.invoice_date).toLocaleDateString("en-IN", {
                                  day: "2-digit",
                                  month: "short",
                                  year: "numeric",
                                })}
                              </span>
                            ) : col.id === "order_number" ? (
                              <Link
                                to={`/admin/orders/${row.order_id}`}
                                className="font-mono text-emerald-600 hover:underline"
                              >
                                {row.order_number}
                              </Link>
                            ) : col.id === "order_date" ? (
                              <span className="text-slate-500">
                                {new Date(row.order_date).toLocaleDateString("en-IN", {
                                  day: "2-digit",
                                  month: "short",
                                  year: "numeric",
                                })}
                              </span>
                            ) : col.id === "supply_type" ? (
                              <span
                                className={cn(
                                  "inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider",
                                  row.supply_type === "intra"
                                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                    : "bg-sky-50 text-sky-700 border border-sky-200"
                                )}
                              >
                                {row.supply_type === "intra" ? "Intra (CGST+SGST)" : "Inter (IGST)"}
                              </span>
                            ) : col.id === "buyer_gstin" ? (
                              row.buyer_gstin ? (
                                <span className="font-mono font-bold text-slate-700 bg-slate-100 px-1.5 py-0.5 rounded">
                                  {row.buyer_gstin}
                                </span>
                              ) : (
                                <span className="text-slate-400 italic">B2C (Unreg)</span>
                              )
                            ) : col.id === "taxable_value" ||
                              col.id === "cgst_amount" ||
                              col.id === "sgst_amount" ||
                              col.id === "igst_amount" ||
                              col.id === "cess_amount" ||
                              col.id === "total_tax" ? (
                              <span>
                                ₹{Number(cellVal || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                              </span>
                            ) : col.id === "invoice_total" ? (
                              <span className="font-bold text-slate-900">
                                ₹{Number(cellVal || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                              </span>
                            ) : col.id === "round_off" ? (
                              <span className={cn(Number(cellVal) < 0 ? "text-rose-600" : "text-slate-600")}>
                                {Number(cellVal || 0) >= 0 ? "+" : ""}
                                {Number(cellVal || 0).toFixed(2)}
                              </span>
                            ) : col.id === "gst_rate_display" ? (
                              <span className="rounded bg-slate-100 px-1.5 py-0.5 font-bold text-slate-700 text-[11px]">
                                {row.gst_rate_display}
                              </span>
                            ) : col.id === "payment_method" ? (
                              <span
                                className={cn(
                                  "inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-bold uppercase",
                                  row.payment_method?.toLowerCase() === "cod"
                                    ? "bg-orange-50 text-orange-700 border border-orange-200"
                                    : "bg-teal-50 text-teal-700 border border-teal-200"
                                )}
                              >
                                {row.payment_method || "PREPAID"}
                              </span>
                            ) : col.id === "payment_status" ? (
                              <span
                                className={cn(
                                  "inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-semibold capitalize",
                                  row.payment_status === "paid"
                                    ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                                    : "bg-amber-50 text-amber-800 border border-amber-200"
                                )}
                              >
                                {row.payment_status}
                              </span>
                            ) : col.id === "order_status" ? (
                              <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold capitalize text-slate-700">
                                {row.order_status?.replace(/_/g, " ")}
                              </span>
                            ) : col.id === "credit_note_number" ? (
                              row.credit_note_number ? (
                                <Link
                                  to={`/admin/gst/credit-notes?search=${encodeURIComponent(row.credit_note_number)}`}
                                  className="font-mono text-[11px] font-bold text-amber-800 bg-amber-100/90 hover:bg-amber-200 hover:text-amber-950 px-1.5 py-0.5 rounded transition inline-flex items-center gap-1 group/cn cursor-pointer"
                                  title={`View Credit Note ${row.credit_note_number}`}
                                >
                                  <span>{row.credit_note_number}</span>
                                  <ChevronRight className="h-2.5 w-2.5 text-amber-600 transition-transform group-hover/cn:translate-x-0.5" />
                                </Link>
                              ) : (
                                <span className="text-slate-300">-</span>
                              )
                            ) : col.id === "notes" ? (
                              editingNoteId === row.id ? (
                                <input
                                  type="text"
                                  autoFocus
                                  value={noteDraft}
                                  onChange={(e) => setNoteDraft(e.target.value)}
                                  onBlur={() => commitNoteEdit(row.id)}
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") commitNoteEdit(row.id);
                                    if (e.key === "Escape") setEditingNoteId(null);
                                  }}
                                  className="w-full rounded border border-emerald-500 bg-white px-2 py-0.5 text-xs focus:outline-hidden"
                                />
                              ) : (
                                <div
                                  onClick={() => startEditNote(row)}
                                  className="truncate cursor-text hover:bg-slate-200/50 rounded px-1 text-slate-600 min-h-[1.25rem]"
                                  title="Click to inline-edit note"
                                >
                                  {row.notes || <span className="text-slate-300 italic">Add note...</span>}
                                </div>
                              )
                            ) : col.id === "actions" ? (
                              <div className="flex items-center justify-center gap-1">
                                <Link
                                  to={`/admin/gst/invoices/${row.id}`}
                                  className="p-1 text-slate-400 hover:text-emerald-700 hover:bg-slate-100 rounded transition cursor-pointer"
                                  title="View Rule 46 Tax Invoice"
                                >
                                  <Eye className="h-3.5 w-3.5" />
                                </Link>
                              </div>
                            ) : (
                              <span className="truncate block" title={String(cellVal || "")}>
                                {String(cellVal ?? "-")}
                              </span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* ── EXCEL PARITY STATUS BAR AGGREGATIONS (Bottom of Grid) ── */}
        <div className="border-t border-slate-200 bg-slate-100/95 backdrop-blur-xs px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs font-semibold text-slate-700 w-full min-w-0 max-w-full overflow-x-auto">
          <div className="flex items-center gap-4 text-[11px] text-slate-600 shrink-0">
            <span>
              Rows: <strong className="text-slate-900">{rows.length}</strong> of {totalCount}
            </span>
            {selectedIds.size > 0 && (
              <span className="text-emerald-700 font-bold">
                Selected: {selectedIds.size}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 font-mono text-[11px]">
            <div>
              <span className="text-slate-400 uppercase mr-1">Taxable:</span>
              <strong className="text-slate-800">
                ₹{aggregations.totalTaxable.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
              </strong>
            </div>

            <div>
              <span className="text-slate-400 uppercase mr-1">CGST:</span>
              <strong className="text-slate-800">
                ₹{aggregations.totalCgst.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
              </strong>
            </div>

            <div>
              <span className="text-slate-400 uppercase mr-1">SGST:</span>
              <strong className="text-slate-800">
                ₹{aggregations.totalSgst.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
              </strong>
            </div>

            <div>
              <span className="text-slate-400 uppercase mr-1">IGST:</span>
              <strong className="text-slate-800">
                ₹{aggregations.totalIgst.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
              </strong>
            </div>

            <div>
              <span className="text-slate-400 uppercase mr-1">Total Tax:</span>
              <strong className="text-slate-800">
                ₹{aggregations.totalTax.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
              </strong>
            </div>

            <div className="border-l border-slate-300 pl-3">
              <span className="text-slate-400 uppercase mr-1">Grand Total:</span>
              <strong className="text-emerald-700 text-xs font-bold">
                ₹{aggregations.totalInvoiceAmount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
              </strong>
            </div>

            <div>
              <span className="text-slate-400 uppercase mr-1">Avg Ticket:</span>
              <strong className="text-slate-800">
                ₹
                {aggregations.count > 0
                  ? (aggregations.totalInvoiceAmount / aggregations.count).toLocaleString("en-IN", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })
                  : "0.00"}
              </strong>
            </div>
          </div>
        </div>
      </div>

      {/* ── Pagination Bar ── */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-slate-600 px-2">
          <span>
            Showing Page <strong>{currentPage}</strong> of <strong>{totalPages}</strong> ({totalCount} total invoices)
          </span>

          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage(1)}
              className="p-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
            >
              <ChevronsLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage((p) => p - 1)}
              className="p-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="px-2 font-semibold">
              {currentPage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage((p) => p + 1)}
              className="p-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage(totalPages)}
              className="p-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
            >
              <ChevronsRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* ── MODALS & DRAWERS (Phase P5 Section 4 F4) ── */}

      {/* 1. Column Manager Drawer & Formula Builder */}
      <GstColumnManagerDrawer
        isOpen={isColumnDrawerOpen}
        onClose={() => setIsColumnDrawerOpen(false)}
        columns={columns}
        customColumns={customColumns}
        onSaveColumns={saveColumnState}
        onSaveCustomColumns={(cols) => setCustomColumns(cols)}
        onResetDefaults={() => {
          saveColumnState(INITIAL_COLUMNS);
          setCustomColumns([]);
          toast.success("Columns reset to system defaults");
        }}
      />

      {/* 2. Advanced Filter Builder Modal */}
      <GstFilterBuilderModal
        isOpen={isFilterModalOpen}
        onClose={() => setIsFilterModalOpen(false)}
        conditions={filterConditions}
        columns={columns}
        customColumns={customColumns}
        onApplyConditions={(newConds) => setFilterConditions(newConds)}
      />

      {/* 3. Save View Modal */}
      {isSaveViewModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="relative w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900">Save Current Grid as View</h3>
              <button
                type="button"
                onClick={() => setIsSaveViewModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                View Name
              </label>
              <input
                type="text"
                value={saveViewName}
                onChange={(e) => setSaveViewName(e.target.value)}
                placeholder="e.g. Q1 Inter-State Audit"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:border-emerald-500 focus:outline-hidden"
              />
            </div>

            {isAdmin && (
              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={saveViewIsStoreDefault}
                  onChange={(e) => setSaveViewIsStoreDefault(e.target.checked)}
                  className="rounded text-emerald-600 focus:ring-emerald-500"
                />
                <span className="font-medium">
                  Set as Store Default (visible to all staff)
                </span>
              </label>
            )}

            <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={() => setIsSaveViewModalOpen(false)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!saveViewName.trim() || createViewMutation.isPending}
                onClick={handleSaveNewView}
                className="rounded-xl bg-emerald-600 px-4 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-emerald-700 disabled:opacity-40 cursor-pointer"
              >
                {createViewMutation.isPending ? "Saving..." : "Save View"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. Rename View Modal */}
      {renamingView && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="relative w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900">Rename View</h3>
              <button
                type="button"
                onClick={() => setRenamingView(null)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                New View Name
              </label>
              <input
                type="text"
                value={renameViewText}
                onChange={(e) => setRenameViewText(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:border-emerald-500 focus:outline-hidden"
              />
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={() => setRenamingView(null)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!renameViewText.trim() || updateViewMutation.isPending}
                onClick={handleRenameView}
                className="rounded-xl bg-emerald-600 px-4 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-emerald-700 disabled:opacity-40 cursor-pointer"
              >
                {updateViewMutation.isPending ? "Renaming..." : "Save Name"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
