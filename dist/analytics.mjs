// Funnel events for playtests. Events stay in this browser (localStorage)
// unless a page installs globalThis.hoduAnalyticsSink. No names, emails or
// free text are collected: an anonymous random id, page, phase and timings.
export const EVENTS_KEY = 'hodu-events';
export const PLAYER_KEY = 'hodu-player';
export const SESSION_KEY = 'hodu-session';
export const MAX_EVENTS = 3000;

// Ordered activation funnel. Each step is reached by the first matching event.
export const FUNNEL = [
  {step: 'open', match: e => e.name === 'page_open' && e.page === 'opening'},
  {step: 'start_play', match: e => e.name === 'phase' && e.page === 'opening' && ['greeting', 'move'].includes(e.phase)},
  {step: 'first_touchdown', match: e => e.name === 'milestone' && e.milestone === 'first_touchdown'},
  // MI01 Rookie Training replaces the old one-on-one rival scene.
  {step: 'first_control', match: e => e.name === 'first_control' && e.page === 'opening'},
  {step: 'first_prediction', match: e => e.name === 'prediction' && e.first === true && e.page === 'opening'},
  {step: 'level_earned', match: e => e.name === 'milestone' && e.milestone === 'level_earned'},
  {step: 'jersey_confirmed', match: e => e.name === 'milestone' && e.milestone === 'jersey_confirmed'},
  {step: 'opening_done', match: e => e.name === 'milestone' && e.milestone === 'opening_done'},
  // Level 3 carries the same story on. The pages below left that path. `level_three` joins when the level card is built.
  {step: 'l3_start', match: e => e.name === 'l3_start'},
  {step: 'evasion_run', match: e => e.name === 'phase' && e.page === 'evasion' && e.phase === 'running'},
  {step: 'evasion_done', match: e => e.name === 'milestone' && e.milestone === 'evasion_done'},
  {step: 'team_live_play', match: e => e.name === 'phase' && e.page === 'team' && e.phase === 'live'},
  {step: 'growth_choice', match: e => e.name === 'milestone' && e.milestone === 'growth_choice'},
  {step: 'first_catch', match: e => e.name === 'milestone' && e.milestone === 'first_catch'},
  {step: 'day_recap', match: e => e.name === 'milestone' && e.milestone === 'day_recap'},
];

const randomId = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

function stored(storage, key, make) {
  try { let v = storage?.getItem(key); if (!v) { v = make(); storage?.setItem(key, v); } return v; } catch { return make(); }
}

export function readEvents(storage = globalThis.localStorage) {
  try { const list = JSON.parse(storage?.getItem(EVENTS_KEY) || '[]'); return Array.isArray(list) ? list : []; } catch { return []; }
}

export function createTracker({page, lang = 'ko', build = 'local', storage = globalThis.localStorage, session = globalThis.sessionStorage, now = () => Date.now(), sink = () => globalThis.hoduAnalyticsSink} = {}) {
  const player = stored(storage, PLAYER_KEY, randomId), sid = stored(session, SESSION_KEY, randomId), openedAt = now();
  let lastPhase = null, phaseAt = openedAt, exited = false;
  const track = (name, props = {}) => {
    const e = {name, page, ...props, t: now(), sinceOpen: Math.round((now() - openedAt) / 100) / 10, player, session: sid, lang, build};
    try {
      const list = readEvents(storage); list.push(e);
      storage?.setItem(EVENTS_KEY, JSON.stringify(list.slice(-MAX_EVENTS)));
    } catch {}
    try { sink()?.(e); } catch {}
    return e;
  };
  return {
    track,
    phase(p) {
      if (p === lastPhase) return null;
      const t = now(), previous = lastPhase, seconds = Math.round((t - phaseAt) / 100) / 10;
      lastPhase = p; phaseAt = t;
      return track('phase', {phase: p, previous, previousSeconds: previous ? seconds : 0});
    },
    milestone(name, props = {}) { return track('milestone', {milestone: name, ...props}); },
    // Records where the player left the page, for drop-off analysis.
    exit(reason = 'pagehide') { if (exited) return null; exited = true; return track('page_exit', {phase: lastPhase, reason}); },
    resume() { exited = false; },
    get lastPhase() { return lastPhase; },
  };
}

// Per-step count of unique players and conversion from the previous step.
export function funnelReport(events) {
  const reached = FUNNEL.map(() => new Set());
  for (const e of events) FUNNEL.forEach((s, i) => { if (s.match(e)) reached[i].add(e.player); });
  // A player counts for a step only if they reached every earlier step.
  const rows = []; let prev = null;
  FUNNEL.forEach((s, i) => {
    const set = new Set([...reached[i]].filter(p => !prev || prev.has(p)));
    rows.push({step: s.step, players: set.size, fromPrevious: prev ? (prev.size ? Math.round(set.size / prev.size * 100) : 0) : 100});
    prev = set;
  });
  return rows;
}

// Last phase seen before each page_exit, i.e. where people stopped.
export function dropOffs(events) {
  const counts = {};
  for (const e of events) if (e.name === 'page_exit') { const k = `${e.page}:${e.phase ?? 'none'}`; counts[k] = (counts[k] ?? 0) + 1; }
  return Object.entries(counts).sort((a, b) => b[1] - a[1]).map(([where, exits]) => ({where, exits}));
}

// ?events=1 shows a small facilitator panel with the funnel and a JSON export.
export function eventsPanel(doc = document, storage = globalThis.localStorage) {
  const panel = doc.createElement('aside');
  panel.className = 'events-panel'; panel.dataset.i18nSkip = '';
  const render = () => {
    const events = readEvents(storage), rows = funnelReport(events);
    panel.innerHTML = `<strong>Playtest events · ${events.length}</strong><table>${rows.map(r => `<tr><td>${r.step}</td><td>${r.players}</td><td>${r.fromPrevious}%</td></tr>`).join('')}</table><div><button data-a="export">Export JSON</button><button data-a="refresh">Refresh</button><button data-a="clear">Clear</button></div>`;
  };
  panel.addEventListener('click', ev => {
    const a = ev.target.dataset?.a; if (!a) return;
    if (a === 'export') {
      const blob = new Blob([JSON.stringify({exportedAt: new Date().toISOString(), events: readEvents(storage)}, null, 1)], {type: 'application/json'});
      const link = doc.createElement('a'); link.href = URL.createObjectURL(blob); link.download = `hodu-events-${Date.now()}.json`; link.click(); URL.revokeObjectURL(link.href);
    }
    if (a === 'clear' && globalThis.confirm?.('Delete all playtest events stored in this browser?')) { try { storage.removeItem(EVENTS_KEY); } catch {} }
    render();
  });
  render();
  return panel;
}
