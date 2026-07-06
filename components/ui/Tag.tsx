'use client';

import { CSSProperties } from 'react';

interface TagProps {
  children: React.ReactNode;
  active?: boolean;
  onClick?: () => void;
}

/** Chip de filtro (ex.: campeonato). Estado ativo em verde. */
export function Tag({ children, active = false, onClick }: TagProps) {
  const style: CSSProperties = {
    font: '500 13px var(--font-ui)',
    height: 30,
    padding: '0 12px',
    display: 'inline-flex',
    alignItems: 'center',
    gap: 6,
    borderRadius: 'var(--radius-sm)',
    cursor: onClick ? 'pointer' : 'default',
    border: '1px solid',
    transition: 'background 120ms, border-color 120ms, color 120ms',
    ...(active
      ? {
          background: 'var(--green)',
          borderColor: 'var(--green)',
          color: 'var(--green-ink)',
        }
      : {
          background: 'var(--bg-2)',
          borderColor: 'var(--border-1)',
          color: 'var(--text-2)',
        }),
  };

  return (
    <button type="button" onClick={onClick} style={style}>
      {children}
    </button>
  );
}
