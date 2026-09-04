import React from "react";
import { AlertCircle, RefreshCw, Home, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

export interface ErrorStateProps extends React.HTMLAttributes<HTMLDivElement> {
  title?: string;
  message?: string;
  onRetry?: () => void | Promise<any>;
  isRetrying?: boolean;
  homeLink?: string;
  backButton?: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
}

/**
 * Reusable Query and Page Error State component.
 * Displays friendly, non-technical error notifications with an intuitive Retry action.
 */
export const ErrorState: React.FC<ErrorStateProps> = ({
  title = "Unable to load data",
  message = "We encountered an issue retrieving this information. Please check your internet connection and try again.",
  onRetry,
  isRetrying = false,
  homeLink = "/",
  backButton = false,
  size = "md",
  className,
  ...props
}) => {
  const sizeStyles = {
    sm: "py-6 px-4 max-w-sm",
    md: "py-10 px-6 max-w-md",
    lg: "py-16 px-8 max-w-lg",
  };

  const iconSizes = {
    sm: "h-10 w-10 p-2 rounded-xl mb-3",
    md: "h-14 w-14 p-3 rounded-2xl mb-4",
    lg: "h-18 w-18 p-4 rounded-3xl mb-5",
  };

  return (
    <div
      className={cn(
        "mx-auto flex flex-col items-center justify-center text-center",
        sizeStyles[size],
        className
      )}
      {...props}
    >
      {/* Alert Icon Badge */}
      <div
        className={cn(
          "flex items-center justify-center bg-rose-50 border border-rose-200/80 text-rose-600 shadow-2xs",
          iconSizes[size]
        )}
      >
        <AlertCircle className="w-full h-full stroke-[1.75]" />
      </div>

      {/* Headline */}
      <h3 className="font-heading text-lg sm:text-xl font-bold text-slate-900 leading-snug">
        {title}
      </h3>

      {/* Description */}
      <p className="text-xs sm:text-sm text-slate-500 mt-1.5 mb-6 leading-relaxed max-w-sm">
        {message}
      </p>

      {/* CTAs */}
      <div className="flex flex-wrap items-center justify-center gap-3">
        {onRetry && (
          <Button
            type="button"
            variant="primary"
            size={size === "sm" ? "sm" : "md"}
            onClick={onRetry}
            loading={isRetrying}
            leftIcon={<RefreshCw className="h-4 w-4" />}
            className="shadow-sm shadow-emerald-600/20"
          >
            Try Again
          </Button>
        )}

        {backButton && (
          <Button
            type="button"
            variant="secondary"
            size={size === "sm" ? "sm" : "md"}
            onClick={() => window.history.back()}
            leftIcon={<ArrowLeft className="h-4 w-4 text-slate-500" />}
          >
            Go Back
          </Button>
        )}

        {homeLink && !backButton && (
          <Button
            variant="secondary"
            size={size === "sm" ? "sm" : "md"}
            href={homeLink}
            leftIcon={<Home className="h-4 w-4 text-slate-500" />}
          >
            Go Home
          </Button>
        )}
      </div>
    </div>
  );
};

export default ErrorState;
