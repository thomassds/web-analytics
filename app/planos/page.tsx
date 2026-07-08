'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plan, createCheckout, listPlans } from '@/lib/api';
import { useAuth } from '@/components/AuthProvider';
import { useSubscription } from '@/components/SubscriptionProvider';
import { Skeleton } from '@/components/ui/Skeleton';

const money = (cents: number, currency = 'brl') =>
  new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: currency.toUpperCase(),
  }).format(cents / 100);

const intervalLabel = (i: string) => (i === 'year' ? 'por ano' : 'por mês');

const PERKS = [
  'Odds de valor (vale a partir de) em cada linha',
  'Feed de Oportunidades — só os EV+',
  'Todos os mercados e distribuições completas',
  'Acompanhamento ao vivo',
];

export default function PlanosPage() {
  const router = useRouter();
  const { user, ready: authReady } = useAuth();
  const { isSubscribed, ready: subReady } = useSubscription();
  const [plans, setPlans] = useState<Plan[] | null>(null);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    listPlans()
      .then(setPlans)
      .catch(() => setError(true));
  }, []);

  const subscribe = async (planId: string) => {
    if (!user) {
      router.push('/login?next=/planos');
      return;
    }
    setBusy(planId);
    try {
      const { url } = await createCheckout(planId);
      if (url) window.location.href = url;
      else setError(true);
    } catch {
      setError(true);
    } finally {
      setBusy(null);
    }
  };

  return (
    <main style={{ maxWidth: 880, margin: '0 auto', padding: '40px 24px 80px' }}>
      <h1
        style={{
          font: '700 30px var(--font-ui)',
          letterSpacing: '-0.02em',
          color: 'var(--text-1)',
          margin: '0 0 8px',
          textAlign: 'center',
        }}
      >
        Assine o Margem<span style={{ color: 'var(--green)' }}>+</span>
      </h1>
      <p
        style={{
          font: '400 15px var(--font-ui)',
          color: 'var(--text-3)',
          margin: '0 auto 36px',
          maxWidth: 520,
          textAlign: 'center',
          lineHeight: 1.5,
        }}
      >
        A análise mostra a probabilidade de graça. A assinatura revela{' '}
        <strong style={{ color: 'var(--text-2)', fontWeight: 600 }}>
          quais odds pagam acima do justo
        </strong>{' '}
        — as apostas de valor.
      </p>

      {authReady && subReady && isSubscribed && (
        <div
          style={{
            maxWidth: 480,
            margin: '0 auto 32px',
            padding: '14px 18px',
            borderRadius: 'var(--radius-lg)',
            border: '1px solid var(--green)',
            background: 'rgba(34,197,94,0.08)',
            color: 'var(--text-1)',
            font: '600 14px var(--font-ui)',
            textAlign: 'center',
          }}
        >
          Você já é assinante Margem+ 🎉 Aproveite todas as análises.
        </div>
      )}

      {error && (
        <Notice tone="error">
          Não foi possível carregar/iniciar a assinatura. Tente de novo.
        </Notice>
      )}

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))',
          gap: 16,
          maxWidth: 720,
          margin: '0 auto',
        }}
      >
        {plans === null && !error
          ? [0, 1].map((i) => (
              <Skeleton key={i} height={320} radius="var(--radius-lg)" />
            ))
          : plans?.map((p) => (
              <PlanCard
                key={p.id}
                plan={p}
                busy={busy === p.id}
                subscribed={isSubscribed}
                onSubscribe={() => subscribe(p.id)}
              />
            ))}
      </div>

      {plans?.length === 0 && !error && (
        <Notice>Nenhum plano disponível no momento.</Notice>
      )}
    </main>
  );
}

function PlanCard({
  plan,
  busy,
  subscribed,
  onSubscribe,
}: {
  plan: Plan;
  busy: boolean;
  subscribed: boolean;
  onSubscribe: () => void;
}) {
  return (
    <div
      style={{
        background: 'var(--bg-1)',
        border: '1px solid var(--border-1)',
        borderRadius: 'var(--radius-lg)',
        padding: 24,
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <div style={{ font: '700 18px var(--font-ui)', color: 'var(--text-1)' }}>
        {plan.name}
      </div>
      {plan.description && (
        <div
          style={{
            font: '400 13px var(--font-ui)',
            color: 'var(--text-3)',
            marginTop: 4,
            lineHeight: 1.4,
          }}
        >
          {plan.description}
        </div>
      )}

      <div style={{ margin: '20px 0 4px', display: 'flex', alignItems: 'baseline', gap: 6 }}>
        <span className="mono" style={{ font: '700 30px var(--font-mono)', color: 'var(--text-1)' }}>
          {money(plan.amountCents, plan.currency)}
        </span>
        <span style={{ font: '400 13px var(--font-ui)', color: 'var(--text-3)' }}>
          {intervalLabel(plan.interval)}
        </span>
      </div>

      <ul style={{ listStyle: 'none', padding: 0, margin: '18px 0 24px', display: 'grid', gap: 10 }}>
        {PERKS.map((perk) => (
          <li
            key={perk}
            style={{
              display: 'flex',
              gap: 8,
              font: '400 13px var(--font-ui)',
              color: 'var(--text-2)',
              lineHeight: 1.4,
            }}
          >
            <span style={{ color: 'var(--green)', flexShrink: 0 }}>✓</span>
            {perk}
          </li>
        ))}
      </ul>

      <button
        type="button"
        onClick={onSubscribe}
        disabled={busy || subscribed}
        style={{
          marginTop: 'auto',
          font: '600 15px var(--font-ui)',
          color: 'var(--green-ink)',
          background: 'var(--green)',
          border: 'none',
          borderRadius: 'var(--radius-md)',
          padding: '12px 16px',
          cursor: busy || subscribed ? 'default' : 'pointer',
          opacity: busy || subscribed ? 0.6 : 1,
        }}
      >
        {subscribed ? 'Você já assina' : busy ? 'Redirecionando…' : 'Assinar'}
      </button>
    </div>
  );
}

function Notice({ children, tone }: { children: React.ReactNode; tone?: 'error' }) {
  return (
    <div
      style={{
        maxWidth: 480,
        margin: '24px auto 0',
        padding: '16px 20px',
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
