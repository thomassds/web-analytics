/** Cliente da API do backend (NestJS, prefixo /api/v1). */
const API_BASE =
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000/api/v1';

const TOKEN_KEY = 'margem.token';

/** Erro da API com o código de negócio (ex.: INVALID_CREDENTIALS). */
export class ApiError extends Error {
  constructor(
    public code: string,
    public status: number,
  ) {
    super(code);
    this.name = 'ApiError';
  }
}

export function getToken(): string | null {
  return typeof window === 'undefined' ? null : localStorage.getItem(TOKEN_KEY);
}
export function setToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
}
export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY);
}

function authHeaders(): Record<string, string> {
  const t = getToken();
  return t ? { Authorization: `Bearer ${t}` } : {};
}

export type MatchStatus = 0 | 1 | 2 | 3; // scheduled | in_progress | finished | cancelled

export interface Competition {
  id: string;
  name: string;
  season: string;
}

export interface League {
  id: string;
  name: string;
  country: string | null;
  logoUrl: string | null;
  matchCount: number;
  seasonCount: number;
  season: string | null; // ano quando há uma única edição no escopo
}

export interface Season {
  competitionId: string;
  season: string;
  matchCount: number;
}

export interface TeamRef {
  id: string;
  name: string;
  logoUrl: string | null;
}

export interface PlayerRef {
  name: string | null;
  photoUrl: string | null;
}

export interface MatchListItem {
  id: string;
  kickoffAt: string;
  status: MatchStatus;
  round: string | null;
  homeTeam: TeamRef;
  awayTeam: TeamRef;
  competition: { id: string; name: string; season: string };
}

async function getJson<T>(path: string): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    cache: 'no-store',
    headers: authHeaders(),
  });
  if (!res.ok) {
    throw new Error(`API ${path} → HTTP ${res.status}`);
  }
  const body = await res.json();
  return body.data as T;
}

/** POST com body JSON; lança ApiError com o código de negócio em caso de falha. */
export async function postJson<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    method: 'POST',
    cache: 'no-store',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}) as any);
  if (!res.ok || json?.success === false) {
    throw new ApiError(json?.error?.code ?? `HTTP_${res.status}`, res.status);
  }
  return json.data as T;
}

export function listCompetitions(): Promise<Competition[]> {
  return getJson<Competition[]>('/competitions');
}

export type MatchScope = 'upcoming' | 'past';

export function listLeagues(scope?: MatchScope): Promise<League[]> {
  const qs = scope ? `?scope=${scope}` : '';
  return getJson<League[]>(`/leagues${qs}`);
}

export function listLeagueSeasons(
  leagueId: string,
  scope?: MatchScope,
): Promise<Season[]> {
  const qs = scope ? `?scope=${scope}` : '';
  return getJson<Season[]>(`/leagues/${leagueId}/seasons${qs}`);
}

export interface MatchPage {
  items: MatchListItem[];
  total: number;
}

export function listMatches(
  opts: {
    competitionId?: string;
    leagueId?: string;
    scope?: MatchScope;
    page?: number;
    limit?: number;
  } = {},
): Promise<MatchPage> {
  const q = new URLSearchParams();
  if (opts.competitionId) q.set('competitionId', opts.competitionId);
  if (opts.leagueId) q.set('leagueId', opts.leagueId);
  if (opts.scope) q.set('scope', opts.scope);
  if (opts.page) q.set('page', String(opts.page));
  if (opts.limit) q.set('limit', String(opts.limit));
  const qs = q.toString();
  return getJson<MatchPage>(`/matches${qs ? `?${qs}` : ''}`);
}

export type Side = 'home' | 'away';
export type CardKind = 'yellow' | 'red' | 'second';

export interface MatchDetail {
  id: string;
  kickoffAt: string;
  status: MatchStatus;
  elapsed: number | null; // minuto atual (ao vivo)
  round: string | null;
  refereeName: string | null;
  homeTeam: TeamRef;
  awayTeam: TeamRef;
  competition: { id: string; name: string };
  score: { home: number; away: number } | null;
  events: {
    lineup: { home: PlayerRef[]; away: PlayerRef[] };
    goals: ({ side: Side; minute: number | null } & PlayerRef)[];
    cards: ({ side: Side; kind: CardKind; minute: number | null } & PlayerRef)[];
  };
  matchStats: Array<{ label: string; home: number; away: number }>;
}

export function getMatchDetail(id: string): Promise<MatchDetail> {
  return getJson<MatchDetail>(`/matches/${id}`);
}

/* ---- Summary (probabilidades) ---- */

export type CardMetric =
  | 'totalCards'
  | 'yellowCards'
  | 'redCards'
  | 'weighted'
  | 'shots'
  | 'shotsOnGoal'
  | 'corners'
  | 'fouls'
  | 'offsides'
  | 'saves'
  | 'goals';

export interface CdfPoint {
  value: number;
  pUnder: number;
  wilsonLow: number;
  wilsonHigh: number;
}

export interface Distribution {
  sampleSize: number;
  perGame: Record<string, number>;
  mean: number;
  cdf: CdfPoint[];
}

export type MetricsResult = Record<CardMetric, Distribution>;

export interface TeamSummary {
  teamId: string;
  sampleSize: number;
  shotSampleSize: number;
  metrics: MetricsResult;
}

export interface RefereeSummary {
  name: string;
  sampleSize: number;
  metrics: MetricsResult;
}

export interface MatchActuals {
  goals: number;
  totalCards: number;
  yellowCards: number;
  redCards: number;
  weighted: number;
  shots: number | null;
  shotsOnGoal: number | null;
  corners: number | null;
  fouls: number | null;
  offsides: number | null;
  saves: number | null;
  bothTeamsScored: boolean;
}

export interface MatchSummary {
  match: {
    id: string;
    homeTeamId: string;
    awayTeamId: string;
    kickoffAt: string;
  };
  home: TeamSummary;
  away: TeamSummary;
  referee: RefereeSummary | null;
  matchTotal: {
    metrics: MetricsResult;
    bothTeamsScore: number;
    assumesIndependence: true;
  } | null;
  result: MatchActuals | null; // o que realmente saiu (só finalizado)
  capturedAt: string | null; // quando a previsão foi congelada
}

export type MatchPeriod = 'first' | 'second';

export function getMatchSummary(
  id: string,
  period?: MatchPeriod | null,
): Promise<MatchSummary> {
  const qs = period ? `?period=${period}` : '';
  return getJson<MatchSummary>(`/matches/${id}/summary${qs}`);
}

/* ---- Oportunidades (feed) ---- */

export interface Opportunity {
  matchId: string;
  kickoffAt: string;
  competition: string;
  home: { name: string; logoUrl: string | null };
  away: { name: string; logoUrl: string | null };
  market: CardMetric;
  side: 'under' | 'over';
  threshold: number;
  prob: number; // nossa probabilidade
  safeProb: number; // piso conservador (Wilson)
  minOdd: number; // odd mínima que compensa
  sampleSize: number; // nº de jogos que embasam
}

export function listOpportunities(limit = 40): Promise<Opportunity[]> {
  return getJson<Opportunity[]>(`/opportunities?limit=${limit}`);
}

/** Oportunidade de uma partida específica (sem os dados do jogo). */
export interface MatchOpportunity {
  market: CardMetric;
  side: 'under' | 'over';
  threshold: number;
  prob: number;
  safeProb: number;
  minOdd: number;
  sampleSize: number;
}

export function listMatchOpportunities(id: string): Promise<MatchOpportunity[]> {
  return getJson<MatchOpportunity[]>(`/matches/${id}/opportunities`);
}

/* ---- Billing / assinaturas ---- */

export interface Plan {
  id: string;
  name: string;
  description: string | null;
  amountCents: number;
  currency: string;
  interval: 'month' | 'year';
}

export type SubscriptionStatus =
  | 'incomplete'
  | 'incomplete_expired'
  | 'trialing'
  | 'active'
  | 'past_due'
  | 'canceled'
  | 'unpaid';

export interface MySubscription {
  status: SubscriptionStatus;
  planId: string | null;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
}

/** Planos ativos (vitrine pública). */
export function listPlans(): Promise<Plan[]> {
  return getJson<Plan[]>('/plans');
}

/** Assinatura do usuário logado (null se nunca assinou). */
export function getMySubscription(): Promise<MySubscription | null> {
  return getJson<MySubscription | null>('/subscriptions/me');
}

/** Inicia o checkout hospedado da Stripe; devolve a URL de redirect. */
export function createCheckout(planId: string): Promise<{ url: string | null }> {
  return postJson<{ url: string | null }>('/subscriptions/checkout', { planId });
}

/** Assinatura que dá acesso premium (ativa ou em teste). */
export function isActiveSubscription(sub: MySubscription | null): boolean {
  return !!sub && (sub.status === 'active' || sub.status === 'trialing');
}
