'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Opportunity, listOpportunities } from '@/lib/api';
import { formatMatchDate } from '@/lib/format';
import { fmtOdd, fmtPercent, pickLabel } from '@/lib/markets';
import { TeamLogo } from '@/components/ui/TeamLogo';
import { Skeleton } from '@/components/ui/Skeleton';

export default function OpportunitiesPage() {
  const [items, setItems] = useState<Opportunity[] | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    listOpportunities(40)
      .then(setItems)
      .catch(() => setError(true));
  }, []);

  return (
    <main style={{ maxWidth: 880, margin: '0 auto', padding: '32px 24px 80px' }}>
      <h1
        style={{
          font: '700 26px var(--font-ui)',
          letterSpacing: '-0.02em',
          color: 'var(--text-1)',
          margin: '0 0 6px',
        }}
      >
        Oportunidades
      </h1>
      <p
        style={{
          font: '400 14px var(--font-ui)',
          color: 'var(--text-3)',
          margin: '0 0 28px',
          maxWidth: 560,
          lineHeight: 1.5,
        }}
      >
        As apostas mais <strong style={{ color: 'var(--text-2)', fontWeight: 600 }}>equilibradas</strong> dos
        próximos jogos: prováveis o bastante e que ainda pagam decente. Cada uma mostra a{' '}
        <strong style={{ color: 'var(--text-2)', fontWeight: 600 }}>odd mínima</strong> pra valer a pena —
        compare com a odd da sua casa.
      </p>

      {error ? (
        <Notice tone="error">Não foi possível carregar as oportunidades.</Notice>
      ) : items === null ? (
        <div style={{ display: 'grid', gap: 10 }}>
          {Array.from({ length: 6 }, (_, i) => (
            <OpportunitySkeleton key={i} />
          ))}
        </div>
      ) : items.length === 0 ? (
        <Notice>Nenhuma oportunidade no radar agora — volte quando houver jogos analisados.</Notice>
      ) : (
        <div style={{ display: 'grid', gap: 10 }}>
          {items.map((o, i) => (
            <OpportunityCard key={`${o.matchId}-${o.market}-${o.side}-${o.threshold}`} o={o} rank={i + 1} />
          ))}
        </div>
      )}
    </main>
  );
}

function OpportunityCard({ o, rank }: { o: Opportunity; rank: number }) {
  const pick = pickLabel(o.market, o.side, o.threshold);

  return (
    <Link
      href={`/matches/${o.matchId}`}
      style={{
        display: 'grid',
        gridTemplateColumns: 'auto 1fr auto',
        alignItems: 'center',
        gap: 14,
        background: 'var(--bg-1)',
        border: '1px solid var(--border-1)',
        borderRadius: 'var(--radius-lg)',
        padding: '14px 16px',
      }}
    >
      {/* posição no ranking */}
      <span
        className="mono"
        style={{
          font: '600 13px var(--font-mono)',
          color: 'var(--text-3)',
          width: 20,
          textAlign: 'right',
        }}
      >
        {rank}
      </span>

      {/* jogo + palpite */}
      <div style={{ minWidth: 0 }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            font: '400 12px var(--font-mono)',
            color: 'var(--text-3)',
            marginBottom: 6,
          }}
        >
          <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {o.competition} · {formatMatchDate(o.kickoffAt)}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8, flexWrap: 'wrap' }}>
          <TeamPill name={o.home.name} logoUrl={o.home.logoUrl} />
          <span style={{ font: '400 12px var(--font-mono)', color: 'var(--text-3)' }}>×</span>
          <TeamPill name={o.away.name} logoUrl={o.away.logoUrl} />
        </div>

        <div
          style={{
            font: '600 15px var(--font-ui)',
            color: 'var(--text-1)',
            letterSpacing: '-0.01em',
          }}
        >
          {pick}{' '}
          <span style={{ font: '400 12px var(--font-mono)', color: 'var(--text-3)' }}>
            · {o.sampleSize} jogos
          </span>
        </div>
      </div>

      {/* números: chance + odd mínima */}
      <div style={{ textAlign: 'right', display: 'grid', gap: 2 }}>
        <span className="mono" style={{ font: '700 18px var(--font-mono)', color: 'var(--green)' }}>
          {fmtPercent(o.prob)}
        </span>
        <span className="mono" style={{ font: '600 13px var(--font-mono)', color: 'var(--text-2)', whiteSpace: 'nowrap' }}>
          vale ≥ {fmtOdd(o.minOdd)}
        </span>
      </div>
    </Link>
  );
}

function TeamPill({ name, logoUrl }: { name: string; logoUrl: string | null }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
      <TeamLogo src={logoUrl} name={name} size={18} />
      <span
        style={{
          font: '600 14px var(--font-ui)',
          color: 'var(--text-1)',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        }}
      >
        {name}
      </span>
    </span>
  );
}

function OpportunitySkeleton() {
  return (
    <div
      style={{
        display: 'flex',
        gap: 14,
        background: 'var(--bg-1)',
        border: '1px solid var(--border-1)',
        borderRadius: 'var(--radius-lg)',
        padding: '14px 16px',
      }}
    >
      <div style={{ flex: 1, display: 'grid', gap: 8 }}>
        <Skeleton width={160} height={11} />
        <Skeleton width={200} height={16} />
        <Skeleton width={140} height={14} />
      </div>
      <div style={{ display: 'grid', gap: 4, justifyItems: 'end' }}>
        <Skeleton width={44} height={18} />
        <Skeleton width={70} height={12} />
      </div>
    </div>
  );
}

function Notice({ children, tone }: { children: React.ReactNode; tone?: 'error' }) {
  return (
    <div
      style={{
        padding: '40px 20px',
        textAlign: 'center',
        font: '400 14px var(--font-ui)',
        color: tone === 'error' ? 'var(--red)' : 'var(--text-3)',
        border: '1px dashed var(--border-1)',
        borderRadius: 'var(--radius-lg)',
      }}
    >
      {children}
    </div>
  );
}
