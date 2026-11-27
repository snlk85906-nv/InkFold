import React, { createContext, useContext, useState, useRef } from 'react';
import { cn } from '@/lib/utils';

interface TabsContextValue {
  activeTab: string;
  setActiveTab: (value: string) => void;
  orientation: 'horizontal' | 'vertical';
  variant?: 'pill' | 'underline' | 'stationery';
}

const TabsContext = createContext<TabsContextValue | null>(null);
const TabsListContext = createContext<{ variant: 'pill' | 'underline' | 'stationery' }>({ variant: 'pill' });

function useTabs() {
  const context = useContext(TabsContext);
  if (!context) {
    throw new Error('Tabs components must be used within a <Tabs> provider');
  }
  return context;
}

export interface TabsProps extends React.HTMLAttributes<HTMLDivElement> {
  defaultValue?: string;
  value?: string;
  onValueChange?: (value: string) => void;
  orientation?: 'horizontal' | 'vertical';
  variant?: 'pill' | 'underline' | 'stationery';
  children: React.ReactNode;
}

export const Tabs = React.forwardRef<HTMLDivElement, TabsProps>(
  (
    {
      defaultValue,
      value,
      onValueChange,
      orientation = 'horizontal',
      variant = 'pill',
      className,
      children,
      ...props
    },
    ref
  ) => {
    const [selectedTab, setSelectedTab] = useState<string>(value || defaultValue || '');

    const activeTab = value !== undefined ? value : selectedTab;

    const handleTabChange = (val: string) => {
      if (value === undefined) {
        setSelectedTab(val);
      }
      onValueChange?.(val);
    };

    return (
      <TabsContext.Provider
        value={{
          activeTab,
          setActiveTab: handleTabChange,
          orientation,
          variant,
        }}
      >
        <div
          ref={ref}
          className={cn(
            'w-full flex',
            orientation === 'vertical' ? 'flex-row gap-6' : 'flex-col gap-4',
            className
          )}
          {...props}
        >
          {children}
        </div>
      </TabsContext.Provider>
    );
  }
);
Tabs.displayName = 'Tabs';

export interface TabsListProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'pill' | 'underline' | 'stationery';
}

export const TabsList = React.forwardRef<HTMLDivElement, TabsListProps>(
  ({ variant, className, children, ...props }, ref) => {
    const { orientation, variant: tabsVariant } = useTabs();
    const listRef = useRef<HTMLDivElement>(null);
    const effectiveVariant = variant ?? tabsVariant ?? 'pill';

    const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
      const triggers = Array.from(
        listRef.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]:not([disabled])') || []
      );
      if (triggers.length === 0) return;

      const activeIndex = triggers.findIndex((t) => t.getAttribute('aria-selected') === 'true');
      let nextIndex = activeIndex;

      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        nextIndex = (activeIndex + 1) % triggers.length;
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        nextIndex = (activeIndex - 1 + triggers.length) % triggers.length;
      } else if (e.key === 'Home') {
        e.preventDefault();
        nextIndex = 0;
      } else if (e.key === 'End') {
        e.preventDefault();
        nextIndex = triggers.length - 1;
      }

      if (nextIndex !== activeIndex && triggers[nextIndex]) {
        triggers[nextIndex].focus();
        triggers[nextIndex].click();
      }
    };

    return (
      <TabsListContext.Provider value={{ variant: effectiveVariant }}>
        <div
          ref={(node) => {
            (listRef as React.MutableRefObject<HTMLDivElement | null>).current = node;
            if (typeof ref === 'function') ref(node);
            else if (ref) ref.current = node;
          }}
          role="tablist"
          aria-orientation={orientation}
          onKeyDown={handleKeyDown}
          className={cn(
            'inline-flex items-center max-w-full overflow-x-auto scrollbar-none flex-nowrap',
            orientation === 'vertical' && 'flex-col items-stretch overflow-x-visible',
            effectiveVariant === 'pill' &&
              'p-1 bg-slate-100 rounded-xl border border-slate-200/60 text-slate-600 gap-1',
            effectiveVariant === 'underline' &&
              'border-b border-slate-200 gap-4 sm:gap-6 bg-transparent p-0 w-full',
            effectiveVariant === 'stationery' &&
              'border-b border-[var(--color-border-strong,#CFCBBE)] gap-1.5 sm:gap-2.5 bg-transparent p-0 pt-1 w-full items-end',
            className
          )}
          {...props}
        >
          {children}
        </div>
      </TabsListContext.Provider>
    );
  }
);
TabsList.displayName = 'TabsList';

export interface TabsTriggerProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  value: string;
  variant?: 'pill' | 'underline' | 'stationery';
}

export const TabsTrigger = React.forwardRef<HTMLButtonElement, TabsTriggerProps>(
  ({ value, variant, className, children, disabled, ...props }, ref) => {
    const { activeTab, setActiveTab } = useTabs();
    const listContext = useContext(TabsListContext);
    const effectiveVariant = variant ?? listContext.variant ?? 'pill';
    const isActive = activeTab === value;

    return (
      <button
        ref={ref}
        type="button"
        role="tab"
        aria-selected={isActive}
        disabled={disabled}
        onClick={() => !disabled && setActiveTab(value)}
        className={cn(
          'inline-flex items-center justify-center font-medium transition-all duration-200 ease-out select-none cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed text-xs sm:text-sm whitespace-nowrap shrink-0 active:scale-98',
          effectiveVariant === 'pill' && [
            'px-3 sm:px-3.5 py-1.5 rounded-lg',
            isActive
              ? 'bg-white text-slate-900 shadow-xs font-semibold'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50',
          ],
          effectiveVariant === 'underline' && [
            'relative py-3 px-2 sm:px-3 border-b-2 -mb-px transition-colors duration-150',
            isActive
              ? 'border-emerald-600 border-[var(--color-primary)] text-emerald-600 text-[var(--color-primary)] font-bold z-10'
              : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300',
          ],
          effectiveVariant === 'stationery' && [
            'group relative py-2.5 sm:py-3 px-3 sm:px-4 rounded-t-xl border -mb-px transition-all duration-200',
            isActive
              ? 'bg-white border-[var(--color-border-strong,#CFCBBE)] border-b-white text-[var(--color-text,#1B1B33)] font-bold z-10 shadow-[0_-2px_10px_rgba(27,27,51,0.04)]'
              : 'bg-[var(--color-paper,#FAF9F5)] border-[var(--color-border,#E8E6DD)] border-b-[var(--color-border-strong,#CFCBBE)] text-[var(--color-text-secondary,#5C5C75)] hover:bg-[var(--color-surface-muted,#F3F2EC)] hover:text-[var(--color-text,#1B1B33)]',
          ],
          className
        )}
        {...props}
      >
        {children}
      </button>
    );
  }
);
TabsTrigger.displayName = 'TabsTrigger';

export interface TabsContentProps extends React.HTMLAttributes<HTMLDivElement> {
  value: string;
}

export const TabsContent = React.forwardRef<HTMLDivElement, TabsContentProps>(
  ({ value, className, children, ...props }, ref) => {
    const { activeTab } = useTabs();
    const isActive = activeTab === value;

    if (!isActive) return null;

    return (
      <div
        ref={ref}
        key={value}
        role="tabpanel"
        tabIndex={0}
        className={cn(
          'focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded-xl animate-tab-enter',
          className
        )}
        {...props}
      >
        {children}
      </div>
    );
  }
);
TabsContent.displayName = 'TabsContent';

export default Tabs;
