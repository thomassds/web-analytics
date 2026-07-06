'use client';

interface TabsProps {
  tabs: string[];
  value: string;
  onChange: (tab: string) => void;
}

export function Tabs({ tabs, value, onChange }: TabsProps) {
  return (
    <div
      className="no-scrollbar"
      style={{
        display: 'flex',
        gap: 4,
        borderBottom: '1px solid var(--border-1)',
        marginBottom: 20,
        overflowX: 'auto',
        // rola quando não cabe; o item pela metade sinaliza o scroll (sem barra)
      }}
    >
      {tabs.map((t) => {
        const active = t === value;
        return (
          <button
            key={t}
            type="button"
            onClick={() => onChange(t)}
            style={{
              font: '600 14px var(--font-ui)',
              padding: '10px 14px',
              background: 'transparent',
              border: 'none',
              borderBottom: '2px solid',
              borderBottomColor: active ? 'var(--green)' : 'transparent',
              color: active ? 'var(--text-1)' : 'var(--text-3)',
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              flexShrink: 0,
              marginBottom: -1,
            }}
          >
            {t}
          </button>
        );
      })}
    </div>
  );
}
