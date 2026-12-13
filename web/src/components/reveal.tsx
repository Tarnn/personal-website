'use client';

import { type CSSProperties, type ReactNode, useEffect, useRef } from 'react';

import { observeReveal } from '@/lib/reveal-observer';
import { cn } from '@/lib/utils';

type RevealProps = {
  children: ReactNode;
  className?: string;
  delay?: number;
  as?: 'div' | 'li' | 'span' | 'article' | 'figure';
};

export function Reveal({
  children,
  className,
  delay = 0,
  as = 'div',
}: RevealProps) {
  const elRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const el = elRef.current;
    if (!el) return;
    return observeReveal(el);
  }, []);

  const setRef = (node: HTMLElement | null) => {
    elRef.current = node;
  };

  const Tag = as;

  return (
    <Tag
      ref={setRef}
      className={cn('reveal', className)}
      style={delay ? ({ '--reveal-delay': delay } as CSSProperties) : undefined}
    >
      {children}
    </Tag>
  );
}
