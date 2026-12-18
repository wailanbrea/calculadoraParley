import { useEffect, useState } from 'react';

const S = {
  wrap: { padding: 24, maxWidth: 1180, margin: '0 auto', color: 'var(--text-main)' },
  h1: { fontSize: 26, fontWeight: 800, margin: '0 0 4px' },
  sub: { color: 'var(--text-muted)', fontSize: 14, marginBottom: 18 },
  bar: { display: 'flex', gap: 10, alignItems: 'center', marginBottom: 20, flexWrap: 'wrap' },
  input: { padding: '8px 12px', borderRadius: 10, border: '1px solid var(--border-glass)', background: 'var(--bg-glass)', color: 'var(--text-main)', fontSize: 14 },
  btn: { padding: '8px 16px', borderRadius: 10, border: 'none', background: 'var(--accent, #2563eb)', color: '#fff', fontWeight: 700, fontSize: 14, cursor: 'pointer' },
  card: { background: 'var(--bg-glass)', border: '1px solid var(--border-glass)', borderRadius: 16, padding: 18, marginBottom: 16, boxShadow: 'var(--shadow-premium, 0 4px 16px rgba(0,0,0,.06))' },
  cardHead: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 14 },
  teams: { fontSize: 18, fontWeight: 800 },
  score: { fontSize: 18, fontWeight: 800, color: 'var(--accent, #2563eb)' },
  badge: (ok) => ({ padding: '3px 10px', borderRadius: 999, fontSize: 12, fontWeight: 700, background: ok ? 'rgba(22,163,74,.12)' : 'rgba(220,38,38,.12)', color: ok ? '#15803d' : '#b91c1c' }),
  secTitle: { fontSize: 13, fontWeight: 800, letterSpacing: '.06em', textTransform: 'uppercase', color: 'var(--text-muted)', margin: '14px 0 8px' },
  grid2: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 12 },
  teamBox: { border: '1px solid var(--border-glass)', borderRadius: 12, padding: 12, background: 'rgba(255,255,255,.35)' },
  teamName: { fontWeight: 800, fontSize: 15, marginBottom: 8 },
  row: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '5px 0', fontSize: 14, borderTop: '1px dashed var(--border-glass)' },
  label: { color: 'var(--text-muted)' },
  val: { fontWeight: 700 },
  chip: { display: 'inline-block', marginLeft: 6, padding: '1px 8px', borderRadius: 999, fontSize: 11, fontWeight: 700, background: 'rgba(37,99,235,.1)', color: '#1d4ed8' },
  cmpRow: { display: 'grid', gridTemplateColumns: '1.4fr 1fr 1fr 90px', gap: 8, alignItems: 'center', padding: '6px 0', fontSize: 14, borderTop: '1px dashed var(--border-glass)' },
  cmpHead: { color: 'var(--text-muted)', fontSize: 12, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '.05em' },
  err: { color: '#b91c1c', fontSize: 13 },
  empty: { color: 'var(--text-muted)', fontSize: 14 }
};

// ---- normalizacion y coincidencias las provee el backend (api.php nfl_compare) ----

function TeamBox({ name, m }) {
  return (
    <div style={S.teamBox}>
      <div style={S.teamName}>🏈 {name}</div>
      <div style={S.row}><span style={S.label}>Total Touchdowns</span><span style={S.val}>{m ? m.td : '—'}</span></div>
      {m && (m.pick6 > 0 || m.scoop > 0) && (
        <div style={S.row}>
          <span style={S.label}>Defensivos</span>
          <span>
            {m.pick6 > 0 && <span style={S.chip}>Pick-six ×{m.pick6}</span>}
            {m.scoop > 0 && <span style={S.chip}>Scoop &amp; score ×{m.scoop}</span>}
          </span>
        </div>
      )}
      <div style={S.row}><span style={S.label}>Total Field Goals</span><span style={S.val}>{m ? m.fg : '—'}</span></div>
      <div style={S.row}><span style={S.label}>Safety (2 pts, no es TD)</span><span style={S.val}>{m ? m.safety : '—'}</span></div>
    </div>
  );
}

function GameCard({ g }) {
  const em = g.espn?.metrics ?? null;
  const nm = g.nfl?.metrics ?? null;
  const main = em ?? nm;
  const score = g.espn?.score ?? g.nfl?.score ?? null;
  const status = g.espn?.status || (score && (score.away + score.home) > 0 ? 'JUGADO' : 'SCHEDULED');
  const match = g.match;
  const fmt = v => (v === null || v === undefined ? '—' : v);
  const fmtBool = v => (v === null || v === undefined ? '—' : (v ? 'SI' : 'NO'));
  // Regla: primera anotación <= 8:00 (480 s) => SI; >= 8:01 => NO.
  const fmtSiNo8 = v => (v === null || v === undefined || isNaN(v) ? '—' : (v * 60 <= 480 ? 'SI' : 'NO'));
  const rows = [
    ['Total TD ' + g.away, em?.teams[g.away]?.td, nm?.teams[g.away]?.td, match?.tdAway],
    ['Total TD ' + g.home, em?.teams[g.home]?.td, nm?.teams[g.home]?.td, match?.tdHome],
    ['Total FG ' + g.away, em?.teams[g.away]?.fg, nm?.teams[g.away]?.fg, match?.fgAway],
    ['Total FG ' + g.home, em?.teams[g.home]?.fg, nm?.teams[g.home]?.fg, match?.fgHome],
    ['Safety ' + g.away, em?.teams[g.away]?.safety, nm?.teams[g.away]?.safety, match?.safetyAway],
    ['Safety ' + g.home, em?.teams[g.home]?.safety, nm?.teams[g.home]?.safety, match?.safetyHome],
    ['Min. 1era anotación', fmtSiNo8(em?.firstElapsed), fmtSiNo8(nm?.firstElapsed), match?.firstElapsed],
    ['1era anotación es TD', fmtBool(em?.firstIsTD), fmtBool(nm?.firstIsTD), match?.firstIsTD],
    ['1er equipo en anotar', em?.firstTeam ?? null, nm?.firstTeam ?? null, match?.firstTeam],
    ['Último equipo en anotar', em?.lastTeam ?? null, nm?.lastTeam ?? null, match?.lastTeam]
  ];
  return (
    <div style={S.card}>
      <div style={S.cardHead}>
        <div>
          <span style={S.teams}>{g.away} @ {g.home}</span>{' '}
          <span style={S.badge(true)}>{status || 'juego'}</span>
        </div>
        {score && <span style={S.score}>{score.away} – {score.home}</span>}
      </div>

      <div style={S.secTitle}>01 · Resultados por equipo {em && nm ? '' : (g.espn ? '(ESPN)' : '(NFL.com)')}</div>
      <div style={S.grid2}>
        <TeamBox name={g.away} m={em?.teams[g.away] ?? nm?.teams[g.away]} />
        <TeamBox name={g.home} m={em?.teams[g.home] ?? nm?.teams[g.home]} />
      </div>

      <div style={S.secTitle}>02 · Resultados generales</div>
      <div style={S.grid2}>
        <div style={S.teamBox}>
          <div style={S.row}><span style={S.label}>Minutos primera anotación</span><span style={S.val}>{fmtSiNo8(main?.firstElapsed)}</span></div>
          <div style={S.row}><span style={S.label}>Primer equipo en anotar</span><span style={S.val}>{fmt(main?.firstTeam)}</span></div>
          <div style={S.row}><span style={S.label}>Último equipo en anotar</span><span style={S.val}>{fmt(main?.lastTeam)}</span></div>
          <div style={S.row}><span style={S.label}>1era anotación es touchdown</span><span style={S.val}>{fmtBool(main?.firstIsTD)}</span></div>
        </div>
        <div style={S.teamBox}>
          <div style={S.row}><span style={S.label}>Fuentes</span><span style={S.val}>{g.espn ? 'ESPN ✓' : 'ESPN ✗'} · {g.nfl ? 'NFL.com ✓' : 'NFL.com ✗'}</span></div>
          {g.espn?.error && <div style={S.err}>ESPN: {g.espn.error}</div>}
          {g.nfl?.error && <div style={S.err}>NFL.com: {g.nfl.error}</div>}
        </div>
      </div>

      <div style={S.secTitle}>03 · Coincidencia ESPN vs NFL.com</div>
      {!match ? (
        <div style={S.empty}>Sin comparación: falta una de las dos fuentes para este juego.</div>
      ) : (
        <div>
          <div style={{ ...S.cmpRow, ...S.cmpHead, borderTop: 'none' }}><span>Métrica</span><span>ESPN</span><span>NFL.com</span><span>¿Coincide?</span></div>
          {rows.map(([label, a, b, ok]) => (
            <div key={label} style={S.cmpRow}>
              <span>{label}</span>
              <span style={S.val}>{fmt(a)}</span>
              <span style={S.val}>{fmt(b)}</span>
              <span style={S.badge(!!ok)}>{ok ? '✓ Sí' : '✗ No'}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function PropuestasNFL() {
  const [date, setDate] = useState(() => {
    try {
      const s = localStorage.getItem('nfl_date');
      if (/^\d{4}-\d{2}-\d{2}$/.test(s || '')) return s;
    } catch { /* storage no disponible */ }
    return new Date().toLocaleDateString('en-CA');
  });
  // Persistir la fecha elegida: al refrescar se mantiene el contexto de trabajo.
  useEffect(() => {
    try { localStorage.setItem('nfl_date', date); } catch { /* noop */ }
  }, [date]);
  const [games, setGames] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const load = async (overrideDate) => {
    setLoading(true);
    setError('');
    const d = overrideDate || date;
    try {
      const r = await fetch('api.php?action=nfl_compare&date=' + encodeURIComponent(d));
      const nflResp = await r.json();
      if (nflResp.status !== 'success') throw new Error(nflResp.message || 'respuesta inválida');
      const list = nflResp.games || [];
      const errs = nflResp.errors || {};
      const hasErr = !!(errs.espn || errs.nfl);
      if (list.length > 0) { setGames(list); setError(''); }
      else if (hasErr) {
        // Respuesta degradada: no borrar lo ya cargado, avisar en vez de «quitar» resultados.
        setError('No se pudieron consultar todas las fuentes (' + (errs.espn || errs.nfl) + '); se muestra lo último cargado.');
      } else { setGames([]); setError(''); }
    } catch (e) {
      setError(String(e.message || e));
    } finally {
      setLoading(false);
    }
  };

  // Carga inicial: setState dentro del efecto es intencional (fetch de la fecha persistida).
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);

  return (
    <div style={S.wrap}>
      <h1 style={S.h1}>🏈 Propuestas NFL</h1>
      <div style={S.sub}>Comparador de resultados entre ESPN y NFL.com: touchdowns totales (incluye pick-six y scoop &amp; score), field goals, safety, minutos de la primera anotación, último equipo en anotar y si la primera anotación fue touchdown.</div>
      <div style={S.bar}>
        <input type="date" value={date} onChange={e => { setDate(e.target.value); load(e.target.value); }} style={S.input} />
        <button style={S.btn} onClick={() => load()} disabled={loading}>{loading ? 'Consultando…' : 'Comparar'}</button>
        {games.length > 0 && <span style={S.empty}>{games.length} juegos · {date}</span>}
      </div>
      {error && <div style={S.err}>{error}</div>}
      {!loading && !error && games.length === 0 && <div style={S.empty}>Sin juegos NFL para esta fecha.</div>}
      {games.map(g => <GameCard key={g.pair} g={g} />)}
    </div>
  );
}