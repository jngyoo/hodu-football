// Level 3 · Eleven on offense (Major Iteration 01): pure data and math for the 11 v 11 formation, the team
// diagram, the two quarterback drills, the position cards and the play on the locker TV. No DOM, no Three.js.
// The beats and the movement live in rookie-training.mjs; possession rules live in rules.mjs.
//
// Places are field units from the ball: x to the right, z behind our line (negative z is their side).
import {RUN, LINE} from './rookie-team.mjs';

// ---------- Tuning ----------
// `easy` is used after two failures in the same drill, and from the first try with reduced motion.
export const ELEVEN = Object.freeze({scale: .78, pace: 5.6, edge: 6.4});
export const GIVE = Object.freeze({snap: .3, at: .5, window: 1.5, easy: Object.freeze({window: 2.2}), ready: 1.5, again: .9, hand: .12, pace: 5, gain: 5, miss: .55});
export const THROW = Object.freeze({snap: .3, openAt: 1.2, pocket: 3, easy: Object.freeze({openAt: .8, pocket: 4.5}), ready: 1.5, again: .9, flight: .75, drop: .25, after: .3});
export const FAILS = 2; // failures before a drill gets easier, without a word
export const tune = (base, easy) => ({...base, ...(easy ? base.easy : null)});
export const eased = (failures, reduced = false) => reduced || failures >= FAILS;

// ---------- The formation ----------
// Real rules: seven on the line of scrimmage (five linemen, the tight end and one receiver), four behind it.
// `slot` is the place on the team diagram, `id` who normally stands there.
const back = LINE.ours;
export const GROUPS = Object.freeze(['rb', 'qb', 'ol', 'wr']);
export const SLOTS = Object.freeze([
  {slot: 'rb', group: 'rb', id: 'hodu', x: RUN.beside, z: RUN.back + .91},
  {slot: 'qb', group: 'qb', id: 'bori', x: 0, z: RUN.qb},
  {slot: 'c', group: 'ol', id: 'mond', x: 0, z: back},
  {slot: 'lg', group: 'ol', id: 'g64', x: -1.4, z: back},
  {slot: 'rg', group: 'ol', id: 'g66', x: 1.4, z: back},
  {slot: 'lt', group: 'ol', id: 'g68', x: -2.8, z: back + .1},
  {slot: 'rt', group: 'ol', id: 'g76', x: 2.8, z: back + .1},
  {slot: 'te', group: 'wr', id: 'w88', x: 4.2, z: back + .1},
  {slot: 'wl', group: 'wr', id: 'w84', x: -6.2, z: back},
  {slot: 'ws', group: 'wr', id: 'w19', x: -4.7, z: 2},
  {slot: 'wr', group: 'wr', id: 'w11', x: 6.2, z: 1.7},
].map(Object.freeze));
// Their eleven: four linemen, three behind them, four at the back. Nobody names them in Level 3.
export const DEFENSE = Object.freeze([
  {id: 'r91', x: 0, z: -LINE.theirs}, {id: 'r93', x: -1.4, z: -LINE.theirs}, {id: 'r97', x: 1.4, z: -LINE.theirs}, {id: 'r95', x: 2.8, z: -LINE.theirs},
  {id: 'r54', x: RUN.lb.wide, z: -RUN.lb.depth}, {id: 'r52', x: -3, z: -2.7}, {id: 'r58', x: 4.4, z: -2.5},
  {id: 'r21', x: -RUN.safety.wide, z: -RUN.safety.depth}, {id: 'r24', x: -6.1, z: -2.5}, {id: 'r29', x: 6.1, z: -2.9}, {id: 'r31', x: -4.6, z: -4.6},
].map(Object.freeze));
// The only defenders who can end a play, the same three as in Level 2. Everybody else is tied up with somebody.
export const ACTIVE = Object.freeze(['r91', 'r54', 'r21']);
export const EXTRAS = Object.freeze(['g68', 'g76', 'w11', 'w19', 'w84', 'w88', 'r95', 'r52', 'r58', 'r24', 'r29', 'r31']);
export const US = Object.freeze(SLOTS.map(s => s.id));
export const PAIRS = Object.freeze({mond: 'r91', g64: 'r93', g66: 'r97', g76: 'r95', g68: 'r52', w88: 'r58', w84: 'r24', w11: 'r29', w19: 'r31'});
const PARTNER = Object.freeze(Object.fromEntries(Object.entries(PAIRS).flatMap(([a, b]) => [[a, b], [b, a]])));
export const partner = id => PARTNER[id] ?? null;

// Who stands where in each part. In part 2 Hodu is the quarterback, and Bori lines up behind Hodu to run by.
const LINEUPS = {run: {}, qb: {qb: {id: 'hodu'}, rb: {id: 'bori', x: 1.9, z: 4.3}}};
export const seats = (lineup = 'run') => SLOTS.map(s => ({...s, ...LINEUPS[lineup][s.slot]}));
// All 22 before the snap, in field coordinates.
export function lineup11(kind, {x = 0, spot = 0} = {}) {
  return Object.fromEntries([...seats(kind), ...DEFENSE].map(p => [p.id, {x: x + p.x, z: spot + p.z}]));
}
// The team diagram is the same formation seen from above, in percent of its box: it can never disagree with the field.
const BOX = {x: 6.9, top: -.1, bottom: 5};
export const diagram = kind => seats(kind).map(s => ({slot: s.slot, group: s.group, id: s.id, left: (s.x + BOX.x) / (BOX.x * 2) * 100, top: (s.z - BOX.top) / (BOX.bottom - BOX.top) * 100}));

// ---------- Where everybody goes ----------
// Way points [seconds, x, z]. A run: the line opens the hole of Level 2, and the other pairs fight outside the lane.
export const RUN_PATHS = Object.freeze({
  mond: [[.5, -1.7, .7]], r91: [[.5, -2.4, -.55]], g64: [[.5, -3.05, .75]], r93: [[.5, -3.75, -.55]], g66: [[.5, 3.05, .75]], r97: [[.5, 3.05, -.9]],
  g76: [[.5, 4.4, .8]], r95: [[.5, 4.4, -.6]], g68: [[.35, -3.2, 1], [1, -4.5, .8]], r52: [[.4, -3.4, -2.6], [1.1, -5.15, -.45]],
  w88: [[.25, 4.7, .6], [.7, 5.9, -.3], [1.2, 5.9, -1.3]], r58: [[1.1, 5.7, -2.75]],
  w11: [[.9, 6.2, -3.4], [1.5, 5.6, -5]], r29: [[1.4, 5.3, -6.5]],
  w19: [[.8, -4.6, -2.3], [1.2, -4.5, -3.6]], r31: [[1.2, -4.4, -5.1]],
  w84: [[.9, -6.2, -2]], r24: [[.9, -6.2, -3.45]],
});
// A pass: the five linemen set a pocket around the quarterback. #91 gets by Mond late, through the only gap.
// `u` paths are fractions of the pocket time, so a longer pocket is the same picture, slower.
export const POCKET = Object.freeze({
  r91: [[0, 0, -.9], [.15, -.1, -.45], [.5, -.35, -.4], [.72, -.6, .7], [1, -.42, 1.52]],
  mond: [[0, 0, .75], [.15, .1, .9], [.5, .4, .95], [.72, .9, 1.1], [1, 1, 1.15]],
});
export const THROW_PATHS = Object.freeze({
  g64: [[.6, -2, 1.25]], r93: [[.7, -2.2, -.15]], g66: [[.6, 2.35, 1]], r97: [[.7, 2.4, -.4]], g68: [[.7, -3.4, 1.6]], r52: [[1.2, -3.7, .2]],
  g76: [[.7, 3.7, 1.4]], r95: [[.8, 3.8, 0]], w88: [[.7, 5, 1.7]], r58: [[1.1, 5.2, .3]], w19: [[1.6, -1.9, -4.6], [3, -1.7, -6]], r31: [[1.6, -2, -6.1], [3, -1.7, -7.5]],
});
// The two teammates who run out for the throw. The open one turns back toward the ball; the other has a defender on them.
const mirror = (path, side) => path.map(([t, x, z]) => [t, x * side, z]);
const OPEN = {mate: at => [[at * .8, 5.9, -3], [at, 5.4, -3.6], [at + .7, 4.5, -3.4], [at + 4, 4.1, -3.1]], man: at => [[at * .8, 5.7, -5.4], [at + .5, 5.5, -6.7]]};
const SHUT = {mate: at => [[at * .8, 5.9, -3], [at + .7, 5.2, -4], [at + 4, 4.9, -3.7]], man: at => [[at * .8, 5.2, -4.2], [at + .7, 4.1, -3.1], [at + 4, 3.8, -2.8]]};
export function throwPaths(side, openAt) {
  const right = side > 0 ? OPEN : SHUT, left = side > 0 ? SHUT : OPEN;
  return {...THROW_PATHS, w11: right.mate(openAt), r29: right.man(openAt), w84: mirror(left.mate(openAt), -1), r24: mirror(left.man(openAt), -1)};
}
export const mateOn = side => side > 0 ? 'w11' : 'w84';
// The place on a path at a time: straight between way points, still after the last one.
export function along(path, t, from) {
  let [t0, x0, z0] = from ? [0, from.x, from.z] : path[0];
  for (const [t1, x1, z1] of path) {
    if (t < t1) { const k = t1 > t0 ? Math.max(0, (t - t0) / (t1 - t0)) : 1; return {x: x0 + (x1 - x0) * k, z: z0 + (z1 - z0) * k}; }
    t0 = t1; x0 = x1; z0 = z1;
  }
  return {x: x0, z: z0};
}

// ---------- The handoff ----------
// Bori jogs by on Hodu's right for as long as the window is open, then runs up the lane.
export const GIVE_SIDE = 1;
export const giveOpen = (time, T = GIVE) => time >= T.at - 1e-9 && time <= T.at + T.window + 1e-9;
export function judgeGive(time, dir, T = GIVE) {
  if (time > T.at + T.window + 1e-9) return 'miss';
  return dir === GIVE_SIDE && giveOpen(time, T) ? 'ok' : null;
}
export function boriBy(time, T = GIVE) {
  const {x, z} = seats('qb').find(s => s.id === 'bori');
  return along([[.1, x, z], [T.at, 1.88, 3.95], [T.at + T.window, 1.5, 1.8], [T.at + T.window + 1, 1, -1.4]], time, {x, z});
}

// ---------- The throw ----------
// Nothing here is random: the right side opens on the first try, the left side on the next, and so on.
export const openSide = attempt => attempt % 2 === 0 ? 1 : -1;
export function judgeThrow(time, dir, side, T = THROW) {
  if (time >= T.pocket - 1e-9) return 'sack';
  if (!dir) return null;
  if (time < T.openAt - 1e-9) return 'early';
  return dir === side ? 'ok' : 'covered';
}
export const direction = input => Math.abs(input?.x || 0) > .3 ? Math.sign(input.x) : 0;

// ---------- Position cards ----------
// Every word on a card is a key into rookie-copy.mjs. `better` says which of two records to keep.
export const CARDS = Object.freeze({
  rb: {who: 'hodu', name: 'card_name_hodu', number: null, group: 'rb', tv: 'RB', better: Math.max, best: 'card_best_rb'},
  qb: {who: 'bori', name: 'card_name_bori', number: '7', group: 'qb', tv: 'QB', better: Math.min, best: 'card_best_qb'},
});
export const CARD_IDS = Object.freeze(Object.keys(CARDS));
const record = v => Number.isFinite(v) && v >= 0 && v < 1000 ? Math.round(v * 10) / 10 : null;
// A card is kept once earned. Gold stays, and only a better record replaces the old one.
export function mergeCard(id, old, now) {
  const a = record(old?.best), b = record(now?.best);
  return {earned: !!(old?.earned || now?.earned), gold: !!(old?.gold || now?.gold), best: a === null ? b : b === null ? a : CARDS[id].better(a, b)};
}
export function readCards(raw) {
  const out = {};
  if (raw && typeof raw === 'object') for (const id of CARD_IDS) if (raw[id]?.earned === true) out[id] = mergeCard(id, null, {earned: true, gold: raw[id].gold === true, best: raw[id].best});
  return out;
}

// ---------- The play on the locker TV ----------
// One scripted 11 v 11 run from the opening (game-overview.mjs draws it). Part 5 shows the same one again.
export const TV_PLAY = Object.freeze({play: 'run', set: 1, seconds: 5, loop: 7.4, look: 3.4});
export const tvClock = (time, reduced = false) => reduced ? 0 : Math.max(0, Math.min(TV_PLAY.seconds, time % TV_PLAY.loop - TV_PLAY.set));
// Hodu looks left and right for the ball, then gives up.
export const lookAround = (time, reduced = false) => reduced || time >= TV_PLAY.look ? 0 : Math.sin(time / TV_PLAY.look * Math.PI * 4) * .75 * Math.min(1, (TV_PLAY.look - time) * 2);
