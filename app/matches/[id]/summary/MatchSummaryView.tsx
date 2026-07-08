'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  CardMetric,
  Distribution,
  MatchDetail,
  MatchPeriod,
  MatchSummary,
  RefereeSummary,
  getMatchDetail,
  getMatchSummary,
} from '@/lib/api';
import { formatMatchDate, roundLabel, toPercent } from '@/lib/format';
import { useSubscription } from '@/components/SubscriptionProvider';
import { TeamLogo } from '@/components/ui/TeamLogo';
import { Tabs } from '@/components/ui/Tabs';
import { Tag } from '@/components/ui/Tag';
import { Modal } from '@/components/ui/Modal';
import { Skeleton } from '@/components/ui/Skeleton';

type MarketCfg = {
  key: CardMetric;
  tab: string;
  title: string;
  noun: string;
  unit: string; // rótulo da 1ª coluna da tabela (Cartões/Chutes)
  kind: 'card' | 'shot';
};

const MARKETS: MarketCfg[] = [
  { key: 'goals', tab: 'Gols', title: 'Total de gols na partida', noun: 'gols', unit: 'Gols', kind: 'shot' },
  { key: 'totalCards', tab: 'Total', title: 'Total de cartões na partida', noun: 'cartões', unit: 'Cartões', kind: 'card' },
  { key: 'yellowCards', tab: 'Amarelos', title: 'Cartões amarelos na partida', noun: 'amarelos', unit: 'Cartões', kind: 'card' },
  { key: 'redCards', tab: 'Vermelhos', title: 'Cartões vermelhos na partida', noun: 'vermelhos', unit: 'Cartões', kind: 'card' },
  { key: 'shots', tab: 'Chutes', title: 'Total de chutes na partida', noun: 'chutes', unit: 'Chutes', kind: 'shot' },
  { key: 'shotsOnGoal', tab: 'Chutes ao gol', title: 'Chutes ao gol na partida', noun: 'chutes ao gol', unit: 'Chutes', kind: 'shot' },
  { key: 'corners', tab: 'Escanteios', title: 'Total de escanteios na partida', noun: 'escanteios', unit: 'Escanteios', kind: 'shot' },
  { key: 'fouls', tab: 'Faltas', title: 'Total de faltas na partida', noun: 'faltas', unit: 'Faltas', kind: 'shot' },
  { key: 'offsides', tab: 'Impedimentos', title: 'Total de impedimentos na partida', noun: 'impedimentos', unit: 'Impedim.', kind: 'shot' },
  { key: 'saves', tab: 'Defesas', title: 'Defesas do goleiro na partida', noun: 'defesas', unit: 'Defesas', kind: 'shot' },
];

// Nível 1: categoria; nível 2 (chips): mercados dentro dela.
const GROUPS: { key: string; tab: string; markets: CardMetric[] }[] = [
  { key: 'goals', tab: 'Gols', markets: ['goals'] },
  { key: 'cards', tab: 'Cartões', markets: ['totalCards', 'yellowCards', 'redCards'] },
  { key: 'shots', tab: 'Chutes', markets: ['shots', 'shotsOnGoal'] },
  { key: 'corners', tab: 'Escanteios', markets: ['corners'] },
  { key: 'fouls', tab: 'Faltas', markets: ['fouls'] },
  { key: 'offsides', tab: 'Impedimentos', markets: ['offsides'] },
  { key: 'saves', tab: 'Defesas', markets: ['saves'] },
];

/** Componente reutilizável (rota /summary e embutido na aba Análise da partida). */
export function MatchSummaryView({
  id,
  embedded = false,
}: {
  id: string;
  embedded?: boolean;
}) {
  const [detail, setDetail] = useState<MatchDetail | null>(null);
  const [summary, setSummary] = useState<MatchSummary | null>(null);
  const [error, setError] = useState(false);
  const [modal, setModal] = useState(false);
  const [market, setMarket] = useState<CardMetric>('goals');
  const [period, setPeriod] = useState<MatchPeriod | null>(null); // null = jogo todo
  const [summaryLoading, setSummaryLoading] = useState(true);

  useEffect(() => {
    getMatchDetail(id).then(setDetail).catch(() => setError(true));
  }, [id]);

  // resumo recarrega quando muda o período (gols/cartões se recortam por tempo)
  useEffect(() => {
    setSummaryLoading(true);
    getMatchSummary(id, period)
      .then(setSummary)
      .catch(() => setError(true))
      .finally(() => setSummaryLoading(false));
  }, [id, period]);

  const live = detail?.status === 1;

  // AO VIVO: repõe o resumo (parcial + placar) a cada ~25s sem piscar skeleton
  useEffect(() => {
    if (!live) return;
    const t = setInterval(() => {
      getMatchSummary(id, period).then(setSummary).catch(() => {});
      getMatchDetail(id).then(setDetail).catch(() => {});
    }, 25000);
    return () => clearInterval(t);
  }, [live, id, period]);

  const cfg = MARKETS.find((m) => m.key === market)!;
  const group = GROUPS.find((g) => g.markets.includes(market))!;
  const subMarkets = group.markets.map((k) => MARKETS.find((m) => m.key === k)!);
  const dist = summary?.matchTotal?.metrics[market] ?? null;
  // valor REAL do mercado (só jogo finalizado) → previsão × resultado
  const actual =
    summary?.result != null
      ? ((summary.result as unknown as Record<string, number | null | undefined>)[
          market
        ] ?? null)
      : null;
  // só gols e cartões têm minuto → só eles suportam o recorte por tempo
  const supportsPeriod = cfg.kind === 'card' || cfg.key === 'goals';
  const periodName =
    period === 'first' ? '1º tempo' : period === 'second' ? '2º tempo' : null;
  const marketTitle = periodName ? `${cfg.title} — ${periodName}` : cfg.title;

  // ao trocar para um mercado sem período (chutes, etc.), volta pra "jogo todo"
  const selectMarket = (key: CardMetric) => {
    const next = MARKETS.find((m) => m.key === key)!;
    if (!(next.kind === 'card' || next.key === 'goals')) setPeriod(null);
    setMarket(key);
  };

  const inner =
    error ? (
      <Notice tone="error">Não foi possível carregar a análise.</Notice>
    ) : !detail || !summary ? (
      <SummarySkeleton embedded={embedded} />
    ) : (
        <>
          {!embedded && <MatchHeader detail={detail} />}
          {cfg.kind === 'card' && (
            <RefereeCard
              referee={summary.referee}
              metric={market}
              noun={cfg.noun}
            />
          )}

          <Tabs
            tabs={GROUPS.map((g) => g.tab)}
            value={group.tab}
            onChange={(t) =>
              selectMarket(GROUPS.find((g) => g.tab === t)!.markets[0])
            }
          />
          {subMarkets.length > 1 && (
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 22 }}>
              {subMarkets.map((m) => (
                <Tag key={m.key} active={m.key === market} onClick={() => selectMarket(m.key)}>
                  {m.tab}
                </Tag>
              ))}
            </div>
          )}

          {supportsPeriod && (
            <PeriodToggle value={period} onChange={setPeriod} />
          )}

          <ProvenanceNote
            capturedAt={summary.capturedAt}
            finished={summary.result != null}
            kickoffAt={summary.match.kickoffAt}
          />

          {summaryLoading ? (
            <MarketTableSkeleton />
          ) : !dist || dist.sampleSize === 0 ? (
            <Notice>
              Ainda não há histórico suficiente dos dois times para calcular as chances.
            </Notice>
          ) : (
            <>
              <MarketSection
                key={market}
                dist={dist}
                title={marketTitle}
                noun={cfg.noun}
                unit={cfg.unit}
                actual={actual}
                live={live}
                homeTeam={detail.homeTeam}
                awayTeam={detail.awayTeam}
                homeDist={summary.home.metrics[market]}
                awayDist={summary.away.metrics[market]}
                onExplain={() => setModal(true)}
              />
              {market === 'goals' && summary.matchTotal && (
                <BttsCard p={summary.matchTotal.bothTeamsScore} />
              )}
              <Modal
                open={modal}
                title="Como calculamos"
                onClose={() => setModal(false)}
              >
                <Explanation
                  detail={detail}
                  summary={summary}
                  dist={dist}
                  metric={market}
                  noun={cfg.noun}
                />
              </Modal>
            </>
          )}
        </>
      );

  if (embedded) return <>{inner}</>;
  return (
    <main style={{ maxWidth: 640, margin: '0 auto', padding: '28px 24px 80px' }}>
      <Link
        href="/"
        style={{
          font: '500 13px var(--font-ui)',
          color: 'var(--text-3)',
          borderBottom: '1px solid var(--border-2)',
        }}
      >
        ‹ Voltar às partidas
      </Link>
      {inner}
    </main>
  );
}

/* ---------- Header ---------- */

function MatchHeader({ detail }: { detail: MatchDetail }) {
  const round = roundLabel(detail.round);
  return (
    <div
      style={{
        background: 'var(--bg-1)',
        border: '1px solid var(--border-1)',
        borderRadius: 'var(--radius-lg)',
        padding: 22,
        margin: '20px 0 24px',
      }}
    >
      <div
        style={{
          font: '400 12px var(--font-ui)',
          color: 'var(--text-3)',
          marginBottom: 16,
        }}
      >
        {detail.competition.name}
        {round && (
          <span style={{ color: 'var(--green)', fontWeight: 600 }}> · {round}</span>
        )}
      </div>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr auto 1fr',
          alignItems: 'center',
          gap: 14,
        }}
      >
        <TeamSide team={detail.homeTeam} align="right" />
        <span style={{ font: '400 14px var(--font-mono)', color: 'var(--text-3)' }}>×</span>
        <TeamSide team={detail.awayTeam} align="left" />
      </div>
      <div
        style={{
          marginTop: 16,
          textAlign: 'center',
          font: '400 12px var(--font-mono)',
          color: 'var(--text-3)',
        }}
      >
        {formatMatchDate(detail.kickoffAt)}
      </div>
    </div>
  );
}

function TeamSide({
  team,
  align,
}: {
  team: MatchDetail['homeTeam'];
  align: 'left' | 'right';
}) {
  const logo = <TeamLogo src={team.logoUrl} name={team.name} size={26} />;
  const name = (
    <span style={{ font: '700 18px var(--font-ui)', color: 'var(--text-1)' }}>
      {team.name}
    </span>
  );
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        justifyContent: align === 'right' ? 'flex-end' : 'flex-start',
      }}
    >
      {align === 'right' ? (
        <>
          {name}
          {logo}
        </>
      ) : (
        <>
          {logo}
          {name}
        </>
      )}
    </div>
  );
}

/* ---------- Árbitro ---------- */

function RefereeCard({
  referee,
  metric,
  noun,
}: {
  referee: RefereeSummary | null;
  metric: CardMetric;
  noun: string;
}) {
  if (!referee) {
    return (
      <p style={{ margin: '0 0 24px', font: '400 13px var(--font-ui)', color: 'var(--text-3)' }}>
        Árbitro ainda não definido para esta partida.
      </p>
    );
  }
  const mean = Math.round(referee.metrics[metric].mean * 10) / 10;
  const low = referee.sampleSize < 5;
  const games = `${referee.sampleSize} ${referee.sampleSize === 1 ? 'jogo' : 'jogos'}`;
  return (
    <div
      style={{
        background: 'var(--bg-1)',
        border: '1px solid var(--border-1)',
        borderRadius: 'var(--radius-md)',
        padding: '14px 18px',
        margin: '0 0 24px',
      }}
    >
      <div style={{ font: '600 11px var(--font-ui)', color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
        Árbitro
      </div>
      <div style={{ font: '600 15px var(--font-ui)', color: 'var(--text-1)', margin: '4px 0 0' }}>
        {referee.name}
      </div>
      <div style={{ font: '400 14px var(--font-ui)', color: 'var(--text-2)', margin: '8px 0 0' }}>
        Costuma dar{' '}
        <strong style={{ color: 'var(--green)' }}>
          cerca de {ptNum(mean)} {noun}
        </strong>{' '}
        por jogo
      </div>
      <div style={{ font: '400 12px var(--font-ui)', color: low ? 'var(--amber)' : 'var(--text-3)', margin: '2px 0 0' }}>
        Baseado em {games}
        {low ? ' — referência baixa' : ''}
      </div>
    </div>
  );
}

/* ---------- Skeletons ---------- */

/** Só a tabela do mercado (usado ao recarregar por período). */
function MarketTableSkeleton() {
  return (
    <section>
      <Skeleton width={220} height={18} style={{ marginBottom: 8 }} />
      <Skeleton width={260} height={12} style={{ marginBottom: 20 }} />
      <div style={{ display: 'grid', gap: 16 }}>
        {Array.from({ length: 5 }, (_, i) => (
          <div
            key={i}
            style={{
              display: 'grid',
              gridTemplateColumns: '88px 1fr 1fr',
              gap: 12,
              alignItems: 'center',
            }}
          >
            <Skeleton width={40} height={16} />
            <Skeleton height={8} radius={4} />
            <Skeleton height={8} radius={4} />
          </div>
        ))}
      </div>
    </section>
  );
}

/** Esqueleto da página inteira de análise (carregamento inicial). */
function SummarySkeleton({ embedded = false }: { embedded?: boolean }) {
  return (
    <div>
      {/* header da partida (só quando não embutido) */}
      {!embedded && (
        <div
          style={{
            background: 'var(--bg-1)',
            border: '1px solid var(--border-1)',
            borderRadius: 'var(--radius-lg)',
            padding: 22,
            margin: '20px 0 24px',
          }}
        >
          <Skeleton width={160} height={12} style={{ marginBottom: 16 }} />
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr auto 1fr',
              alignItems: 'center',
              gap: 14,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, justifyContent: 'flex-end' }}>
              <Skeleton width={90} height={18} />
              <Skeleton width={26} height={26} circle />
            </div>
            <Skeleton width={12} height={14} />
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Skeleton width={26} height={26} circle />
              <Skeleton width={90} height={18} />
            </div>
          </div>
          <Skeleton width={180} height={12} style={{ margin: '16px auto 0' }} />
        </div>
      )}

      {/* abas de grupo */}
      <div style={{ display: 'flex', gap: 16, marginBottom: 22 }}>
        {[48, 60, 62, 84].map((w, i) => (
          <Skeleton key={i} width={w} height={16} />
        ))}
      </div>

      <MarketTableSkeleton />
    </div>
  );
}

/* ---------- Procedência da previsão ---------- */

function shortDate(iso: string, withTime = false): string {
  const d = new Date(iso);
  return d.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: '2-digit',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  });
}

/**
 * Deixa claro de onde vem a previsão: congelada (snapshot) num jogo pré-apito,
 * reconstruída (as-of) num jogo já encerrado, ou prévia ao vivo.
 */
function ProvenanceNote({
  capturedAt,
  finished,
  kickoffAt,
}: {
  capturedAt: string | null;
  finished: boolean;
  kickoffAt: string;
}) {
  let text: string;
  let mark: string;
  if (capturedAt) {
    mark = '🔒';
    text = `Análise feita em: ${shortDate(capturedAt, true)}`;
  } else if (finished) {
    mark = '↺';
    text = `Reconstruída com o histórico até ${shortDate(kickoffAt)} — não usa o próprio resultado.`;
  } else {
    mark = '•';
    text = 'Prévia — recalculada com o histórico até agora.';
  }
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        font: '400 12px var(--font-ui)',
        color: 'var(--text-3)',
        margin: '0 0 18px',
      }}
    >
      <span aria-hidden style={{ opacity: 0.8 }}>
        {mark}
      </span>
      <span>{text}</span>
    </div>
  );
}

/* ---------- Toggle de período (1º/2º tempo) ---------- */

function PeriodToggle({
  value,
  onChange,
}: {
  value: MatchPeriod | null;
  onChange: (p: MatchPeriod | null) => void;
}) {
  const opts: { label: string; val: MatchPeriod | null }[] = [
    { label: 'Jogo todo', val: null },
    { label: '1º tempo', val: 'first' },
    { label: '2º tempo', val: 'second' },
  ];
  return (
    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 22 }}>
      {opts.map((o) => (
        <Tag key={o.label} active={value === o.val} onClick={() => onChange(o.val)}>
          {o.label}
        </Tag>
      ))}
    </div>
  );
}

/* ---------- Ambos Marcam (BTTS) ---------- */

function BttsCard({ p }: { p: number }) {
  const yes = Math.round(p * 100);
  const no = 100 - yes;
  return (
    <div
      style={{
        marginTop: 24,
        background: 'var(--bg-1)',
        border: '1px solid var(--border-1)',
        borderRadius: 'var(--radius-md)',
        padding: '16px 18px',
      }}
    >
      <h2 style={{ font: '600 16px var(--font-ui)', color: 'var(--text-1)', margin: '0 0 4px' }}>
        Ambos marcam
      </h2>
      <p style={{ font: '400 13px var(--font-ui)', color: 'var(--text-3)', margin: '0 0 14px' }}>
        A chance dos dois times marcarem na partida.
      </p>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <BttsSide label="Sim" p={yes} highlight={yes >= no} />
        <BttsSide label="Não" p={no} highlight={no > yes} />
      </div>
    </div>
  );
}

function BttsSide({ label, p, highlight }: { label: string; p: number; highlight: boolean }) {
  const color = highlight ? 'var(--green)' : 'var(--text-2)';
  return (
    <div
      style={{
        border: '1px solid var(--border-1)',
        borderRadius: 'var(--radius-sm)',
        padding: '12px 14px',
        background: 'var(--bg-2)',
      }}
    >
      <div style={{ font: '400 13px var(--font-ui)', color: 'var(--text-3)', marginBottom: 4 }}>
        {label}
      </div>
      <div className="mono" style={{ font: '700 22px var(--font-mono)', color }}>
        {p}%
      </div>
    </div>
  );
}

/* ---------- Mercado: Total de cartões ---------- */

interface Line {
  threshold: number; // X.5
  under: number; // chance de MENOS
  over: number; // chance de MAIS
  wLow: number; // piso Wilson de pUnder (conservador p/ o MENOS)
  wHigh: number; // teto Wilson de pUnder → piso de pOver = 1 - wHigh
}

function buildLines(dist: Distribution): Line[] {
  return dist.cdf
    .map((p) => ({
      threshold: p.value - 0.5,
      under: p.pUnder,
      over: 1 - p.pUnder,
      wLow: p.wilsonLow,
      wHigh: p.wilsonHigh,
    }))
    // corta extremos triviais (0% e 100%) para focar no que decide
    .filter((l) => l.over > 0.02 && l.over < 0.985);
}

/**
 * Odd mínima que vale a pena, a partir de uma probabilidade CONSERVADORA (piso
 * Wilson): odd justa = 1/p. Se p é baixo demais (odd > 20), não é aposta realista.
 */
function minOdd(pSafe: number): string | null {
  if (pSafe <= 0) return null;
  const odd = 1 / pSafe;
  if (odd > 20) return null;
  return odd.toFixed(2).replace('.', ',');
}

/**
 * Zona de decisão: as linhas perto do 50/50 (over entre 25% e 75%), onde o
 * resultado realmente se define. Teto de MAX linhas centradas na virada de 50%,
 * pra não poluir; se a banda for curta demais, mostra uma janela mínima de 5.
 */
function focusLines(lines: Line[]): Line[] {
  const MAX = 7;
  const MIN = 5;
  // índice da virada (1ª linha com over ≤ 50%) — o "centro" da distribuição
  const idx = lines.findIndex((l) => l.over <= 0.5);
  const center = idx === -1 ? Math.floor(lines.length / 2) : idx;
  const window = (size: number) => {
    const start = Math.max(0, Math.min(center - Math.floor(size / 2), lines.length - size));
    return lines.slice(Math.max(0, start), Math.max(0, start) + size);
  };
  const band = lines.filter((l) => l.over >= 0.25 && l.over <= 0.75);
  if (band.length > MAX) return window(MAX);
  if (band.length >= 3) return band;
  return window(Math.min(MIN, lines.length));
}

function ptNum(n: number): string {
  return String(n).replace('.', ',');
}

/** Previsão × resultado: mostra o que saiu (ou o parcial, ao vivo) e se está na
 *  faixa que prevíamos. Ao vivo → parcial, sem veredito (jogo não acabou). */
function ResultBanner({
  actual,
  dist,
  noun,
  live,
}: {
  actual: number;
  dist: Distribution;
  noun: string;
  live: boolean;
}) {
  const lo = Math.min(mostLikely(dist), medianTotal(dist));
  const hi = Math.max(mostLikely(dist), medianTotal(dist));
  const range = lo === hi ? `${lo}` : `${lo}–${hi}`;
  const within = actual >= lo && actual <= hi;
  const verdict = within
    ? 'dentro do previsto'
    : actual > hi
      ? 'acima do previsto'
      : 'abaixo do previsto';
  const color = live ? 'var(--blue)' : within ? 'var(--green)' : 'var(--amber)';
  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: 12,
        background: 'var(--bg-2)',
        border: `1px solid ${
          live ? 'var(--blue)' : within ? 'var(--green)' : 'var(--border-2)'
        }`,
        borderRadius: 'var(--radius-md)',
        padding: '12px 14px',
        marginBottom: 18,
      }}
    >
      <div>
        <div style={{ font: '600 11px var(--font-ui)', color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
          {live ? 'Parcial · ao vivo' : 'Resultado real'}
        </div>
        <div style={{ font: '400 12px var(--font-ui)', color, marginTop: 3 }}>
          {live
            ? `${actual} até agora · prevíamos ${range}`
            : `${within ? '✓ ' : '• '}${verdict} (prevíamos ${range})`}
        </div>
      </div>
      <div
        className="mono"
        style={{ font: '700 26px var(--font-mono)', color: 'var(--text-1)', flexShrink: 0 }}
      >
        {actual}
      </div>
    </div>
  );
}

const fmtMean = (n: number) => n.toFixed(1).replace('.', ',');

/**
 * Contribuição de cada time (média histórica dos PRÓPRIOS jogos) e a soma que vira
 * o total da partida. Deixa explícito que Espanha entra com os chutes DELA, não os
 * da partida — e que o total é casa + fora. Lado maior fica verde.
 */
function TeamBreakdown({
  noun,
  homeTeam,
  awayTeam,
  homeDist,
  awayDist,
}: {
  noun: string;
  homeTeam: MatchDetail['homeTeam'];
  awayTeam: MatchDetail['awayTeam'];
  homeDist: Distribution;
  awayDist: Distribution;
}) {
  if (!homeDist?.sampleSize || !awayDist?.sampleSize) return null;
  const h = homeDist.mean;
  const a = awayDist.mean;
  const max = Math.max(h, a, 0.01);
  return (
    <div
      style={{
        border: '1px solid var(--border-1)',
        borderRadius: 'var(--radius-md)',
        padding: '14px 16px',
        marginBottom: 18,
        background: 'var(--bg-1)',
      }}
    >
      <div
        style={{
          font: '700 11px var(--font-ui)',
          letterSpacing: '0.06em',
          textTransform: 'uppercase',
          color: 'var(--text-3)',
          marginBottom: 12,
        }}
      >
        {noun.charAt(0).toUpperCase() + noun.slice(1)} por time · média de cada um
      </div>
      <div style={{ display: 'grid', gap: 10 }}>
        <TeamMeanRow team={homeTeam} mean={h} games={homeDist.sampleSize} max={max} bigger={h >= a} />
        <TeamMeanRow team={awayTeam} mean={a} games={awayDist.sampleSize} max={max} bigger={a > h} />
      </div>
      <div
        style={{
          marginTop: 12,
          paddingTop: 12,
          borderTop: '1px solid var(--border-1)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'baseline',
          gap: 8,
        }}
      >
        <span style={{ font: '400 13px var(--font-ui)', color: 'var(--text-3)' }}>
          Somados, esperamos no total
        </span>
        <span className="mono" style={{ font: '700 16px var(--font-mono)', color: 'var(--text-1)', whiteSpace: 'nowrap' }}>
          ≈ {fmtMean(h + a)} {noun}
        </span>
      </div>
    </div>
  );
}

function TeamMeanRow({
  team,
  mean,
  games,
  max,
  bigger,
}: {
  team: MatchDetail['homeTeam'];
  mean: number;
  games: number;
  max: number;
  bigger: boolean;
}) {
  const pct = Math.round((mean / max) * 100);
  const color = bigger ? 'var(--green)' : 'var(--text-2)';
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'minmax(84px, 132px) 1fr auto',
        alignItems: 'center',
        gap: 12,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
        <TeamLogo src={team.logoUrl} name={team.name} size={18} />
        <span
          style={{
            font: '600 14px var(--font-ui)',
            color: 'var(--text-1)',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {team.name}
        </span>
      </div>
      <div style={{ height: 6, borderRadius: 3, background: 'var(--bg-3)', overflow: 'hidden' }}>
        <div style={{ width: `${pct}%`, height: '100%', background: color }} />
      </div>
      <span className="mono" style={{ font: '600 13px var(--font-mono)', color, whiteSpace: 'nowrap' }}>
        {fmtMean(mean)}
        <span style={{ color: 'var(--text-3)', fontWeight: 400 }}> · {games}j</span>
      </span>
    </div>
  );
}

function MarketSection({
  dist,
  title,
  noun,
  unit,
  actual,
  live,
  homeTeam,
  awayTeam,
  homeDist,
  awayDist,
  onExplain,
}: {
  dist: Distribution;
  title: string;
  noun: string;
  unit: string;
  actual: number | null;
  live: boolean;
  homeTeam: MatchDetail['homeTeam'];
  awayTeam: MatchDetail['awayTeam'];
  homeDist: Distribution;
  awayDist: Distribution;
  onExplain: () => void;
}) {
  const [showAll, setShowAll] = useState(false);
  const { isSubscribed } = useSubscription();
  const lines = buildLines(dist);
  const focus = focusLines(lines);
  const shown = showAll ? lines : focus;
  const hidden = lines.length - focus.length;
  return (
    <section>
      {actual != null && (
        <ResultBanner actual={actual} dist={dist} noun={noun} live={live} />
      )}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'baseline',
          marginBottom: 4,
        }}
      >
        <h2 style={{ font: '600 16px var(--font-ui)', color: 'var(--text-1)', margin: 0 }}>
          {title}
        </h2>
        <button
          type="button"
          onClick={onExplain}
          style={{
            background: 'none',
            border: 'none',
            color: 'var(--text-3)',
            font: '500 12px var(--font-ui)',
            borderBottom: '1px dashed var(--text-3)',
            cursor: 'pointer',
            padding: 0,
          }}
        >
          como calculamos?
        </button>
      </div>
      <p style={{ font: '400 13px var(--font-ui)', color: 'var(--text-3)', margin: '0 0 18px' }}>
        A chance de sair mais ou menos {noun} que cada número — e a{' '}
        <strong style={{ color: 'var(--text-2)', fontWeight: 600 }}>
          odd mínima
        </strong>{' '}
        pra valer a pena (vale ≥).
      </p>

      <TeamBreakdown
        noun={noun}
        homeTeam={homeTeam}
        awayTeam={awayTeam}
        homeDist={homeDist}
        awayDist={awayDist}
      />

      {lines.length === 0 ? (
        <p style={{ font: '400 14px var(--font-ui)', color: 'var(--text-3)', margin: 0 }}>
          {noun.charAt(0).toUpperCase() + noun.slice(1)} são raros nesse confronto —
          quase sempre nenhum.
        </p>
      ) : (
        <>
          <div style={{ display: 'grid', gap: 8 }}>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '88px 1fr 1fr',
                gap: 12,
                font: '700 11px var(--font-ui)',
                letterSpacing: '0.06em',
                color: 'var(--green)',
                textTransform: 'uppercase',
                padding: '0 4px',
              }}
            >
              <span>{unit}</span>
              <span>Menos de</span>
              <span>Mais de</span>
            </div>
            {shown.map((l) => (
              <LineRow key={l.threshold} line={l} />
            ))}
          </div>

          {!isSubscribed && <OddsPaywall />}

          {hidden > 0 && (
            <button
              type="button"
              onClick={() => setShowAll((v) => !v)}
              style={{
                marginTop: 12,
                background: 'none',
                border: 'none',
                color: 'var(--text-3)',
                font: '500 12px var(--font-ui)',
                borderBottom: '1px dashed var(--text-3)',
                cursor: 'pointer',
                padding: 0,
              }}
            >
              {showAll ? 'ver menos' : `ver todas as ${lines.length} linhas`}
            </button>
          )}

          <p
            style={{
              margin: '20px 0 0',
              font: '400 15px/1.6 var(--font-ui)',
              color: 'var(--text-2)',
            }}
          >
            <CenterPhrase dist={dist} noun={noun} />
          </p>
        </>
      )}
    </section>
  );
}

/** CTA de assinatura mostrado sob as linhas quando as odds estão travadas. */
function OddsPaywall() {
  return (
    <Link
      href="/planos"
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        marginTop: 12,
        padding: '12px 14px',
        borderRadius: 'var(--radius-md)',
        border: '1px solid var(--border-1)',
        background: 'rgba(34,197,94,0.06)',
      }}
    >
      <span style={{ fontSize: 16 }} aria-hidden>
        🔒
      </span>
      <span style={{ flex: 1, font: '500 13px var(--font-ui)', color: 'var(--text-2)', lineHeight: 1.4 }}>
        As chances são grátis. Assine para ver a{' '}
        <strong style={{ color: 'var(--text-1)', fontWeight: 600 }}>odd de valor</strong>{' '}
        (vale a partir de) de cada linha.
      </span>
      <span
        style={{
          font: '600 13px var(--font-ui)',
          color: 'var(--green-ink)',
          background: 'var(--green)',
          borderRadius: 'var(--radius-sm)',
          padding: '7px 12px',
          whiteSpace: 'nowrap',
        }}
      >
        Assinar
      </span>
    </Link>
  );
}

function LineRow({ line }: { line: Line }) {
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: '88px 1fr 1fr',
        gap: 12,
        alignItems: 'center',
        padding: '10px 4px',
        borderTop: '1px solid var(--border-1)',
      }}
    >
      <span className="mono" style={{ font: '600 15px var(--font-mono)', color: 'var(--text-2)' }}>
        {ptNum(line.threshold)}
      </span>
      <Chance p={line.under} minOdd={minOdd(line.wLow)} />
      <Chance p={line.over} minOdd={minOdd(1 - line.wHigh)} />
    </div>
  );
}

// Faixas de confiança: verde ≥59% · amarelo 30–59% · vermelho <30%
function chanceColor(p: number): string {
  if (p >= 0.59) return 'var(--green)';
  if (p >= 0.3) return 'var(--amber)';
  return 'var(--red)';
}

function Chance({ p, minOdd }: { p: number; minOdd: string | null }) {
  const { isSubscribed } = useSubscription();
  const color = chanceColor(p);
  const locked = !isSubscribed; // a % é grátis; a odd de valor é premium
  return (
    <div style={{ display: 'grid', gap: 3 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div
          style={{
            flex: 1,
            height: 6,
            borderRadius: 3,
            background: 'var(--bg-3)',
            overflow: 'hidden',
          }}
        >
          <div
            style={{ width: `${Math.round(p * 100)}%`, height: '100%', background: color }}
          />
        </div>
        <span
          className="mono"
          style={{
            font: '600 14px var(--font-mono)',
            color,
            width: 40,
            textAlign: 'right',
          }}
        >
          {toPercent(p)}
        </span>
      </div>
      <span
        className="mono"
        style={{
          font: '500 11px var(--font-mono)',
          color: 'var(--text-3)',
          textAlign: 'right',
          minHeight: 14,
          filter: locked && minOdd ? 'blur(4px)' : undefined,
          userSelect: locked ? 'none' : undefined,
        }}
        aria-hidden={locked && !!minOdd}
      >
        {minOdd ? `vale ≥ ${locked ? '0,00' : minOdd}` : ''}
      </span>
    </div>
  );
}

/* ---------- Modal: explicação ---------- */

function mostLikely(dist: Distribution): number {
  let best = { k: 0, v: -1 };
  for (const [k, v] of Object.entries(dist.perGame)) {
    if (v > best.v) best = { k: Number(k), v };
  }
  return best.k;
}

// mediana: menor total cujo acumulado (P ≤ m) já passa de 50%
function medianTotal(dist: Distribution): number {
  const pt = dist.cdf.find((p) => p.pUnder >= 0.5);
  return pt ? pt.value - 1 : mostLikely(dist);
}

/** Faixa central (moda → mediana), tolerante à distribuição distorcida. */
function CenterPhrase({ dist, noun }: { dist: Distribution; noun: string }) {
  const lo = Math.min(mostLikely(dist), medianTotal(dist));
  const hi = Math.max(mostLikely(dist), medianTotal(dist));
  const green = { color: 'var(--green)' };
  return (
    <>
      O total costuma ficar{' '}
      {lo === hi ? (
        <strong style={green}>
          em torno de {lo} {noun}
        </strong>
      ) : (
        <strong style={green}>
          entre {lo} e {hi} {noun}
        </strong>
      )}{' '}
      — mas a chance se espalha pelos números ao redor. Não é só uma média:
      olhamos jogo a jogo.
    </>
  );
}

function pooledCounts(
  summary: MatchSummary,
  metric: CardMetric,
): Record<number, number> {
  const out: Record<number, number> = {};
  const add = (pg: Record<string, number>) => {
    for (const [k, v] of Object.entries(pg)) out[Number(k)] = (out[Number(k)] ?? 0) + v;
  };
  add(summary.home.metrics[metric].perGame);
  add(summary.away.metrics[metric].perGame);
  return out;
}

/** Valor mais frequente (moda) de um mapa contagem→frequência. */
function modeOf(counts: Record<number, number>): number {
  let best = { k: 0, v: -1 };
  for (const [k, v] of Object.entries(counts)) {
    if (v > best.v) best = { k: Number(k), v };
  }
  return best.k;
}

/** Janela contígua de `size` valores centrada em `center`, dentro de [lo, hi]. */
function windowRange(
  lo: number,
  hi: number,
  center: number,
  size: number,
): [number, number] {
  if (hi - lo + 1 <= size) return [lo, hi];
  let start = Math.max(lo, center - Math.floor(size / 2));
  start = Math.min(start, hi - size + 1);
  return [start, start + size - 1];
}

function Explanation({
  detail,
  summary,
  dist,
  metric,
  noun,
}: {
  detail: MatchDetail;
  summary: MatchSummary;
  dist: Distribution;
  metric: CardMetric;
  noun: string;
}) {
  const [showAll, setShowAll] = useState(false);
  const home = summary.home;
  const away = summary.away;
  const counts = pooledCounts(summary, metric);
  const Noun = noun.charAt(0).toUpperCase() + noun.slice(1);
  // amostra correta do mercado (cartões e chutes têm nº de jogos diferentes)
  const homeGames = home.metrics[metric].sampleSize;
  const awayGames = away.metrics[metric].sampleSize;
  const totalGames = homeGames + awayGames;
  const maxN = Math.max(1, ...Object.values(counts));
  // faixa observada (valores com pelo menos 1 jogo) e janela compacta na moda
  const observed = Object.keys(counts)
    .map(Number)
    .filter((k) => (counts[k] ?? 0) > 0);
  const lo = observed.length ? Math.min(...observed) : 0;
  const hi = observed.length ? Math.max(...observed) : 0;
  const [wStart, wEnd] = windowRange(lo, hi, modeOf(counts), 8);
  const rowStart = showAll ? lo : wStart;
  const rowEnd = showAll ? hi : wEnd;
  const rowKeys: number[] = [];
  for (let k = rowStart; k <= rowEnd; k++) rowKeys.push(k);
  const hasHidden = hi - lo + 1 > wEnd - wStart + 1;

  return (
    <div style={{ display: 'grid', gap: 16, font: '400 14px/1.6 var(--font-ui)', color: 'var(--text-2)' }}>
      <p style={{ margin: 0 }}>
        Olhamos <strong style={{ color: 'var(--text-1)' }}>o histórico de {noun} dos dois
        times</strong> e combinamos para estimar o total da partida.
      </p>

      <div style={{ display: 'grid', gap: 8 }}>
        <TeamStat name={detail.homeTeam.name} mean={home.metrics[metric].mean} games={homeGames} />
        <TeamStat name={detail.awayTeam.name} mean={away.metrics[metric].mean} games={awayGames} />
      </div>

      <div>
        <div style={{ font: '600 12px var(--font-ui)', color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 10 }}>
          Total de {noun} mais provável na partida
        </div>
        <DistBars dist={dist} />
        <p style={{ margin: '12px 0 0', font: '400 14px/1.6 var(--font-ui)', color: 'var(--text-2)' }}>
          <CenterPhrase dist={dist} noun={noun} />
        </p>
      </div>

      <div>
        <div style={{ font: '600 12px var(--font-ui)', color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 4 }}>
          O que usamos no cálculo
        </div>
        <p style={{ margin: '0 0 10px', font: '400 12px var(--font-ui)', color: 'var(--text-3)' }}>
          {Noun} por time em cada jogo, nos {totalGames} jogos analisados.
        </p>
        <div style={{ display: 'grid', gap: 4 }}>
          {rowKeys.map((k) => (
            <CountRow key={k} k={k} n={counts[k] ?? 0} maxN={maxN} noun={noun} />
          ))}
        </div>
        {hasHidden && (
          <button
            type="button"
            onClick={() => setShowAll((v) => !v)}
            style={{
              marginTop: 10,
              background: 'none',
              border: 'none',
              color: 'var(--text-3)',
              font: '500 12px var(--font-ui)',
              borderBottom: '1px dashed var(--text-3)',
              cursor: 'pointer',
              padding: 0,
            }}
          >
            {showAll ? 'ver menos' : 'ver todos os valores'}
          </button>
        )}
      </div>

      <p style={{ margin: 0, font: '400 13px/1.6 var(--font-ui)', color: 'var(--text-3)' }}>
        {Math.min(homeGames, awayGames) < 6
          ? 'Poucos jogos analisados — a confiança ainda é baixa.'
          : 'Amostra razoável.'}{' '}
        Assumimos que os {noun} dos dois times acontecem de forma independente.
      </p>
    </div>
  );
}

function singularize(noun: string): string {
  // singulariza a 1ª palavra (o plural mora nela: "chutes ao gol" → "chute ao gol")
  const [first, ...rest] = noun.split(' ');
  const s = first.endsWith('ões')
    ? first.slice(0, -3) + 'ão'
    : first.endsWith('s')
      ? first.slice(0, -1)
      : first;
  return [s, ...rest].join(' ');
}

function CountRow({
  k,
  n,
  maxN,
  noun,
}: {
  k: number;
  n: number;
  maxN: number;
  noun: string;
}) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
      <span className="mono" style={{ font: '500 13px var(--font-mono)', color: 'var(--text-3)', width: 96 }}>
        {k} {k === 1 ? singularize(noun) : noun}
      </span>
      <div style={{ flex: 1, height: 6, borderRadius: 3, background: 'var(--bg-3)', overflow: 'hidden' }}>
        <div style={{ width: `${Math.round((n / maxN) * 100)}%`, height: '100%', background: n > 0 ? 'var(--green)' : 'transparent' }} />
      </div>
      <span className="mono" style={{ font: '600 13px var(--font-mono)', color: n > 0 ? 'var(--text-2)' : 'var(--text-3)', width: 56, textAlign: 'right' }}>
        {n} {n === 1 ? 'jogo' : 'jogos'}
      </span>
    </div>
  );
}

function TeamStat({ name, mean, games }: { name: string; mean: number; games: number }) {
  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: 10,
        background: 'var(--bg-2)',
        border: '1px solid var(--border-1)',
        borderRadius: 'var(--radius-md)',
        padding: '10px 12px',
      }}
    >
      <span
        style={{
          color: 'var(--text-1)',
          font: '500 14px var(--font-ui)',
          minWidth: 0,
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        }}
      >
        {name}
      </span>
      <span
        className="mono"
        style={{
          color: 'var(--text-2)',
          font: '500 13px var(--font-mono)',
          flexShrink: 0,
          whiteSpace: 'nowrap',
        }}
      >
        {ptNum(Math.round(mean * 10) / 10)} por jogo · {games} jogos
      </span>
    </div>
  );
}

function DistBars({ dist }: { dist: Distribution }) {
  const all = Object.entries(dist.perGame)
    .map(([k, v]) => ({ k: Number(k), v }))
    .sort((a, b) => a.k - b.k);
  const max = Math.max(...all.map((e) => e.v), 0.0001);
  // alinha o gráfico à MESMA zona de decisão da tabela (não mostra as caudas)
  const focus = focusLines(buildLines(dist));
  let entries = all;
  if (focus.length) {
    const lo = Math.floor(Math.min(...focus.map((f) => f.threshold)));
    const hi = Math.ceil(Math.max(...focus.map((f) => f.threshold)));
    const win = all.filter((e) => e.k >= lo && e.k <= hi);
    if (win.length >= 2) entries = win;
  }
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, height: 90 }}>
      {entries.map((e) => (
        <div key={e.k} style={{ flex: 1, minWidth: 0, display: 'grid', gap: 4, justifyItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'flex-end', height: 64, width: '100%' }}>
            <div
              style={{
                width: '100%',
                height: `${Math.max(3, (e.v / max) * 64)}px`,
                background: 'var(--green)',
                borderRadius: '3px 3px 0 0',
                opacity: 0.85,
              }}
            />
          </div>
          <span className="mono" style={{ font: '500 11px var(--font-mono)', color: 'var(--text-3)' }}>
            {e.k}
          </span>
        </div>
      ))}
    </div>
  );
}

/* ---------- util ---------- */

function Notice({ children, tone }: { children: React.ReactNode; tone?: 'error' }) {
  return (
    <div
      style={{
        marginTop: 24,
        padding: '32px 20px',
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
