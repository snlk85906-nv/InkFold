import React, { useState, useRef } from "react";
import {
  MapPin,
  Upload,
  Download,
  Filter,
  Search,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Flag,
  Plus,
  Trash2,
  Edit2,
  RefreshCw,
  FileSpreadsheet,
  Check,
  X,
  Layers,
  ChevronDown,
} from "lucide-react";
import { RtoSubNav } from "@/components/admin/RtoSubNav";
import { DataTable, type ColumnDef } from "@/components/admin/DataTable";
import {
  usePincodeRtoData,
  useBulkUploadPincodes,
  useTogglePincodeCod,
  useBulkTogglePincodeCod,
  useAutoFlagPincodes,
  useSavePincode,
  useDeletePincode,
  type PincodeFilterParams,
} from "@/hooks/useAdminRto";
import type { PincodeRtoData, PincodeRiskLevel, PincodeZone } from "@/types/rto";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export default function AdminPincodeManager() {
  // Filter States
  const [search, setSearch] = useState("");
  const [stateFilter, setStateFilter] = useState("all");
  const [zoneFilter, setZoneFilter] = useState("all");
  const [codStatus, setCodStatus] = useState<"all" | "enabled" | "disabled">("all");
  const [riskLevel, setRiskLevel] = useState<"all" | PincodeRiskLevel>("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // CSV Drag-and-Drop state
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState<{
    inserted: number;
    updated: number;
    errors: number;
    errorMessages: string[];
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Edit / Add Modal States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPincode, setEditingPincode] = useState<Partial<PincodeRtoData> | null>(null);
  const [deleteConfirmationId, setDeleteConfirmationId] = useState<string | null>(null);

  // Queries & Mutations
  const filters: PincodeFilterParams = {
    search: search.trim(),
    state: stateFilter,
    zone: zoneFilter,
    codStatus,
    riskLevel,
    page: currentPage,
    limit: 15,
  };

  const { data, isLoading, isFetching, refetch } = usePincodeRtoData(filters);
  const bulkUploadMutation = useBulkUploadPincodes();
  const toggleCodMutation = useTogglePincodeCod();
  const bulkToggleCodMutation = useBulkTogglePincodeCod();
  const autoFlagMutation = useAutoFlagPincodes();
  const savePincodeMutation = useSavePincode();
  const deletePincodeMutation = useDeletePincode();

  const pincodes = data?.pincodes || [];
  const totalCount = data?.totalCount || 0;
  const totalPages = data?.totalPages || 1;

  // ─── CSV Parser Handler ──────────────────────────────────────────
  const handleProcessCsv = async (file: File) => {
    if (!file.name.toLowerCase().endsWith(".csv")) {
      toast.error("Please upload a valid .csv file format");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("CSV file size exceeds 5MB limit");
      return;
    }

    setIsUploading(true);
    setUploadResult(null);

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const text = e.target?.result as string;
        const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);

        if (lines.length < 2) {
          toast.error("CSV file is empty or missing headers");
          setIsUploading(false);
          return;
        }

        const headerLine = lines[0].toLowerCase();
        const headers = headerLine.split(",").map((h) => h.trim());

        const pinIdx = headers.indexOf("pincode");
        const stateIdx = headers.indexOf("state");
        const cityIdx = headers.indexOf("city");
        const zoneIdx = headers.indexOf("zone");
        const codIdx = headers.indexOf("is_cod_enabled");
        const servIdx = headers.indexOf("is_serviceable");

        if (pinIdx === -1) {
          toast.error("Missing required column 'pincode' in CSV");
          setIsUploading(false);
          return;
        }

        const records = [];
        const maxRows = Math.min(lines.length, 25001);
        for (let i = 1; i < maxRows; i++) {
          const cols = lines[i].split(",").map((c) => c.trim().replace(/^["']|["']$/g, ""));
          const pincodeVal = cols[pinIdx]?.replace(/\D/g, "").slice(0, 6);
          const cleanText = (v?: string) => (v ? v.replace(/^[=+@\t\r]+/, "").slice(0, 80) : undefined);
          if (pincodeVal && pincodeVal.length === 6) {
            records.push({
              pincode: pincodeVal,
              state: stateIdx !== -1 ? cleanText(cols[stateIdx]) : undefined,
              city: cityIdx !== -1 ? cleanText(cols[cityIdx]) : undefined,
              zone: zoneIdx !== -1 ? ((cleanText(cols[zoneIdx]) || "tier2").toLowerCase() as PincodeZone) : "tier2",
              is_cod_enabled:
                codIdx !== -1
                  ? cols[codIdx]?.toLowerCase() === "true" || cols[codIdx] === "1"
                  : true,
              is_serviceable:
                servIdx !== -1
                  ? cols[servIdx]?.toLowerCase() !== "false" && cols[servIdx] !== "0"
                  : true,
            });
          }
        }

        if (records.length === 0) {
          toast.error("No valid 6-digit PIN codes parsed from CSV");
          setIsUploading(false);
          return;
        }

        const res = await bulkUploadMutation.mutateAsync(records);
        setUploadResult(res);
        toast.success(`Successfully uploaded & synced ${res.inserted} PIN codes`);
      } catch (err: any) {
        toast.error(err.message || "Failed to parse CSV upload");
      } finally {
        setIsUploading(false);
      }
    };
    reader.readAsText(file);
  };

  // Download Sample CSV
  const handleDownloadSampleCsv = () => {
    const csvContent =
      "pincode,state,city,zone,is_cod_enabled,is_serviceable\n" +
      "110001,Delhi,New Delhi,metro,true,true\n" +
      "560001,Karnataka,Bengaluru,metro,true,true\n" +
      "841201,Bihar,Siwan,rural,false,true\n" +
      "273001,Uttar Pradesh,Gorakhpur,tier3,true,true\n" +
      "799001,Tripura,Agartala,rural,false,true";

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", "cervicalpro_pincode_template.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Sample CSV template downloaded");
  };

  // Auto-Flag High RTO
  const handleAutoFlag = async () => {
    if (!window.confirm("Auto-flag all pincodes with >25% historical RTO as High Risk?")) return;
    try {
      const res = await autoFlagMutation.mutateAsync({ thresholdRto: 25 });
      toast.success(`Auto-flagged ${res.flaggedCount} high-risk pincodes successfully.`);
    } catch {
      toast.error("Failed to run auto-flag rule");
    }
  };

  // Bulk Actions
  const handleBulkToggleCod = async (enable: boolean) => {
    if (selectedIds.length === 0) return;
    try {
      await bulkToggleCodMutation.mutateAsync({ ids: selectedIds, isCodEnabled: enable });
      toast.success(
        `${enable ? "Enabled" : "Disabled"} COD for ${selectedIds.length} selected pincodes`
      );
      setSelectedIds([]);
    } catch {
      toast.error("Failed to perform bulk COD update");
    }
  };

  // Save Modal
  const handleSaveModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPincode?.pincode || editingPincode.pincode.length !== 6) {
      toast.error("Valid 6-digit PIN code is required");
      return;
    }

    try {
      await savePincodeMutation.mutateAsync(editingPincode as any);
      toast.success("Pincode record saved successfully");
      setIsModalOpen(false);
      setEditingPincode(null);
    } catch (err: any) {
      toast.error(err.message || "Failed to save pincode");
    }
  };

  // Delete Action
  const handleDeletePincode = async (id: string) => {
    try {
      await deletePincodeMutation.mutateAsync(id);
      toast.success("Pincode removed from override database");
      setDeleteConfirmationId(null);
    } catch {
      toast.error("Failed to delete pincode");
    }
  };

  // ─── Table Columns Definition ─────────────────────────────────────
  const columns: ColumnDef<PincodeRtoData>[] = [
    {
      key: "pincode",
      label: "Pincode",
      render: (item) => (
        <div className="flex items-center gap-2">
          <span className="font-mono font-extrabold text-sm text-slate-900">
            {item.pincode}
          </span>
        </div>
      ),
    },
    {
      key: "location",
      label: "City / State",
      render: (item) => (
        <div className="flex flex-col">
          <span className="font-bold text-slate-900 text-xs">{item.city || "—"}</span>
          <span className="text-[11px] text-slate-500 font-medium">{item.state || "—"}</span>
        </div>
      ),
    },
    {
      key: "zone",
      label: "Zone",
      render: (item) => (
        <span className="rounded-md bg-slate-100 border border-slate-200/80 px-2 py-0.5 text-[11px] font-bold text-slate-700 uppercase tracking-wider">
          {item.zone}
        </span>
      ),
    },
    {
      key: "is_cod_enabled",
      label: "COD Enabled",
      render: (item) => (
        <button
          onClick={() =>
            toggleCodMutation.mutate({ id: item.id, isCodEnabled: !item.is_cod_enabled })
          }
          className={cn(
            "relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden",
            item.is_cod_enabled ? "bg-emerald-600" : "bg-slate-300"
          )}
          title={`Click to ${item.is_cod_enabled ? "Disable" : "Enable"} COD`}
        >
          <span
            className={cn(
              "pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out",
              item.is_cod_enabled ? "translate-x-4" : "translate-x-0"
            )}
          />
        </button>
      ),
    },
    {
      key: "is_serviceable",
      label: "Serviceable",
      render: (item) => (
        <span
          className={cn(
            "inline-flex items-center gap-1 text-xs font-bold",
            item.is_serviceable ? "text-emerald-700" : "text-rose-700"
          )}
        >
          {item.is_serviceable ? <Check className="h-3.5 w-3.5 stroke-[2.5]" /> : <X className="h-3.5 w-3.5 stroke-[2.5]" />}
          {item.is_serviceable ? "Yes" : "No"}
        </span>
      ),
    },
    {
      key: "rto_percentage",
      label: "RTO Rate",
      render: (item) => (
        <span
          className={cn(
            "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold font-mono border",
            item.rto_percentage >= 35
              ? "bg-rose-50 text-rose-800 border-rose-200"
              : item.rto_percentage >= 15
              ? "bg-amber-50 text-amber-800 border-amber-200"
              : "bg-emerald-50 text-emerald-800 border-emerald-200"
          )}
        >
          {item.rto_percentage}%
        </span>
      ),
    },
    {
      key: "total_deliveries",
      label: "Deliveries",
      render: (item) => (
        <span className="font-mono text-xs font-bold text-slate-800">
          {item.total_deliveries}
        </span>
      ),
    },
    {
      key: "risk_level",
      label: "Risk Level",
      render: (item) => {
        const map = {
          low: { label: "Low", bg: "bg-emerald-50 text-emerald-800 border-emerald-300" },
          medium: { label: "Medium", bg: "bg-amber-50 text-amber-800 border-amber-300" },
          high: { label: "High", bg: "bg-orange-50 text-orange-800 border-orange-300" },
          blocked: { label: "Blocked", bg: "bg-rose-50 text-rose-800 border-rose-300" },
        };
        const r = map[item.risk_level || "low"];
        return (
          <span className={cn("rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider", r.bg)}>
            {r.label}
          </span>
        );
      },
    },
    {
      key: "actions",
      label: "Actions",
      align: "right",
      render: (item) => (
        <div className="flex items-center justify-end gap-1.5">
          <button
            onClick={() => {
              setEditingPincode(item);
              setIsModalOpen(true);
            }}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
            title="Edit Pincode Rule"
          >
            <Edit2 className="h-4 w-4" />
          </button>
          <button
            onClick={() => setDeleteConfirmationId(item.id)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-colors cursor-pointer"
            title="Delete Record"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6 pb-12">
      {/* Sub-Navigation */}
      <RtoSubNav
        activeTab="pincodes"
        title="Pincode Intelligence & COD Rules"
        description="Geographic delivery controls, bulk CSV synchronization & automatic high-risk area flagging"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleAutoFlag}
              disabled={autoFlagMutation.isPending}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-800 hover:bg-amber-100 transition-colors cursor-pointer shadow-2xs"
            >
              <Flag className="h-3.5 w-3.5 text-amber-700" />
              <span>Auto-Flag &gt;25% RTO</span>
            </button>
            <button
              onClick={() => {
                setEditingPincode({
                  pincode: "",
                  state: "Maharashtra",
                  city: "",
                  zone: "tier2",
                  is_cod_enabled: true,
                  is_serviceable: true,
                  risk_level: "low",
                  rto_percentage: 0,
                  total_deliveries: 0,
                });
                setIsModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition-colors cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Add Pincode</span>
            </button>
          </div>
        }
      />

      {/* ─── 1. CSV UPLOAD DROPZONE ─────────────────────────────────── */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          if (e.dataTransfer.files?.[0]) {
            handleProcessCsv(e.dataTransfer.files[0]);
          }
        }}
        className={cn(
          "relative overflow-hidden rounded-2xl border-2 border-dashed p-6 sm:p-8 transition-all text-center",
          isDragging
            ? "border-emerald-500 bg-emerald-50/50 scale-[1.005]"
            : "border-slate-300 bg-white hover:border-slate-400 shadow-xs"
        )}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv"
          className="hidden"
          onChange={(e) => {
            if (e.target.files?.[0]) {
              handleProcessCsv(e.target.files[0]);
            }
          }}
        />

        <div className="mx-auto flex max-w-xl flex-col items-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-200 mb-3">
            <Upload className="h-6 w-6" />
          </div>
          <h3 className="text-base font-bold text-slate-900 font-heading">
            Bulk Upload Pincode RTO Rules via CSV
          </h3>
          <p className="mt-1 text-xs text-slate-600 leading-relaxed font-medium">
            Drag &amp; drop your CSV file here, or browse files from your computer. Expected columns:{" "}
            <code className="rounded bg-slate-100 border border-slate-200 px-1 py-0.5 text-[11px] font-mono text-emerald-700 font-bold">
              pincode, state, city, zone, is_cod_enabled, is_serviceable
            </code>
          </p>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploading}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 hover:bg-slate-800 px-4 py-2 text-xs font-bold text-white shadow-xs transition-all cursor-pointer"
            >
              {isUploading ? (
                <>
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                  <span>Processing CSV...</span>
                </>
              ) : (
                <>
                  <FileSpreadsheet className="h-4 w-4" />
                  <span>Browse .CSV File</span>
                </>
              )}
            </button>

            <button
              onClick={handleDownloadSampleCsv}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors cursor-pointer shadow-2xs"
            >
              <Download className="h-3.5 w-3.5 text-slate-500" />
              <span>Download Template</span>
            </button>
          </div>

          {/* Upload Progress / Results summary banner */}
          {uploadResult && (
            <div className="mt-4 w-full rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs flex items-center justify-between">
              <div className="flex items-center gap-2 text-emerald-800 font-medium">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>
                  Upload complete: <strong>{uploadResult.inserted}</strong> rows inserted/updated,{" "}
                  <strong>{uploadResult.errors}</strong> errors.
                </span>
              </div>
              <button
                onClick={() => setUploadResult(null)}
                className="text-emerald-700 hover:text-emerald-900 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ─── 2. SEARCH & FILTER CONTROLS ───────────────────────────── */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs space-y-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {/* Search Box */}
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search pincode or city..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 font-medium"
            />
          </div>

          {/* State Filter */}
          <select
            value={stateFilter}
            onChange={(e) => {
              setStateFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 font-medium focus:outline-hidden focus:ring-2 focus:ring-emerald-500 cursor-pointer"
          >
            <option value="all">All Indian States</option>
            <option value="Maharashtra">Maharashtra</option>
            <option value="Karnataka">Karnataka</option>
            <option value="Delhi">Delhi NCR</option>
            <option value="Uttar Pradesh">Uttar Pradesh</option>
            <option value="Bihar">Bihar</option>
            <option value="Tamil Nadu">Tamil Nadu</option>
            <option value="West Bengal">West Bengal</option>
            <option value="Rajasthan">Rajasthan</option>
            <option value="Assam">Assam</option>
            <option value="Tripura">Tripura</option>
            <option value="Telangana">Telangana</option>
          </select>

          {/* Zone Filter */}
          <select
            value={zoneFilter}
            onChange={(e) => {
              setZoneFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 font-medium focus:outline-hidden focus:ring-2 focus:ring-emerald-500 cursor-pointer"
          >
            <option value="all">All Zones</option>
            <option value="metro">Metro</option>
            <option value="tier2">Tier 2</option>
            <option value="tier3">Tier 3</option>
            <option value="rural">Rural</option>
          </select>

          {/* COD Status */}
          <select
            value={codStatus}
            onChange={(e) => {
              setCodStatus(e.target.value as any);
              setCurrentPage(1);
            }}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 font-medium focus:outline-hidden focus:ring-2 focus:ring-emerald-500 cursor-pointer"
          >
            <option value="all">All COD Statuses</option>
            <option value="enabled">COD Enabled Only</option>
            <option value="disabled">COD Disabled Only</option>
          </select>

          {/* Risk Level */}
          <select
            value={riskLevel}
            onChange={(e) => {
              setRiskLevel(e.target.value as any);
              setCurrentPage(1);
            }}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 font-medium focus:outline-hidden focus:ring-2 focus:ring-emerald-500 cursor-pointer"
          >
            <option value="all">All Risk Levels</option>
            <option value="low">Low Risk</option>
            <option value="medium">Medium Risk</option>
            <option value="high">High Risk</option>
            <option value="blocked">Blocked</option>
          </select>
        </div>

        {/* Bulk Action Bar if rows selected */}
        {selectedIds.length > 0 && (
          <div className="flex flex-wrap items-center justify-between rounded-xl bg-slate-950 text-white p-3 text-xs">
            <span className="font-semibold">{selectedIds.length} PIN codes selected</span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => handleBulkToggleCod(false)}
                className="rounded-lg bg-rose-600 hover:bg-rose-700 px-3 py-1.5 font-bold text-white transition-colors cursor-pointer"
              >
                Block COD for Selected
              </button>
              <button
                onClick={() => handleBulkToggleCod(true)}
                className="rounded-lg bg-emerald-600 hover:bg-emerald-700 px-3 py-1.5 font-bold text-white transition-colors cursor-pointer"
              >
                Enable COD for Selected
              </button>
              <button
                onClick={() => setSelectedIds([])}
                className="rounded-lg bg-slate-800 hover:bg-slate-700 px-2.5 py-1.5 text-slate-300 transition-colors cursor-pointer"
              >
                Clear
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ─── 3. DATA TABLE ──────────────────────────────────────────── */}
      <DataTable
        columns={columns}
        data={pincodes}
        isLoading={isLoading}
        selectable
        selectedIds={selectedIds}
        onSelectRow={(id) => {
          setSelectedIds((prev) =>
            prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
          );
        }}
        onSelectAll={() => {
          if (selectedIds.length === pincodes.length) {
            setSelectedIds([]);
          } else {
            setSelectedIds(pincodes.map((p) => p.id));
          }
        }}
        pagination={{
          currentPage,
          totalPages,
          totalItems: totalCount,
          pageSize: 15,
          onPageChange: setCurrentPage,
        }}
        emptyMessage="No pincodes found"
        emptyDescription="Try modifying your search or filter parameters to find matching records."
      />

      {/* ─── 4. ADD / EDIT PINCODE MODAL ────────────────────────────── */}
      {isModalOpen && editingPincode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 p-5">
              <div className="flex items-center gap-2">
                <MapPin className="h-5 w-5 text-emerald-600" />
                <h3 className="text-base font-bold text-slate-900 font-heading">
                  {editingPincode.id ? "Edit Pincode Rule" : "Add New Pincode"}
                </h3>
              </div>
              <button
                onClick={() => {
                  setIsModalOpen(false);
                  setEditingPincode(null);
                }}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveModal} className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Pincode (6-Digit) *
                  </label>
                  <input
                    type="text"
                    maxLength={6}
                    required
                    value={editingPincode.pincode || ""}
                    onChange={(e) =>
                      setEditingPincode({
                        ...editingPincode,
                        pincode: e.target.value.replace(/\D/g, "").slice(0, 6),
                      })
                    }
                    placeholder="e.g. 110001"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-mono font-bold text-slate-900 focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Zone
                  </label>
                  <select
                    value={editingPincode.zone || "tier2"}
                    onChange={(e) =>
                      setEditingPincode({ ...editingPincode, zone: e.target.value as any })
                    }
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:ring-2 focus:ring-emerald-500 focus:outline-hidden cursor-pointer"
                  >
                    <option value="metro">Metro</option>
                    <option value="tier2">Tier 2</option>
                    <option value="tier3">Tier 3</option>
                    <option value="rural">Rural</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    City
                  </label>
                  <input
                    type="text"
                    value={editingPincode.city || ""}
                    onChange={(e) =>
                      setEditingPincode({ ...editingPincode, city: e.target.value })
                    }
                    placeholder="e.g. Bengaluru"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    State
                  </label>
                  <input
                    type="text"
                    value={editingPincode.state || ""}
                    onChange={(e) =>
                      setEditingPincode({ ...editingPincode, state: e.target.value })
                    }
                    placeholder="e.g. Karnataka"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Risk Classification
                  </label>
                  <select
                    value={editingPincode.risk_level || "low"}
                    onChange={(e) =>
                      setEditingPincode({ ...editingPincode, risk_level: e.target.value as any })
                    }
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:ring-2 focus:ring-emerald-500 focus:outline-hidden cursor-pointer"
                  >
                    <option value="low">Low Risk (Standard)</option>
                    <option value="medium">Medium Risk (OTP Verification)</option>
                    <option value="high">High Risk (Prepaid Nudge)</option>
                    <option value="blocked">Blocked (No COD)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Historical RTO %
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="100"
                    value={editingPincode.rto_percentage ?? 0}
                    onChange={(e) =>
                      setEditingPincode({
                        ...editingPincode,
                        rto_percentage: parseFloat(e.target.value) || 0,
                      })
                    }
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-mono font-bold text-slate-900 focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="flex items-center gap-6 pt-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingPincode.is_cod_enabled ?? true}
                    onChange={(e) =>
                      setEditingPincode({
                        ...editingPincode,
                        is_cod_enabled: e.target.checked,
                      })
                    }
                    className="h-4 w-4 rounded text-emerald-600 focus:ring-emerald-500"
                  />
                  <span className="text-xs font-semibold text-slate-800">
                    COD Enabled
                  </span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingPincode.is_serviceable ?? true}
                    onChange={(e) =>
                      setEditingPincode({
                        ...editingPincode,
                        is_serviceable: e.target.checked,
                      })
                    }
                    className="h-4 w-4 rounded text-emerald-600 focus:ring-emerald-500"
                  />
                  <span className="text-xs font-semibold text-slate-800">
                    Serviceable Pincode
                  </span>
                </label>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Internal Notes / Reason
                </label>
                <textarea
                  rows={2}
                  value={editingPincode.notes || ""}
                  onChange={(e) =>
                    setEditingPincode({ ...editingPincode, notes: e.target.value })
                  }
                  placeholder="e.g. Remote delivery region, high customer rejection rate"
                  className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-xs text-slate-900 focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                />
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setIsModalOpen(false);
                    setEditingPincode(null);
                  }}
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savePincodeMutation.isPending}
                  className="rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-2 text-xs font-bold text-white shadow-xs transition-colors cursor-pointer"
                >
                  {savePincodeMutation.isPending ? "Saving..." : "Save Pincode"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirmationId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white border border-slate-200 p-5 shadow-2xl text-center space-y-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-100 text-rose-600 border border-rose-200">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 font-heading">
                Delete Pincode Override?
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                This will remove custom risk rules for this PIN code and revert to platform defaults.
              </p>
            </div>
            <div className="flex items-center justify-center gap-2 pt-2">
              <button
                onClick={() => setDeleteConfirmationId(null)}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDeletePincode(deleteConfirmationId)}
                className="rounded-xl bg-rose-600 hover:bg-rose-700 px-4 py-2 text-xs font-bold text-white shadow-xs transition-colors cursor-pointer"
              >
                Delete Rule
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
