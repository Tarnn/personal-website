/* eslint-disable @next/next/no-img-element */
import type { CSSProperties } from 'react';

const DEFAULT_WIDTHS = [384, 640, 750, 828, 1080, 1200, 1920] as const;

const FILL_STYLE: CSSProperties = {
  position: 'absolute',
  height: '100%',
  width: '100%',
  inset: 0,
  color: 'transparent',
};

function nextImageUrl(src: string, width: number, quality = 75) {
  return `/_next/image?url=${encodeURIComponent(src)}&w=${width}&q=${quality}`;
}

/**
 * Generates `/_next/image` AVIF/WebP responsive `src`, `srcSet`, and `sizes`
 * without importing `next/image` (which eagerly pulls the client `Image`
 * component runtime into the browser bundle in Next.js 15).
 */
export function getOptimizedImageProps({
  src,
  sizes = '100vw',
  quality = 75,
}: {
  src: string;
  sizes?: string;
  quality?: number;
}) {
  const srcSet = DEFAULT_WIDTHS.map(
    (w) => `${nextImageUrl(src, w, quality)} ${w}w`,
  ).join(', ');
  return {
    src: nextImageUrl(src, 1200, quality),
    srcSet,
    sizes,
  };
}

export function ServerImage({
  src,
  alt,
  sizes,
  className,
  width,
  height,
  fill = false,
}: {
  src: string;
  alt: string;
  sizes?: string;
  className?: string;
  width?: number;
  height?: number;
  fill?: boolean;
}) {
  const imgProps = getOptimizedImageProps({ src, sizes });

  return (
    <img
      {...imgProps}
      alt={alt}
      width={fill ? undefined : width}
      height={fill ? undefined : height}
      style={fill ? FILL_STYLE : undefined}
      loading="lazy"
      decoding="async"
      className={className}
    />
  );
}
