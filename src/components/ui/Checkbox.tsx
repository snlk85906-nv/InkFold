import React from 'react';
import { cn } from '@/lib/utils';
import { Check } from 'lucide-react';

export interface CheckboxProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: React.ReactNode;
  description?: React.ReactNode;
  error?: string;
  containerClassName?: string;
  labelClassName?: string;
}

export const Checkbox = React.forwardRef<HTMLInputElement, CheckboxProps>(
  (
    {
      label,
      description,
      error,
      containerClassName,
      labelClassName,
      className,
      id,
      checked,
      defaultChecked,
      disabled,
      onChange,
      ...props
    },
    ref
  ) => {
    const generatedId = React.useId();
    const checkboxId = id || generatedId;
    const errorId = `${checkboxId}-error`;

    const [isChecked, setIsChecked] = React.useState<boolean>(
      Boolean(checked !== undefined ? checked : defaultChecked)
    );

    React.useEffect(() => {
      if (checked !== undefined) {
        setIsChecked(Boolean(checked));
      }
    }, [checked]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      if (checked === undefined) {
        setIsChecked(e.target.checked);
      }
      onChange?.(e);
    };

    const hasError = Boolean(error);

    return (
      <div className={cn('flex flex-col gap-1', containerClassName)}>
        <label
          htmlFor={checkboxId}
          className={cn(
            'inline-flex items-start gap-2.5 cursor-pointer select-none group',
            disabled && 'cursor-not-allowed opacity-60'
          )}
        >
          <div className="relative flex items-center justify-center mt-0.5 shrink-0">
            <input
              ref={ref}
              id={checkboxId}
              type="checkbox"
              checked={checked}
              defaultChecked={defaultChecked}
              disabled={disabled}
              onChange={handleChange}
              aria-invalid={hasError}
              aria-describedby={hasError ? errorId : undefined}
              className="sr-only peer"
              {...props}
            />

            {/* Custom Box */}
            <div
              className={cn(
                'w-4.5 h-4.5 rounded-md border transition-all duration-150 flex items-center justify-center',
                'border-slate-300 bg-white shadow-xs',
                'group-hover:border-emerald-500',
                'peer-focus-visible:ring-2 peer-focus-visible:ring-emerald-500 peer-focus-visible:ring-offset-2',
                'peer-checked:bg-[var(--color-primary,#00b67a)] peer-checked:border-[var(--color-primary,#00b67a)] peer-checked:text-white',
                hasError && 'border-red-500 peer-focus-visible:ring-red-500',
                disabled && 'bg-slate-100 border-slate-200 group-hover:border-slate-200 cursor-not-allowed',
                className
              )}
            >
              <Check
                className={cn(
                  'w-3.5 h-3.5 stroke-[3] transition-transform duration-150',
                  isChecked ? 'scale-100 opacity-100' : 'scale-50 opacity-0'
                )}
              />
            </div>
          </div>

          {(label || description) && (
            <div className="flex flex-col text-sm leading-tight">
              {label && (
                <span
                  className={cn(
                    'font-medium text-slate-800 transition-colors',
                    disabled && 'text-slate-500',
                    labelClassName
                  )}
                >
                  {label}
                </span>
              )}
              {description && (
                <span className="text-xs text-slate-500 mt-0.5 leading-normal">{description}</span>
              )}
            </div>
          )}
        </label>

        {hasError && (
          <p id={errorId} className="text-xs text-red-600 font-medium ml-7">
            {error}
          </p>
        )}
      </div>
    );
  }
);

Checkbox.displayName = 'Checkbox';

export default Checkbox;
