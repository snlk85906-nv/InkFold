import React from "react";
import { Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

export interface QuantitySelectorProps {
  quantity: number;
  onChange: (quantity: number) => void;
  min?: number;
  maxStock?: number;
  disabled?: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
}

export const QuantitySelector: React.FC<QuantitySelectorProps> = ({
  quantity,
  onChange,
  min = 1,
  maxStock = 99,
  disabled = false,
  size = "md",
  className,
}) => {
  const isAtMin = quantity <= min;
  const isAtMax = quantity >= maxStock;

  const handleDecrement = (e: React.MouseEvent) => {
    e.preventDefault();
    if (!isAtMin && !disabled) {
      onChange(Math.max(min, quantity - 1));
    }
  };

  const handleIncrement = (e: React.MouseEvent) => {
    e.preventDefault();
    if (!isAtMax && !disabled) {
      onChange(Math.min(maxStock, quantity + 1));
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseInt(e.target.value, 10);
    if (isNaN(val)) {
      onChange(min);
    } else {
      onChange(Math.min(Math.max(min, val), maxStock));
    }
  };

  const sizeClasses = {
    sm: "h-8 min-w-[90px] text-xs",
    md: "h-11 min-w-[120px] text-sm",
    lg: "h-13 min-w-[140px] text-base",
  };

  const buttonSizeClasses = {
    sm: "w-7 h-7 text-xs",
    md: "w-9 h-9 text-sm",
    lg: "w-11 h-11 text-base",
  };

  return (
    <div
      className={cn(
        "inline-flex items-center rounded-[var(--radius-button)] border border-slate-200 bg-white p-1 shadow-2xs select-none",
        disabled && "opacity-50 cursor-not-allowed bg-[var(--color-bg-secondary)]",
        sizeClasses[size],
        className
      )}
    >
      <button
        type="button"
        onClick={handleDecrement}
        disabled={disabled || isAtMin}
        aria-label="Decrease quantity"
        className={cn(
          "flex items-center justify-center rounded-[var(--radius-button)] text-slate-700 transition-colors hover:bg-[var(--color-bg-tertiary)] active:scale-95 disabled:pointer-events-none disabled:opacity-40",
          buttonSizeClasses[size]
        )}
      >
        <Minus className="h-3.5 w-3.5" />
      </button>

      <input
        type="number"
        value={quantity}
        min={min}
        max={maxStock}
        disabled={disabled}
        onChange={handleInputChange}
        aria-label="Product quantity"
        className="w-10 flex-1 bg-transparent text-center font-heading font-bold text-[var(--color-text-primary)] outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
      />

      <button
        type="button"
        onClick={handleIncrement}
        disabled={disabled || isAtMax}
        aria-label="Increase quantity"
        className={cn(
          "flex items-center justify-center rounded-[var(--radius-button)] text-slate-700 transition-colors hover:bg-[var(--color-bg-tertiary)] active:scale-95 disabled:pointer-events-none disabled:opacity-40",
          buttonSizeClasses[size]
        )}
      >
        <Plus className="h-3.5 w-3.5" />
      </button>
    </div>
  );
};

export default QuantitySelector;
