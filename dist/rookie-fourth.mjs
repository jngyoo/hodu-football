// "The Fourth-Try Choice" (Major Iteration 01, Level 1 chapter): pure data and
// math for the three scenes and the kick timing meter. No DOM, no Three.js.
// Distances are yards counted from our own goal line; the field is 52.5 yards.
export const FIELD = 52.5;

// What the player may choose in each scene. `depths` places the two defenders
// of the "go for it" play (in field units, 1 yard = .4) so the play fits the
// short field. Scene 3 is goal to go: only the end zone helps.
export const SCENES = Object.freeze([null,
  {n: 1, spot: FIELD - 40, toGo: 6, us: 0, them: 0, options: ['go', 'punt'], ask: 'f1_ask', depths: {lb: 2, safety: 4.8}},
  {n: 2, spot: FIELD - 15, toGo: 6, us: 0, them: 0, options: ['go', 'fg'], ask: 'f2_ask', depths: {lb: 2, safety: 4.8}},
  {n: 3, spot: FIELD - 2, toGo: 2, us: 0, them: 3, options: ['go', 'fg'], ask: 'f3_ask', depths: {lb: 1, safety: 2.4}},
]);

// ---------- Kick timing ----------
// A marker sweeps the bar and the player stops it. It never ends on its own,
// so nobody is rushed. The green zone widens after two misses or with reduced motion.
export const KICK = Object.freeze({period: 1.7, slowPeriod: 2.5, zone: .2, wideZone: .3, punt: {good: 28, ok: 20, weak: 12}, flight: {punt: 1.5, fg: 1.3}});
export const SNAP_BACK = 2.8;      // field units behind the line where a field goal is kicked from
export function meterPos(time, period) {
  const k = (time / period * 2) % 2, tri = k < 1 ? k : 2 - k;
  return tri * tri * (3 - 2 * tri);
}
export const kickZone = slow => slow ? KICK.wideZone : KICK.zone;
export const kickPeriod = slow => slow ? KICK.slowPeriod : KICK.period;
export const inZone = (pos, zone) => Math.abs(pos - .5) <= zone + 1e-9;
// A punt always goes; a better timed one goes farther.
export function puntYards(pos, zone) {
  const off = Math.abs(pos - .5);
  return off <= zone + 1e-9 ? KICK.punt.good : off <= .38 ? KICK.punt.ok : KICK.punt.weak;
}
// Where a field goal crosses the posts, sideways. Inside the posts only when the timing is good.
export const POST_HALF = 1.1;
export function fieldGoalX(pos, zone) {
  const off = pos - .5;
  return Math.abs(off) <= zone + 1e-9 ? off / zone * .9 : Math.sign(off) * (1.7 + (Math.abs(off) - zone) * 7);
}
// Field position helpers for the small position bar (0 = our goal, 1 = theirs).
export const barFraction = yard => Math.max(0, Math.min(1, yard / FIELD));
