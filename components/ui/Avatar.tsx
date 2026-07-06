'use client';

import { useState } from 'react';

interface AvatarProps {
  src: string | null;
  name: string | null;
  size?: number;
}

function initialsOf(name: string | null): string {
  if (!name) return '?';
  return name
    .replace(/\./g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

/** Avatar do jogador — foto do provedor, com fallback de iniciais. */
export function Avatar({ src, name, size = 32 }: AvatarProps) {
  const [error, setError] = useState(false);
  const base = { width: size, height: size, borderRadius: '50%', flexShrink: 0 };

  if (!src || error) {
    return (
      <div
        style={{
          ...base,
          background: 'var(--bg-3)',
          color: 'var(--text-3)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          font: `600 ${Math.round(size * 0.36)}px var(--font-ui)`,
        }}
      >
        {initialsOf(name)}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={name ?? ''}
      width={size}
      height={size}
      onError={() => setError(true)}
      style={{ ...base, objectFit: 'cover', background: 'var(--bg-2)' }}
    />
  );
}
