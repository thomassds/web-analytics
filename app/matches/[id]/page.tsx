'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  CardKind,
  MatchDetail,
  MatchOpportunity,
  PlayerRef,
  Side,
  TeamRef,
  getMatchDetail,
  listMatchOpportunities,
} from '@/lib/api';
import { formatMatchDate, roundLabel } from '@/lib/format';
import { fmtOdd, fmtPercent, pickLabel } from '@/lib/markets';
import { useSubscription } from '@/components/SubscriptionProvider';
import { Badge } from '@/components/ui/Badge';
import { Tabs } from '@/components/ui/Tabs';
import { Avatar } from '@/components/ui/Avatar';
import { TeamLogo } from '@/components/ui/TeamLogo';
import { Skeleton } from '@/components/ui/Skeleton';
import { MatchSummaryView } from './summary/MatchSummaryView';

const TABS = ['Escalação', 'Gols', 'Estatísticas', 'Cartões'] as const;

export default function MatchPage({ params }: { params: { id: string } }) {
  const [match, setMatch] = useState<MatchDetail | null>(null);
  const [error, setError] = useState(false);
  const [top, setTop] = useState<'oportunidades' | 'analise' | 'partida'>(
    'oportunidades',
  );
  const [subTab, setSubTab] = useState<string>('Escalação');
  const [pickedTop, setPickedTop] = useState(false); // usuário já escolheu manualmente

  useEffect(() => {
    getMatchDetail(params.id)
      .then(setMatch)
      .catch(() => setError(true));
  }, [params.id]);

  // AO VIVO: repõe o detalhe (placar/minuto/eventos) a cada ~25s
  useEffect(() => {
    if (match?.status !== 1) return;
    const t = setInterval(() => {
      getMatchDetail(params.id).then(setMatch).catch(() => {});
    }, 25000);
    return () => clearInterval(t);
  }, [match?.status, params.id]);

  // aba default por status, até o usuário mexer: ao vivo → Partida; agendado →
  // Oportunidades (o destaque do jogo que vem); encerrado/cancelado → Análise
  useEffect(() => {
    if (match && !pickedTop) {
      setTop(
        match.status === 1
          ? 'partida'
          : match.status === 0
            ? 'oportunidades'
            : 'analise',
      );
    }
  }, [match, pickedTop]);

  // rótulo da aba "Partida" muda pelo status
  const partidaLabel =
    match?.status === 1
      ? 'Ao Vivo'
      : match?.status === 2
        ? 'Histórico'
        : 'Partida';

  return (
    <main style={{ maxWidth: 720, margin: '0 auto', padding: '28px 24px 80px' }}>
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

      {error ? (
        <Notice tone="error">Não foi possível carregar a partida.</Notice>
      ) : !match ? (
        <MatchDetailSkeleton />
      ) : (
        <>
          <SummaryCard match={match} />

          <Tabs
            tabs={['Oportunidades', 'Análise', partidaLabel]}
            value={
              top === 'oportunidades'
                ? 'Oportunidades'
                : top === 'analise'
                  ? 'Análise'
                  : partidaLabel
            }
            onChange={(t) => {
              setPickedTop(true);
              setTop(
                t === 'Oportunidades'
                  ? 'oportunidades'
                  : t === 'Análise'
                    ? 'analise'
                    : 'partida',
              );
            }}
          />

          {top === 'oportunidades' ? (
            <MatchOpportunities matchId={params.id} />
          ) : top === 'analise' ? (
            <MatchSummaryView id={params.id} embedded />
          ) : (
            <>
              <Tabs tabs={[...TABS]} value={subTab} onChange={setSubTab} />
              {subTab === 'Escalação' && <Lineup match={match} />}
              {subTab === 'Gols' && <Goals match={match} />}
              {subTab === 'Estatísticas' && <Stats match={match} />}
              {subTab === 'Cartões' && <Cards match={match} />}
            </>
          )}
        </>
      )}
    </main>
  );
}

function MatchOpportunities({ matchId }: { matchId: string }) {
  const { isSubscribed } = useSubscription();
  const [items, setItems] = useState<MatchOpportunity[] | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    setItems(null);
    setError(false);
    listMatchOpportunities(matchId)
      .then(setItems)
      .catch(() => setError(true));
  }, [matchId]);

  if (error) {
    return <Notice tone="error">Não foi possível carregar as oportunidades.</Notice>;
  }
  if (items === null) {
    return (
      <div style={{ display: 'grid', gap: 10 }}>
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} height={58} radius="var(--radius-md)" />
        ))}
      </div>
    );
  }
  if (items.length === 0) {
    return (
      <Notice>
        Nenhuma aposta no ponto doce pra este jogo — nada seguro o bastante que
        ainda pague bem. Veja a aba Análise pra explorar todos os mercados.
      </Notice>
    );
  }

  return (
    <div>
      {isSubscribed ? (
        <p
          style={{
            font: '400 13px/1.5 var(--font-ui)',
            color: 'var(--text-3)',
            margin: '0 0 16px',
          }}
        >
          As apostas mais{' '}
          <strong style={{ color: 'var(--text-2)', fontWeight: 600 }}>equilibradas</strong>{' '}
          deste jogo: seguras (60–70%) e que ainda pagam decente. Cada uma mostra a
          odd mínima pra valer a pena — compare com a odd da sua casa.
        </p>
      ) : (
        <OpportunitiesPaywall count={items.length} />
      )}
      <div style={{ display: 'grid', gap: 10 }}>
        {items.map((o) => (
          <MatchOpportunityRow
            key={`${o.market}-${o.side}-${o.threshold}`}
            o={o}
            locked={!isSubscribed}
          />
        ))}
      </div>
    </div>
  );
}

/** Banner de assinatura no topo do feed de oportunidades da partida. */
function OpportunitiesPaywall({ count }: { count: number }) {
  return (
    <Link
      href="/planos"
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        margin: '0 0 16px',
        padding: '14px 16px',
        borderRadius: 'var(--radius-md)',
        border: '1px solid var(--green)',
        background: 'rgba(34,197,94,0.06)',
      }}
    >
      <span style={{ fontSize: 18 }} aria-hidden>
        🔒
      </span>
      <span style={{ flex: 1, font: '500 13px/1.4 var(--font-ui)', color: 'var(--text-2)' }}>
        Encontramos{' '}
        <strong style={{ color: 'var(--text-1)', fontWeight: 700 }}>
          {count} {count === 1 ? 'oportunidade' : 'oportunidades'}
        </strong>{' '}
        neste jogo. Assine para ver as chances e as odds de valor.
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

function MatchOpportunityRow({
  o,
  locked,
}: {
  o: MatchOpportunity;
  locked: boolean;
}) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        background: 'var(--bg-1)',
        border: '1px solid var(--border-1)',
        borderRadius: 'var(--radius-md)',
        padding: '14px 16px',
      }}
    >
      <div style={{ minWidth: 0 }}>
        <div style={{ font: '600 15px var(--font-ui)', color: 'var(--text-1)', letterSpacing: '-0.01em' }}>
          {pickLabel(o.market, o.side, o.threshold)}
        </div>
        <div style={{ font: '400 12px var(--font-mono)', color: 'var(--text-3)', marginTop: 3 }}>
          {o.sampleSize} jogos de histórico
        </div>
      </div>
      <div
        style={{
          textAlign: 'right',
          display: 'grid',
          gap: 2,
          flexShrink: 0,
          filter: locked ? 'blur(5px)' : undefined,
          userSelect: locked ? 'none' : undefined,
        }}
        aria-hidden={locked}
      >
        <span className="mono" style={{ font: '700 18px var(--font-mono)', color: 'var(--green)' }}>
          {locked ? '00%' : fmtPercent(o.prob)}
        </span>
        <span className="mono" style={{ font: '600 13px var(--font-mono)', color: 'var(--text-2)', whiteSpace: 'nowrap' }}>
          vale ≥ {locked ? '0,00' : fmtOdd(o.minOdd)}
        </span>
      </div>
    </div>
  );
}

function SummaryCard({ match }: { match: MatchDetail }) {
  const round = roundLabel(match.round);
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
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          font: '400 12px var(--font-ui)',
          color: 'var(--text-3)',
          marginBottom: 18,
        }}
      >
        <span>
          {match.competition.name}
          {round && (
            <span style={{ color: 'var(--green)', fontWeight: 600 }}>
              {' · '}
              {round}
            </span>
          )}
        </span>
        <Badge
          tone={
            match.status === 2
              ? 'neutral'
              : match.status === 3
                ? 'negative'
                : match.status === 1
                  ? 'positive'
                  : 'info'
          }
        >
          {match.status === 2
            ? 'Encerrado'
            : match.status === 3
              ? 'Cancelado'
              : match.status === 1
                ? `● Ao vivo${match.elapsed != null ? ` · ${match.elapsed}'` : ''}`
                : 'Agendado'}
        </Badge>
      </div>

      <div style={{ display: 'grid', gap: 10 }}>
        <ScoreRow team={match.homeTeam} score={match.score?.home ?? null} />
        <ScoreRow team={match.awayTeam} score={match.score?.away ?? null} />
      </div>

      <div
        style={{
          marginTop: 18,
          font: '400 12px var(--font-mono)',
          color: 'var(--text-3)',
          textAlign: 'center',
        }}
      >
        {formatMatchDate(match.kickoffAt)}
        {match.refereeName ? ` · árbitro ${match.refereeName}` : ''}
      </div>
    </div>
  );
}

function ScoreRow({ team, score }: { team: TeamRef; score: number | null }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <TeamLogo src={team.logoUrl} name={team.name} size={28} />
      <span
        style={{
          flex: 1,
          minWidth: 0,
          font: '700 18px var(--font-ui)',
          letterSpacing: '-0.01em',
          color: 'var(--text-1)',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        }}
      >
        {team.name}
      </span>
      <span
        className="mono"
        style={{
          font: '700 24px var(--font-mono)',
          color: score != null ? 'var(--text-1)' : 'var(--text-3)',
          flexShrink: 0,
        }}
      >
        {score != null ? score : '–'}
      </span>
    </div>
  );
}

/* ---- Tabs ---- */

function Lineup({ match }: { match: MatchDetail }) {
  const { home, away } = match.events.lineup;
  if (home.length === 0 && away.length === 0) {
    return <Notice>Escalação não disponível para este jogo.</Notice>;
  }
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
      <LineupColumn team={match.homeTeam.name} players={home} />
      <LineupColumn team={match.awayTeam.name} players={away} />
    </div>
  );
}

function LineupColumn({ team, players }: { team: string; players: PlayerRef[] }) {
  return (
    <div>
      <div
        style={{
          font: '600 12px var(--font-ui)',
          letterSpacing: '0.04em',
          color: 'var(--text-3)',
          textTransform: 'uppercase',
          marginBottom: 10,
        }}
      >
        {team}
      </div>
      <div style={{ display: 'grid', gap: 8 }}>
        {players.map((p, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Avatar src={p.photoUrl} name={p.name} size={28} />
            <span style={{ font: '400 14px var(--font-ui)', color: 'var(--text-2)' }}>
              {p.name}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function Stats({ match }: { match: MatchDetail }) {
  const { matchStats } = match;
  if (!matchStats || matchStats.length === 0) {
    return <Notice>Estatísticas não disponíveis para este jogo.</Notice>;
  }
  return (
    <div style={{ display: 'grid', gap: 18 }}>
      {matchStats.map((s) => (
        <ShotBar
          key={s.label}
          label={s.label}
          home={s.home}
          away={s.away}
          homeName={match.homeTeam.name}
          awayName={match.awayTeam.name}
        />
      ))}
    </div>
  );
}

function ShotBar({
  label,
  home,
  away,
  homeName,
  awayName,
}: {
  label: string;
  home: number;
  away: number;
  homeName: string;
  awayName: string;
}) {
  const total = home + away || 1;
  const homePct = Math.round((home / total) * 100);
  const homeWins = home > away;
  const awayWins = away > home;
  // lado maior fica verde; o menor, apagado (empate: ambos neutros)
  const winColor = 'var(--green)';
  const numColor = (win: boolean) => (win ? winColor : 'var(--text-1)');
  return (
    <div
      style={{
        background: 'var(--bg-1)',
        border: '1px solid var(--border-1)',
        borderRadius: 'var(--radius-md)',
        padding: '14px 16px',
      }}
    >
      <div
        style={{
          font: '600 11px var(--font-ui)',
          letterSpacing: '0.04em',
          color: 'var(--text-3)',
          textTransform: 'uppercase',
          marginBottom: 10,
          textAlign: 'center',
        }}
      >
        {label}
      </div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 8,
          font: '700 20px var(--font-mono)',
        }}
      >
        <span style={{ color: numColor(homeWins) }}>{home}</span>
        <span style={{ color: numColor(awayWins) }}>{away}</span>
      </div>
      <div
        style={{
          display: 'flex',
          height: 8,
          borderRadius: 4,
          overflow: 'hidden',
          background: 'var(--bg-3)',
        }}
      >
        <div
          style={{
            width: `${homePct}%`,
            background: homeWins ? winColor : 'var(--text-3)',
            opacity: homeWins ? 1 : 0.5,
          }}
        />
        <div
          style={{
            flex: 1,
            background: awayWins ? winColor : 'var(--text-3)',
            opacity: awayWins ? 1 : 0.5,
          }}
        />
      </div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          marginTop: 6,
          font: '400 12px var(--font-ui)',
          color: 'var(--text-3)',
        }}
      >
        <span>{homeName}</span>
        <span>{awayName}</span>
      </div>
    </div>
  );
}

function Goals({ match }: { match: MatchDetail }) {
  const { goals } = match.events;
  if (goals.length === 0) {
    return <Notice>Sem gols registrados neste jogo.</Notice>;
  }
  return (
    <div style={{ display: 'grid', gap: 2 }}>
      {goals.map((g, i) => (
        <EventRow
          key={i}
          minute={g.minute}
          player={g.name}
          photoUrl={g.photoUrl}
          teamName={sideName(match, g.side)}
        />
      ))}
    </div>
  );
}

const CARD_LABEL: Record<CardKind, { label: string; tone: 'caution' | 'negative' }> = {
  yellow: { label: 'Amarelo', tone: 'caution' },
  second: { label: '2º amarelo', tone: 'caution' },
  red: { label: 'Vermelho', tone: 'negative' },
};

function Cards({ match }: { match: MatchDetail }) {
  const { cards } = match.events;
  if (cards.length === 0) {
    return <Notice>Nenhum cartão neste jogo.</Notice>;
  }
  return (
    <div style={{ display: 'grid', gap: 2 }}>
      {cards.map((c, i) => (
        <EventRow
          key={i}
          minute={c.minute}
          player={c.name}
          photoUrl={c.photoUrl}
          teamName={sideName(match, c.side)}
          badge={
            <Badge tone={CARD_LABEL[c.kind].tone}>{CARD_LABEL[c.kind].label}</Badge>
          }
        />
      ))}
    </div>
  );
}

function EventRow({
  minute,
  player,
  photoUrl,
  teamName,
  badge,
}: {
  minute: number | null;
  player: string | null;
  photoUrl?: string | null;
  teamName: string;
  badge?: React.ReactNode;
}) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        padding: '8px 12px',
        background: 'var(--bg-1)',
        border: '1px solid var(--border-1)',
        borderRadius: 'var(--radius-md)',
      }}
    >
      <span
        className="mono"
        style={{ font: '500 13px var(--font-mono)', color: 'var(--text-3)', width: 30 }}
      >
        {minute != null ? `${minute}'` : '—'}
      </span>
      <Avatar src={photoUrl ?? null} name={player} size={28} />
      <span style={{ font: '500 14px var(--font-ui)', color: 'var(--text-1)', flex: 1 }}>
        {player ?? 'Desconhecido'}
      </span>
      {badge}
      <span style={{ font: '400 12px var(--font-ui)', color: 'var(--text-3)' }}>
        {teamName}
      </span>
    </div>
  );
}

function sideName(match: MatchDetail, side: Side): string {
  return side === 'home' ? match.homeTeam.name : match.awayTeam.name;
}

function MatchDetailSkeleton() {
  return (
    <div>
      {/* card de resumo */}
      <div
        style={{
          background: 'var(--bg-1)',
          border: '1px solid var(--border-1)',
          borderRadius: 'var(--radius-lg)',
          padding: 22,
          margin: '20px 0 24px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 18 }}>
          <Skeleton width={150} height={12} />
          <Skeleton width={72} height={20} radius={999} />
        </div>
        <div style={{ display: 'grid', gap: 12 }}>
          {[0, 1].map((i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Skeleton width={28} height={28} circle />
              <Skeleton width={140} height={18} />
              <span style={{ flex: 1 }} />
              <Skeleton width={20} height={24} />
            </div>
          ))}
        </div>
        <Skeleton width={220} height={12} style={{ margin: '18px auto 0' }} />
      </div>

      {/* abas */}
      <div style={{ display: 'flex', gap: 16, marginBottom: 22 }}>
        {[70, 44, 96, 64].map((w, i) => (
          <Skeleton key={i} width={w} height={16} />
        ))}
      </div>

      {/* conteúdo (linhas de eventos) */}
      <div style={{ display: 'grid', gap: 8 }}>
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton key={i} height={46} radius="var(--radius-md)" />
        ))}
      </div>
    </div>
  );
}

function Notice({
  children,
  tone,
}: {
  children: React.ReactNode;
  tone?: 'error';
}) {
  return (
    <div
      style={{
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
