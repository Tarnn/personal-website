'use client';

import { useEffect } from 'react';

/**
 * Single delegated fine-pointer tracker that updates `--spot-x` / `--spot-y`
 * on hovered `.editorial-card` surfaces so RSC cards stay zero-JS while still
 * rendering tactile specular rim lighting at 60–120fps.
 */
export function EditorialSpotlight() {
  useEffect(() => {
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
    if (!fine.matches) return;

    let raf = 0;
    let pendingCard: HTMLElement | null = null;
    let clientX = 0;
    let clientY = 0;

    const flush = () => {
      raf = 0;
      const card = pendingCard;
      pendingCard = null;
      if (!card) return;
      const rect = card.getBoundingClientRect();
      card.style.setProperty(
        '--spot-x',
        `${(clientX - rect.left).toFixed(1)}px`,
      );
      card.style.setProperty(
        '--spot-y',
        `${(clientY - rect.top).toFixed(1)}px`,
      );
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const target = e.target as HTMLElement | null;
      const card = target?.closest<HTMLElement>('.editorial-card') ?? null;
      if (!card) return;
      pendingCard = card;
      clientX = e.clientX;
      clientY = e.clientY;
      if (!raf) raf = requestAnimationFrame(flush);
    };

    document.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      document.removeEventListener('pointermove', onMove);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return null;
}
