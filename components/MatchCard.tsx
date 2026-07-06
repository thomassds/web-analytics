import Link from 'next/link';
import { MatchListItem, MatchStatus, TeamRef } from '@/lib/api';
import { formatMatchDate, roundLabel } from '@/lib/format';
import { Badge } from './ui/Badge';
import { TeamLogo } from './ui/TeamLogo';
import { Skeleton } from './ui/Skeleton';

const CARD_STYLE = {
  display: 'block',
  background: 'var(--bg-1)',
  border: '1px solid var(--border-1)',
  borderRadius: 'var(--radius-lg)',
  padding: 20,
} as const;

/** Placeholder do MatchCard enquanto as partidas carregam. */
export function MatchCardSkeleton() {
  return (
    <div style={CARD_STYLE}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 14 }}>
        <Skeleton width={130} height={12} />
        <Skeleton width={64} height={20} radius={999} />
      </div>
      <div style={{ display: 'grid', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Skeleton width={22} height={22} circle />
          <Skeleton width={120} height={16} />
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Skeleton width={22} height={22} circle />
          <Skeleton width={92} height={16} />
        </div>
      </div>
      <Skeleton width={128} height={12} style={{ marginTop: 16 }} />
    </div>
  );
}

const STATUS: Record<MatchStatus, { label: string; tone: 'neutral' | 'info' | 'positive' | 'negative' }> = {
  0: { label: 'Agendado', tone: 'info' },
  1: { label: 'Ao vivo', tone: 'positive' },
  2: { label: 'Encerrado', tone: 'neutral' },
  3: { label: 'Cancelado', tone: 'negative' },
};

export function MatchCard({ match }: { match: MatchListItem }) {
  const status = STATUS[match.status];
  const round = roundLabel(match.round);
  // página única da partida (abas Análise | Partida decidem o que abre)
  const href = `/matches/${match.id}`;

  return (
    <Link
      href={href}
      style={{
        display: 'block',
        background: 'var(--bg-1)',
        border: '1px solid var(--border-1)',
        borderRadius: 'var(--radius-lg)',
        padding: 20,
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 14,
          font: '400 12px var(--font-ui)',
          color: 'var(--text-3)',
        }}
      >
        <span>
          {match.competition.name}
          {match.competition.season && ` ${match.competition.season}`}
          {round && (
            <span style={{ color: 'var(--green)', fontWeight: 600 }}>
              {' · '}
              {round}
            </span>
          )}
        </span>
        <Badge tone={status.tone}>{status.label}</Badge>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <div style={{ flex: 1, display: 'grid', gap: 8 }}>
          <TeamLine team={match.homeTeam} />
          <TeamLine team={match.awayTeam} />
        </div>
        <div
          style={{
            font: '400 22px var(--font-ui)',
            color: 'var(--text-3)',
            lineHeight: 1,
          }}
          aria-hidden
        >
          ›
        </div>
      </div>

      <div
        style={{
          marginTop: 14,
          font: '400 12px var(--font-mono)',
          color: 'var(--text-3)',
        }}
      >
        {formatMatchDate(match.kickoffAt)}
      </div>
    </Link>
  );
}

function TeamLine({ team }: { team: TeamRef }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <TeamLogo src={team.logoUrl} name={team.name} size={22} />
      <span
        style={{
          font: '600 17px var(--font-ui)',
          letterSpacing: '-0.01em',
          color: 'var(--text-1)',
        }}
      >
        {team.name}
      </span>
    </div>
  );
}
