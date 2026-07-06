'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { useAuth } from './AuthProvider';

/** Área direita do TopBar: entrar/criar conta quando deslogado; menu do usuário quando logado. */
export function TopBarAuth() {
  const { user, ready, logout } = useAuth();

  // evita flash durante a hidratação do localStorage
  if (!ready) return <span style={{ width: 80, height: 1 }} aria-hidden />;

  if (!user) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <Link
          href="/login"
          style={{
            font: '600 13px var(--font-ui)',
            color: 'var(--text-2)',
            padding: '7px 10px',
          }}
        >
          Entrar
        </Link>
        <Link
          href="/register"
          style={{
            font: '600 13px var(--font-ui)',
            color: 'var(--green-ink)',
            background: 'var(--green)',
            borderRadius: 'var(--radius-sm)',
            padding: '7px 12px',
            whiteSpace: 'nowrap',
          }}
        >
          Criar conta
        </Link>
      </div>
    );
  }

  return <UserMenu name={user.name} email={user.email} onLogout={logout} />;
}

function UserMenu({
  name,
  email,
  onLogout,
}: {
  name: string;
  email: string;
  onLogout: () => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const initial = name.trim().charAt(0).toUpperCase() || '?';
  const firstName = name.trim().split(' ')[0];

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  return (
    <div ref={ref} style={{ position: 'relative' }}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          background: 'transparent',
          border: 'none',
          cursor: 'pointer',
          padding: 4,
          color: 'var(--text-1)',
          font: '600 13px var(--font-ui)',
        }}
      >
        <span
          style={{
            width: 28,
            height: 28,
            borderRadius: '50%',
            background: 'var(--green)',
            color: 'var(--green-ink)',
            display: 'grid',
            placeItems: 'center',
            font: '700 13px var(--font-ui)',
            flexShrink: 0,
          }}
        >
          {initial}
        </span>
        <span
          className="hide-narrow"
          style={{
            maxWidth: 120,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {firstName}
        </span>
      </button>

      {open && (
        <div
          style={{
            position: 'absolute',
            top: 'calc(100% + 8px)',
            right: 0,
            minWidth: 200,
            background: 'var(--bg-1)',
            border: '1px solid var(--border-2)',
            borderRadius: 'var(--radius-md)',
            padding: 6,
            boxShadow: '0 10px 30px rgba(0,0,0,0.5)',
            zIndex: 60,
          }}
        >
          <div style={{ padding: '8px 10px 10px' }}>
            <div style={{ font: '600 14px var(--font-ui)', color: 'var(--text-1)' }}>
              {name}
            </div>
            <div
              style={{
                font: '400 12px var(--font-mono)',
                color: 'var(--text-3)',
                marginTop: 2,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {email}
            </div>
          </div>
          <div style={{ height: 1, background: 'var(--border-1)', margin: '2px 0' }} />
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              onLogout();
            }}
            style={{
              width: '100%',
              textAlign: 'left',
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              padding: '9px 10px',
              borderRadius: 'var(--radius-sm)',
              color: 'var(--red)',
              font: '500 14px var(--font-ui)',
            }}
          >
            Sair
          </button>
        </div>
      )}
    </div>
  );
}
