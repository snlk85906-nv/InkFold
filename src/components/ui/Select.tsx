import React from 'react';
import { cn } from '@/lib/utils';
import { ChevronDown, AlertCircle } from 'lucide-react';

export interface SelectOption {
  value: string | number;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  helperText?: string;
  options?: SelectOption[];
  placeholder?: string;
  leftIcon?: React.ReactNode;
  containerClassName?: string;
  labelClassName?: string;
  fullWidth?: boolean;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  (
    {
      label,
      error,
      helperText,
      options,
      placeholder,
      leftIcon,
      containerClassName,
      labelClassName,
      fullWidth = true,
      className,
      id,
      disabled,
      children,
      ...props
    },
    ref
  ) => {
    const generatedId = React.useId();
    const selectId = id || generatedId;
    const errorId = `${selectId}-error`;
    const helperId = `${selectId}-helper`;

    const hasError = Boolean(error);

    return (
      <div className={cn('flex flex-col gap-1.5', fullWidth && 'w-full', containerClassName)}>
        {label && (
          <label
            htmlFor={selectId}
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

        <div className="relative flex items-center">
          {leftIcon && (
            <div className="absolute left-3.5 flex items-center justify-center pointer-events-none text-slate-400 z-10">
              {leftIcon}
            </div>
          )}

          <select
            ref={ref}
            id={selectId}
            disabled={disabled}
            aria-invalid={hasError}
            aria-describedby={hasError ? errorId : helperText ? helperId : undefined}
            className={cn(
              'w-full appearance-none rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 transition-all duration-200 outline-none pr-10 cursor-pointer',
              'border-slate-200 shadow-sm hover:border-slate-300',
              'focus:border-[var(--color-primary,#00b67a)] focus:ring-3 focus:ring-[var(--color-primary,#00b67a)]/15',
              leftIcon && 'pl-10',
              hasError &&
                'border-red-500 text-red-900 focus:border-red-500 focus:ring-red-500/20 bg-red-50/10',
              disabled &&
                'bg-slate-50 text-slate-500 border-slate-200 cursor-not-allowed shadow-none hover:border-slate-200',
              className
            )}
            {...props}
          >
            {placeholder && (
              <option value="" disabled selected={props.value === undefined && props.defaultValue === undefined}>
                {placeholder}
              </option>
            )}

            {options
              ? options.map((option) => (
                  <option key={option.value} value={option.value} disabled={option.disabled}>
                    {option.label}
                  </option>
                ))
              : children}
          </select>

          <div className="absolute right-3.5 flex items-center gap-1.5 pointer-events-none text-slate-400">
            {hasError && <AlertCircle className="w-4 h-4 text-red-500" />}
            <ChevronDown className="w-4 h-4 text-slate-500" />
          </div>
        </div>

        {hasError && (
          <p id={errorId} className="text-xs text-red-600 font-medium flex items-center gap-1 mt-0.5">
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

Select.displayName = 'Select';

export default Select;
