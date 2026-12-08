import React from "react";
import { EmailTemplatesTab } from "@/pages/admin/settings/EmailTemplatesTab";

export default function AdminEmailTemplates() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold font-heading text-slate-900 tracking-tight">
          Email Templates
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
          Manage your brand logo header, transactional email templates, custom variants, and live test sends.
        </p>
      </div>

      <EmailTemplatesTab />
    </div>
  );
}
