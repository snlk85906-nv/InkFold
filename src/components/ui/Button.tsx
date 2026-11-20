import React from 'react';
import { cn } from '@/lib/utils';
import { Loader2 } from 'lucide-react';
import { Icon, IconName } from '@/components/icons/Icon';

export interface BaseButtonProps {
  variant?: 'primary' | 'secondary' | 'destructive' | 'ghost' | 'outline' | 'success';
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
      'inline-flex items-center justify-center font-semibold rounded-[var(--radius-button)] transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 cursor-pointer select-none active:scale-[0.98] disabled:active:scale-100';

    const variantStyles: Record<string, string> = {
      primary:
        'bg-gradient-to-r from-[var(--color-primary,#00b67a)] to-[var(--color-primary-dark,#008a5c)] text-white shadow-md shadow-[var(--color-primary)]/25 hover:shadow-lg hover:shadow-[var(--color-primary)]/35 hover:-translate-y-0.5 focus-visible:ring-[var(--color-primary)]',
      secondary:
        'border-2 border-slate-300 bg-white text-slate-700 hover:border-[var(--color-primary,#00b67a)] hover:text-[var(--color-primary,#00b67a)] hover:bg-[var(--color-primary)]/10 shadow-sm focus-visible:ring-[var(--color-primary)]',
      outline:
        'border-2 border-[var(--color-primary,#00b67a)] bg-transparent text-[var(--color-primary,#00b67a)] hover:bg-[var(--color-primary,#00b67a)] hover:text-white focus-visible:ring-[var(--color-primary)]',
      destructive:
        'bg-[var(--color-danger,#ef4444)] text-white shadow-md shadow-red-500/25 hover:bg-red-700 hover:shadow-lg hover:shadow-red-500/35 hover:-translate-y-0.5 focus-visible:ring-red-500',
      ghost:
        'bg-transparent text-slate-700 hover:text-[var(--color-primary,#00b67a)] hover:bg-[var(--color-primary)]/10 focus-visible:ring-[var(--color-primary)]',
      success:
        'bg-gradient-to-r from-[var(--color-success,#22c55e)] to-[var(--color-primary,#00b67a)] text-white shadow-md shadow-[var(--color-primary)]/25 hover:shadow-lg hover:shadow-[var(--color-primary)]/35 hover:-translate-y-0.5 focus-visible:ring-[var(--color-primary)]',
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
      isDisabled && 'opacity-60 cursor-not-allowed pointer-events-none shadow-none hover:translate-y-0',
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
