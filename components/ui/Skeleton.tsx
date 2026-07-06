import { CSSProperties } from 'react';

interface SkeletonProps {
  width?: number | string;
  height?: number | string;
  radius?: number | string;
  circle?: boolean;
  style?: CSSProperties;
}

/** Bloco de carregamento com shimmer. Combine vários para montar o esqueleto. */
export function Skeleton({
  width = '100%',
  height = 14,
  radius,
  circle = false,
  style,
}: SkeletonProps) {
  return (
    <span
      className="skeleton"
      aria-hidden
      style={{
        display: 'block',
        width,
        height,
        borderRadius: circle ? '50%' : (radius ?? 'var(--radius-sm)'),
        flexShrink: 0,
        ...style,
      }}
    />
  );
}
