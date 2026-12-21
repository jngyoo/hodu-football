// "The Fourth-Try Choice" (Major Iteration 01, Level 1 chapter): pure data and
// math for the three scenes and the kick timing meter. No DOM, no Three.js.
//
// Two yard scales, on purpose. The practice field in 3D is 52.5 yards long,
// but the situations are told on a real 100-yard field, because "they start
// 13 yards from our goal" after a failed try and a 20-yard punt are not how a
// real game goes and confused the owner. So the 3D field is a 52.5-yard
// *window* onto the real field: `spot` places the ball in the window (yards
// from the window's near edge) and `line` says where that is on the real field
// (yards from our own goal line). Scene 1 shows our half, scenes 2 and 3 theirs.
export const FIELD = 52.5;
export const REAL = 100;

// What the player may choose in each scene. `talk` is said once before the choice: [line, who]. `depths` places the two defenders
// of the "go for it" play (in field units, 1 yard = .4) so the play fits the
// short field. Scene 3 is goal to go: only the end zone helps.
export const SCENES = Object.freeze([null,
  {n: 1, spot: 30, line: 30, toGo: 6, us: 0, them: 0, options: ['go', 'punt'], talk: [], ask: 'f1_ask', depths: {lb: 2, safety: 4.8}},
  {n: 2, spot: FIELD - 20, line: REAL - 20, toGo: 6, us: 0, them: 0, options: ['go', 'fg'],
    talk: [['f2_talk_1', 'bori'], ['f2_talk_2', 'hodu'], ['f2_talk_3', 'bori'], ['f2_talk_4', 'hodu'], ['f2_talk_5', 'bori']], ask: 'f2_ask', depths: {lb: 2, safety: 4.8}},
  {n: 3, spot: FIELD - 2, line: REAL - 2, toGo: 2, us: 0, them: 3, options: ['go', 'fg'],
    talk: [['f3_talk_1', 'bori'], ['f3_talk_2', 'hodu']], ask: 'f3_ask', depths: {lb: 1, safety: 2.4}},
]);
// A spot in the 3D window, told as real yards from our own goal line.
export const realYard = (scene, windowYard) => scene.line + (windowYard - scene.spot);
// The stretch of the real field the 3D window shows, as [from, to] real yards.
export const windowOf = scene => [scene.line - scene.spot, scene.line - scene.spot + FIELD];
// The far end of the 3D field is their end zone only when the window reaches it.
export const showsTheirGoal = scene => windowOf(scene)[1] >= REAL - 1e-6;

// ---------- Kick timing ----------
// A marker sweeps the bar and the player stops it. It never ends on its own,
// so nobody is rushed. The green zone widens after two misses or with reduced motion.
export const KICK = Object.freeze({period: 1.7, slowPeriod: 2.5, zone: .2, wideZone: .3, punt: {good: 45, ok: 38, weak: 28}, flight: {punt: 1.7, fg: 1.3}});
export const SNAP_BACK = 2.8;      // field units behind the line where a field goal is kicked from
export function meterPos(time, period) {
  const k = (time / period * 2) % 2, tri = k < 1 ? k : 2 - k;
  return tri * tri * (3 - 2 * tri);
}
export const kickZone = slow => slow ? KICK.wideZone : KICK.zone;
export const kickPeriod = slow => slow ? KICK.slowPeriod : KICK.period;
export const inZone = (pos, zone) => Math.abs(pos - .5) <= zone + 1e-9;
// A punt always goes; a better timed one goes farther. Real yards: an ordinary punt is about 45.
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
// Field map helper: a real yard line as a fraction of the map (0 = our goal line, 1 = theirs).
export const barFraction = yard => Math.max(0, Math.min(1, yard / REAL));
