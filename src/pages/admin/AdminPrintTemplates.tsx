import React from "react";
import { PrintTemplatesTab } from "@/pages/admin/settings/PrintTemplatesTab";

export default function AdminPrintTemplates() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold font-heading text-slate-900 tracking-tight">
          Print Templates
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
          Manage custom HTML &amp; CSS templates for shipping labels and GST tax invoices.
        </p>
      </div>

      <PrintTemplatesTab />
    </div>
  );
}
