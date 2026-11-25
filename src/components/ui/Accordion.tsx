import React, { createContext, useContext, useState } from 'react';
import { cn } from '@/lib/utils';
import { ChevronDown } from 'lucide-react';

type AccordionType = 'single' | 'multiple';

interface AccordionContextValue {
  expandedItems: string[];
  toggleItem: (value: string) => void;
}

const AccordionContext = createContext<AccordionContextValue | null>(null);

function useAccordion() {
  const context = useContext(AccordionContext);
  if (!context) {
    throw new Error('Accordion components must be used within an <Accordion> container');
  }
  return context;
}

export interface AccordionProps extends React.HTMLAttributes<HTMLDivElement> {
  type?: AccordionType;
  value?: string | string[];
  defaultValue?: string | string[];
  onValueChange?: (value: string | string[]) => void;
  children: React.ReactNode;
}

export const Accordion = React.forwardRef<HTMLDivElement, AccordionProps>(
  (
    {
      type = 'single',
      value,
      defaultValue,
      onValueChange,
      className,
      children,
      ...props
    },
    ref
  ) => {
    const parseInitial = () => {
      if (defaultValue) {
        return Array.isArray(defaultValue) ? defaultValue : [defaultValue];
      }
      return [];
    };

    const [internalExpanded, setInternalExpanded] = useState<string[]>(parseInitial);

    const expandedItems = value !== undefined
      ? (Array.isArray(value) ? value : [value])
      : internalExpanded;

    const toggleItem = (itemValue: string) => {
      let nextExpanded: string[];

      if (type === 'single') {
        nextExpanded = expandedItems.includes(itemValue) ? [] : [itemValue];
      } else {
        nextExpanded = expandedItems.includes(itemValue)
          ? expandedItems.filter((val) => val !== itemValue)
          : [...expandedItems, itemValue];
      }

      if (value === undefined) {
        setInternalExpanded(nextExpanded);
      }

      onValueChange?.(type === 'single' ? (nextExpanded[0] || '') : nextExpanded);
    };

    return (
      <AccordionContext.Provider value={{ expandedItems, toggleItem }}>
        <div
          ref={ref}
          className={cn('divide-y divide-slate-200 border-y border-slate-200', className)}
          {...props}
        >
          {children}
        </div>
      </AccordionContext.Provider>
    );
  }
);
Accordion.displayName = 'Accordion';

interface AccordionItemContextValue {
  value: string;
  isExpanded: boolean;
  disabled?: boolean;
}

const AccordionItemContext = createContext<AccordionItemContextValue | null>(null);

export interface AccordionItemProps extends React.HTMLAttributes<HTMLDivElement> {
  value: string;
  disabled?: boolean;
}

export const AccordionItem = React.forwardRef<HTMLDivElement, AccordionItemProps>(
  ({ value, disabled = false, className, children, ...props }, ref) => {
    const { expandedItems } = useAccordion();
    const isExpanded = expandedItems.includes(value);

    return (
      <AccordionItemContext.Provider value={{ value, isExpanded, disabled }}>
        <div
          ref={ref}
          className={cn('py-1 transition-colors', disabled && 'opacity-60 pointer-events-none', className)}
          {...props}
        >
          {children}
        </div>
      </AccordionItemContext.Provider>
    );
  }
);
AccordionItem.displayName = 'AccordionItem';

export interface AccordionTriggerProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
}

export const AccordionTrigger = React.forwardRef<HTMLButtonElement, AccordionTriggerProps>(
  ({ className, children, ...props }, ref) => {
    const { toggleItem } = useAccordion();
    const item = useContext(AccordionItemContext);

    if (!item) {
      throw new Error('AccordionTrigger must be used within an <AccordionItem>');
    }

    const { value, isExpanded, disabled } = item;

    return (
      <button
        ref={ref}
        type="button"
        id={`accordion-trigger-${value}`}
        disabled={disabled}
        aria-expanded={isExpanded}
        aria-controls={`accordion-panel-${value}`}
        onClick={() => toggleItem(value)}
        className={cn(
          'flex w-full items-center justify-between gap-4 py-4 text-left font-medium text-slate-900 transition-all hover:text-[var(--color-primary,#4F46E5)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary,#4F46E5)] rounded-lg cursor-pointer group',
          className
        )}
        {...props}
      >
        <span className="text-sm sm:text-base font-semibold group-hover:text-[var(--color-primary,#4F46E5)] transition-colors flex-1">
          {children}
        </span>
        <span
          className={cn(
            'flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500 transition-all duration-200 group-hover:bg-[var(--color-primary,#4F46E5)]/10 group-hover:text-[var(--color-primary,#4F46E5)]',
            isExpanded && 'bg-[var(--color-primary,#4F46E5)] text-white group-hover:bg-[var(--color-primary,#4F46E5)] group-hover:text-white'
          )}
        >
          <ChevronDown
            className={cn(
              'h-4 w-4 transition-transform duration-200',
              isExpanded && 'rotate-180'
            )}
          />
        </span>
      </button>
    );
  }
);
AccordionTrigger.displayName = 'AccordionTrigger';

export interface AccordionContentProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

export const AccordionContent = React.forwardRef<HTMLDivElement, AccordionContentProps>(
  ({ className, children, ...props }, ref) => {
    const item = useContext(AccordionItemContext);

    if (!item) {
      throw new Error('AccordionContent must be used within an <AccordionItem>');
    }

    const { value, isExpanded } = item;

    return (
      <div
        ref={ref}
        id={`accordion-panel-${value}`}
        role="region"
        data-state={isExpanded ? 'open' : 'closed'}
        aria-labelledby={`accordion-trigger-${value}`}
        className={cn(
          'accordion-grid',
          isExpanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
          className
        )}
        {...props}
      >
        <div className="overflow-hidden">
          <div className="pb-4 pt-0 text-sm text-slate-600 leading-relaxed">
            {children}
          </div>
        </div>
      </div>
    );
  }
);

AccordionContent.displayName = 'AccordionContent';

export default Accordion;
