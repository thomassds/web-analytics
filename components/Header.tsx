export function Header() {
  return (
    <header style={{ padding: '28px 0 20px' }}>
      <h1
        style={{
          margin: 0,
          font: '700 22px var(--font-ui)',
          letterSpacing: '-0.02em',
          color: 'var(--text-1)',
        }}
      >
        Partidas
      </h1>
      <p
        style={{
          margin: '6px 0 0',
          font: '400 14px var(--font-ui)',
          color: 'var(--text-3)',
          maxWidth: 560,
        }}
      >
        A chance de cada resultado acontecer — em linguagem simples. Escolha uma
        partida para ver a análise.
      </p>
    </header>
  );
}
