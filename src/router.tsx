import React, { Suspense, lazy } from "react";
import { createBrowserRouter, Navigate } from "react-router-dom";
import { StorefrontLayout } from "@/components/layout/StorefrontLayout";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { ProtectedRoute } from "@/guards/ProtectedRoute";
import { AdminProtectedRoute } from "@/guards/AdminProtectedRoute";

// Loading component for Suspense fallback
const PageLoader = () => (
  <div className="flex min-h-[50vh] items-center justify-center animate-fade-in">
    <div className="flex flex-col items-center gap-3">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-[var(--color-primary)]/20 border-t-[var(--color-primary)]" />
      <span className="text-xs font-medium text-[var(--color-text-muted)]">Loading page...</span>
    </div>
  </div>
);

// Helper wrapper to enforce Suspense on lazy routes
function withSuspense(Component: React.LazyExoticComponent<React.ComponentType<any>>) {
  return (
    <Suspense fallback={<PageLoader />}>
      <Component />
    </Suspense>
  );
}

// ─── Storefront Pages ───────────────────────────────────────
const HomePage = lazy(() => import("@/pages/storefront/HomePage"));
const AllProductsPage = lazy(() => import("@/pages/storefront/AllProductsPage"));
const ProductDetailPage = lazy(() => import("@/pages/storefront/ProductDetailPage"));
const CategoryPage = lazy(() => import("@/pages/storefront/CategoryPage"));
const SearchResultsPage = lazy(() => import("@/pages/storefront/SearchResultsPage"));
const CartPage = lazy(() => import("@/pages/storefront/CartPage"));
const CheckoutPage = lazy(() => import("@/pages/storefront/CheckoutPage"));
const OrderConfirmationPage = lazy(() => import("@/pages/storefront/OrderConfirmationPage"));
const TrackOrderPage = lazy(() => import("@/pages/storefront/TrackOrderPage"));
const ContactPage = lazy(() => import("@/pages/storefront/ContactPage"));
const AboutPage = lazy(() => import("@/pages/storefront/AboutPage"));
const ShippingPolicyPage = lazy(() => import("@/pages/storefront/ShippingPolicyPage"));
const RefundPolicyPage = lazy(() => import("@/pages/storefront/RefundPolicyPage"));
const PrivacyPolicyPage = lazy(() => import("@/pages/storefront/PrivacyPolicyPage"));
const TermsPage = lazy(() => import("@/pages/storefront/TermsPage"));
const CustomPage = lazy(() => import("@/pages/storefront/CustomPage"));
const NotFoundPage = lazy(() => import("@/pages/storefront/NotFoundPage"));

// ─── Account Pages ──────────────────────────────────────────
const AccountDashboard = lazy(() => import("@/pages/account/AccountDashboard"));
const OrderHistory = lazy(() => import("@/pages/account/OrderHistory"));
const OrderDetail = lazy(() => import("@/pages/account/OrderDetail"));
const AddressBook = lazy(() => import("@/pages/account/AddressBook"));
const ProfileSettings = lazy(() => import("@/pages/account/ProfileSettings"));

// ─── Auth Pages ─────────────────────────────────────────────
const AuthPage = lazy(() => import("@/pages/auth/AuthPage"));
const AuthCallbackPage = lazy(() => import("@/pages/auth/AuthCallbackPage"));
const ForgotPasswordPage = lazy(() => import("@/pages/auth/ForgotPasswordPage"));
const ResetPasswordPage = lazy(() => import("@/pages/auth/ResetPasswordPage"));

// ─── Admin Pages ────────────────────────────────────────────
const AdminDashboard = lazy(() => import("@/pages/admin/AdminDashboard"));
const AdminProducts = lazy(() => import("@/pages/admin/AdminProducts"));
const AdminProductForm = lazy(() => import("@/pages/admin/AdminProductForm"));
const ProductPreviewPage = lazy(() => import("@/pages/admin/ProductPreviewPage"));
const ProductPreviewFramePage = lazy(() => import("@/pages/admin/ProductPreviewFramePage"));
const AdminCategories = lazy(() => import("@/pages/admin/AdminCategories"));
const AdminOrders = lazy(() => import("@/pages/admin/AdminOrders"));
const AdminAbandonedCarts = lazy(() => import("@/pages/admin/AdminAbandonedCarts"));
const AdminOrderDetail = lazy(() => import("@/pages/admin/AdminOrderDetail"));
const AdminOrderForm = lazy(() => import("@/pages/admin/AdminOrderForm"));
const AdminCustomers = lazy(() => import("@/pages/admin/AdminCustomers"));
const AdminCustomerDetail = lazy(() => import("@/pages/admin/AdminCustomerDetail"));
const AdminReviews = lazy(() => import("@/pages/admin/AdminReviews"));
const AdminCoupons = lazy(() => import("@/pages/admin/AdminCoupons"));
const AdminPages = lazy(() => import("@/pages/admin/AdminPages"));
const AdminPageForm = lazy(() => import("@/pages/admin/AdminPageForm"));
const AdminMedia = lazy(() => import("@/pages/admin/AdminMedia"));
const AdminPrintTemplates = lazy(() => import("@/pages/admin/AdminPrintTemplates"));
const AdminPrintTemplateEditor = lazy(() => import("@/pages/admin/AdminPrintTemplateEditor"));
const AdminEmailTemplates = lazy(() => import("@/pages/admin/AdminEmailTemplates"));
const AdminWhatsAppMarketing = lazy(() => import("@/pages/admin/AdminWhatsAppMarketing"));
const AdminSettings = lazy(() => import("@/pages/admin/AdminSettings"));

// ─── Admin RTO Control Pages ─────────────────────────────────
const AdminRtoDashboard = lazy(() => import("@/pages/admin/AdminRtoDashboard"));
const AdminPincodeManager = lazy(() => import("@/pages/admin/AdminPincodeManager"));
const AdminVerificationQueue = lazy(() => import("@/pages/admin/AdminVerificationQueue"));
const AdminRtoAnalytics = lazy(() => import("@/pages/admin/AdminRtoAnalytics"));
const AdminRtoSettings = lazy(() => import("@/pages/admin/AdminRtoSettings"));

// ─── Admin GST & Records Pages (GST-PRD.md Section 3) ─────────
const AdminGstRegister = lazy(() => import("@/pages/admin/AdminGstRegister"));
const AdminGstReports = lazy(() => import("@/pages/admin/AdminGstReports"));
const AdminGstCreditNotes = lazy(() => import("@/pages/admin/AdminGstCreditNotes"));
const AdminGstExceptions = lazy(() => import("@/pages/admin/AdminGstExceptions"));
const AdminGstSettings = lazy(() => import("@/pages/admin/AdminGstSettings"));
const AdminGstInvoiceDetail = lazy(() => import("@/pages/admin/AdminGstInvoiceDetail"));

import { Outlet, useRouteError } from "react-router-dom";
import { IntegrationProvider } from "@/providers/IntegrationProvider";
import { CustomScriptInjector } from "@/components/common/CustomScriptInjector";
import { PwaManager } from "@/components/pwa/PwaManager";

function RouteErrorFallback() {
  const error = useRouteError() as any;
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center p-6 text-center">
      <div className="max-w-md space-y-4 rounded-[var(--radius-card)] border border-slate-200 bg-white p-8 shadow-[var(--shadow-card)]">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 font-bold text-xl">
          !
        </div>
        <h1 className="text-xl font-bold text-[var(--color-text-primary)] font-heading">
          Something went wrong
        </h1>
        <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
          {error?.statusText || error?.message || "An unexpected error occurred while loading this page."}
        </p>
        <div className="pt-2 flex justify-center gap-3">
          <button
            onClick={() => window.location.reload()}
            className="inline-flex items-center justify-center rounded-[var(--radius-button)] border border-slate-200 bg-[var(--color-bg-secondary)] px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition cursor-pointer"
          >
            Try Again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-[var(--radius-button)] bg-[var(--color-primary)] px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-[var(--color-primary-hover)] transition"
          >
            Return to Home
          </a>
        </div>
      </div>
    </div>
  );
}

export const router = createBrowserRouter([
  {
    element: (
      <IntegrationProvider>
        <CustomScriptInjector />
        <PwaManager />
        <Outlet />
      </IntegrationProvider>
    ),
    errorElement: <RouteErrorFallback />,
    children: [
      // ─── 1. STOREFRONT LAYOUT ──────────────────────────────────
      {
        path: "/",
        element: <StorefrontLayout />,
    children: [
      { index: true, element: withSuspense(HomePage) },
      { path: "products", element: withSuspense(AllProductsPage) },
      { path: "products/:slug", element: withSuspense(ProductDetailPage) },
      { path: "category/:slug", element: withSuspense(CategoryPage) },
      { path: "search", element: withSuspense(SearchResultsPage) },
      { path: "cart", element: withSuspense(CartPage) },
      { path: "checkout", element: withSuspense(CheckoutPage) },
      { path: "order-confirmation", element: withSuspense(OrderConfirmationPage) },
      { path: "track", element: withSuspense(TrackOrderPage) },
      { path: "contact", element: withSuspense(ContactPage) },
      { path: "about", element: withSuspense(AboutPage) },
      { path: "shipping-policy", element: withSuspense(ShippingPolicyPage) },
      { path: "refund-policy", element: withSuspense(RefundPolicyPage) },
      { path: "privacy-policy", element: withSuspense(PrivacyPolicyPage) },
      { path: "terms", element: withSuspense(TermsPage) },
      { path: "faq", element: withSuspense(CustomPage) },
      { path: "pages/:slug", element: withSuspense(CustomPage) },

      // Customer Account Routes (Protected)
      {
        path: "account",
        element: <ProtectedRoute />,
        children: [
          { index: true, element: withSuspense(AccountDashboard) },
          { path: "orders", element: withSuspense(OrderHistory) },
          { path: "orders/:id", element: withSuspense(OrderDetail) },
          { path: "addresses", element: withSuspense(AddressBook) },
          { path: "profile", element: withSuspense(ProfileSettings) },
        ],
      },

      // Auth Routes within Storefront Frame
      { path: "login", element: withSuspense(AuthPage) },
      { path: "register", element: withSuspense(AuthPage) },
      { path: "auth/login", element: <Navigate to="/login" replace /> },
      { path: "auth/register", element: <Navigate to="/register" replace /> },
      { path: "verify-otp", element: withSuspense(AuthPage) },
      { path: "complete-profile", element: withSuspense(AuthPage) },
      { path: "link-phone", element: withSuspense(AuthPage) },
      { path: "auth/callback", element: withSuspense(AuthCallbackPage) },
      { path: "forgot-password", element: withSuspense(ForgotPasswordPage) },
      { path: "reset-password", element: withSuspense(ResetPasswordPage) },
    ],
  },

  // ─── 2. ADMIN DASHBOARD LAYOUT (Role Protected) ────────────
  {
    path: "/admin",
    element: <AdminProtectedRoute allowedRoles={["admin", "manager"]} />,
    children: [
      {
        element: <AdminLayout />,
        children: [
          { index: true, element: withSuspense(AdminDashboard) },
          { path: "dashboard", element: withSuspense(AdminDashboard) },
          { path: "products", element: withSuspense(AdminProducts) },
          { path: "products/new", element: withSuspense(AdminProductForm) },
          { path: "products/:id/edit", element: withSuspense(AdminProductForm) },
          { path: "categories", element: withSuspense(AdminCategories) },
          { path: "orders", element: withSuspense(AdminOrders) },
          { path: "abandoned-carts", element: withSuspense(AdminAbandonedCarts) },
          { path: "orders/new", element: withSuspense(AdminOrderForm) },
          { path: "orders/:id", element: withSuspense(AdminOrderDetail) },
          { path: "orders/:id/edit", element: withSuspense(AdminOrderForm) },
          { path: "customers", element: withSuspense(AdminCustomers) },
          { path: "customers/:id", element: withSuspense(AdminCustomerDetail) },
          { path: "reviews", element: withSuspense(AdminReviews) },
          { path: "coupons", element: withSuspense(AdminCoupons) },
          { path: "pages", element: withSuspense(AdminPages) },
          { path: "pages/new", element: withSuspense(AdminPageForm) },
          { path: "pages/:id", element: withSuspense(AdminPageForm) },
          { path: "pages/:id/edit", element: withSuspense(AdminPageForm) },
          { path: "media", element: withSuspense(AdminMedia) },
          { path: "print-templates", element: withSuspense(AdminPrintTemplates) },
          { path: "print-templates/new", element: withSuspense(AdminPrintTemplateEditor) },
          { path: "print-templates/:id/edit", element: withSuspense(AdminPrintTemplateEditor) },
          { path: "email-templates", element: withSuspense(AdminEmailTemplates) },
          { path: "whatsapp", element: withSuspense(AdminWhatsAppMarketing) },
          { path: "settings", element: withSuspense(AdminSettings) },

          // RTO Control System Routes (Prompt 27.5 / PRD Section 18.7)
          { path: "rto", element: withSuspense(AdminRtoDashboard) },
          { path: "rto/pincodes", element: withSuspense(AdminPincodeManager) },
          { path: "rto/queue", element: withSuspense(AdminVerificationQueue) },
          { path: "rto/analytics", element: withSuspense(AdminRtoAnalytics) },
          { path: "rto/settings", element: withSuspense(AdminRtoSettings) },

          // GST & Records Module Routes (GST-PRD.md Section 3)
          { path: "gst", element: <Navigate to="/admin/gst/register" replace /> },
          { path: "gst/register", element: withSuspense(AdminGstRegister) },
          { path: "gst/reports", element: withSuspense(AdminGstReports) },
          { path: "gst/credit-notes", element: withSuspense(AdminGstCreditNotes) },
          { path: "gst/exceptions", element: withSuspense(AdminGstExceptions) },
          { path: "gst/settings", element: withSuspense(AdminGstSettings) },
          { path: "gst/invoices/:id", element: withSuspense(AdminGstInvoiceDetail) },
        ],
      },
    ],
  },

  // ─── 2b. LIVE PRODUCT PREVIEW (Admin Protected, Storefront Frame) ─
  {
    path: "/preview/product/:previewId",
    element: <AdminProtectedRoute allowedRoles={["admin", "manager"]} />,
    children: [
      { index: true, element: withSuspense(ProductPreviewPage) },
    ],
  },
  {
    path: "/preview/product-frame/:previewId",
    element: <AdminProtectedRoute allowedRoles={["admin", "manager"]} />,
    children: [
      { index: true, element: withSuspense(ProductPreviewFramePage) },
    ],
  },


    // ─── 3. CATCH-ALL 404 ──────────────────────────────────────
    {
      path: "*",
      element: <StorefrontLayout />,
      children: [{ path: "*", element: withSuspense(NotFoundPage) }],
    },
  ],
}]);

export default router;
