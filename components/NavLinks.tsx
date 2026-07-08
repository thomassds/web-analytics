'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const LINKS = [
  // no mobile a marca "Margem+" já leva à home, então "Partidas" some pra caber
  { href: '/', label: 'Partidas', hideNarrow: true },
  { href: '/oportunidades', label: 'Oportunidades', hideNarrow: true },
  { href: '/planos', label: 'Planos', hideNarrow: false },
];

/** Navegação principal do TopBar, com destaque da rota ativa. */
export function NavLinks() {
  const pathname = usePathname();

  return (
    <nav style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
      {LINKS.map((l) => {
        const active = l.href === '/' ? pathname === '/' : pathname.startsWith(l.href);
        return (
          <Link
            key={l.href}
            href={l.href}
            className={l.hideNarrow ? 'hide-narrow' : undefined}
            style={{
              font: '600 14px var(--font-ui)',
              color: active ? 'var(--text-1)' : 'var(--text-3)',
              padding: '6px 10px',
              borderRadius: 'var(--radius-sm)',
              background: active ? 'var(--bg-2)' : 'transparent',
              lineHeight: 1,
              whiteSpace: 'nowrap',
            }}
          >
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}
