import { CSSProperties } from 'react';

type Tone = 'neutral' | 'positive' | 'negative' | 'caution' | 'info';

interface BadgeProps {
  children: React.ReactNode;
  tone?: Tone;
  mono?: boolean;
}

const TONES: Record<Tone, { bg: string; fg: string }> = {
  neutral: { bg: 'var(--bg-2)', fg: 'var(--text-3)' },
  positive: { bg: 'var(--green)', fg: 'var(--green-ink)' },
  negative: { bg: 'var(--red-dim)', fg: 'var(--red)' },
  caution: { bg: 'var(--amber-dim)', fg: 'var(--amber)' },
  info: { bg: 'var(--blue-dim)', fg: 'var(--blue)' },
};

export function Badge({ children, tone = 'neutral', mono = false }: BadgeProps) {
  const t = TONES[tone];
  const style: CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    height: 22,
    padding: '0 8px',
    borderRadius: 'var(--radius-sm)',
    background: t.bg,
    color: t.fg,
    font: `600 11px ${mono ? 'var(--font-mono)' : 'var(--font-ui)'}`,
    letterSpacing: mono ? 0 : '0.02em',
    whiteSpace: 'nowrap',
  };
  return <span style={style}>{children}</span>;
}
