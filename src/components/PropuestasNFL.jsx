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

// ---- normalizacion de anotaciones (espejo del backend PHP) ----
function defKind(text) {
  const t = String(text).toLowerCase();
  if (t.includes('interception') || t.includes('pick-six') || t.includes('pick six')) return 'pick6';
  if (t.includes('fumble') || t.includes('scoop') || t.includes('blocked field goal')) return 'scoop';
  return null;
}
function elapsedMin(quarter, clock) {
  const m = /^(\d+):(\d{2})$/.exec(String(clock));
  if (!m) return null;
  const remain = Number(m[1]) + Number(m[2]) / 60;
  const q = Math.max(1, Number(quarter) || 1);
  return Math.round(((q - 1) * 15 + (15 - remain)) * 100) / 100;
}
function normalize(rows, away, home) {
  const mk = () => ({ td: 0, fg: 0, safety: 0, pick6: 0, scoop: 0 });
  const teams = { [away]: mk(), [home]: mk() };
  let pa = 0, ph = 0, first = null, lastSide = null;
  for (const r of rows) {
    const dA = r.away - pa, dH = r.home - ph;
    const side = dA > 0 ? away : (dH > 0 ? home : null);
    const txt = (r.type + ' ' + r.desc).toLowerCase();
    if (side) {
      if (txt.includes('safety')) teams[side].safety++;
      else if (txt.includes('touchdown')) {
        teams[side].td++;
        const k = defKind(r.desc + ' ' + r.type);
        if (k === 'pick6') teams[side].pick6++;
        else if (k === 'scoop') teams[side].scoop++;
      } else if (txt.includes('field goal')) teams[side].fg++;
    }
    if (!first) first = r;
    if (side) lastSide = side;
    pa = r.away; ph = r.home;
  }
  return {
    teams,
    finalScore: [pa, ph],
    firstElapsed: first ? elapsedMin(first.quarter, first.clock) : null,
    firstIsTD: first ? (first.type + ' ' + first.desc).toLowerCase().includes('touchdown') : null,
    lastTeam: lastSide
  };
}

async function espnForDate(date) {
  const ymd = date.replace(/-/g, '');
  const sb = await fetch(`https://site.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard?date=${ymd}`).then(r => r.json());
  const byPair = {};
  for (const ev of sb.events || []) {
    const comp = (ev.competitions || [])[0];
    if (!comp) continue;
    let away = null, home = null, score = { away: 0, home: 0 };
    for (const c of comp.competitors || []) {
      if (c.homeAway === 'away') { away = c.team?.abbreviation; score.away = Number(c.score || 0); }
      else { home = c.team?.abbreviation; score.home = Number(c.score || 0); }
    }
    if (!away || !home) continue;
    const localDate = ev.date ? new Date(ev.date).toLocaleDateString('en-CA', { timeZone: 'America/Santo_Domingo' }) : '';
    if (localDate !== date) continue;
    let metrics = null, error = null;
    try {
      const s = await fetch(`https://site.api.espn.com/apis/site/v2/sports/football/nfl/summary?event=${ev.id}`).then(r => r.json());
      const rows = [];
      for (const drive of s.drives?.previous || [])
        for (const p of drive.plays || []) {
          if (!p.scoringPlay) continue;
          rows.push({
            seq: p.sequenceNumber || 0,
            quarter: p.period?.number || 1,
            clock: p.clock?.displayValue || '15:00',
            away: p.awayScore || 0,
            home: p.homeScore || 0,
            type: p.type?.text || '',
            desc: p.text || ''
          });
        }
      rows.sort((a, b) => a.seq - b.seq);
      metrics = normalize(rows, away, home);
    } catch (e) { error = String(e.message || e); }
    byPair[`${away}|${home}`] = { metrics, error, status: ev.status?.type?.detail || ev.status?.type?.name || '', score };
  }
  return byPair;
}

function buildMatch(em, nm, away, home) {
  if (!em || !nm) return null;
  const eq = (a, b) => a === b;
  return {
    tdAway: eq(em.teams[away].td, nm.teams[away].td),
    tdHome: eq(em.teams[home].td, nm.teams[home].td),
    fgAway: eq(em.teams[away].fg, nm.teams[away].fg),
    fgHome: eq(em.teams[home].fg, nm.teams[home].fg),
    safetyAway: eq(em.teams[away].safety, nm.teams[away].safety),
    safetyHome: eq(em.teams[home].safety, nm.teams[home].safety),
    firstElapsed: eq(em.firstElapsed, nm.firstElapsed),
    firstIsTD: eq(em.firstIsTD, nm.firstIsTD),
    lastTeam: eq(em.lastTeam, nm.lastTeam)
  };
}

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
  const match = buildMatch(em, nm, g.away, g.home);
  const fmt = v => (v === null || v === undefined ? '—' : v);
  const fmtBool = v => (v === null || v === undefined ? '—' : (v ? 'SI' : 'NO'));
  const rows = [
    ['Total TD ' + g.away, em?.teams[g.away]?.td, nm?.teams[g.away]?.td, match?.tdAway],
    ['Total TD ' + g.home, em?.teams[g.home]?.td, nm?.teams[g.home]?.td, match?.tdHome],
    ['Total FG ' + g.away, em?.teams[g.away]?.fg, nm?.teams[g.away]?.fg, match?.fgAway],
    ['Total FG ' + g.home, em?.teams[g.home]?.fg, nm?.teams[g.home]?.fg, match?.fgHome],
    ['Safety ' + g.away, em?.teams[g.away]?.safety, nm?.teams[g.away]?.safety, match?.safetyAway],
    ['Safety ' + g.home, em?.teams[g.home]?.safety, nm?.teams[g.home]?.safety, match?.safetyHome],
    ['Min. 1era anotación', em?.firstElapsed, nm?.firstElapsed, match?.firstElapsed],
    ['1era anotación es TD', fmtBool(em?.firstIsTD), fmtBool(nm?.firstIsTD), match?.firstIsTD],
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
          <div style={S.row}><span style={S.label}>Minutos primera anotación</span><span style={S.val}>{fmt(main?.firstElapsed)}</span></div>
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
  const [date, setDate] = useState(() => new Date().toLocaleDateString('en-CA'));
  const [games, setGames] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [nflResp, espnByPair] = await Promise.all([
        fetch(`api.php?action=nfl_compare&date=${encodeURIComponent(date)}`).then(r => r.json()),
        espnForDate(date).catch(e => { throw e; })
      ]);
      if (nflResp.status !== 'success') throw new Error(nflResp.message || 'respuesta inválida');
      const pairs = new Set([...nflResp.games.map(g => g.pair), ...Object.keys(espnByPair)]);
      const merged = [...pairs].map(pair => {
        const [away, home] = pair.split('|');
        const nflG = nflResp.games.find(g => g.pair === pair) || null;
        const espn = espnByPair[pair] || null;
        return { pair, away, home, nfl: nflG?.nfl ?? null, espn };
      });
      merged.sort((a, b) => a.pair.localeCompare(b.pair));
      setGames(merged);
    } catch (e) {
      setError(String(e.message || e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); /* eslint-disable-next-line */ }, []);

  return (
    <div style={S.wrap}>
      <h1 style={S.h1}>🏈 Propuestas NFL</h1>
      <div style={S.sub}>Comparador de resultados entre ESPN y NFL.com: touchdowns totales (incluye pick-six y scoop &amp; score), field goals, safety, minutos de la primera anotación, último equipo en anotar y si la primera anotación fue touchdown.</div>
      <div style={S.bar}>
        <input type="date" value={date} onChange={e => setDate(e.target.value)} style={S.input} />
        <button style={S.btn} onClick={load} disabled={loading}>{loading ? 'Consultando…' : 'Comparar'}</button>
        {games.length > 0 && <span style={S.empty}>{games.length} juegos · {date}</span>}
      </div>
      {error && <div style={S.err}>{error}</div>}
      {!loading && !error && games.length === 0 && <div style={S.empty}>Sin juegos NFL para esta fecha.</div>}
      {games.map(g => <GameCard key={g.pair} g={g} />)}
    </div>
  );
}