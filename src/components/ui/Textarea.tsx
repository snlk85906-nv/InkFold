import React from 'react';
import { cn } from '@/lib/utils';
import { AlertCircle } from 'lucide-react';

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  helperText?: string;
  containerClassName?: string;
  labelClassName?: string;
  fullWidth?: boolean;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  (
    {
      label,
      error,
      helperText,
      containerClassName,
      labelClassName,
      fullWidth = true,
      className,
      id,
      disabled,
      rows = 4,
      ...props
    },
    ref
  ) => {
    const generatedId = React.useId();
    const textareaId = id || generatedId;
    const errorId = `${textareaId}-error`;
    const helperId = `${textareaId}-helper`;

    const hasError = Boolean(error);

    return (
      <div className={cn('flex flex-col gap-1.5', fullWidth && 'w-full', containerClassName)}>
        {label && (
          <label
            htmlFor={textareaId}
            className={cn(
              'text-sm font-medium text-slate-700 select-none flex items-center justify-between',
              disabled && 'opacity-60 cursor-not-allowed',
              labelClassName
            )}
          >
            <span>{label}</span>
            {props.required && <span className="text-red-500 text-xs font-semibold ml-1">*</span>}
          </label>
        )}

        <div className="relative flex">
          <textarea
            ref={ref}
            id={textareaId}
            rows={rows}
            disabled={disabled}
            aria-invalid={hasError}
            aria-describedby={hasError ? errorId : helperText ? helperId : undefined}
            className={cn(
              'w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-all duration-200 outline-none resize-y min-h-[80px]',
              'border-slate-200 shadow-sm hover:border-slate-300',
              'focus:border-[var(--color-primary,#00b67a)] focus:ring-3 focus:ring-[var(--color-primary,#00b67a)]/15',
              hasError &&
                'border-red-500 text-red-900 focus:border-red-500 focus:ring-red-500/20 bg-red-50/10 placeholder:text-red-300',
              disabled &&
                'bg-slate-50 text-slate-500 border-slate-200 cursor-not-allowed shadow-none hover:border-slate-200',
              className
            )}
            {...props}
          />
        </div>

        {hasError && (
          <p id={errorId} className="text-xs text-red-600 font-medium flex items-center gap-1 mt-0.5">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span>{error}</span>
          </p>
        )}

        {!hasError && helperText && (
          <p id={helperId} className="text-xs text-slate-500 mt-0.5">
            {helperText}
          </p>
        )}
      </div>
    );
  }
);

Textarea.displayName = 'Textarea';

export default Textarea;
