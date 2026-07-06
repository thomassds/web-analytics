'use client';

import { InputHTMLAttributes } from 'react';
import Link from 'next/link';

export function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <main style={{ maxWidth: 400, margin: '0 auto', padding: '52px 24px 80px' }}>
      <h1
        style={{
          margin: 0,
          font: '700 24px var(--font-ui)',
          letterSpacing: '-0.02em',
          color: 'var(--text-1)',
        }}
      >
        {title}
      </h1>
      <p
        style={{
          margin: '6px 0 28px',
          font: '400 14px var(--font-ui)',
          color: 'var(--text-3)',
        }}
      >
        {subtitle}
      </p>
      {children}
    </main>
  );
}

export function Field({
  label,
  ...props
}: { label: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label style={{ display: 'block', marginBottom: 16 }}>
      <span
        style={{
          display: 'block',
          font: '600 13px var(--font-ui)',
          color: 'var(--text-2)',
          marginBottom: 6,
        }}
      >
        {label}
      </span>
      <input
        {...props}
        style={{
          width: '100%',
          boxSizing: 'border-box',
          font: '400 15px var(--font-ui)',
          color: 'var(--text-1)',
          background: 'var(--bg-2)',
          border: '1px solid var(--border-1)',
          borderRadius: 'var(--radius-md)',
          padding: '11px 12px',
          outline: 'none',
        }}
      />
    </label>
  );
}

export function SubmitButton({
  loading,
  children,
}: {
  loading: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="submit"
      disabled={loading}
      style={{
        width: '100%',
        font: '600 15px var(--font-ui)',
        color: 'var(--green-ink)',
        background: 'var(--green)',
        border: 'none',
        borderRadius: 'var(--radius-md)',
        padding: '12px',
        cursor: loading ? 'default' : 'pointer',
        opacity: loading ? 0.65 : 1,
        marginTop: 4,
      }}
    >
      {loading ? 'Aguarde…' : children}
    </button>
  );
}

export function AuthError({ children }: { children: React.ReactNode }) {
  if (!children) return null;
  return (
    <div
      style={{
        font: '400 13px var(--font-ui)',
        color: 'var(--red)',
        background: 'var(--red-dim)',
        border: '1px solid var(--red)',
        borderRadius: 'var(--radius-md)',
        padding: '10px 12px',
        marginBottom: 16,
      }}
    >
      {children}
    </div>
  );
}

export function AuthFooter({
  text,
  linkLabel,
  href,
}: {
  text: string;
  linkLabel: string;
  href: string;
}) {
  return (
    <p
      style={{
        margin: '22px 0 0',
        textAlign: 'center',
        font: '400 14px var(--font-ui)',
        color: 'var(--text-3)',
      }}
    >
      {text}{' '}
      <Link href={href} style={{ color: 'var(--green)', fontWeight: 600 }}>
        {linkLabel}
      </Link>
    </p>
  );
}
