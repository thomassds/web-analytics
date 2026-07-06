import { CardMetric } from './api';

/** Substantivo de cada mercado, para montar rótulos ("Menos de 4,5 cartões"). */
export const MARKET_NOUN: Record<CardMetric, string> = {
  goals: 'gols',
  totalCards: 'cartões',
  yellowCards: 'amarelos',
  redCards: 'vermelhos',
  weighted: 'pontos',
  shots: 'chutes',
  shotsOnGoal: 'chutes ao gol',
  corners: 'escanteios',
  fouls: 'faltas',
  offsides: 'impedimentos',
  saves: 'defesas',
};

const ptNum = (n: number) =>
  Number.isFinite(n) ? n.toLocaleString('pt-BR') : '—';

/** Rótulo de um palpite: "Menos de 4,5 cartões" / "Mais de 10,5 escanteios". */
export function pickLabel(
  market: CardMetric,
  side: 'under' | 'over',
  threshold: number,
): string {
  const prefix = side === 'under' ? 'Menos de' : 'Mais de';
  return `${prefix} ${ptNum(threshold)} ${MARKET_NOUN[market] ?? ''}`;
}

/** Formata a odd mínima em pt-BR (1,58). */
export const fmtOdd = (n: number) =>
  Number.isFinite(n) ? n.toLocaleString('pt-BR') : '—';

/** Chance como percentual inteiro. */
export const fmtPercent = (p: number) => `${Math.round(p * 100)}%`;
