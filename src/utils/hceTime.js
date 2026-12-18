export function gameStartTime(game, now = new Date()) {
  if (game.startTime) {
    const timestamp = Date.parse(game.startTime);
    if (Number.isFinite(timestamp)) return timestamp;
  }
  const text = String(game.time || '').trim();
  if (/^\d{4}-\d{2}-\d{2}T/.test(text)) {
    const timestamp = Date.parse(text);
    if (Number.isFinite(timestamp)) return timestamp;
  }
  const match = text.match(/\b(\d{1,2}):(\d{2})\s*(am|pm)?\b/i);
  if (!match) return Infinity;
  let hour = Number(match[1]);
  const minute = Number(match[2]);
  if (minute > 59 || hour > 23 || (match[3] && (hour < 1 || hour > 12))) return Infinity;
  if (match[3]) hour = hour % 12 + (/pm/i.test(match[3]) ? 12 : 0);
  const date = new Date(now);
  const calendar = text.match(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?\b/);
  if (calendar) date.setFullYear(Number(calendar[3] || now.getFullYear()), Number(calendar[1]) - 1, Number(calendar[2]));
  else if (/tomorrow|mañana/i.test(text)) date.setDate(date.getDate() + 1);
  date.setHours(hour, minute, 0, 0);
  return date.getTime();
}

export function gameTimeLabel(game) {
  if (game.startTime && Number.isFinite(Date.parse(game.startTime))) {
    return new Date(game.startTime).toLocaleString('es-DO', {
      month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true
    });
  }
  return game.time || 'Hora pendiente';
}

export function compareGameTimes(a, b) {
  const difference = a.startTimestamp - b.startTimestamp;
  return (Number.isNaN(difference) ? 0 : difference) || a.away.code.localeCompare(b.away.code);
}
