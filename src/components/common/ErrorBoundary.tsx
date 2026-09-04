import React, { Component, ErrorInfo, ReactNode } from "react";
import { AlertTriangle, RefreshCw, Home, ChevronDown, ChevronUp, ShieldAlert } from "lucide-react";

export interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode | ((props: { error: Error; resetErrorBoundary: () => void }) => ReactNode);
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
  onReset?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
  showDetails: boolean;
}

/**
 * Global Error Boundary component that catches JavaScript / React rendering
 * errors anywhere in its child component tree, logs the error, and displays
 * a physician-grade, brand-aligned fallback UI.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
      showDetails: false,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return {
      hasError: true,
      error,
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    this.setState({ errorInfo });

    // 1. Log error to browser console
    console.error("[CervicalPro ErrorBoundary] Uncaught React rendering exception:", error, errorInfo);

    // 2. Call optional onError callback (for telemetry / Sentry / Google Analytics)
    if (this.props.onError) {
      try {
        this.props.onError(error, errorInfo);
      } catch (logErr) {
        console.warn("[CervicalPro ErrorBoundary] onError callback error:", logErr);
      }
    }
  }

  resetErrorBoundary = () => {
    if (this.props.onReset) {
      this.props.onReset();
    }
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
      showDetails: false,
    });
  };

  toggleDetails = () => {
    this.setState((prev) => ({ showDetails: !prev.showDetails }));
  };

  render() {
    const { hasError, error, errorInfo, showDetails } = this.state;
    const { children, fallback } = this.props;

    if (hasError && error) {
      // If a custom fallback is provided
      if (typeof fallback === "function") {
        return fallback({ error, resetErrorBoundary: this.resetErrorBoundary });
      }
      if (fallback) {
        return fallback;
      }

      // Default Friendly Error UI
      return (
        <div className="min-h-[70vh] flex items-center justify-center p-4 sm:p-6 md:p-8 bg-gradient-to-b from-slate-50 via-white to-emerald-50/20 font-sans">
          <div className="w-full max-w-xl rounded-3xl border border-slate-200/80 bg-white p-6 sm:p-10 shadow-xl shadow-slate-200/50 text-center animate-fade-in">
            {/* Top Icon Badge */}
            <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-3xl bg-amber-50 border border-amber-200/60 text-amber-600 shadow-xs">
              <ShieldAlert className="h-10 w-10 stroke-[1.75]" />
            </div>

            {/* Error Headlines */}
            <div className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1 text-xs font-bold text-rose-700 mb-3 border border-rose-100">
              <AlertTriangle className="h-3.5 w-3.5" />
              <span>Application Exception Caught</span>
            </div>

            <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Something went wrong
            </h1>

            <p className="mt-2 text-sm sm:text-base text-slate-600 leading-relaxed max-w-md mx-auto">
              We encountered an unexpected error while rendering this page. Your cart and stored data are safe. Please try refreshing the view.
            </p>

            {/* Action Buttons */}
            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4">
              <button
                type="button"
                onClick={this.resetErrorBoundary}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-700 px-6 py-3 text-sm font-bold text-white shadow-md shadow-emerald-600/25 hover:shadow-lg hover:shadow-emerald-600/35 hover:-translate-y-0.5 active:translate-y-0 transition-all cursor-pointer"
              >
                <RefreshCw className="h-4 w-4" />
                <span>Try Again</span>
              </button>

              <a
                href="/"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-bold text-slate-700 shadow-2xs hover:bg-slate-50 hover:border-slate-400 active:scale-98 transition-all"
              >
                <Home className="h-4 w-4 text-slate-500" />
                <span>Go to Homepage</span>
              </a>
            </div>

            {/* Technical Diagnostics (Collapsible for Developers/Admins) */}
            <div className="mt-8 pt-6 border-t border-slate-100 text-left">
              <button
                type="button"
                onClick={this.toggleDetails}
                className="flex items-center justify-between w-full text-xs font-semibold text-slate-500 hover:text-slate-700 transition"
              >
                <span>Technical Details & Diagnostics</span>
                {showDetails ? (
                  <ChevronUp className="h-4 w-4" />
                ) : (
                  <ChevronDown className="h-4 w-4" />
                )}
              </button>

              {showDetails && (
                <div className="mt-3 rounded-xl bg-slate-900 p-4 text-xs font-mono text-slate-200 overflow-x-auto shadow-inner">
                  <div className="text-rose-400 font-bold mb-1">
                    {error.name}: {error.message}
                  </div>
                  {error.stack && (
                    <pre className="text-[11px] text-slate-400 whitespace-pre-wrap leading-relaxed">
                      {error.stack}
                    </pre>
                  )}
                  {errorInfo?.componentStack && (
                    <div className="mt-2 pt-2 border-t border-slate-800 text-[10px] text-slate-500">
                      <p className="font-bold text-slate-400 mb-1">Component Tree:</p>
                      <pre className="whitespace-pre-wrap">{errorInfo.componentStack}</pre>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      );
    }

    return children;
  }
}

export default ErrorBoundary;
