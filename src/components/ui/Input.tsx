import React from 'react';
import { cn } from '@/lib/utils';
import { AlertCircle } from 'lucide-react';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  containerClassName?: string;
  labelClassName?: string;
  fullWidth?: boolean;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    {
      label,
      error,
      helperText,
      leftIcon,
      rightIcon,
      containerClassName,
      labelClassName,
      fullWidth = true,
      className,
      id,
      disabled,
      ...props
    },
    ref
  ) => {
    const generatedId = React.useId();
    const inputId = id || generatedId;
    const errorId = `${inputId}-error`;
    const helperId = `${inputId}-helper`;

    const hasError = Boolean(error);

    return (
      <div className={cn('flex flex-col gap-1.5', fullWidth && 'w-full', containerClassName)}>
        {label && (
          <label
            htmlFor={inputId}
            className={cn(
              'text-sm font-medium text-[var(--color-text,#1B1B33)] select-none flex items-center justify-between',
              disabled && 'opacity-40 cursor-not-allowed',
              labelClassName
            )}
          >
            <span>{label}</span>
            {props.required && <span className="text-[var(--color-sale,#E11D48)] text-xs font-semibold ml-1">*</span>}
          </label>
        )}

        <div className="relative flex items-center">
          {leftIcon && (
            <div className="absolute left-3.5 flex items-center justify-center pointer-events-none text-[var(--color-text-secondary,#5C5C75)]">
              {leftIcon}
            </div>
          )}

          <input
            ref={ref}
            id={inputId}
            disabled={disabled}
            aria-invalid={hasError}
            aria-describedby={hasError ? errorId : helperText ? helperId : undefined}
            className={cn(
              'w-full rounded-[var(--radius-input,10px)] border bg-white px-3.5 py-2.5 text-sm text-[var(--color-text,#1B1B33)] placeholder:text-[var(--color-text-secondary,#5C5C75)]/70 transition-all duration-200 outline-none',
              'border-[var(--color-border-strong,#CFCBBE)] shadow-xs hover:border-[var(--color-text-secondary,#5C5C75)]',
              'focus:outline-2 focus:outline-[var(--color-focus,#4F46E5)] focus:outline-offset-2 focus:border-transparent',
              leftIcon && 'pl-10',
              (rightIcon || hasError) && 'pr-10',
              hasError &&
                'border-[var(--color-sale,#E11D48)] text-[var(--color-sale,#E11D48)] focus:outline-[var(--color-sale,#E11D48)] bg-rose-50/20 placeholder:text-rose-300',
              disabled &&
                'bg-[var(--color-surface-muted,#F3F2EC)] text-[var(--color-text-secondary,#5C5C75)] border-[var(--color-border,#E8E6DD)] opacity-40 cursor-not-allowed shadow-none hover:border-[var(--color-border,#E8E6DD)]',
              className
            )}
            {...props}
          />

          {hasError ? (
            <div className="absolute right-3 flex items-center justify-center pointer-events-none text-[var(--color-sale,#E11D48)]">
              <AlertCircle className="w-4 h-4" />
            </div>
          ) : rightIcon ? (
            <div className="absolute right-3 flex items-center justify-center text-[var(--color-text-secondary,#5C5C75)]">
              {rightIcon}
            </div>
          ) : null}
        </div>

        {hasError && (
          <p id={errorId} className="text-xs text-[var(--color-sale,#E11D48)] font-medium flex items-center gap-1 mt-0.5">
            <span>{error}</span>
          </p>
        )}

        {!hasError && helperText && (
          <p id={helperId} className="text-xs text-[var(--color-text-secondary,#5C5C75)] mt-0.5">
            {helperText}
          </p>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';

export default Input;
