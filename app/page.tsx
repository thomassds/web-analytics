'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  League,
  MatchListItem,
  MatchScope,
  Season,
  listLeagueSeasons,
  listLeagues,
  listMatches,
} from '@/lib/api';
import { Header } from '@/components/Header';
import { MatchCard, MatchCardSkeleton } from '@/components/MatchCard';
import { Tag } from '@/components/ui/Tag';
import { Tabs } from '@/components/ui/Tabs';
import { Modal } from '@/components/ui/Modal';
import { TeamLogo } from '@/components/ui/TeamLogo';
import { Skeleton } from '@/components/ui/Skeleton';

const MATCH_GRID = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 320px), 1fr))',
  gap: 12,
} as const;

const PAGE_SIZE = 20;
const MAX_CHIPS = 10;
const SCOPES: { tab: string; key: MatchScope }[] = [
  { tab: 'Próximos', key: 'upcoming' },
  { tab: 'Passados', key: 'past' },
];

export default function HomePage() {
  const [leagues, setLeagues] = useState<League[]>([]);
  const [scope, setScope] = useState<MatchScope>('upcoming');
  const [league, setLeague] = useState<string | null>(null); // liga selecionada
  const [seasons, setSeasons] = useState<Season[]>([]); // edições da liga
  const [competition, setCompetition] = useState<string | null>(null); // edição/ano
  const [items, setItems] = useState<MatchListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  // muda escopo: recarrega ligas e zera as seleções (ligas dependem do escopo)
  const changeScope = (next: MatchScope) => {
    setScope(next);
    setLeague(null);
    setCompetition(null);
    setSeasons([]);
  };

  // ligas seguem o escopo (só as que têm jogo no período), ordenadas por relevância
  useEffect(() => {
    listLeagues(scope).then(setLeagues).catch(() => {});
  }, [scope]);

  // ao escolher uma liga, busca suas edições (anos) com jogos no escopo
  useEffect(() => {
    setCompetition(null);
    if (!league) {
      setSeasons([]);
      return;
    }
    listLeagueSeasons(league, scope).then(setSeasons).catch(() => setSeasons([]));
  }, [league, scope]);

  // filtro efetivo: edição tem prioridade; senão liga; senão tudo
  const filter = competition
    ? { competitionId: competition }
    : league
      ? { leagueId: league }
      : {};

  // recarrega do zero quando muda escopo / liga / edição
  useEffect(() => {
    setPage(1);
    setLoading(true);
    setError(null);
    listMatches({ scope, ...filter, page: 1, limit: PAGE_SIZE })
      .then((res) => {
        setTotal(res.total);
        setItems(res.items);
      })
      .catch(() => setError('Não foi possível carregar as partidas.'))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scope, league, competition]);

  const loadMore = () => {
    const next = page + 1;
    setLoading(true);
    listMatches({ scope, ...filter, page: next, limit: PAGE_SIZE })
      .then((res) => {
        setItems((prev) => [...prev, ...res.items]);
        setPage(next);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  // nomes repetidos (ex.: "Serie A" Brasil × Itália) ganham o país pra desambiguar
  const dupNames = useMemo(() => {
    const seen = new Map<string, number>();
    leagues.forEach((l) => seen.set(l.name, (seen.get(l.name) ?? 0) + 1));
    return new Set([...seen].filter(([, n]) => n > 1).map(([name]) => name));
  }, [leagues]);

  const labelOf = (l: League) => {
    const base =
      dupNames.has(l.name) && l.country ? `${l.name} · ${l.country}` : l.name;
    // uma única edição no escopo → mostra o ano no próprio chip (ex.: "World Cup 2026")
    return l.seasonCount === 1 && l.season ? `${base} ${l.season}` : base;
  };

  // top N chips; garante que a liga selecionada apareça mesmo fora do top
  const visible = useMemo(() => {
    const top = leagues.slice(0, MAX_CHIPS);
    if (league && !top.some((l) => l.id === league)) {
      const sel = leagues.find((l) => l.id === league);
      if (sel) return [sel, ...top.slice(0, MAX_CHIPS - 1)];
    }
    return top;
  }, [leagues, league]);

  const hasMore = items.length < total;
  const scopeTab = SCOPES.find((s) => s.key === scope)!.tab;
  // segundo nível só faz sentido quando a liga tem mais de uma edição
  const showSeasons = !!league && seasons.length > 1;
  const selectedLeague = leagues.find((l) => l.id === league) ?? null;

  return (
    <main style={{ maxWidth: 880, margin: '0 auto', padding: '0 24px 80px' }}>
      <Header />

      <Tabs
        tabs={SCOPES.map((s) => s.tab)}
        value={scopeTab}
        onChange={(t) => changeScope(SCOPES.find((s) => s.tab === t)!.key)}
      />

      {/* Nível 1: liga */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: showSeasons ? 12 : 24 }}>
        <Tag active={league === null} onClick={() => setLeague(null)}>
          Todos
        </Tag>
        {visible.map((l) => (
          <Tag key={l.id} active={league === l.id} onClick={() => setLeague(l.id)}>
            <TeamLogo src={l.logoUrl} name={l.name} size={16} />
            {labelOf(l)}
          </Tag>
        ))}
        {leagues.length === 0 &&
          [92, 74, 110, 84].map((w, i) => (
            <Skeleton key={i} width={w} height={30} radius="var(--radius-sm)" />
          ))}
        {leagues.length > visible.length && (
          <Tag onClick={() => setModalOpen(true)}>Mais campeonatos…</Tag>
        )}
      </div>

      {/* Nível 2: edição (ano) da liga selecionada */}
      {showSeasons && (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 24, alignItems: 'center' }}>
          <span style={{ font: '400 12px var(--font-mono)', color: 'var(--text-3)', marginRight: 2 }}>
            {selectedLeague ? `${labelOf(selectedLeague)} ·` : 'Edição ·'}
          </span>
          <Tag active={competition === null} onClick={() => setCompetition(null)}>
            Todas as edições
          </Tag>
          {seasons.map((s) => (
            <Tag
              key={s.competitionId}
              active={competition === s.competitionId}
              onClick={() => setCompetition(s.competitionId)}
            >
              {s.season}
            </Tag>
          ))}
        </div>
      )}

      {/* Lista */}
      {error ? (
        <Notice tone="error">{error}</Notice>
      ) : items.length === 0 && loading ? (
        <div style={MATCH_GRID}>
          {Array.from({ length: 6 }, (_, i) => (
            <MatchCardSkeleton key={i} />
          ))}
        </div>
      ) : items.length === 0 ? (
        <Notice>
          Nenhuma partida {scope === 'upcoming' ? 'agendada' : 'encerrada'}.
        </Notice>
      ) : (
        <>
          <div style={MATCH_GRID}>
            {items.map((m) => (
              <MatchCard key={m.id} match={m} />
            ))}
            {loading &&
              Array.from({ length: 2 }, (_, i) => <MatchCardSkeleton key={`s${i}`} />)}
          </div>

          <div style={{ textAlign: 'center', marginTop: 24 }}>
            <div style={{ font: '400 12px var(--font-mono)', color: 'var(--text-3)', marginBottom: 12 }}>
              {items.length} de {total}
            </div>
            {hasMore && (
              <button
                type="button"
                onClick={loadMore}
                disabled={loading}
                style={{
                  font: '600 14px var(--font-ui)',
                  color: 'var(--text-1)',
                  background: 'var(--bg-2)',
                  border: '1px solid var(--border-1)',
                  borderRadius: 'var(--radius-md)',
                  padding: '10px 20px',
                  cursor: loading ? 'default' : 'pointer',
                  opacity: loading ? 0.6 : 1,
                }}
              >
                {loading ? 'Carregando…' : 'Carregar mais'}
              </button>
            )}
          </div>
        </>
      )}

      <LeaguePicker
        open={modalOpen}
        leagues={leagues}
        selected={league}
        labelOf={labelOf}
        onPick={(id) => {
          setLeague(id);
          setModalOpen(false);
        }}
        onClose={() => setModalOpen(false)}
      />
    </main>
  );
}

function LeaguePicker({
  open,
  leagues,
  selected,
  labelOf,
  onPick,
  onClose,
}: {
  open: boolean;
  leagues: League[];
  selected: string | null;
  labelOf: (l: League) => string;
  onPick: (id: string | null) => void;
  onClose: () => void;
}) {
  const [q, setQ] = useState('');

  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return leagues;
    return leagues.filter(
      (l) =>
        l.name.toLowerCase().includes(t) ||
        (l.country ?? '').toLowerCase().includes(t),
    );
  }, [q, leagues]);

  return (
    <Modal open={open} title="Escolher campeonato" onClose={onClose}>
      <input
        autoFocus
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Buscar liga ou país…"
        style={{
          width: '100%',
          font: '400 14px var(--font-ui)',
          color: 'var(--text-1)',
          background: 'var(--bg-2)',
          border: '1px solid var(--border-1)',
          borderRadius: 'var(--radius-md)',
          padding: '10px 12px',
          marginBottom: 12,
          outline: 'none',
        }}
      />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 2, maxHeight: 360, overflowY: 'auto' }}>
        <PickerRow
          active={selected === null}
          onClick={() => onPick(null)}
          label="Todos os campeonatos"
        />
        {filtered.map((l) => (
          <PickerRow
            key={l.id}
            active={selected === l.id}
            onClick={() => onPick(l.id)}
            logoUrl={l.logoUrl}
            name={l.name}
            label={labelOf(l)}
            count={l.matchCount}
          />
        ))}
        {filtered.length === 0 && (
          <div style={{ padding: '16px 8px', font: '400 13px var(--font-ui)', color: 'var(--text-3)' }}>
            Nenhuma liga encontrada.
          </div>
        )}
      </div>
    </Modal>
  );
}

function PickerRow({
  active,
  onClick,
  logoUrl,
  name,
  label,
  count,
}: {
  active: boolean;
  onClick: () => void;
  logoUrl?: string | null;
  name?: string;
  label: string;
  count?: number;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        width: '100%',
        textAlign: 'left',
        padding: '9px 10px',
        borderRadius: 'var(--radius-sm)',
        border: '1px solid transparent',
        background: active ? 'var(--bg-3)' : 'transparent',
        cursor: 'pointer',
        font: '500 14px var(--font-ui)',
        color: active ? 'var(--text-1)' : 'var(--text-2)',
      }}
    >
      {logoUrl !== undefined && <TeamLogo src={logoUrl ?? null} name={name ?? null} size={20} />}
      <span style={{ flex: 1 }}>{label}</span>
      {count !== undefined && (
        <span style={{ font: '400 12px var(--font-mono)', color: 'var(--text-3)' }}>{count}</span>
      )}
    </button>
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
