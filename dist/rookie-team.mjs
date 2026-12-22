// Level 2 · First team game (Major Iteration 01): pure data and math for the
// handoff run, the pass and the play call. No DOM, no Three.js. The beats and
// the movement live in rookie-training.mjs; possession rules live in rules.mjs.
//
// Yards are real yards on a 100-yard field, counted from our own goal line.
// The 3D field shows a 52.5-yard window of it (see rookie-fourth.mjs).
import {FIELD, REAL} from './rookie-fourth.mjs';
import {receiverRead} from './receiving.mjs';

// ---------- Situation ----------
// Scene 1: our ball, 25 yards from their end zone, 1st & 10.
export const OFFENSE = Object.freeze({from: 25, toGo: 10});
export const FG_RANGE = 30; // a field goal is offered from here in, a punt from farther out
export const TOUCHBACK = 80; // a punt into the end zone: they start on their own 20, 80 yards from ours
// The part of the real field the 3D window shows while we attack their end zone.
export const windowScene = windowYard => ({spot: windowYard, line: windowYard + REAL - FIELD});
export const yardsToEndZone = windowYard => Math.round(FIELD - windowYard);
export const kickFor = toEndZone => toEndZone <= FG_RANGE ? 'fg' : 'punt';
// What the player may call. On fourth down the kick they learned joins the two plays.
export const callsFor = ({down, toEndZone}) => ['l2_run', 'l2_pass', ...(down === 4 ? [kickFor(toEndZone)] : [])];
// Where a punt comes down, and where they start: a ball that reaches the end zone comes out to their 20.
export function puntResult(line, yards) {
  const land = Math.min(REAL, line + yards);
  return {land, start: land >= REAL ? TOUCHBACK : land};
}

// ---------- The way TV writes it ----------
const ORDINAL = ['', '1st', '2nd', '3rd', '4th'];
export const ordinal = down => ORDINAL[down] ?? String(down);
// "3rd & 3" style down and distance, the same in every language.
export function downLabel(hud) {
  if (!hud) return '';
  return `${ordinal(hud.down)} & ${hud.goalToGo ? 'Goal' : hud.toGo}`;
}

// ---------- The handoff run ----------
// Mond holds #91 for about three seconds; the lane beside the block is open.
// #54 comes across from the outside. #21 keeps between Hodu and the end zone, so a run gains a little at a time.
export const RUN = Object.freeze({
  back: 2.2, retreat: 3.4,            // field units behind the line where the ball is handed over, and how far back Hodu may go
  snap: .22, give: .42, handoff: .56, // seconds: ball reaches Bori, leaves Bori, is Hodu's
  hold: 3,                            // seconds the block lasts
  lane: {x: -.25, width: 1.5, depth: 5},
  lb: {depth: 3, wide: 2.3, pace: 2.6, trigger: 5.6, windup: .62},
  safety: {depth: 5.6, firstDepth: 4.6, wide: 1.1}, // closer on the very first run, so it ends short of yellow and the lessons follow
  contain: {pace: 3.6, close: 4.4, near: 2.9, cushion: 2.8},
});

// ---------- The pass ----------
export const PASS = Object.freeze({
  split: 3.1,                         // how far to the side Hodu lines up
  drop: 1.4, snap: .22,               // Bori's steps back, and when the snap reaches Bori
  early: .7, settle: .14, flight: .85, lead: .55, // seconds before Bori looks up, seconds open before the throw, seconds in the air, how much of the run Bori leads (less than all of it: Hodu has to go to the ring, not just keep running)
  gap: 2.1, wideGap: 1.5, radius: 1.6, wideRadius: 2.5, // openness and catching; the wide ones after two passes that did not work
  patience: 4.6,                      // seconds before Bori gives up looking
  short: 1.7,                         // until the first catch, passes come down this far in front of the end zone: the play call comes next
  over: 6.4, overFlight: .6, clear: 3.6, // the first throw is too hard: it lands this far past Hodu, sooner, and this far from where Hodu's run ends
  ramp: .7,                           // seconds to get back to full speed after the catch
  man: {depth: 2.3, pace: 4.3, lag: .42}, deep: {depth: 5, pace: 3.5, shade: .8, stay: 1.9, cushion: 3.2}, air: .62,
  after: {man: {pace: 4.4, trigger: 0}, deep: {pace: 2.6, trigger: 4.8, windup: .55}},
});
export const passEase = wide => ({gap: wide ? PASS.wideGap : PASS.gap, radius: wide ? PASS.wideRadius : PASS.radius});
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
// Is Hodu open: past the line, away from both defenders, with nobody in the way of the ball?
export const readOpen = (bori, hodu, defenders, lineZ, gap) => receiverRead(bori, hodu, defenders, lineZ, {openGap: gap, deepest: 14});
// Where the pass comes down: ahead of the runner, inside the field.
export function landingSpot(h, {side, back}) {
  return {x: clamp(h.x + h.vx * PASS.flight * PASS.lead, -side, side), z: Math.max(h.z + h.vz * PASS.flight * PASS.lead, back)};
}
// Bori's first throw: over Hodu's head and too far to run down. Close to the back of the end zone there is
// no room to throw past Hodu, so it sails to the side Hodu is not running to.
export function overthrowSpot(from, h, {side, back}) {
  const dx = h.x - from.x, dz = h.z - from.z, n = Math.hypot(dx, dz) || 1;
  const at = {x: clamp(h.x + dx / n * PASS.over, -side, side), z: Math.max(h.z + dz / n * PASS.over, back)};
  const ends = {x: h.x + (h.vx || 0) * PASS.overFlight, z: Math.max(h.z + (h.vz || 0) * PASS.overFlight, back + 1.2)};
  if (dist(at, ends) < PASS.clear) { const away = Math.sign(-h.vx || h.x) || 1, x = ends.x + away * PASS.clear; at.x = clamp(Math.abs(x) <= side ? x : ends.x - away * PASS.clear, -side, side); }
  return at;
}
export const catches = (h, target, radius) => dist(h, target) <= radius;
// The ball in the air. Near the end it bends to raised hands that are close enough.
export function flightBall(p, h) {
  const u = clamp(p.time / (p.over ? PASS.overFlight : PASS.flight), 0, 1), high = p.over ? 3.1 : 2;
  const ball = {holder: null, x: p.from.x + (p.target.x - p.from.x) * u, z: p.from.z + (p.target.z - p.from.z) * u, y: 1.9 + (p.over ? .35 - 1.9 : -.1) * u + 4 * high * u * (1 - u)};
  if (!p.over && u > .7 && catches(h, p.target, p.radius)) {
    const k = (u - .7) / .3; ball.x += (h.x - ball.x) * k; ball.z += (h.z - .4 - ball.z) * k; ball.y += (2 - ball.y) * k;
  }
  return ball;
}
// A ball nobody caught bounces once and lies there.
export const deadBall = (at, since) => ({holder: null, x: at.x, z: at.z, y: .35 + Math.abs(Math.sin(Math.min(since, .5) * Math.PI * 2)) * .7 * Math.max(0, 1 - since * 1.6)});

// ---------- Showing a play instead of running it ----------
// For "Judge from the sideline": the player makes the calls and this runs Hodu.
export function autoRun(L) {
  const h = L.hero, p = L.pass;
  if (p && p.stage === 'route') {
    // Up a few steps, then cut inside, where there is more grass. Back out if nobody threw by then.
    return L.time < .7 ? {x: 0, z: -1} : L.time < 2.1 ? {x: -p.side, z: -.2} : {x: p.side, z: -.2};
  }
  if (p && p.stage === 'flight') {
    if (p.over) return {x: 0, z: -.6};
    const dx = p.target.x - h.x, dz = p.target.z - h.z, n = Math.hypot(dx, dz);
    return n > .25 ? {x: dx / n, z: dz / n} : {x: 0, z: 0};
  }
  // Straight ahead; a quarter second after a crouch, sidestep for half a second.
  const d = L.defenders.find(a => a.phase === 'windup' || a.phase === 'lunge'), cuts = L.cuts ??= {};
  if (d && !cuts[d.id]) cuts[d.id] = {at: L.time + .25, side: Math.abs(h.x) > 3 ? -Math.sign(h.x) : d.aimX > 0 ? -1 : 1};
  const cut = Object.values(cuts).find(c => L.time >= c.at && L.time < c.at + .5);
  return cut ? {x: cut.side, z: -.25} : {x: 0, z: -1};
}
