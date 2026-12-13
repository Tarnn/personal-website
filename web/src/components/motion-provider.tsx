import { type ReactNode } from 'react';

/**
 * Zero-JS Server-compatible passthrough. Spatial motion and reduced-motion
 * handling live natively in CSS (@media (prefers-reduced-motion)) and
 * individual interactive primitives.
 */
export function MotionProvider({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
