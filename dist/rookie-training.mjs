// Rookie Training (Major Iteration 01): L1-1 tackle demonstration through the
// jersey choice. Pure state, no DOM or Three.js, so every route can be tested.
// Every scripted or live result goes through rules.mjs exactly once; replays
// read saved movement and never touch the series.
import {createPossession, resolvePlay, resumePossession, possessionAfterTurnover, YARD} from './rules.mjs';
import {moveRunner, sweepHit} from './physics.mjs';
import {carriedBallZ} from './onboarding.mjs';
import {EVASION} from './experience.mjs';
import {COPY} from './rookie-copy.mjs';

export const GOAL = -10.2, HOME_GOAL = 10.8;
// "Our N" counts yards from our own goal line; we attack toward GOAL (-z).
export const yardZ = yards => HOME_GOAL - yards * YARD;
export const zYard = z => (HOME_GOAL - z) / YARD;
export const ACTORS = ['hodu', 'bori', 'mond', 'r54', 'r91', 'r21'];
export const JERSEYS = ['13', '23', '28'];
export const CHECKPOINTS = ['L1-2', 'L1-3', 'L1-4', 'jersey'];
export const CONTACT = 1.5; // same swept contact radius as the opening drills
export const SNAP = .6;
const HERO_SPEED = 6.2, SLOW = .72;
const ROLES = {
  us: {C: 'mond', QB: 'bori', RB: 'hodu', DL: 'r91', LB: 'r54', S: 'r21'},
  them: {C: 'r91', QB: 'r21', RB: 'r54', DL: 'mond', LB: 'hodu', S: 'bori'},
};
const TEAM = {hodu: 'us', bori: 'us', mond: 'us', r54: 'them', r91: 'them', r21: 'them'};
const clamp01 = v => Math.max(0, Math.min(1, v));
const ease = v => { v = clamp01(v); return v * v * (3 - 2 * v); };
const mix = (a, b, k) => a + (b - a) * k;
const pose = (x, z, facing, kind = 'stance') => ({x, z, facing, pose: kind, fall: 0, vx: 0, vz: 0});
const facingFor = dir => dir < 0 ? Math.PI : 0;
const round1 = n => Math.round(n * 10) / 10;

// ---------- Possessions ----------
// A staged situation: the down and distance are set, then rules.mjs owns it.
export function stagedPossession({side, spotYard, toGo, down}) {
  const dir = side === 'us' ? -1 : 1;
  const s = createPossession({team: side === 'us' ? 'hodu' : 'opponent', direction: dir, spotZ: yardZ(spotYard),
    goalZ: dir < 0 ? GOAL : HOME_GOAL, ownGoalZ: dir < 0 ? HOME_GOAL : GOAL});
  s.targetZ = s.spotZ + dir * toGo * YARD;
  s.chances = 5 - down;
  return s;
}
export function situation(s) {
  const side = s.team === 'hodu' ? 'us' : 'them';
  const goalToGo = Math.abs(s.targetZ - s.goalZ) < 1e-6;
  return {side, dir: s.direction, down: 5 - s.chances, toGo: Math.max(0, Math.round(Math.abs(s.targetZ - s.spotZ) / YARD)),
    spotZ: s.spotZ, targetZ: s.targetZ, spotYard: Math.round(zYard(s.spotZ)), goalToGo};
}
const snapshot = s => ({...situation(s), chances: s.chances});

// ---------- Formations and scripted plays ----------
export function formation(spot, dir, side) {
  const r = ROLES[side], f = facingFor(dir), b = facingFor(-dir);
  return {
    [r.C]: pose(0, spot - dir * .55, f), [r.QB]: pose(.15, spot - dir * 1.9, f), [r.RB]: pose(.45, spot - dir * 3.6, f),
    [r.DL]: pose(-.1, spot + dir * 1.05, b), [r.LB]: pose(-.95, spot + dir * 3.4, b), [r.S]: pose(1.35, spot + dir * 6.4, b),
  };
}
// The path is scripted; the spot it stops at is resolved by the rules.
export function scriptedPlay({side, spot, stop, tackler}) {
  const dir = side === 'us' ? -1 : 1, roles = ROLES[side], start = formation(spot, dir, side);
  const qb = start[roles.QB], hand = {x: .3, z: qb.z + dir * .15};
  const end = {x: .55, z: stop - dir * .5};
  const T = {snap: SNAP, toQB: SNAP + .25, handoff: SNAP + .55};
  T.contact = T.handoff + Math.max(.7, Math.abs(end.z - hand.z) / 4.6);
  T.whistle = T.contact + .45; T.end = T.contact + 1.15;
  const tk = tackler ?? roles.LB;
  return {side, dir, spot, stop, start, roles, hand, end, tackler: tk, meet: {x: end.x - .45, z: end.z + dir * 1.0}, T, duration: T.end};
}
export function scriptFrame(p, time) {
  const {T, dir, roles: r, start} = p, actors = {};
  for (const id of Object.keys(start)) actors[id] = {...start[id]};
  const rb = actors[r.RB], qb = actors[r.QB], c = actors[r.C], dl = actors[r.DL], tk = actors[p.tackler];
  const moving = time >= T.snap && time < T.contact;
  if (time >= T.snap - .25) {
    const k = ease((time - (T.snap - .25)) / (T.handoff - T.snap + .25));
    rb.x = mix(start[r.RB].x, p.hand.x, k); rb.z = mix(start[r.RB].z, p.hand.z, k);
  }
  if (time >= T.handoff) {
    const k = clamp01((time - T.handoff) / (T.contact - T.handoff)), run = k * (2 - k) * .35 + k * .65;
    rb.x = mix(p.hand.x, p.end.x, run); rb.z = mix(p.hand.z, p.end.z, run);
  }
  if (moving) rb.pose = 'run';
  if (time >= T.snap) {
    const k = ease((time - T.snap) / .5);
    c.z = start[r.C].z + dir * .25 * k; c.pose = 'block';
    dl.z = start[r.DL].z - dir * .2 * k; dl.pose = 'block';
    if (time >= T.handoff) { qb.x = mix(start[r.QB].x, -.6, ease((time - T.handoff) / .8)); qb.pose = moving ? 'run' : 'stance'; }
    const chase = ease((time - T.snap) / (T.contact - T.snap));
    tk.x = mix(start[p.tackler].x, p.meet.x, chase); tk.z = mix(start[p.tackler].z, p.meet.z, chase);
    if (moving) tk.pose = 'run';
    for (const id of [r.LB, r.S]) if (id !== p.tackler) {
      const a = actors[id], k2 = chase * .65;
      a.x = mix(start[id].x, p.meet.x + 1, k2); a.z = mix(start[id].z, p.meet.z + dir * 1.4, k2);
      if (moving) a.pose = 'run';
    }
  }
  const contact = time >= T.contact;
  if (contact) {
    const fall = ease((time - T.contact) / .35);
    rb.pose = 'tackled'; rb.fall = fall; tk.pose = 'tackling'; tk.fall = fall;
    tk.x = p.end.x - .45 * (1 - fall * .3); tk.z = p.end.z + dir * (1 - fall * .35);
  }
  for (const id of Object.keys(actors)) {
    const a = actors[id];
    if (TEAM[id] === p.side) a.facing = facingFor(dir);
    else a.facing = id === p.tackler || id === r.LB || id === r.S ? Math.atan2(rb.x - a.x, rb.z - a.z) : facingFor(-dir);
  }
  let ball;
  if (time < T.snap) ball = {holder: r.C, x: c.x, z: c.z + dir * .45};
  else if (time < T.toQB) { const k = (time - T.snap) / (T.toQB - T.snap); ball = {holder: null, x: mix(c.x, qb.x, k), z: mix(c.z + dir * .45, qb.z, k)}; }
  else if (time < T.handoff) ball = {holder: r.QB, x: qb.x, z: qb.z};
  else ball = {holder: r.RB, x: rb.x, z: contact ? p.stop : rb.z + dir * .5};
  return {actors, ball, contact, whistle: time >= T.whistle, done: time >= T.end};
}

// ---------- Live drills ----------
// control: Hodu defends their 4th & 3. m1: our series. m2: one 4th & 1 run.
function defender(id, x, z, extra = {}) { return {id, x, z, vx: 0, vz: 0, facing: 0, phase: 'set', clock: 0, ...extra}; }
function liveSetup(kind, s, slow) {
  return {...liveLayout(kind, s, slow), dir: s.direction};
}
function liveLayout(kind, s, slow) {
  const spot = s.spotZ, dir = s.direction, speed = slow ? SLOW : 1;
  if (kind === 'control') {
    const runner = {x: .4, z: spot - .47 - 2.0, vx: 0, vz: 0, facing: 0};
    return {kind, speed, hero: {x: -2.6, z: spot + 2.9, vx: 0, vz: 0, facing: Math.PI}, runner, defenders: [],
      extras: {bori: pose(3.2, spot + 6.8, Math.PI), mond: pose(-1.4, spot + .9, Math.PI, 'block'), r91: pose(-1.4, spot - .15, 0, 'block'), r21: pose(.2, spot - 1.6, 0)}};
  }
  const heroBall = spot - dir * (kind === 'm1' ? 1.0 : 1.2), facing = facingFor(dir);
  const hero = {x: 0, z: heroBall + (kind ? .91 : 0), vx: 0, vz: 0, facing};
  if (kind === 'm1') return {kind, speed, hero, extras: {bori: pose(.25, spot + .9, facing), mond: pose(0, spot + .45, facing, 'block')},
    defenders: [defender('r91', .05, spot - .55, {role: 'blocked'}), defender('r54', -1.25, spot - 3.4, {role: 'lb'}), defender('r21', 1.9, spot - 7.0, {role: 'safety'})]};
  return {kind, speed, hero, extras: {bori: pose(-.2, spot + .9, facing), mond: pose(1.7, spot + .45, facing, 'block')},
    defenders: [defender('r91', 1.7, spot - .6, {role: 'blocked'}), defender('r54', .3, spot - 1.0, {role: 'inside'}), defender('r21', 3.4, spot - 2.2, {role: 'wide'})]};
}
function chase(d, target, speed, dt) {
  const dx = target.x - d.x, dz = target.z - d.z, n = Math.hypot(dx, dz);
  if (n < 1e-6) { d.vx = d.vz = 0; return; }
  const v = Math.min(speed, n / dt);
  d.vx = dx / n * v; d.vz = dz / n * v; d.x += d.vx * dt; d.z += d.vz * dt;
  if (v > .1) d.facing = Math.atan2(d.vx, d.vz);
}
function lead(d, h, speed) {
  const dist = Math.hypot(h.x - d.x, h.z - d.z), k = Math.min(.7, dist / (speed + HERO_SPEED));
  return {x: h.x + h.vx * k, z: h.z + h.vz * k};
}
function stepDefender(L, d, dt) {
  const h = L.hero, sp = L.speed, t = L.time;
  d.clock -= dt;
  if (d.role === 'blocked') {
    if (L.kind === 'm1' && t > 1.4) chase(d, lead(d, h, 2.8 * sp), 2.8 * sp, dt);
    d.phase = t > 1.4 && L.kind === 'm1' ? 'chase' : 'block';
    return;
  }
  if (d.role === 'lb') { d.phase = 'chase'; chase(d, lead(d, h, 4.3 * sp), 4.3 * sp, dt); return; }
  if (d.role === 'safety') { d.phase = 'chase'; if (t > .35) chase(d, lead(d, h, 3.9 * sp), 3.9 * sp, dt); return; }
  if (d.role === 'wide') { d.phase = 'chase'; if (t > .25) chase(d, lead(d, h, 3.0 * sp), 3.0 * sp, dt); return; }
  // The inside defender keeps the readable windup and foot plant from evasion.
  if (d.phase === 'windup') { d.vx = d.vz = 0; if (d.clock <= 0) { d.phase = 'lunge'; d.clock = .42; d.vx = d.aimX * 7.2 * sp; d.vz = d.aimZ * 7.2 * sp; } return; }
  if (d.phase === 'lunge') { d.x += d.vx * dt; d.z += d.vz * dt; if (d.clock <= 0) { d.phase = 'recover'; d.clock = .85; d.vx = d.vz = 0; } return; }
  if (d.phase === 'recover') { if (d.clock <= 0) d.phase = 'chase'; return; }
  const dist = Math.hypot(h.x - d.x, h.z - d.z);
  if (dist < 2.6 && d.phase !== 'spent') {
    const target = {x: h.x + h.vx * .12, z: h.z + h.vz * .12}, n = Math.hypot(target.x - d.x, target.z - d.z) || 1;
    d.phase = 'windup'; d.clock = EVASION.windup / sp; d.aimX = (target.x - d.x) / n; d.aimZ = (target.z - d.z) / n; d.vx = d.vz = 0;
    d.facing = Math.atan2(d.aimX, d.aimZ);
    return;
  }
  d.phase = 'chase'; chase(d, h, 3.0 * sp, dt);
}
const liveFrame = L => ({time: L.time, hero: {...L.hero}, runner: L.runner && {...L.runner}, defenders: L.defenders.map(d => ({...d})), ballHolder: L.ballHolder, contact: L.contactId ?? null});
function tickLive(L, s, input, dt) {
  const old = {hero: {...L.hero}, runner: L.runner && {...L.runner}, defenders: L.defenders.map(d => ({...d}))};
  L.time += dt;
  moveRunner(L.hero, {x: input.x || 0, z: input.z || 0, speed: HERO_SPEED}, dt);
  if (Math.hypot(L.hero.vx, L.hero.vz) > .1) L.hero.facing = Math.atan2(L.hero.vx, L.hero.vz);
  if (L.kind === 'control') {
    const r = L.runner, v = 3.5 * L.speed, n = Math.hypot(.25, 1);
    r.vx = .25 / n * v; r.vz = 1 / n * v; r.x = Math.min(5.6, r.x + r.vx * dt); r.z += r.vz * dt; r.facing = 0;
    const hit = sweepHit(old.hero, L.hero, old.runner, r, CONTACT);
    const before = carriedBallZ(old.runner), after = carriedBallZ(r);
    const score = after >= HOME_GOAL ? (before >= HOME_GOAL ? 0 : (HOME_GOAL - before) / (after - before)) : null;
    if (score !== null && (hit === null || score <= hit)) { lerpTo(r, old.runner, score); return end(L, s, HOME_GOAL, null); }
    if (hit !== null) { lerpTo(L.hero, old.hero, hit); lerpTo(r, old.runner, hit); return end(L, s, carriedBallZ(r), 'r54'); }
    return null;
  }
  if (L.time > .35) L.ballHolder = 'hodu';
  for (const d of L.defenders) stepDefender(L, d, dt);
  // An engaged lineman and our blocker form a pile: Hodu slides around it
  // instead of being tackled by a player who is still blocked.
  const engaged = d => d.role === 'blocked' && d.phase === 'block';
  for (const d of L.defenders.filter(engaged)) {
    const dx = L.hero.x - d.x, dz = L.hero.z - (d.z + L.dir * .5), n = Math.hypot(dx, dz), r = 1.35;
    if (n < r) { const k = (r - n) / (n || 1); L.hero.x += (n ? dx : .01) * k; L.hero.z += (n ? dz : 0) * k; }
  }
  let first = null, who = null;
  L.defenders.forEach((d, i) => { if (engaged(d)) return; const k = sweepHit(old.hero, L.hero, old.defenders[i], d, CONTACT); if (k !== null && (first === null || k < first)) { first = k; who = i; } });
  const before = carriedBallZ(old.hero), after = carriedBallZ(L.hero);
  const goal = after <= GOAL ? (before <= GOAL ? 0 : (GOAL - before) / (after - before)) : null;
  if (goal !== null && (first === null || goal <= first)) { lerpTo(L.hero, old.hero, goal); return end(L, s, GOAL, null); }
  if (first !== null) {
    lerpTo(L.hero, old.hero, first); lerpTo(L.defenders[who], old.defenders[who], first);
    return end(L, s, carriedBallZ(L.hero), L.defenders[who].id);
  }
  if (L.kind === 'm2') {
    const beyond = (s.targetZ - carriedBallZ(L.hero)) / YARD, clear = L.defenders.every(d => Math.hypot(d.x - L.hero.x, d.z - L.hero.z) >= 2.8);
    if (beyond >= 1.5 && clear) { L.breakaway = true; return end(L, s, carriedBallZ(L.hero), null); }
  }
  return null;
}
function lerpTo(a, old, k) { a.x = old.x + (a.x - old.x) * k; a.z = old.z + (a.z - old.z) * k; a.vx = a.vz = 0; }
function end(L, s, spot, contactId) {
  L.contactId = contactId; L.spot = spot;
  L.pre = snapshot(s);
  L.outcome = resolvePlay(s, spot);
  L.gain = round1(s.gain);
  for (const d of L.defenders) d.vx = d.vz = 0;
  L.hero.vx = L.hero.vz = 0;
  return L.outcome;
}

// ---------- Copy helpers (keys into rookie-copy.mjs) ----------
const say = (key, who = 'bori', extra = {}) => ({say: key, who, ...extra});
const status = key => ({status: key});
const goal = key => ({goal: key});
const cam = (mode, extra = {}) => ({cam: {mode, ...extra}});
const fn = f => ({fn: f});

// ---------- The beat scripts ----------
const BEATS = {
  demo: () => [
    fn(t => { t.chapter = 1; t.series = stagedPossession({side: 'us', spotYard: 30, toGo: 10, down: 1}); place(t, formation(t.series.spotZ, -1, 'us')); t.marks = marks(); t.hud = null; t.ball = {holder: 'mond'}; }),
    // The first watched play opens chapter 2. Hodu asks why we watch; Bori answers.
    cam('sideline', {z: yardZ(31), size: 15}), {transition: 2}, fn(t => { t.card = 2; }),
    goal('goal_listen'), say('why2_q', 'hodu'), say('why2_a'),
    status('demo_watch'), goal('goal_watch'), {wait: 1},
    {play: () => scriptedPlay({side: 'us', spot: yardZ(30), stop: yardZ(34)}), demo: true},
    status(''), say('demo_tackle'), goal('goal_answer'),
    // The opening's Part 2 said one play uses one try; here the player applies it.
    {ask: {id: 'still', prompt: 'q_still', options: [{id: 'our', key: 'c_still_our'}, {id: 'their', key: 'c_still_their'}], answer: 'our',
      feedback: (t, choice) => [say(choice === 'our' ? 'demo_right' : 'demo_wrong')]}},
    {lineup: {side: 'us', spot: yardZ(34)}, seconds: 1.4},
    say('demo_answer'),
    fn(t => { t.learning.stopped_play = true; }),
    {goto: 'series'},
  ],
  series: () => [
    // A player who resumes here has not seen the chapter card yet.
    {branch: t => t.card === 2 ? [] : [{transition: 2}]}, fn(t => { t.card = 2; checkpoint(t, 'L1-2'); }),
    fn(t => { t.series = stagedPossession({side: 'us', spotYard: 20, toGo: 10, down: 1}); place(t, formation(t.series.spotZ, -1, 'us')); t.ball = {holder: 'mond'};
      syncHud(t); t.marks = marks({blue: t.series.spotZ, yellow: t.series.targetZ, arrow: -1}); t.linkAt = t.clock; t.caption = 'caption_first'; }),
    cam('sideline', {z: GOAL + 2, size: 15}), goal('goal_listen'), {wait: 1.6}, cam('sideline', {z: yardZ(25), size: 13}),
    say('bori_read'),
    ...watch('A', yardZ(24)),
    fn(t => { t.marks.bracket = true; }), say('bori_down'),
    // Spend one mark, slide blue, show the distance left, then the new down.
    fn(t => { t.marks.bracket = false; t.hud = {...t.hud, spent: true}; }), {wait: .7},
    fn(t => { resume(t, false); t.marks.gain = null; }), {wait: .8},
    fn(t => { t.marks.togo = true; }), {wait: 1.1},
    fn(t => { syncHud(t); t.caption = null; }), {wait: .9},
    ...watch('B', yardZ(27)),
    {ask: {id: 'togo', prompt: 'q_togo', options: [{id: '3', label: '3'}, {id: '6', label: '6'}, {id: '7', label: '7'}], answer: '3',
      feedback: (t, choice) => choice === '3' ? [say('a_three')]
        : choice === '6' ? [fn(t => { t.marks.highlight = {from: yardZ(27), to: yardZ(30)}; }), say('a_six')]
        : [fn(t => { t.marks.gain = {from: yardZ(20), to: yardZ(27), yards: 7}; }), say('a_seven'), fn(t => { t.marks.gain = null; t.marks.highlight = {from: yardZ(27), to: yardZ(30), label: 3}; }), {wait: 1.2}]}},
    fn(t => { t.marks.highlight = null; resume(t); t.marks.gain = null; }), {wait: .8},
    ...watch('C', yardZ(31)),
    {ask: {id: 'next', prompt: 'q_next', options: [{id: 'last', key: 'c_last'}, {id: 'new', key: 'c_new'}], answer: 'new',
      feedback: (t, choice) => [fn(t => { t.marks.lastYard = {from: yardZ(30), to: yardZ(31)}; }), ...(choice === 'last' ? [say('bori_third')] : [{wait: 1}])]}},
    fn(t => { t.marks.lastYard = null; t.learning.first_down = true; emit(t, 'sound', 'first_down'); t.celebrate = {side: 'us', at: t.clock}; t.marks.oldYellow = t.marks.yellow; resume(t); t.renewedAt = t.clock; }),
    status('first_down'), {wait: 1.6}, fn(t => { t.marks.oldYellow = null; }),
    say('hodu_made', 'hodu'), fn(t => { t.celebrate = null; }), status(''), say('learn2'),
    {button: ['continue']},
    {goto: 'defend'},
  ],
  defend: () => [
    {transition: 3}, fn(t => checkpoint(t, 'L1-3')),
    fn(t => { t.series = stagedPossession({side: 'them', spotYard: 40, toGo: 3, down: 3}); place(t, formation(t.series.spotZ, 1, 'them')); t.ball = {holder: 'r91'}; syncHud(t);
      t.marks = marks({blue: t.series.spotZ, yellow: t.series.targetZ, arrow: 1}); }),
    cam('sideline', {z: yardZ(38), size: 13}), goal('goal_listen'), say('why3_q', 'hodu'), say('why3_a'), status('def_now'),
    ...watch('D', yardZ(36), {tackler: 'hodu', side: 'them'}),
    fn(t => { emit(t, 'sound', 'away_first_down'); t.celebrate = {side: 'them', at: t.clock}; resume(t); }), status(''),
    say('bori_def'), fn(t => { t.celebrate = null; }),
    // A separate example: fourth down, one yard short.
    fn(t => { t.series = stagedPossession({side: 'them', spotYard: 30, toGo: 2, down: 4}); t.marks = marks({blue: t.series.spotZ, yellow: t.series.targetZ, arrow: 1}); syncHud(t); }),
    {lineup: {side: 'them', spot: yardZ(30)}, seconds: 1.3}, cam('sideline', {z: yardZ(29), size: 12}), status('new_situation'), say('going_for_it'), status(''),
    ...watch('E', yardZ(29), {tackler: 'hodu', side: 'them'}),
    {ask: {id: 'who', prompt: 'q_who', options: [{id: 'our', key: 'c_our'}, {id: 'their', key: 'c_their'}], answer: 'our',
      feedback: () => [fn(t => { t.marks.missing = {from: yardZ(29), to: yardZ(28), yards: 1}; }), say('short_ours')]}},
    fn(t => { t.learning.turnover_on_downs = true; t.marks.missing = null; turnover(t); emit(t, 'sound', 'home_cheer'); }), status('turnover_on_downs'), {wait: 2.2}, status(''), say('learn3'),
    // Take control: their 4th & 3, Hodu makes the stop.
    {beat: 'control'},
  ],
  control: () => [
    fn(t => { t.series = stagedPossession({side: 'them', spotYard: 15, toGo: 3, down: 4}); syncHud(t); t.marks = marks({blue: t.series.spotZ, yellow: t.series.targetZ, arrow: 1, path: true}); t.live = liveSetup('control', t.series, false); placeLive(t); }),
    cam('follow'), status('new_drill'), goal('goal_stop'), say('stop_runner'), status(''),
    {live: 'control'},
    {branch: t => controlResult(t)},
  ],
  challenge: () => [
    {transition: 4}, fn(t => checkpoint(t, 'L1-4')),
    {beat: 'm1'},
  ],
  m1: () => [
    fn(t => { t.series = stagedPossession({side: 'us', spotYard: 25, toGo: 10, down: 1}); syncHud(t); t.marks = marks({blue: t.series.spotZ, yellow: t.series.targetZ, arrow: -1}); t.mission = 1; t.missionPlays = 0; }),
    // Chapter 4's purpose, said once: on the first entry, not on a retry.
    {branch: t => t.card === 4 ? [] : [fn(t => { t.card = 4; }), goal('goal_listen'), ...(t.settings.judge ? [say('why4_judge')] : [say('why4_q', 'hodu'), say('why4_a')])]},
    {branch: t => t.settings.judge ? [{beat: 'judge1'}] : [
      fn(t => { t.live = liveSetup('m1', t.series, t.assist.m1); placeLive(t); }), cam('follow'), status('m1_title'), say('bori_gap'), status(''), {beat: 'm1_play'},
    ]},
  ],
  m1_play: () => [
    fn(t => { if (!t.live) { t.live = liveSetup('m1', t.series, t.assist.m1); placeLive(t); } }),
    goal('goal_drive'), {live: 'm1'},
    {branch: t => m1Result(t)},
  ],
  m2: () => [
    fn(t => { t.mission = 2; t.series = stagedPossession({side: 'us', spotYard: 34, toGo: 1, down: 4}); syncHud(t); t.marks = marks({blue: t.series.spotZ, yellow: t.series.targetZ, arrow: -1}); t.live = null; }),
    {branch: t => t.settings.judge ? [{beat: 'judge2'}] : [
      fn(t => { t.live = liveSetup('m2', t.series, t.assist.m2); placeLive(t); t.musicLow = true; }),
      cam('sideline', {z: yardZ(34.5), size: 7}), status('m2_title'), say('m2_bori'), status(''),
      cam('behind'), {beat: 'm2_play'},
    ]},
  ],
  m2_play: () => [
    fn(t => { if (!t.live) { t.series = stagedPossession({side: 'us', spotYard: 34, toGo: 1, down: 4}); syncHud(t); t.marks = marks({blue: t.series.spotZ, yellow: t.series.targetZ, arrow: -1}); t.live = liveSetup('m2', t.series, t.assist.m2); placeLive(t); } t.musicLow = true; }),
    cam('behind'), goal('goal_one_yard'), {live: 'm2'},
    {branch: t => m2Result(t)},
  ],
  judge1: () => judgeScenes(1),
  judge2: () => judgeScenes(2),
  level: () => [
    fn(t => { t.musicLow = false; t.chapter = 5; const already = t.level >= 1; t.level = 1; if (!already) emit(t, 'save', 'level'); t.levelShownAt = t.clock; }),
    status('level_one'), {wait: 2.2}, status(''),
    {branch: t => t.jerseyConfirmed ? [status('already_rookie'), {wait: 1.8}, status(''), {beat: 'invite'}] : [{beat: 'locker'}]},
  ],
  locker: () => [
    fn(t => { t.chapter = 5; t.level = Math.max(1, t.level); checkpoint(t, 'jersey'); t.scene = 'locker'; t.marks = marks(); t.hud = null; t.ball = {holder: null, hidden: true}; t.celebrate = null; emit(t, 'theme', 'menu'); }),
    cam('locker'), say('hook_line'), goal('goal_jersey'),
    {jersey: true},
    fn(t => { t.jerseyConfirmed = true; t.goal = null; emit(t, 'save', 'jersey'); t.pose = 'highfive'; emit(t, 'sound', 'ui'); }), {wait: 1.1},
    fn(t => { t.pose = 'photo'; emit(t, 'photo'); emit(t, 'sound', 'result'); }), {wait: 2.4},
    {beat: 'invite'},
  ],
  invite: () => [
    fn(t => { t.scene = 'locker'; t.pose = 'photo'; }), cam('locker'),
    say('invite'), {button: ['dodge', 'save_exit']},
    fn(t => { t.exit = t.pressed === 'dodge' ? 'juke' : 'home'; }),
  ],
};
// A scripted play that waits for "Watch play", resolves once, and offers a replay.
function watch(id, stop, {tackler, side = 'us'} = {}) {
  return [
    goal('goal_watch'), {button: ['watch']},
    {play: t => scriptedPlay({side, spot: t.series.spotZ, stop, tackler}), id},
    goal('goal_result'),
  ];
}
function controlResult(t) {
  const L = t.live, out = L.outcome;
  t.drills.control = (t.drills.control ?? 0) + 1;
  if (out === 'turnover') t.stops = (t.stops ?? 0) + 1;
  const lines = out === 'turnover' ? [fn(t => { t.marks.missing = {from: L.spot, to: t.series.targetZ, yards: round1(Math.abs(t.series.targetZ - L.spot) / YARD)}; emit(t, 'sound', 'home_cheer'); turnover(t, false); }), status('stopped_short')]
    : out === 'touchdown' ? [fn(t => { t.celebrate = {side: 'them', at: t.clock}; emit(t, 'sound', 'away_touchdown'); }), status('they_scored')]
      : [fn(t => { t.celebrate = {side: 'them', at: t.clock}; emit(t, 'sound', 'away_first_down'); }), status('they_reached')];
  emit(t, 'track', 'drill_result', {drill: 'control', outcome: out, stopped: out === 'turnover', attempt: t.drills.control});
  return [...lines, {wait: 1.4}, {button: ['replay_live', 'retry', 'continue']},
    {branch: t => {
      t.celebrate = null;
      if (t.pressed === 'retry') { emit(t, 'track', 'retry', {drill: 'control'}); return [status(''), {beat: 'control'}]; }
      return [status(''), fn(t => { t.live = null; t.marks = marks(); }), {beat: 'challenge'}];
    }}];
}
function m1Result(t) {
  const L = t.live, out = L.outcome;
  t.missionPlays++;
  emit(t, 'track', 'drill_result', {drill: 'm1', outcome: out, gain: L.gain, assisted: !!t.assist.m1});
  if (out === 'first_down' || out === 'touchdown') {
    const td = out === 'touchdown';
    return [fn(t => { t.marks.gain = {from: L.pre.spotZ, to: L.spot, yards: L.gain}; emit(t, 'sound', td ? 'touchdown' : 'first_down'); if (td) t.score += 6; t.celebrate = {side: 'us', at: t.clock}; if (!td) { resume(t); t.renewedAt = t.clock; } }),
      status(td ? 'touchdown_six' : 'first_down'), {wait: 2}, fn(t => clearMission(t, 1, td ? 'touchdown' : 'first_down')), status(''),
      fn(t => { t.celebrate = null; t.live = null; }), status('honor'), {wait: 1.8}, status(''), {beat: 'm2'}];
  }
  if (out === 'turnover') {
    t.failures.m1++;
    emit(t, 'sound', 'possession_lost');
    const short = round1(Math.abs(t.series.targetZ - L.spot) / YARD);
    return [fn(t => { t.marks.gain = {from: L.pre.spotZ, to: L.spot, yards: L.gain}; t.marks.missing = {from: L.spot, to: t.series.targetZ, yards: short}; t.failedShort = short; turnover(t, false); }),
      {wait: 1.2}, {statusVars: 'm1_failed', n: short},
      {button: t.failures.m1 >= 2 && !t.assist.m1 ? ['retry_series', 'slow'] : ['retry_series']},
      {branch: t => { if (t.pressed === 'slow') { t.assist.m1 = true; emit(t, 'track', 'hint', {kind: 'slow_defenders', mission: 1, action: 'accepted'}); }
        emit(t, 'track', 'retry', {drill: 'm1', failures: t.failures.m1}); t.live = null; return [status(''), {beat: 'm1'}]; }}];
  }
  // A completed attempt: keep the old spot, draw the actual gain or loss, then the next down.
  return [fn(t => { t.marks.gain = {from: L.pre.spotZ, to: L.spot, yards: L.gain}; }), goal('goal_result'), {wait: 1.4},
    fn(t => { resume(t); t.marks.gain = null; t.live = liveSetup('m1', t.series, t.assist.m1); }), {lineupLive: true, seconds: 1.1},
    {beat: 'm1_play'}];
}
function m2Result(t) {
  const L = t.live, out = L.outcome, ok = out === 'first_down' || out === 'touchdown';
  emit(t, 'track', 'drill_result', {drill: 'm2', outcome: out, gain: L.gain, assisted: !!t.assist.m2});
  const cut = L.breakaway ? [] : [cam('ballcut', {z: L.spot, size: 6}), {wait: .9}];
  if (ok) return [...cut, fn(t => { emit(t, 'sound', 'first_down'); resume(t); t.renewedAt = t.clock; t.celebrate = {side: 'us', at: t.clock, runIn: true}; }), cam('sideline', {z: L.spot, size: 11}),
    status('first_down'), {wait: 2.3}, fn(t => clearMission(t, 2, 'first_down')), status(''), fn(t => { t.live = null; }), {beat: 'level'}];
  t.failures.m2++;
  return [...cut, fn(t => { emit(t, 'sound', 'possession_lost'); t.marks.missing = {from: L.spot, to: t.series.targetZ, yards: round1(Math.abs(t.series.targetZ - L.spot) / YARD)}; turnover(t, false); }),
    cam('sideline', {z: L.spot, size: 9}), status('m2_short'),
    {button: t.failures.m2 >= 2 && !t.assist.m2 ? ['replay_live', 'retry', 'slow'] : ['replay_live', 'retry']},
    {branch: t => { if (t.pressed === 'slow') { t.assist.m2 = true; emit(t, 'track', 'hint', {kind: 'slow_defenders', mission: 2, action: 'accepted'}); }
      emit(t, 'track', 'retry', {drill: 'm2', failures: t.failures.m2}); t.live = null;
      return [status(''), ...(t.failures.m2 === 1 ? [say('m2_hint')] : []), {beat: 'm2_play'}]; }}];
}
// Judge from the sideline: two unfamiliar stops, team and reason both right.
const JUDGE = {
  1: [{spotYard: 25, toGo: 10, down: 1, stopYard: 29, team: 'our', reason: 'downs'}, {spotYard: 25, toGo: 10, down: 1, stopYard: 37, team: 'our', reason: 'reached'}],
  2: [{spotYard: 34, toGo: 1, down: 4, stopYard: 34.5, team: 'their', reason: 'fourth'}, {spotYard: 34, toGo: 1, down: 4, stopYard: 36, team: 'our', reason: 'reached'}],
};
function judgeScenes(mission) {
  const steps = [fn(t => { t.paths[`m${mission}`] = 'judge'; })];
  JUDGE[mission].forEach((scene, i) => steps.push(
    fn(t => { t.judgeIndex = i; t.series = stagedPossession({side: 'us', spotYard: scene.spotYard, toGo: scene.toGo, down: scene.down}); syncHud(t);
      t.marks = marks({blue: t.series.spotZ, yellow: t.series.targetZ, arrow: -1}); }),
    {lineup: {side: 'us', spot: yardZ(scene.spotYard)}, seconds: 1}, cam('sideline', {z: yardZ((scene.spotYard + scene.stopYard) / 2), size: 12}),
    {statusVars: 'judge_title', n: i + 1},
    goal('goal_watch'), {button: ['watch']},
    {play: t => scriptedPlay({side: 'us', spot: t.series.spotZ, stop: yardZ(scene.stopYard)}), id: `J${mission}${i}`},
    {judge: scene},
    fn(t => { t.series = stagedPossession({side: 'us', spotYard: scene.spotYard, toGo: scene.toGo, down: scene.down}); t.marks.missing = t.marks.gain = null; }),
  ));
  steps.push(fn(t => clearMission(t, mission, 'judge')), status(''),
    mission === 1 ? {beat: 'm2'} : {beat: 'level'});
  return steps;
}
function clearMission(t, n, how) {
  const path = t.paths[`m${n}`] === 'judge' ? 'judge' : t.assist[`m${n}`] ? 'assisted' : 'play';
  t.paths[`m${n}`] = path; t.cleared[`m${n}`] = true;
  emit(t, 'track', 'mission_clear', {mission: n, path, how, failures: t.failures[`m${n}`]});
}

// ---------- State helpers ----------
function marks(extra = {}) {
  return {blue: null, yellow: null, oldYellow: null, arrow: null, gain: null, missing: null, highlight: null, lastYard: null, bracket: false, togo: false, path: false, ...extra};
}
function place(t, positions) { for (const id of ACTORS) t.actors[id] = positions[id] ? {...positions[id]} : {...t.actors[id], hidden: true}; }
function placeLive(t) {
  const L = t.live;
  for (const id of ACTORS) t.actors[id] = {...(L.extras[id] ?? t.actors[id]), hidden: false};
  t.actors.hodu = {...L.hero, pose: 'stance', fall: 0};
  if (L.runner) t.actors.r54 = {...L.runner, pose: 'stance', fall: 0};
  for (const d of L.defenders) t.actors[d.id] = {...d, pose: 'stance', fall: 0};
  L.ballHolder = L.kind === 'control' ? 'r54' : 'mond';
  t.ball = {holder: L.ballHolder};
  L.time = 0; L.started = false; L.needsRelease = true; L.frames = [liveFrame(L)];
}
function syncHud(t) { t.hud = snapshot(t.series); }
function resume(t, hud = true) { if (!resumePossession(t.series)) return; if (hud) syncHud(t); t.marks.blue = t.series.spotZ; t.marks.yellow = Math.abs(t.series.targetZ - t.series.goalZ) < 1e-6 ? null : t.series.targetZ; }
function turnover(t, apply = true) {
  const next = possessionAfterTurnover(t.series);
  if (!next) return;
  if (apply) { t.series = next; syncHud(t); t.marks.blue = next.spotZ; t.marks.yellow = next.targetZ; t.marks.arrow = next.direction; }
  else { t.hud = {...situation(next), chances: next.chances, changed: true}; t.marks.arrow = next.direction; }
}
function checkpoint(t, id) {
  if (CHECKPOINTS.indexOf(id) > CHECKPOINTS.indexOf(t.checkpoint)) t.checkpoint = id;
  emit(t, 'checkpoint', id);
}
function emit(t, type, name, props = {}) { t.events.push({type, name, ...props}); }

// ---------- Machine ----------
export function createTraining({start = 'demo', judge = false, level = 0, jerseyConfirmed = false, jersey = '13', checkpoint = null} = {}) {
  const t = {
    beat: null, queue: [], step: null, time: 0, clock: 0, chapter: 1, scene: 'field', checkpoint,
    series: null, hud: null, marks: marks(), actors: {}, ball: {holder: null}, caption: null, linkAt: null, renewedAt: null,
    line: null, status: '', statusVars: null, goal: null, camera: {mode: 'sideline', z: 0, size: 14}, celebrate: null, pose: null,
    play: null, replay: null, live: null, question: null, judge: null, pressed: null, buttons: [], transition: null,
    answers: {}, predictions: 0, settings: {judge}, assist: {m1: false, m2: false}, failures: {m1: 0, m2: 0}, paths: {}, cleared: {},
    drills: {}, stops: 0, score: 0, level, jersey, jerseyConfirmed, jerseyView: 'front', exit: null, musicLow: false, mission: 0, missionPlays: 0,
    learning: {}, events: [],
  };
  for (const id of ACTORS) t.actors[id] = {x: 0, z: 0, facing: Math.PI, pose: 'stance', fall: 0, hidden: true};
  enter(t, start);
  return t;
}
function enter(t, beat) { t.beat = beat; t.queue = BEATS[beat](t); t.step = null; emit(t, 'beat', beat); run(t); }
function run(t) {
  for (let guard = 0; guard < 200; guard++) {
    if (t.exit) { t.step = null; return; }
    if (!t.queue.length) { t.step = null; return; }
    const s = t.queue.shift();
    if (s.fn) { s.fn(t); continue; }
    if (s.status !== undefined) { t.status = s.status; t.statusVars = null; continue; }
    if (s.statusVars) { t.status = s.statusVars; t.statusVars = {n: s.n}; continue; }
    if (s.goal) { t.goal = s.goal; continue; }
    if (s.cam) { t.camera = {...t.camera, ...s.cam}; continue; }
    if (s.branch) { t.queue.unshift(...s.branch(t)); continue; }
    if (s.goto || s.beat) { enter(t, s.goto ?? s.beat); return; }
    begin(t, s); return;
  }
}
function begin(t, s) {
  t.step = s; t.time = 0; t.pressed = null;
  if (s.say) { t.line = {key: s.say, who: s.who, hold: holdFor(s.say)}; }
  if (s.button) t.buttons = typeof s.button === 'function' ? s.button(t) : s.button;
  if (s.transition) { t.transition = s.transition; t.chapter = s.transition; }
  if (s.play) {
    const spec = typeof s.play === 'function' ? s.play(t) : s.play;
    t.play = {spec, time: 0, id: s.id, pre: snapshot(t.series), resolved: false, cues: {}};
  }
  if (s.ask) { t.question = {...s.ask, choice: null, replays: 0}; }
  if (s.judge) { t.judge = {answerTeam: s.judge.team, answerReason: s.judge.reason, team: null, reason: null, checked: null, tries: 0}; }
  if (s.live) { const L = t.live; L.needsRelease = true; L.started = false; }
  if (s.lineup) { t.lineup = {from: Object.fromEntries(ACTORS.map(id => [id, {...t.actors[id]}])), to: formation(s.lineup.spot, s.lineup.side === 'us' ? -1 : 1, s.lineup.side)}; t.ball = {holder: ROLES[s.lineup.side].C}; }
  if (s.lineupLive) { t.lineup = {from: Object.fromEntries(ACTORS.map(id => [id, {...t.actors[id]}])), to: liveTargets(t.live)}; t.ball = {holder: 'mond'}; }
  if (s.jersey) { t.jerseyOpen = true; }
}
function liveTargets(L) {
  const out = {...L.extras, hodu: {...L.hero, pose: 'stance'}};
  for (const d of L.defenders) out[d.id] = {...d, pose: 'stance'};
  return out;
}
// Lines advance on their own; Enter or a click moves on early.
export function lineHold(chars) { return Math.max(2.1, Math.min(4.6, 1.2 + chars * .05)); }
function holdFor(key) { const [en, ko] = COPY[key] ?? ['', '']; return lineHold(Math.max(en.length, ko.length * 1.6)); }
function finish(t) { const s = t.step; t.step = null; t.line = null; t.buttons = []; t.transition = null; if (s?.lineup || s?.lineupLive) t.lineup = null; run(t); }

// Enter / click on the dialogue. Only lines and chapter cards can be skipped;
// questions and buttons wait for their own input.
export function advanceTraining(t) {
  const s = t.step;
  if (!s) return false;
  if (s.say && t.time >= .25) { finish(t); return true; }
  if (s.transition && t.time >= .4) { finish(t); return true; }
  return false;
}
export function pressTraining(t, id) {
  const s = t.step;
  if (id === 'replay' && (t.question || (s?.button && t.buttons.includes('replay')) || t.judge) && t.lastPlay && !t.replay) {
    t.replay = {kind: 'script', spec: t.lastPlay, time: 0};
    if (t.question) t.question.replays++;
    emit(t, 'track', 'replay', {context: t.question?.id ?? t.judge ? 'judge' : t.lastPlayId, answered: !!t.question?.choice});
    return true;
  }
  if (id === 'replay_live' && t.buttons.includes('replay_live') && t.lastLive && !t.replay) {
    t.replay = {kind: 'live', frames: t.lastLive.frames, time: 0};
    emit(t, 'track', 'replay', {context: t.lastLive.kind});
    return true;
  }
  if (!s?.button || !t.buttons.includes(id) || t.replay) return false;
  t.pressed = id;
  finish(t);
  return true;
}
// Answer a prediction. The first answer is logged separately from later ones.
export function chooseTraining(t, choice) {
  const q = t.question;
  if (q && !q.choice && !t.replay && q.options.some(o => o.id === choice)) {
    q.choice = choice;
    const first = !(q.id in t.answers);
    if (first) t.answers[q.id] = choice;
    t.predictions++;
    emit(t, 'track', 'prediction', {question: q.id, choice, correct: choice === q.answer, first, replays: q.replays, index: t.predictions});
    t.step = null;
    const feedback = q.feedback(t, choice);
    t.question = null;
    t.queue.unshift(...feedback);
    run(t);
    return true;
  }
  return false;
}
// Judge from the sideline: pick a team and a reason, then check both.
export function judgeTraining(t, part, value) {
  const j = t.judge;
  if (!j || t.replay) return false;
  if (part === 'team' && ['our', 'their'].includes(value)) { j.team = value; j.checked = null; return true; }
  if (part === 'reason' && ['downs', 'reached', 'fourth'].includes(value)) { j.reason = value; j.checked = null; return true; }
  if (part === 'check' && j.team && j.reason) {
    j.tries++;
    const correct = j.team === j.answerTeam && j.reason === j.answerReason;
    emit(t, 'track', 'judge_answer', {mission: t.mission, scene: t.judgeIndex, team: j.team, reason: j.reason, correct, first: j.tries === 1});
    j.checked = correct;
    if (correct) emit(t, 'sound', 'result');
    if (t.lastPlay) {
      const target = t.series.targetZ, stop = t.lastPlay.stop, short = (target - stop) * t.series.direction > 1e-6;
      if (short) t.marks.missing = {from: stop, to: target, yards: round1(Math.abs(target - stop) / YARD)};
    }
    return true;
  }
  if (part === 'next' && j.checked === true) { t.judge = null; t.step = null; run(t); return true; }
  if (part === 'retry' && j.checked === false) { j.team = j.reason = null; j.checked = null; return true; }
  return false;
}
export function chooseJersey(t, number) {
  if (!t.jerseyOpen || !JERSEYS.includes(number)) return false;
  t.jersey = number; emit(t, 'sound', 'ui'); emit(t, 'jersey', number);
  return true;
}
export function turnJersey(t) { if (!t.jerseyOpen) return false; t.jerseyView = t.jerseyView === 'front' ? 'back' : 'front'; emit(t, 'sound', 'ui'); return true; }
export function keepJersey(t) {
  if (!t.jerseyOpen) return false;
  t.jerseyOpen = false; t.jerseyView = 'front';
  emit(t, 'track', 'jersey_confirmed', {number: t.jersey});
  t.step = null; run(t);
  return true;
}

export function stepTraining(t, input = {x: 0, z: 0}, dt = 0) {
  dt = Math.min(Math.max(dt, 0), .1);
  t.clock += dt; t.time += dt;
  if (t.replay) { stepReplay(t, dt); return; }
  const s = t.step;
  if (!s) return;
  if (s.say && t.time >= t.line.hold) { finish(t); return; }
  if (s.wait !== undefined && t.time >= s.wait) { finish(t); return; }
  if (s.transition && t.time >= 2.6) { finish(t); return; }
  if (s.lineup || s.lineupLive) {
    const k = ease(t.time / s.seconds);
    for (const id of ACTORS) {
      const a = t.lineup.from[id], b = t.lineup.to[id];
      if (!b) continue;
      const moving = k < 1 && Math.hypot(b.x - a.x, b.z - a.z) > .05;
      t.actors[id] = {...b, x: mix(a.x, b.x, k), z: mix(a.z, b.z, k), hidden: false, pose: moving ? 'walk' : b.pose ?? 'stance', fall: 0,
        facing: moving ? Math.atan2(b.x - a.x, b.z - a.z) : b.facing};
    }
    if (k >= 1) { if (s.lineupLive) placeLive(t); finish(t); }
    return;
  }
  if (s.play) { stepPlay(t, dt); return; }
  if (s.live) { stepLive(t, input, dt); return; }
}
function stepPlay(t, dt) {
  const P = t.play;
  P.time += dt;
  const f = scriptFrame(P.spec, P.time);
  applyFrame(t, f);
  cue(t, P, 'snap', P.time >= P.spec.T.snap, 'snap');
  cue(t, P, 'contact', f.contact, 'tackle');
  cue(t, P, 'whistle', f.whistle, 'down_end');
  // Resolve once, at the whistle, from the pre-snap state captured in begin().
  if (f.whistle && !P.resolved) {
    P.resolved = true; P.outcome = resolvePlay(t.series, P.spec.stop); P.gain = round1(t.series.gain);
    t.marks.gain = {from: P.pre.spotZ, to: P.spec.stop, yards: P.gain};
    if (t.step?.demo) t.marks.gain = null;
  }
  if (f.done) { t.lastPlay = P.spec; t.lastPlayId = P.id; t.play = null; finish(t); }
}
function cue(t, P, key, when, sound) { if (when && !P.cues[key]) { P.cues[key] = true; emit(t, 'sound', sound); } }
function applyFrame(t, f) {
  for (const id of Object.keys(f.actors)) t.actors[id] = {...f.actors[id], hidden: false};
  t.ball = f.ball;
}
function stepLive(t, input, dt) {
  const L = t.live, moving = Math.hypot(input.x || 0, input.z || 0) > .05;
  if (L.needsRelease) { if (!moving) L.needsRelease = false; syncLive(t); return; }
  if (!L.started) {
    if (!moving) { syncLive(t); return; }
    L.started = true; emit(t, 'sound', 'snap'); emit(t, 'track', 'drill_start', {drill: L.kind});
    if (!t.firstControl) { t.firstControl = true; }
  }
  let remaining = dt;
  while (remaining > 1e-9 && !L.outcome) {
    const step = Math.min(remaining, 1 / 120);
    tickLive(L, t.series, input, step);
    remaining -= step;
  }
  L.frames.push(liveFrame(L));
  if (L.frames.length > 2400) L.frames.shift();
  syncLive(t);
  if (L.outcome) {
    if (L.contactId) { emit(t, 'sound', 'tackle'); emit(t, 'sound', 'down_end'); }
    if (L.contactId) { const carrier = L.kind === 'control' ? 'r54' : 'hodu', tackler = L.kind === 'control' ? 'hodu' : L.contactId; t.actors[carrier].pose = 'tackled'; t.actors[tackler].pose = 'tackling'; t.tackleAt = t.clock; }
    t.lastLive = {kind: L.kind, frames: L.frames.slice()};
    finish(t);
  }
}
function syncLive(t) {
  const L = t.live, speed = a => Math.hypot(a.vx ?? 0, a.vz ?? 0);
  t.actors.hodu = {...t.actors.hodu, ...L.hero, hidden: false, pose: speed(L.hero) > .1 ? 'run' : 'stance'};
  if (L.runner) t.actors.r54 = {...t.actors.r54, ...L.runner, hidden: false, pose: speed(L.runner) > .1 ? 'run' : 'stance'};
  for (const d of L.defenders) t.actors[d.id] = {...t.actors[d.id], ...d, hidden: false, pose: d.phase === 'windup' ? 'windup' : d.phase === 'lunge' ? 'lunge' : d.phase === 'block' ? 'block' : speed(d) > .1 ? 'run' : 'stance'};
  t.ball = {holder: L.kind === 'control' ? 'r54' : !L.started ? 'mond' : L.time > .35 ? 'hodu' : 'bori'};
}
function stepReplay(t, dt) {
  const R = t.replay;
  R.time += dt;
  if (R.kind === 'script') {
    const f = scriptFrame(R.spec, R.time);
    applyFrame(t, f);
    if (R.time >= R.spec.duration) t.replay = null;
    return;
  }
  const frames = R.frames, last = frames.at(-1);
  const f = frames.find(fr => fr.time >= R.time) ?? last;
  t.actors.hodu = {...t.actors.hodu, ...f.hero, pose: R.time >= last.time && f.contact ? (f.runner ? 'tackling' : 'tackled') : 'run', fall: 0};
  if (f.runner) t.actors.r54 = {...t.actors.r54, ...f.runner, pose: R.time >= last.time && f.contact ? 'tackled' : 'run'};
  for (const d of f.defenders) t.actors[d.id] = {...t.actors[d.id], ...d, pose: d.phase === 'windup' ? 'windup' : d.phase === 'lunge' ? 'lunge' : d.phase === 'block' ? 'block' : 'run'};
  t.ball = {holder: f.ballHolder ?? (f.runner ? 'r54' : 'hodu')};
  if (R.time >= last.time + .8) t.replay = null;
}

// ---------- What the stage draws ----------
export function trainingView(t) {
  const s = t.step, q = t.question, L = t.live;
  const waitingAnswer = !!q || !!t.judge;
  const controllable = !!s?.live && !t.replay;
  const buttons = t.replay ? [] : [...t.buttons];
  if ((q || t.judge) && t.lastPlay) buttons.unshift('replay');
  return {
    beat: t.beat, chapter: t.chapter, scene: t.scene, transition: s?.transition ? t.transition : null,
    line: t.line && {key: t.line.key, who: t.line.who}, canAdvance: !!(s?.say || s?.transition),
    status: t.status, statusVars: t.statusVars, goal: t.goal, caption: t.caption,
    question: q && {id: q.id, prompt: q.prompt, options: q.options}, judge: t.judge && {team: t.judge.team, reason: t.judge.reason, checked: t.judge.checked, mission: t.mission},
    buttons, controllable, waitingReady: controllable && !L?.started, needsRelease: controllable && L?.needsRelease,
    hud: t.hud, renewed: t.renewedAt !== null && t.clock - t.renewedAt < 1.6, link: t.linkAt === null ? null : t.clock - t.linkAt < 1.6 ? 'down' : t.clock - t.linkAt < 3.4 ? 'distance' : null,
    marks: t.marks, camera: t.camera, actors: t.actors, ball: t.ball, celebrate: t.celebrate, pose: t.pose, replaying: !!t.replay,
    jerseyOpen: !!t.jerseyOpen, jersey: t.jersey, jerseyView: t.jerseyView, level: t.level, score: t.score,
    musicLow: waitingAnswer || t.musicLow, waitingAnswer, live: L && {kind: L.kind, started: L.started, spot: L.spot, outcome: L.outcome},
    exit: t.exit,
  };
}
// The jersey number and lessons that travel into later chapters.
export function trainingResult(t) {
  return {level: t.level, jersey: t.jersey, jerseyConfirmed: t.jerseyConfirmed, paths: {...t.paths}, assist: {...t.assist},
    learning: Object.fromEntries(Object.entries(t.learning).filter(([, v]) => v === true)), checkpoint: t.checkpoint};
}
// Pop events for the stage (sounds, saves, analytics).
export function drainTraining(t) { const out = t.events; t.events = []; return out; }
// Where a resumed player starts: a stable chapter boundary, never mid-play.
export function startBeatFor(checkpoint) {
  return {'L1-2': 'series', 'L1-3': 'defend', 'L1-4': 'challenge', jersey: 'locker'}[checkpoint] ?? 'demo';
}
