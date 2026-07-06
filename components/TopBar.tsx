import Link from 'next/link';
import { NavLinks } from './NavLinks';
import { TopBarAuth } from './TopBarAuth';

/** Barra superior fixa da aplicação: marca à esquerda, presente em todas as telas. */
export function TopBar() {
  return (
    <header
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 40,
        borderBottom: '1px solid var(--border-1)',
        background: 'rgba(12, 14, 13, 0.82)',
        backdropFilter: 'blur(10px)',
        WebkitBackdropFilter: 'blur(10px)',
      }}
    >
      <div
        style={{
          maxWidth: 880,
          margin: '0 auto',
          padding: '0 24px',
          height: 56,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 20, minWidth: 0 }}>
          <Link
            href="/"
            aria-label="Margem+ — início"
            style={{
              font: '700 20px var(--font-ui)',
              letterSpacing: '-0.02em',
              color: 'var(--text-1)',
              lineHeight: 1,
            }}
          >
            Margem<span style={{ color: 'var(--green)' }}>+</span>
          </Link>
          <NavLinks />
        </div>

        <TopBarAuth />
      </div>
    </header>
  );
}
