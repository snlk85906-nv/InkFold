import React, { useEffect, useCallback, useState, useRef } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@/lib/utils';
import { X } from 'lucide-react';
import { useSwipeToClose } from '@/hooks/useSwipeToClose';

export interface SheetProps {
  isOpen: boolean;
  onClose: () => void;
  side?: 'left' | 'right' | 'top' | 'bottom';
  title?: React.ReactNode;
  description?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full';
  closeOnOverlayClick?: boolean;
  closeOnEsc?: boolean;
  showCloseButton?: boolean;
  className?: string;
  overlayClassName?: string;
  headerClassName?: string;
  bodyClassName?: string;
}

export const Sheet: React.FC<SheetProps> = ({
  isOpen,
  onClose,
  side = 'right',
  title,
  description,
  children,
  footer,
  size = 'md',
  closeOnOverlayClick = true,
  closeOnEsc = true,
  showCloseButton = true,
  className,
  overlayClassName,
  headerClassName,
  bodyClassName,
}) => {
  const [mounted, setMounted] = useState(false);
  const [isRendered, setIsRendered] = useState(isOpen);
  const [isClosing, setIsClosing] = useState(false);
  const closeTimerRef = useRef<NodeJS.Timeout | null>(null);
  const isBottomSheet = side === 'bottom';
  const { dragStyle, touchHandlers } = useSwipeToClose({
    onClose,
    disabled: !isOpen || !isBottomSheet,
  });

  useEffect(() => {
    setMounted(true);
  }, []);

  // Enter and exit animation lifecycle with GPU keyframe animations
  useEffect(() => {
    if (isOpen) {
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
      setIsClosing(false);
      setIsRendered(true);
    } else if (isRendered) {
      setIsClosing(true);
      closeTimerRef.current = setTimeout(() => {
        setIsRendered(false);
        setIsClosing(false);
      }, 250); // Matches slide-out animation duration
      return () => {
        if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
      };
    }
  }, [isOpen, isRendered]);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (closeOnEsc && e.key === 'Escape' && isOpen) {
        onClose();
      }
    },
    [closeOnEsc, isOpen, onClose]
  );

  // Lock body scroll while sheet is rendered
  useEffect(() => {
    if (isRendered) {
      document.addEventListener('keydown', handleKeyDown);
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.removeEventListener('keydown', handleKeyDown);
        document.body.style.overflow = originalOverflow;
      };
    }
  }, [isRendered, handleKeyDown]);

  if (!mounted || !isRendered) return null;

  // Mobile-first responsive sizing: leaves viewport space so user sees the slide and backdrop
  const horizontalSizeClasses = {
    sm: 'w-[82vw] max-w-[320px] sm:max-w-sm',
    md: 'w-[85vw] max-w-[380px] sm:max-w-md',
    lg: 'w-[88vw] max-w-[440px] sm:max-w-lg',
    xl: 'w-[90vw] max-w-[500px] sm:max-w-xl',
    full: 'w-full',
  };

  const verticalSizeClasses = {
    sm: 'max-h-[30vh]',
    md: 'max-h-[50vh]',
    lg: 'max-h-[70vh]',
    xl: 'max-h-[85vh]',
    full: 'h-full',
  };

  const sizeClass =
    side === 'left' || side === 'right'
      ? horizontalSizeClasses[size]
      : verticalSizeClasses[size];

  // Base position classes for each edge
  const sidePositionClasses = {
    right: 'inset-y-0 right-0 h-full border-l border-slate-200',
    left: 'inset-y-0 left-0 h-full border-r border-slate-200',
    top: 'inset-x-0 top-0 w-full border-b border-slate-200',
    bottom: 'inset-x-0 bottom-0 w-full border-t border-slate-200',
  };

  // Hardware-accelerated CSS keyframe animations
  const animationClasses = {
    left: isClosing ? 'animate-slide-out-left' : 'animate-slide-in-left',
    right: isClosing ? 'animate-slide-out-right' : 'animate-slide-in-right',
    top: isClosing ? 'animate-slide-out-top' : 'animate-slide-in-top',
    bottom: isClosing ? 'animate-slide-out-bottom' : 'animate-slide-in-bottom',
  };

  const sheetContent = (
    <div
      className="fixed inset-0 z-modal overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-labelledby={title ? 'sheet-title' : undefined}
      aria-describedby={description ? 'sheet-description' : undefined}
    >
      {/* Backdrop */}
      <div
        className={cn(
          'fixed inset-0 bg-slate-900/60 backdrop-blur-xs',
          isClosing ? 'animate-backdrop-out' : 'animate-backdrop-in',
          overlayClassName
        )}
        onClick={closeOnOverlayClick ? onClose : undefined}
        aria-hidden="true"
      />

      {/* Slide Drawer Box */}
      <div
        {...(isBottomSheet ? touchHandlers : {})}
        style={isBottomSheet ? dragStyle : undefined}
        className={cn(
          'fixed bg-white shadow-2xl z-10 flex flex-col will-change-transform',
          isBottomSheet && 'rounded-t-3xl touch-pan-y',
          sidePositionClasses[side],
          animationClasses[side],
          sizeClass,
          className
        )}
      >
        {isBottomSheet && (
          <div className="mx-auto mt-2.5 h-1.5 w-12 rounded-full bg-slate-200 sm:hidden shrink-0" aria-hidden="true" />
        )}

        {/* Header */}
        {(title || showCloseButton) && (
          <div className={cn(
            "flex items-center justify-between px-4 py-3 sm:px-5 sm:py-3.5 border-b border-slate-100 shrink-0",
            isBottomSheet && !title && !description && "hidden sm:flex",
            headerClassName
          )}>
            <div className="space-y-0.5 pr-3 flex-1 min-w-0">
              {title && (
                <div id="sheet-title" className="font-heading text-base sm:text-lg font-bold text-slate-900 leading-snug">
                  {title}
                </div>
              )}
              {description && (
                <p id="sheet-description" className="text-xs text-slate-500">
                  {description}
                </p>
              )}
            </div>

            {showCloseButton && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close drawer"
                className={cn(
                  "rounded-xl min-h-[40px] min-w-[40px] items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 active:scale-95 transition cursor-pointer -mr-1 shrink-0",
                  isBottomSheet ? "hidden sm:flex" : "flex"
                )}
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>
        )}

        {/* Body */}
        <div className={cn("p-4 sm:p-5 overflow-y-auto flex-1 text-slate-700 text-sm leading-relaxed", bodyClassName)}>
          {children}
        </div>

        {/* Footer */}
        {footer && (
          <div className="p-4 sm:p-5 border-t border-slate-100 bg-slate-50/50 shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>
  );

  return createPortal(sheetContent, document.body);
};

export default Sheet;
