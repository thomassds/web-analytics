'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useSubscription } from '@/components/SubscriptionProvider';

export default function AssinaturaSucessoPage() {
  const { refresh } = useSubscription();

  // o webhook pode levar alguns segundos; recarrega o status algumas vezes
  useEffect(() => {
    refresh();
    const t1 = setTimeout(refresh, 2500);
    const t2 = setTimeout(refresh, 6000);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [refresh]);

  return (
    <main
      style={{
        maxWidth: 520,
        margin: '0 auto',
        padding: '80px 24px',
        textAlign: 'center',
      }}
    >
      <div style={{ fontSize: 48, marginBottom: 12 }}>🎉</div>
      <h1
        style={{
          font: '700 26px var(--font-ui)',
          color: 'var(--text-1)',
          margin: '0 0 10px',
        }}
      >
        Assinatura confirmada
      </h1>
      <p
        style={{
          font: '400 15px var(--font-ui)',
          color: 'var(--text-3)',
          margin: '0 0 28px',
          lineHeight: 1.5,
        }}
      >
        Bem-vindo ao Margem+. As odds de valor e o feed de oportunidades já estão
        liberados. Se algo ainda aparecer travado, recarregue em instantes.
      </p>
      <Link
        href="/"
        style={{
          display: 'inline-block',
          font: '600 15px var(--font-ui)',
          color: 'var(--green-ink)',
          background: 'var(--green)',
          borderRadius: 'var(--radius-md)',
          padding: '12px 22px',
        }}
      >
        Explorar as partidas
      </Link>
    </main>
  );
}
