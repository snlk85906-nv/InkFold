import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Users,
  Search,
  Eye,
  ShoppingBag,
  CreditCard,
  Calendar,
  X,
  Phone,
  Mail,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { DataTable, type ColumnDef } from "@/components/admin/DataTable";
import {
  useAdminCustomers,
  type AdminCustomerListItem,
} from "@/hooks/useAdminCustomers";
import { formatPrice, cn } from "@/lib/utils";

export default function AdminCustomers() {
  const navigate = useNavigate();

  const [search, setSearch] = useState("");
  const [sortField, setSortField] = useState("created_at");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 25;

  const { data, isLoading, isFetching, isError, refetch } = useAdminCustomers({
    search,
    page: currentPage,
    limit: pageSize,
    sortField,
    sortDirection,
  });


  const customers = data?.customers || [];
  const totalCount = data?.totalCount || 0;
  const totalPages = data?.totalPages || 1;

  const handleSort = (field: string) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("desc");
    }
  };

  const columns: ColumnDef<AdminCustomerListItem>[] = [
    {
      key: "full_name",
      label: "Customer",
      sortable: true,
      render: (cust) => (
        <div className="flex items-center gap-3 max-w-[240px]">
          {cust.avatar_url ? (
            <img
              src={cust.avatar_url}
              alt={cust.full_name}
              referrerPolicy="no-referrer"
              className="h-9 w-9 shrink-0 rounded-xl object-cover ring-1 ring-emerald-500/20"
              onError={(e) => {
                (e.currentTarget as HTMLElement).style.display = "none";
                const fallback = e.currentTarget.parentElement?.querySelector(".cust-avatar-fallback");
                if (fallback) (fallback as HTMLElement).classList.remove("hidden");
              }}
            />
          ) : null}
          <div className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-800 font-extrabold text-xs cust-avatar-fallback", cust.avatar_url && "hidden")}>
            {cust.full_name.charAt(0).toUpperCase()}
          </div>
          <div className="overflow-hidden">
            <Link
              to={`/admin/customers/${cust.id}`}
              className="block truncate font-bold text-slate-900 hover:text-emerald-600 transition-colors"
            >
              {cust.full_name}
            </Link>
            <span
              className={cn(
                "inline-block rounded-md px-1.5 py-0.2 text-[10px] font-bold uppercase",
                cust.role === "admin"
                  ? "bg-purple-100 text-purple-800"
                  : cust.role === "manager"
                  ? "bg-blue-100 text-blue-800"
                  : "bg-slate-100 text-slate-600"
              )}
            >
              {cust.role}
            </span>
          </div>
        </div>
      ),
    },
    {
      key: "email",
      label: "Contact Details",
      render: (cust) => (
        <div className="text-xs space-y-0.5 max-w-[220px]">
          {cust.email ? (
            <div className="flex items-center gap-1.5 text-slate-700 truncate">
              <Mail className="h-3 w-3 text-slate-400 shrink-0" />
              <span className="truncate" title={cust.email}>{cust.email}</span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 text-slate-400">
              <Mail className="h-3 w-3 text-slate-300 shrink-0" />
              <span className="italic">No email provided</span>
            </div>
          )}
          {cust.phone && (
            <div className="flex items-center gap-1.5 text-slate-500 font-mono text-[11px]">
              <Phone className="h-3 w-3 text-slate-400 shrink-0" />
              <span>{cust.phone}</span>
            </div>
          )}
        </div>
      ),
    },
    {
      key: "total_orders",
      label: "Orders",
      sortable: true,
      align: "center",
      render: (cust) => (
        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-700">
          <ShoppingBag className="h-3 w-3 text-slate-500" />
          <span>{cust.total_orders}</span>
        </span>
      ),
    },
    {
      key: "total_spent",
      label: "Lifetime Value (LTV)",
      sortable: true,
      render: (cust) => (
        <div>
          <span className="font-extrabold text-slate-900 text-xs">
            {formatPrice(cust.total_spent)}
          </span>
          <span className="block text-[10px] text-slate-400">Total Spent</span>
        </div>
      ),
    },
    {
      key: "joined_date",
      label: "Joined",
      sortable: true,
      render: (cust) => (
        <div className="text-xs text-slate-600">
          <span>
            {new Date(cust.joined_date).toLocaleDateString("en-IN", {
              day: "numeric",
              month: "short",
              year: "numeric",
            })}
          </span>
          {cust.last_order_date && (
            <span className="block text-[10px] text-emerald-600 font-medium">
              Last active: {new Date(cust.last_order_date).toLocaleDateString("en-IN", { month: "short", day: "numeric" })}
            </span>
          )}
        </div>
      ),
    },
    {
      key: "actions",
      label: "Actions",
      align: "right",
      render: (cust) => (
        <div className="flex items-center justify-end" onClick={(e) => e.stopPropagation()}>
          <Link
            to={`/admin/customers/${cust.id}`}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 shadow-2xs hover:bg-slate-50 hover:text-emerald-600 transition"
          >
            <Eye className="h-3.5 w-3.5" />
            <span>Profile</span>
          </Link>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* ── 1. Page Header ── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold font-heading text-slate-900 tracking-tight">
            Customer Relationship Management
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            View customer purchase history, addresses, lifetime value, and support logs.
          </p>
        </div>
      </div>

      {/* ── 2. Search & Info Bar ── */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs">
        <div className="flex items-center gap-2 text-xs text-slate-600">
          <Users className="h-4 w-4 text-emerald-600" />
          <span>
            Total Registered Customers:{" "}
            <strong className="text-slate-900 font-bold">{totalCount}</strong>
          </span>
        </div>

        <div className="relative flex-1 sm:w-72 sm:flex-none">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Search by customer name, phone, email..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-1.5 pl-9 pr-3 text-xs text-slate-800 placeholder-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-hidden"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* ── 3. Customers DataTable ── */}
      <DataTable
        columns={columns}
        data={customers}
        isLoading={isLoading}
        isError={isError}
        errorMessage="Unable to load customer list. Please check your Supabase connection and try again."
        onRetry={() => refetch()}
        sortKey={sortField}
        sortDirection={sortDirection}

        onSort={handleSort}
        onRowClick={(item) => navigate(`/admin/customers/${item.id}`)}
        pagination={{
          currentPage,
          totalPages,
          totalItems: totalCount,
          pageSize,
          onPageChange: setCurrentPage,
        }}
        emptyMessage="No customers found"
        emptyDescription={
          search
            ? "No customer accounts match your search keyword."
            : "When users register and place orders, they will appear in your CRM."
        }
      />
    </div>
  );
}
