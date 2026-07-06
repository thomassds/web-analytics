/** Helpers de formatação pt-BR. */

const DAYS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const MONTHS = [
  'jan', 'fev', 'mar', 'abr', 'mai', 'jun',
  'jul', 'ago', 'set', 'out', 'nov', 'dez',
];

export function formatMatchDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const day = DAYS[d.getDay()];
  const time = d.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  });
  return `${day} ${d.getDate()} ${MONTHS[d.getMonth()]} · ${time}`;
}

/** 0.9 → "90%" (inteiro, superfície simples). */
export function toPercent(p: number): string {
  return `${Math.round(p * 100)}%`;
}

/** Fase da partida do provedor → rótulo pt-BR ("Final", "Semifinal"…). */
export function roundLabel(round: string | null): string | null {
  if (!round) return null;
  const r = round.toLowerCase();
  if (r === 'final') return 'Final';
  if (r.includes('3rd place')) return 'Disputa de 3º lugar';
  if (r.includes('semi')) return 'Semifinal';
  if (r.includes('quarter')) return 'Quartas de final';
  if (r.includes('round of 16')) return 'Oitavas de final';
  if (r.includes('round of 32')) return 'Fase de 32 avos';
  const gs = round.match(/group stage\s*-\s*(\d+)/i);
  if (gs) return `Fase de grupos · ${gs[1]}ª rodada`;
  if (r.includes('group')) return 'Fase de grupos';
  return round; // fallback: mostra o valor cru
}
