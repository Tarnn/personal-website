import * as React from 'react';

import { cn } from '@/lib/utils';

type ButtonVariant = 'default' | 'outline';
type ButtonSize = 'default' | 'lg';

export interface ButtonVariantOptions {
  variant?: ButtonVariant | null;
  size?: ButtonSize | null;
  className?: string;
}

const BASE_CLASSES =
  'inline-flex items-center cursor-pointer justify-center gap-1.5 whitespace-nowrap transition-colors disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 outline-none focus-ring active:scale-95';

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  default: 'bg-brand text-brand-foreground hover:opacity-90',
  outline: 'border hover:bg-accent hover:text-accent-foreground',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  default: 'h-9 py-2 px-4',
  lg: 'h-14 px-6',
};

function buttonVariants({
  variant = 'default',
  size = 'default',
  className,
}: ButtonVariantOptions = {}) {
  const v = variant ?? 'default';
  const s = size ?? 'default';
  const baseTokens = (className ?? '')
    .split(/\s+/)
    .filter((t) => t.length > 0 && !t.includes(':'));

  const hasRounded = baseTokens.some(
    (t) => t === 'rounded' || t.startsWith('rounded-'),
  );
  const hasBg = baseTokens.some((t) => t.startsWith('bg-'));
  const hasBorderColor = baseTokens.some((t) => t.startsWith('border-'));

  return cn(
    BASE_CLASSES,
    !hasRounded && 'rounded-md',
    VARIANT_CLASSES[v],
    v === 'outline' && !hasBg && 'bg-background',
    v === 'outline' && !hasBorderColor && 'border-input',
    SIZE_CLASSES[s],
    className,
  );
}

function Button({
  className,
  variant,
  size,
  asChild = false,
  children,
  ...props
}: React.ComponentProps<'button'> &
  ButtonVariantOptions & {
    asChild?: boolean;
  }) {
  if (asChild && React.isValidElement<Record<string, unknown>>(children)) {
    const childClass =
      typeof children.props.className === 'string'
        ? children.props.className
        : undefined;
    const classes = buttonVariants({
      variant,
      size,
      className: cn(className, childClass),
    });
    return React.cloneElement(children, {
      ...props,
      ...children.props,
      'data-slot': 'button',
      className: classes,
    });
  }

  return (
    <button
      data-slot="button"
      className={buttonVariants({ variant, size, className })}
      {...props}
    >
      {children}
    </button>
  );
}

export { Button, buttonVariants };
