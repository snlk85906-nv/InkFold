import React, { useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import {
  Printer,
  ArrowLeft,
  Copy,
  Check,
  RotateCcw,
  FileText,
  ExternalLink,
  ShieldCheck,
  Building2,
  Calendar,
  AlertCircle,
  Download,
  Receipt,
  FileCheck2,
  CheckCircle2,
  X,
  CreditCard,
  Loader2,
} from "lucide-react";
import { useGstInvoiceDetail } from "@/hooks/useGstInvoices";
import { useGstSettings } from "@/hooks/useGstSettings";
import { useCreateManualCreditNote } from "@/hooks/useGstCreditNotes";
import { numberToIndianWords } from "@/lib/gst/numberToWords";
import type { CreditNoteReason } from "@/types/gst";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export default function AdminGstInvoiceDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [copied, setCopied] = useState(false);

  // Credit Note Modal State
  const [isCnModalOpen, setIsCnModalOpen] = useState(false);
  const [cnReason, setCnReason] = useState<CreditNoteReason>("customer_return");

  const { data: invoice, isLoading, error, refetch } = useGstInvoiceDetail(id);
  const { data: settings } = useGstSettings();
  const createCnMutation = useCreateManualCreditNote();

  const handleCopyInvoiceNumber = () => {
    if (!invoice?.invoice_number) return;
    navigator.clipboard.writeText(invoice.invoice_number);
    setCopied(true);
    toast.success("Invoice number copied to clipboard");
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleIssueCreditNote = async () => {
    if (!invoice) return;
    try {
      await createCnMutation.mutateAsync({
        invoiceId: invoice.id,
        reason: cnReason,
      });
      setIsCnModalOpen(false);
      refetch();
    } catch {}
  };

  if (isLoading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-emerald-600/20 border-t-emerald-600" />
          <span className="text-xs font-medium text-slate-500">Loading statutory tax invoice...</span>
        </div>
      </div>
    );
  }

  if (error || !invoice) {
    return (
      <div className="p-6 max-w-4xl mx-auto space-y-4">
        <Link
          to="/admin/gst/register"
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-slate-800 transition"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Live Register
        </Link>
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center space-y-2">
          <AlertCircle className="h-10 w-10 text-rose-500 mx-auto" />
          <h3 className="text-base font-bold text-slate-900 font-heading">Tax Invoice Not Found</h3>
          <p className="text-xs text-slate-600 max-w-md mx-auto">
            The requested invoice ID does not exist or you do not have permission to view this record.
          </p>
        </div>
      </div>
    );
  }

  const seller = invoice.seller_snapshot || {};
  const buyer = invoice.buyer_snapshot || {};
  const buyerAddress = buyer.shipping_address || buyer.address || buyer.billing_address || {};
  const sellerAddress = seller.address || {};
  const isIntra = invoice.supply_type === "intra";
  const creditNotes = invoice.credit_notes || [];

  return (
    <div className="w-full min-w-0 max-w-full space-y-6 pb-12">
      {/* ── 1. TOP ACTION & STATUS BAR (Hidden on Print) ── */}
      <div className="print:hidden flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200/80 pb-4">
        {/* Left: Back Link & Status Badge */}
        <div className="flex flex-wrap items-center gap-3">
          <Link
            to="/admin/gst/register"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition shadow-2xs"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Register</span>
          </Link>

          {/* Status Badge */}
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider border",
              invoice.status === "issued"
                ? "bg-emerald-50 text-emerald-800 border-emerald-300"
                : invoice.status === "credited"
                ? "bg-amber-50 text-amber-800 border-amber-300"
                : "bg-rose-50 text-rose-800 border-rose-300"
            )}
          >
            <span
              className={cn(
                "h-2 w-2 rounded-full",
                invoice.status === "issued"
                  ? "bg-emerald-500"
                  : invoice.status === "credited"
                  ? "bg-amber-500"
                  : "bg-rose-500"
              )}
            />
            <span>
              {invoice.status === "issued"
                ? "Rule 46 Tax Invoice (Issued)"
                : invoice.status === "credited"
                ? "Credited (CN Issued)"
                : "Cancelled"}
            </span>
          </span>

          {/* Linked Credit Notes Pills */}
          {creditNotes.length > 0 && (
            <div className="flex items-center gap-1.5">
              {creditNotes.map((cnRow) => (
                <Link
                  key={cnRow.id}
                  to={`/admin/gst/credit-notes?search=${encodeURIComponent(cnRow.cn_number)}`}
                  className="inline-flex items-center gap-1 rounded-full bg-amber-100/90 hover:bg-amber-200 border border-amber-300 px-2.5 py-0.5 text-xs font-mono font-bold text-amber-900 transition"
                  title="View linked credit note"
                >
                  <RotateCcw className="h-3 w-3 text-amber-700" />
                  <span>{cnRow.cn_number}</span>
                  <ExternalLink className="h-2.5 w-2.5 text-amber-600" />
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Right: Actions */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Copy Invoice # */}
          <button
            type="button"
            onClick={handleCopyInvoiceNumber}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5 text-slate-400" />}
            <span>{copied ? "Copied" : "Copy Invoice #"}</span>
          </button>

          {/* View Order Link */}
          {invoice.order_id && (
            <Link
              to={`/admin/orders/${invoice.order_id}`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
            >
              <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
              <span>View Order</span>
            </Link>
          )}

          {/* Issue Credit Note (only for non-cancelled) */}
          {invoice.status !== "cancelled" && (
            <button
              type="button"
              onClick={() => setIsCnModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-800 hover:bg-amber-100 transition cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Issue Credit Note</span>
            </button>
          )}

          {/* Print / Download PDF */}
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-slate-800 transition cursor-pointer"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Print / PDF</span>
          </button>
        </div>
      </div>

      {/* ── 2. RULE 46 TAX INVOICE CANVAS (Print & Screen Document) ── */}
      <div className="mx-auto w-full max-w-4xl rounded-2xl border border-slate-200/90 bg-white p-6 sm:p-10 shadow-sm print:max-w-none print:border-none print:shadow-none print:p-0 text-slate-900">
        {/* Document Header */}
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-6 border-b-2 border-slate-900 pb-6">
          {/* Left: Supplier Details */}
          <div className="space-y-1.5 max-w-md">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-900 text-white font-bold text-sm">
                N
              </span>
              <span className="text-xl font-bold font-heading tracking-tight text-slate-900">
                {seller.trade_name || "NETRAVA"}
              </span>
            </div>
            <p className="text-xs font-bold text-slate-800">
              {seller.legal_name || "NETRAVA Healthcare Technologies Pvt. Ltd."}
            </p>
            <p className="text-xs text-slate-600 leading-relaxed">
              {[
                sellerAddress.address_line_1,
                sellerAddress.address_line_2,
                sellerAddress.city,
                sellerAddress.state,
                sellerAddress.pin_code,
              ]
                .filter(Boolean)
                .join(", ") || "Corporate Office, Mumbai, Maharashtra 400001"}
            </p>
            <div className="pt-1 text-xs space-y-0.5 font-medium">
              <p>
                <span className="text-slate-500">GSTIN:</span>{" "}
                <strong className="font-mono font-bold text-slate-900 tracking-wider">
                  {seller.gstin || settings?.gstin || "27AABCN1234F1Z5"}
                </strong>
              </p>
              <p>
                <span className="text-slate-500">State:</span>{" "}
                <span>
                  {seller.state_name || "Maharashtra"} (Code:{" "}
                  {seller.state_code || "27"})
                </span>
              </p>
            </div>
          </div>

          {/* Right: Invoice Identity Block */}
          <div className="sm:text-right space-y-1">
            <h1 className="text-2xl font-bold font-heading tracking-tight text-slate-900 uppercase">
              TAX INVOICE
            </h1>
            <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">
              Issued under Rule 46 of CGST Rules, 2017
            </p>

            <div className="pt-3 space-y-1 text-xs">
              <p>
                <span className="text-slate-500">Invoice No:</span>{" "}
                <strong className="font-mono text-sm font-bold text-slate-900 tracking-wider">
                  {invoice.invoice_number}
                </strong>
              </p>
              <p>
                <span className="text-slate-500">Invoice Date:</span>{" "}
                <strong className="font-medium text-slate-800">
                  {new Date(invoice.invoice_date).toLocaleDateString("en-IN", {
                    day: "2-digit",
                    month: "long",
                    year: "numeric",
                  })}
                </strong>
              </p>
              {invoice.order?.order_number && (
                <p>
                  <span className="text-slate-500">Order ID:</span>{" "}
                  <span className="font-mono text-slate-800">
                    {invoice.order.order_number}
                  </span>
                </p>
              )}
              <p>
                <span className="text-slate-500">Place of Supply:</span>{" "}
                <strong>
                  {invoice.place_of_supply_state} ({invoice.place_of_supply_code})
                </strong>
              </p>
              <p>
                <span className="text-slate-500">Supply Type:</span>{" "}
                <span className="capitalize font-semibold text-slate-800">
                  {isIntra ? "Intra-state (CGST + SGST)" : "Inter-state (IGST)"}
                </span>
              </p>
              <p>
                <span className="text-slate-500">Reverse Charge:</span>{" "}
                <strong>No (N)</strong>
              </p>
            </div>
          </div>
        </div>

        {/* Billed To / Shipped To Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 py-6 border-b border-slate-200 text-xs">
          {/* Bill To */}
          <div className="space-y-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
              Billed To (Recipient)
            </span>
            <p className="font-bold text-sm text-slate-900">
              {buyer.legal_name || buyer.name || buyer.full_name || "Valued Customer"}
            </p>
            <p className="text-slate-600 leading-relaxed">
              {[
                buyerAddress.address_line_1 || buyerAddress.street,
                buyerAddress.city,
                buyerAddress.state,
                buyerAddress.pin_code || buyerAddress.zip,
              ]
                .filter(Boolean)
                .join(", ") || "Customer Address On File"}
            </p>
            {buyer.phone && <p className="text-slate-500">Phone: {buyer.phone}</p>}
            {buyer.email && <p className="text-slate-500">Email: {buyer.email}</p>}

            <div className="pt-1">
              {invoice.is_b2b && buyer.gstin ? (
                <div className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 border border-slate-200 px-2.5 py-1">
                  <span className="text-[10px] uppercase font-bold text-slate-500">Buyer GSTIN:</span>
                  <span className="font-mono font-bold text-slate-900">{buyer.gstin}</span>
                </div>
              ) : (
                <span className="text-slate-400 italic">Composition / Consumer (B2C)</span>
              )}
            </div>
          </div>

          {/* Ship To */}
          <div className="space-y-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
              Shipped To (Delivery Destination)
            </span>
            <p className="font-bold text-sm text-slate-900">
              {buyer.name || buyer.full_name || "Valued Customer"}
            </p>
            <p className="text-slate-600 leading-relaxed">
              {[
                buyerAddress.address_line_1 || buyerAddress.street,
                buyerAddress.city,
                buyerAddress.state,
                buyerAddress.pin_code || buyerAddress.zip,
                "India",
              ]
                .filter(Boolean)
                .join(", ")}
            </p>
            <p className="text-slate-500">
              Destination State:{" "}
              <strong>
                {invoice.place_of_supply_state} ({invoice.place_of_supply_code})
              </strong>
            </p>
          </div>
        </div>

        {/* ── Line Items Table ── */}
        <div className="py-6 border-b border-slate-200 overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b-2 border-slate-900 text-[10px] font-bold uppercase tracking-wider text-slate-700">
                <th className="py-2.5 pr-2 w-8 text-center">#</th>
                <th className="py-2.5 px-3">Description of Goods</th>
                <th className="py-2.5 px-2 text-center">HSN/SAC</th>
                <th className="py-2.5 px-2 text-center">Qty</th>
                <th className="py-2.5 px-2 text-right">Unit Rate (₹)</th>
                <th className="py-2.5 px-2 text-right">Taxable (₹)</th>
                <th className="py-2.5 px-2 text-center">Rate</th>
                {isIntra ? (
                  <>
                    <th className="py-2.5 px-2 text-right">CGST (₹)</th>
                    <th className="py-2.5 px-2 text-right">SGST (₹)</th>
                  </>
                ) : (
                  <th className="py-2.5 px-2 text-right">IGST (₹)</th>
                )}
                <th className="py-2.5 pl-2 text-right">Total (₹)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-800">
              {invoice.items && invoice.items.length > 0 ? (
                invoice.items.map((item, idx) => (
                  <tr key={item.id || idx} className="hover:bg-slate-50/50">
                    <td className="py-3 pr-2 text-center text-slate-400 font-mono">
                      {item.line_no || idx + 1}
                    </td>
                    <td className="py-3 px-3">
                      <p className="font-semibold text-slate-900">{item.title}</p>
                      {item.sku && (
                        <p className="text-[10px] text-slate-400 font-mono">SKU: {item.sku}</p>
                      )}
                    </td>
                    <td className="py-3 px-2 text-center font-mono font-medium text-slate-700">
                      {item.hsn_code || "998319"}
                    </td>
                    <td className="py-3 px-2 text-center font-bold text-slate-800">
                      {Number(item.qty)}
                    </td>
                    <td className="py-3 px-2 text-right font-mono text-slate-700">
                      {Number(item.unit_price).toFixed(2)}
                    </td>
                    <td className="py-3 px-2 text-right font-mono font-semibold text-slate-900">
                      {Number(item.taxable_value).toFixed(2)}
                    </td>
                    <td className="py-3 px-2 text-center font-bold text-slate-700">
                      {item.gst_rate}%
                    </td>
                    {isIntra ? (
                      <>
                        <td className="py-3 px-2 text-right font-mono text-slate-600">
                          {Number(item.cgst_amount || 0).toFixed(2)}
                        </td>
                        <td className="py-3 px-2 text-right font-mono text-slate-600">
                          {Number(item.sgst_amount || 0).toFixed(2)}
                        </td>
                      </>
                    ) : (
                      <td className="py-3 px-2 text-right font-mono text-slate-600">
                        {Number(item.igst_amount || 0).toFixed(2)}
                      </td>
                    )}
                    <td className="py-3 pl-2 text-right font-mono font-bold text-slate-900">
                      {Number(item.line_total).toFixed(2)}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={10} className="py-4 text-center text-slate-400">
                    No line items found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* ── Totals & Words Block ── */}
        <div className="py-6 border-b border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-6">
          {/* Left: Total in Words & Payment Method */}
          <div className="space-y-3 text-xs">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                Total Invoice Amount in Words
              </span>
              <p className="font-semibold text-slate-900 leading-relaxed pt-0.5">
                {numberToIndianWords(invoice.invoice_total)}
              </p>
            </div>

            <div className="pt-2 border-t border-slate-100 space-y-1 text-[11px] text-slate-600">
              <p>
                <span className="text-slate-400">Payment Method:</span>{" "}
                <strong className="uppercase font-mono text-slate-800">
                  {invoice.payment_method || invoice.order?.payment_method || "PREPAID"}
                </strong>
              </p>
              <p>
                <span className="text-slate-400">Payment Status:</span>{" "}
                <strong className="capitalize text-emerald-700 font-semibold">
                  {invoice.order?.payment_status || "Paid"}
                </strong>
              </p>
            </div>
          </div>

          {/* Right: Tax Breakdown Summary Table */}
          <div className="space-y-1.5 text-xs text-slate-700">
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span>Total Taxable Value</span>
              <span className="font-mono font-semibold text-slate-900">
                ₹{Number(invoice.taxable_value || 0).toFixed(2)}
              </span>
            </div>

            {isIntra ? (
              <>
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span>Central GST (CGST)</span>
                  <span className="font-mono text-slate-800">
                    ₹{Number(invoice.cgst_amount || 0).toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span>State GST (SGST)</span>
                  <span className="font-mono text-slate-800">
                    ₹{Number(invoice.sgst_amount || 0).toFixed(2)}
                  </span>
                </div>
              </>
            ) : (
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span>Integrated GST (IGST)</span>
                <span className="font-mono text-slate-800">
                  ₹{Number(invoice.igst_amount || 0).toFixed(2)}
                </span>
              </div>
            )}

            {Number(invoice.cess_amount || 0) > 0 && (
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span>Cess Amount</span>
                <span className="font-mono text-slate-800">
                  ₹{Number(invoice.cess_amount || 0).toFixed(2)}
                </span>
              </div>
            )}

            {Number(invoice.round_off || 0) !== 0 && (
              <div className="flex justify-between py-1 border-b border-slate-100 text-slate-500">
                <span>Round Off</span>
                <span className="font-mono">
                  {Number(invoice.round_off) >= 0 ? "+" : ""}
                  {Number(invoice.round_off).toFixed(2)}
                </span>
              </div>
            )}

            <div className="flex justify-between py-2 border-t-2 border-slate-900 text-sm font-bold text-slate-900">
              <span>Grand Total</span>
              <span className="font-mono text-base text-emerald-800">
                ₹{Number(invoice.invoice_total || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
              </span>
            </div>
          </div>
        </div>

        {/* ── Footer: Terms, Notes & Authorized Signatory ── */}
        <div className="pt-6 grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs text-slate-600">
          {/* Notes & Terms */}
          <div className="space-y-2">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                Terms &amp; Conditions
              </span>
              <p className="text-[11px] text-slate-500 leading-relaxed pt-0.5">
                {settings?.terms ||
                  "1. Goods once sold are subject to store replacement policy. 2. All disputes subject to Mumbai jurisdiction."}
              </p>
            </div>

            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                Customer Care &amp; Inquiries
              </span>
              <p className="text-[11px] text-slate-500 pt-0.5">
                {settings?.footer_notes || "For support, email support@netrava.in"}
              </p>
            </div>
          </div>

          {/* Signature Block */}
          <div className="sm:text-right flex flex-col justify-between items-start sm:items-end space-y-4">
            <span className="text-[11px] font-bold text-slate-800">
              For {seller.trade_name || "NETRAVA Healthcare"}
            </span>

            {settings?.signature_url ? (
              <img
                src={settings.signature_url}
                alt="Authorized Signatory"
                className="h-12 object-contain"
              />
            ) : (
              <div className="h-12 flex items-center justify-center font-script text-slate-400 text-sm italic">
                Digitally Authenticated
              </div>
            )}

            <div className="border-t border-slate-300 pt-1 w-44 sm:text-right">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-700 block">
                Authorized Signatory
              </span>
            </div>
          </div>
        </div>

        {/* Computer Generated Legal Tag */}
        <div className="pt-6 mt-6 border-t border-slate-100 text-center text-[10px] text-slate-400">
          This is a computer-generated tax invoice issued in accordance with Section 31 of the Central Goods and Services Tax Act, 2017 read with Rule 46 of the CGST Rules, 2017.
        </div>
      </div>

      {/* ── 3. ISSUE CREDIT NOTE MODAL ── */}
      {isCnModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                  <RotateCcw className="h-4 w-4" />
                </div>
                <h3 className="text-base font-bold font-heading text-slate-900">
                  Issue Credit Note
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsCnModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="rounded-xl bg-slate-50 p-3 space-y-1 text-xs">
              <p>
                <span className="text-slate-500">Invoice:</span>{" "}
                <strong className="font-mono text-slate-900">{invoice.invoice_number}</strong>
              </p>
              <p>
                <span className="text-slate-500">Taxable Value:</span>{" "}
                <strong className="font-mono text-slate-900">₹{Number(invoice.taxable_value).toFixed(2)}</strong>
              </p>
              <p>
                <span className="text-slate-500">Credit Total:</span>{" "}
                <strong className="font-mono text-emerald-700">₹{Number(invoice.invoice_total).toFixed(2)}</strong>
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-700 block">
                Statutory Reason for Credit Note
              </label>
              <select
                value={cnReason}
                onChange={(e) => setCnReason(e.target.value as CreditNoteReason)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium focus:border-amber-500 focus:outline-hidden cursor-pointer"
              >
                <option value="customer_return">Customer Return / Exchange</option>
                <option value="rto_return">RTO Delivery Return</option>
                <option value="order_cancelled">Order Cancellation</option>
                <option value="price_correction">Price Correction / Discount Adjustment</option>
              </select>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsCnModalOpen(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleIssueCreditNote}
                disabled={createCnMutation.isPending}
                className="rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-white hover:bg-amber-700 shadow-xs transition cursor-pointer disabled:opacity-50 inline-flex items-center gap-1.5"
              >
                {createCnMutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>Confirm &amp; Issue CN</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
