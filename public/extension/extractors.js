// These functions are self-contained: Chrome serializes them into the source tab.
async function scrapeBetonlineDOM() {
  const games = [];
  let cards = [];
  for (let attempt = 0; attempt < 40; attempt++) {
    cards = [...document.querySelectorAll('a[href]')].filter(a => {
      try { return /\/baseball\/r\+h\+e\/game\//i.test(decodeURIComponent(a.href)); }
      catch { return false; }
    });
    if (cards.some(a => /\bTotal\b/i.test(a.innerText))) break;
    await new Promise(r => setTimeout(r, 500));
  }
  for (const card of cards) {
    const rows = card.innerText.replace(/\u2212/g, '-').split('\n').map(s => s.trim()).filter(Boolean);
    // Rotation numbers precede teams; timestamps, prop counts and pitchers are not teams.
    const teams = rows.flatMap((row, i) => /^\d+\s*-$/.test(row) ? [rows[i + 1]] : []);
    const totalIndex = rows.findIndex(row => /^total$/i.test(row));
    if (teams.length !== 2 || totalIndex < 0) continue;
    const market = rows.slice(totalIndex + 1).join(' ');
    const over = market.match(/\b(?:Over|O)\s*(\d+(?:\.\d+)?)\s+([+-]\d{3,5})\b/i);
    const under = market.match(/\b(?:Under|U)\s*(\d+(?:\.\d+)?)\s+([+-]\d{3,5})\b/i);
    if (!over || !under || over[1] !== under[1]) continue;
    if (games.some(g => g.away === teams[0] && g.home === teams[1])) continue;
    const time = rows.find(row => /\b\d{1,2}:\d{2}\s*(?:AM|PM)\b/i.test(row)) || '';
    games.push({away: teams[0], home: teams[1], time, total: Number(over[1]), line: over[1],
      over_odds: Number(over[2]), under_odds: Number(under[2]), over: over[2], under: under[2]});
  }
  return {games, url: location.href, cardsFound: cards.length};
}

async function scrapeBetcrisDOM() {
  // The market is rendered in a card on the game page. Parse it before API crawling;
  // this remains reliable when the sportsbook API changes its market shape.
  const visibleText = (document.body?.innerText || '').replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16))).replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)));
  const hceHeading = visibleText.match(/([^\n]{2,80}?)\s*:\s*Total de Hits\s*\+\s*Carreras\s*\+\s*Errores[\s\S]{0,300}?Over\s+Ov\s*([0-9]+(?:\.[0-9]+)?)\s*([+-]\d{3,5})[\s\S]{0,120}?Under\s+Un\s*\2\s*([+-]\d{3,5})/i);
  let visibleGame = null;
  if (hceHeading) {
    const matchup = hceHeading[1].match(/^(.+?)\s+vs\.?\s+(.+)$/i);
    if (matchup) visibleGame = {away: matchup[1].trim(), home: matchup[2].trim(),
      total: Number(hceHeading[2]), line: hceHeading[2], over_odds: Number(hceHeading[3]),
      under_odds: Number(hceHeading[4]), over: hceHeading[3], under: hceHeading[4]};
  }
  const ids = new Set();
  const uuid = /^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i;
  const add = value => { if (typeof value === 'string' && uuid.test(value)) ids.add(value.toUpperCase()); };
  const single = location.href.match(/\/game\/([a-f\d-]{36})/i);
  if (single) add(single[1]);
  for (let attempt = 0; !single && attempt < 20; attempt++) {
    document.querySelectorAll('pt-schedule-game[id], [data-game-uuid]').forEach(el => add(el.getAttribute('data-game-uuid') || el.id));
    if (ids.size) break;
    await new Promise(r => setTimeout(r, 500));
  }
  const errors = [];
  async function request(method, parameters) {
    const response = await fetch('/gateway/BetslipProxy.aspx/' + method, {
      method: 'POST', credentials: 'include', signal: AbortSignal.timeout(8000),
      headers: {'Content-Type': 'application/json', Accept: 'application/json'},
      body: JSON.stringify({o: {BORequestData: {BOParameters: {BORt: {}, ...parameters}}}})
    });
    if (!response.ok) throw new Error(method + ': HTTP ' + response.status);
    let data = await response.json();
    if (data.d) data = typeof data.d === 'string' ? JSON.parse(data.d) : data.d;
    if (data.status && ![200, '200', 'OK', 'success'].includes(data.status)) {
      throw new Error(method + ': estado ' + data.status);
    }
    return data.Data || data;
  }
  // Always discover the league, including when a game or only a few cards are open.
  {
    const league = location.href.match(/\/seclvlcat\/([a-f\d-]{36})/i);
    if (league) {
      try {
        const data = await request('scheduleGetLeagueView', {leagueUUID: league[1]});
        const leagueGames = Object.values(data.Games || data.games || {});
        if (!leagueGames.length) errors.push('No se pudo obtener la lista completa de la liga; abre MLB en Betcris y reintenta.');
        leagueGames.forEach(g => add(g.gameUUID || g.uuid));
      } catch (e) { errors.push(e.message); }
    }
  }
  const games = [];
  let currentGameFound = false;
  const queue = [...ids];
  let scanned = 0;
  async function worker() {
    while (queue.length) {
      const id = queue.shift();
      try {
        const data = await request('scheduleGetGamesByUUID', {ParentUUID: id});
        const list = Object.values(data.games || data.Games || {});
        for (const g of list) {
          const description = [g.description, g.periodDescription, g.tntHeader].filter(Boolean).join(' ');
          if (!(/hits?/i.test(description) && /carreras?|runs?/i.test(description) && /errores?|errors?/i.test(description))) continue;
          if (g.liveGame || g.lines?.live || (g.startTime && Date.parse(g.startTime) <= Date.now())) continue;
          const parent = list.find(p => p.gameUUID === g.parentUUID && p.gameUUID !== g.gameUUID);
          let away = parent?.contenders?.[0]?.name;
          let home = parent?.contenders?.[1]?.name;
          if (!away || !home) {
            const names = (g.description || '').match(/^(.+?)\s+(?:vs\.?|@)\s+(.+?)(?=\s*:|\s+Total\b|$)/i);
            if (names) [, away, home] = names;
          }
          const total = g.lines?.drvs?.['0']?.tot;
          if (!away || !home || !total || g.lines.s !== 1 || total.s !== 1) continue;
          if (![total.vp, total.hp, total.v, total.h].every(v => typeof v === 'number' && Number.isFinite(v))) continue;
          if (total.vp <= 0 || total.vp !== total.hp || Math.abs(total.v) < 100 || Math.abs(total.h) < 100) continue;
          if (games.some(p => p.away === away && p.home === home)) continue;
          games.push({away, home, total: total.vp, line: String(total.vp), over_odds: total.v,
            under_odds: total.h, over: String(total.v), under: String(total.h), startTime: g.startTime});
          if (single && id === single[1].toUpperCase()) currentGameFound = true;
        }
      } catch (e) { errors.push(e.message); }
      scanned++;
    }
  }
  await Promise.all(Array.from({length: Math.min(4, queue.length)}, worker));
  if (visibleGame && !currentGameFound && !games.some(g =>
    g.away.toLowerCase().endsWith(visibleGame.away.toLowerCase()) &&
    g.home.toLowerCase().endsWith(visibleGame.home.toLowerCase()))) games.push(visibleGame);
  return {games, url: location.href, uuidsFound: ids.size, scannedCount: scanned,
    errors: [...new Set(errors)], status: errors.length ? 'partial_or_failed' : 'success'};
}
