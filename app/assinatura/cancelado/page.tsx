'use client';

import Link from 'next/link';

export default function AssinaturaCanceladoPage() {
  return (
    <main
      style={{
        maxWidth: 520,
        margin: '0 auto',
        padding: '80px 24px',
        textAlign: 'center',
      }}
    >
      <h1
        style={{
          font: '700 24px var(--font-ui)',
          color: 'var(--text-1)',
          margin: '0 0 10px',
        }}
      >
        Checkout cancelado
      </h1>
      <p
        style={{
          font: '400 15px var(--font-ui)',
          color: 'var(--text-3)',
          margin: '0 0 28px',
          lineHeight: 1.5,
        }}
      >
        Tudo bem — nenhuma cobrança foi feita. Quando quiser desbloquear as odds
        de valor, é só voltar.
      </p>
      <Link
        href="/planos"
        style={{
          display: 'inline-block',
          font: '600 15px var(--font-ui)',
          color: 'var(--text-1)',
          background: 'var(--bg-2)',
          border: '1px solid var(--border-1)',
          borderRadius: 'var(--radius-md)',
          padding: '12px 22px',
        }}
      >
        Ver planos
      </Link>
    </main>
  );
}
