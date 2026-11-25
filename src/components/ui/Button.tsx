import React from 'react';
import { cn } from '@/lib/utils';
import { Loader2 } from 'lucide-react';
import { Icon, IconName } from '@/components/icons/Icon';

export interface BaseButtonProps {
  variant?: 'primary' | 'secondary' | 'destructive' | 'ghost' | 'outline' | 'success' | 'dark' | 'sale';
  size?: 'sm' | 'md' | 'lg';
  fullWidth?: boolean;
  loading?: boolean;
  disabled?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  icon?: IconName;
  iconPosition?: 'left' | 'right';
  children?: React.ReactNode;
  className?: string;
}

export interface ButtonAsButtonProps
  extends BaseButtonProps,
    Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, keyof BaseButtonProps> {
  href?: never;
}

export interface ButtonAsAnchorProps
  extends BaseButtonProps,
    Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, keyof BaseButtonProps> {
  href: string;
}

export type ButtonProps = ButtonAsButtonProps | ButtonAsAnchorProps;

export const Button = React.forwardRef<HTMLButtonElement | HTMLAnchorElement, ButtonProps>(
  (props, ref) => {
    const {
      variant = 'primary',
      size = 'md',
      fullWidth = false,
      loading = false,
      disabled = false,
      leftIcon,
      rightIcon,
      icon,
      iconPosition = 'left',
      children,
      className,
      ...restProps
    } = props;

    const baseStyles =
      'inline-flex items-center justify-center font-semibold rounded-[var(--radius-button,10px)] transition-all duration-200 outline-none focus-visible:outline-2 focus-visible:outline-[var(--color-focus,#4F46E5)] focus-visible:outline-offset-2 cursor-pointer select-none active:scale-[0.98] disabled:active:scale-100 motion-reduce:transition-none motion-reduce:hover:translate-y-0 motion-reduce:active:scale-100';

    const variantStyles: Record<string, string> = {
      // Primary: white on --color-primary, hover darkens + 1px lift
      primary:
        'bg-[var(--color-primary,#4F46E5)] text-white shadow-sm hover:bg-[var(--color-primary-hover,#4338CA)] hover:shadow-[var(--shadow-lift)] hover:-translate-y-0.5',
      // Ghost: ink outline on transparent
      ghost:
        'border-2 border-[var(--color-text,#1B1B33)] bg-transparent text-[var(--color-text,#1B1B33)] hover:bg-[var(--color-surface-muted,#F3F2EC)] hover:-translate-y-0.5',
      // Dark: white on ink
      dark:
        'bg-[var(--color-dark,#1B1B33)] text-white shadow-sm hover:bg-[#2A2A48] hover:shadow-[var(--shadow-lift)] hover:-translate-y-0.5',
      // Sale: white on --color-sale
      sale:
        'bg-[var(--color-sale,#E11D48)] text-white shadow-sm hover:bg-[#BE123C] hover:shadow-[var(--shadow-lift)] hover:-translate-y-0.5',
      // Secondary: border-strong on white
      secondary:
        'border-2 border-[var(--color-border-strong,#CFCBBE)] bg-white text-[var(--color-text,#1B1B33)] hover:border-[var(--color-primary,#4F46E5)] hover:text-[var(--color-primary,#4F46E5)] hover:bg-[var(--color-primary-light,#EEF2FF)] hover:-translate-y-0.5',
      // Outline: primary outline
      outline:
        'border-2 border-[var(--color-primary,#4F46E5)] bg-transparent text-[var(--color-primary,#4F46E5)] hover:bg-[var(--color-primary,#4F46E5)] hover:text-white hover:-translate-y-0.5',
      // Destructive (alias to sale)
      destructive:
        'bg-[var(--color-sale,#E11D48)] text-white shadow-sm hover:bg-[#BE123C] hover:shadow-[var(--shadow-lift)] hover:-translate-y-0.5',
      // Success: in-stock / success
      success:
        'bg-[var(--color-success,#12805C)] text-white shadow-sm hover:bg-[#0E6649] hover:shadow-[var(--shadow-lift)] hover:-translate-y-0.5',
    };

    const sizeStyles = {
      sm: 'px-3.5 py-1.5 text-xs sm:text-sm gap-1.5 min-h-[36px]',
      md: 'px-5 py-2.5 text-sm sm:text-base gap-2 min-h-[44px]',
      lg: 'px-7 py-3.5 text-base sm:text-lg gap-2.5 min-h-[48px] sm:min-h-[52px]',
    };


    const iconSizes = {
      sm: 16,
      md: 18,
      lg: 20,
    };

    const isDisabled = disabled || loading;

    const mergedClassName = cn(
      baseStyles,
      variantStyles[variant] || variantStyles.primary,
      sizeStyles[size],
      fullWidth && 'w-full',
      isDisabled && 'opacity-40 cursor-not-allowed pointer-events-none shadow-none hover:translate-y-0',
      className
    );

    const renderLeftIcon = () => {
      if (loading) {
        return <Loader2 className="animate-spin" size={iconSizes[size]} />;
      }
      if (leftIcon) {
        if (React.isValidElement(leftIcon)) return leftIcon;
        if (
          typeof leftIcon === 'function' ||
          (typeof leftIcon === 'object' && leftIcon !== null && '$$typeof' in (leftIcon as any))
        ) {
          const IconComp = leftIcon as React.ElementType;
          return <IconComp className={cn(size === 'sm' ? 'w-4 h-4' : 'w-5 h-5')} />;
        }
        return leftIcon;
      }
      if (icon && iconPosition === 'left') {
        return <Icon name={icon} size={iconSizes[size]} />;
      }
      return null;
    };

    const renderRightIcon = () => {
      if (loading) return null;
      if (rightIcon) {
        if (React.isValidElement(rightIcon)) return rightIcon;
        if (
          typeof rightIcon === 'function' ||
          (typeof rightIcon === 'object' && rightIcon !== null && '$$typeof' in (rightIcon as any))
        ) {
          const IconComp = rightIcon as React.ElementType;
          return <IconComp className={cn(size === 'sm' ? 'w-4 h-4' : 'w-5 h-5')} />;
        }
        return rightIcon;
      }
      if (icon && iconPosition === 'right') {
        return <Icon name={icon} size={iconSizes[size]} />;
      }
      return null;
    };

    const content = (
      <>
        {renderLeftIcon()}
        {children && <span className="inline-flex items-center gap-1.5 whitespace-nowrap">{children}</span>}
        {renderRightIcon()}
      </>
    );

    if ('href' in restProps && restProps.href) {
      const { href, ...anchorProps } = restProps as ButtonAsAnchorProps;
      return (
        <a
          ref={ref as React.ForwardedRef<HTMLAnchorElement>}
          href={isDisabled ? undefined : href}
          className={mergedClassName}
          aria-disabled={isDisabled}
          tabIndex={isDisabled ? -1 : undefined}
          {...anchorProps}
        >
          {content}
        </a>
      );
    }

    const { type = 'button', ...buttonProps } = restProps as ButtonAsButtonProps;
    return (
      <button
        ref={ref as React.ForwardedRef<HTMLButtonElement>}
        type={type}
        className={mergedClassName}
        disabled={isDisabled}
        aria-busy={loading}
        {...buttonProps}
      >
        {content}
      </button>
    );
  }
);

Button.displayName = 'Button';

export default Button;
