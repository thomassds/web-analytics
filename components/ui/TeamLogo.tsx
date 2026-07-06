'use client';

import { useState } from 'react';

interface TeamLogoProps {
  src: string | null;
  name: string | null;
  size?: number;
}

/** Escudo/bandeira do time — com fallback neutro quando não há imagem. */
export function TeamLogo({ src, name, size = 22 }: TeamLogoProps) {
  const [error, setError] = useState(false);

  if (!src || error) {
    return (
      <div
        style={{
          width: size,
          height: size,
          borderRadius: 4,
          background: 'var(--bg-3)',
          flexShrink: 0,
        }}
      />
    );
  }

  return (
    <img
      src={src}
      alt={name ?? ''}
      width={size}
      height={size}
      onError={() => setError(true)}
      style={{ width: size, height: size, objectFit: 'contain', flexShrink: 0 }}
    />
  );
}
