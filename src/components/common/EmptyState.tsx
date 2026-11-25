import React from 'react';
import { cn } from '@/lib/utils';
import { Button, ButtonProps } from '@/components/ui/Button';
import { LucideIcon } from 'lucide-react';

export interface EmptyStateAction {
  label: string;
  href?: string;
  onClick?: () => void;
  variant?: ButtonProps['variant'];
  icon?: React.ReactNode;
}

export interface EmptyStateProps extends React.HTMLAttributes<HTMLDivElement> {
  icon?: LucideIcon | React.ReactNode;
  title: string;
  description: string;
  action?: EmptyStateAction | React.ReactNode;
  size?: 'sm' | 'md' | 'lg';
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  action,
  size = 'md',
  className,
  ...props
}) => {
  const sizeStyles = {
    sm: 'py-8 px-4 max-w-sm',
    md: 'py-12 px-6 max-w-md',
    lg: 'py-16 px-8 max-w-lg',
  };

  const iconContainerSizes = {
    sm: 'w-12 h-12 rounded-xl mb-3',
    md: 'w-16 h-16 rounded-2xl mb-4',
    lg: 'w-20 h-20 rounded-3xl mb-5',
  };

  const renderIcon = () => {
    if (!icon) return null;

    if (React.isValidElement(icon)) {
      return icon;
    }

    if (
      typeof icon === 'function' ||
      (typeof icon === 'object' && icon !== null && '$$typeof' in (icon as any))
    ) {
      const IconComponent = icon as React.ElementType;
      return (
        <IconComponent
          className={
            size === 'sm' ? 'w-6 h-6' : size === 'md' ? 'w-8 h-8' : 'w-10 h-10'
          }
        />
      );
    }

    return null;
  };

  const renderAction = () => {
    if (!action) return null;

    if (React.isValidElement(action)) {
      return action;
    }

    const actionObj = action as EmptyStateAction;
    return (
      <Button
        variant={actionObj.variant || 'primary'}
        size={size === 'sm' ? 'sm' : 'md'}
        href={actionObj.href}
        onClick={actionObj.onClick}
        leftIcon={actionObj.icon}
      >
        {actionObj.label}
      </Button>
    );
  };

  return (
    <div
      className={cn(
        'mx-auto flex flex-col items-center justify-center text-center',
        sizeStyles[size],
        className
      )}
      {...props}
    >
      {icon && (
        <div
          className={cn(
            'flex items-center justify-center bg-[var(--color-surface-muted,#F3F2EC)] text-[var(--color-text,#1B1B33)] border border-[var(--color-border,#E8E6DD)] shadow-2xs',
            iconContainerSizes[size]
          )}
        >
          {renderIcon()}
        </div>
      )}

      <h3 className="font-heading text-lg sm:text-xl font-semibold text-[var(--color-text,#1B1B33)] leading-snug">
        {title}
      </h3>

      <p className="text-xs sm:text-sm text-[var(--color-text-secondary,#5C5C75)] mt-1.5 mb-6 leading-relaxed max-w-sm">
        {description}
      </p>

      {action && <div className="flex items-center gap-3">{renderAction()}</div>}
    </div>
  );
};

export default EmptyState;
