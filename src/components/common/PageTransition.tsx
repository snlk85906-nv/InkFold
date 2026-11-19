import React from "react";
import { useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";

export interface PageTransitionProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * PageTransition wrapper component
 * Provides a buttery-smooth fade-and-glide entry transition whenever the route pathname changes.
 */
export const PageTransition: React.FC<PageTransitionProps> = ({
  children,
  className,
}) => {
  const location = useLocation();

  return (
    <div
      key={location.pathname}
      className={cn("animate-page-enter flex-1 flex flex-col w-full min-w-0 max-w-full", className)}
    >
      {children}
    </div>
  );
};

export default PageTransition;
