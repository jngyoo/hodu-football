// Rookie Training (Major Iteration 01): a first practice game, from our drive
// to a touchdown through one defensive stand and the jersey choice. Pure state, no DOM or Three.js, so every route can be tested.
// Every scripted or live result goes through rules.mjs exactly once; replays
// read saved movement and never touch the series.
import {createPossession, resolvePlay, resumePossession, possessionAfterTurnover, wholeYardSpot, YARD} from './rules.mjs';
import {moveRunner, sweepHit} from './physics.mjs';
import {carriedBallZ} from './onboarding.mjs';
import {COPY} from './rookie-copy.mjs';
import * as F from './rookie-fourth.mjs';
import * as G from './rookie-team.mjs';
import * as E from './rookie-eleven.mjs';

export const GOAL = -10.2, HOME_GOAL = 10.8;
// "Our N" counts yards from our own goal line; we attack toward GOAL (-z).
export const yardZ = yards => HOME_GOAL - yards * YARD;
export const zYard = z => (HOME_GOAL - z) / YARD;
export const ACTORS = ['hodu', 'bori', 'mond', 'r54', 'r91', 'r21', 'g64', 'g66', 'r93', 'r97', ...E.EXTRAS];
// Level 2 is five against five: two more linemen on each side. They only block each other.
// Level 3 is eleven against eleven: twelve more. None of these is on the field unless a scene places them.
export const LINEMEN = ['g64', 'g66', 'r93', 'r97', ...E.EXTRAS];
export const JERSEYS = ['13', '23', '28'];
// L2-1 is the fourth-try drill (its name is older than Level 2). L2-2 is Level 2, scene 1; L2-3 is its scene 3, their ball.
// Level 2 saves at the start of each part: L2-T the coin toss, L2-2 the run, L2-P the pass, L2-K our kickoff, L2-3 the defense,
// L2-L the last drive, L2-E the locker after the game. Level 3: L3-T the TV, L3-1 to L3-3 the three places on the team, L3-D the drive, L3-E its locker.
export const CHECKPOINTS = ['L1-2', 'L1-3', 'L1-4', 'jersey', 'L2-1', 'L2-T', 'L2-2', 'L2-P', 'L2-K', 'L2-3', 'L2-L', 'L2-E', 'L3-T', 'L3-1', 'L3-2', 'L3-3', 'L3-D', 'L3-E'];
export const CONTACT = 1.5; // same swept contact radius as the opening drills
export const SNAP = .6;
export const BODY = 1.3; // two figures closer than this are drawn through each other
export const HASH = 2.5; // the painted hash marks: a ball down outside them is brought in to them
const HERO_SPEED = 6.2, SLOW = .72;
// The tackle Hodu can dodge. windup: the crouch the player reads. lunge: the dive.
export const RUSH = Object.freeze({windup: .75, lungeSpeed: 7.4, lungeMax: .62, recover: 1.1, start: .3, ramp: .6, retreat: 2.2,
  lb: {depth: 4.2, pace: 1.6, trigger: 7.4}, safety: {depth: 8.4, pace: 1.2, trigger: 6.6}});
const ROLES = {
  us: {C: 'mond', QB: 'bori', RB: 'hodu', DL: 'r91', LB: 'r54', S: 'r21'},
  them: {C: 'r91', QB: 'r21', RB: 'r54', DL: 'mond', LB: 'hodu', S: 'bori'},
};
export const TEAM = {hodu: 'us', bori: 'us', mond: 'us', g64: 'us', g66: 'us', r54: 'them', r91: 'them', r21: 'them', r93: 'them', r97: 'them', ...Object.fromEntries(E.EXTRAS.map(id => [id, id[0] === 'r' ? 'them' : 'us']))};
// Where the next play starts, sideways: where the ball went down, or the near hash mark.
export const spotAcross = x => Math.max(-HASH, Math.min(HASH, x));
// Push overlapping figures apart. `pin` marks the ones that hold their ground. The push is turned a
// little, so two figures walking straight at each other pass instead of blocking each other.
export function separate(bodies, {pin = () => false, skip = () => false, turn = 0, rounds = 1} = {}) {
  const cos = Math.cos(turn), sin = Math.sin(turn);
  for (let r = 0; r < rounds; r++) for (let i = 0; i < bodies.length; i++) for (let j = i + 1; j < bodies.length; j++) {
    const a = bodies[i], b = bodies[j], pa = pin(a), pb = pin(b);
    if (pa && pb || skip(a, b)) continue;
    let dx = b.x - a.x, dz = b.z - a.z, n = Math.hypot(dx, dz);
    if (n >= BODY) continue;
    if (n < 1e-4) { dx = 1; dz = 0; n = 1; }
    const push = BODY - Math.hypot(b.x - a.x, b.z - a.z), ux = (dx * cos - dz * sin) / n, uz = (dx * sin + dz * cos) / n, k = pa || pb ? push : push / 2;
    if (!pa) { a.x -= ux * k; a.z -= uz * k; }
    if (!pb) { b.x += ux * k; b.z += uz * k; }
  }
}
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
  return {side, dir: s.direction, down: 5 - s.chances, toGo: Math.max(1, Math.round(Math.abs(s.targetZ - s.spotZ) / YARD)),
    spotZ: s.spotZ, targetZ: s.targetZ, spotYard: Math.round(zYard(s.spotZ)), goalToGo};
}
const snapshot = s => ({...situation(s), chances: s.chances});

// ---------- Formations and scripted plays ----------
export function formation(spot, dir, side) {
  const r = ROLES[side], f = facingFor(dir), b = facingFor(-dir), goal = dir < 0 ? GOAL : HOME_GOAL;
  // Close to the goal line the defense backs into the end zone, never past it.
  const deep = (depth, limit) => dir < 0 ? Math.max(spot - depth, goal - limit) : Math.min(spot + depth, goal + limit);
  return {
    [r.C]: pose(0, spot - dir * .55, f), [r.QB]: pose(.15, spot - dir * 1.9, f), [r.RB]: pose(.45, spot - dir * 3.6, f),
    [r.DL]: pose(-.1, spot + dir * 1.05, b), [r.LB]: pose(-.95, deep(3.4, 1.8), b), [r.S]: pose(1.35, deep(6.4, 2.3), b),
  };
}
// The path is scripted; the spot it stops at is resolved by the rules.
export function scriptedPlay({side, spot, stop, tackler}) {
  const dir = side === 'us' ? -1 : 1, roles = ROLES[side], start = formation(spot, dir, side);
  const qb = start[roles.QB], hand = {x: 1.8, z: qb.z + dir * .15};
  const end = {x: 1.85, z: stop - dir * .5};
  const T = {snap: SNAP, toQB: SNAP + .25, handoff: SNAP + .55};
  T.contact = T.handoff + Math.max(.7, Math.abs(end.z - hand.z) / 4.6);
  T.whistle = T.contact + .45; T.end = T.contact + 1.15;
  const tk = tackler ?? roles.LB;
  return {side, dir, spot, stop, start, roles, hand, end, tackler: tk, meet: {x: end.x - .35, z: end.z + dir * 1.4}, T, duration: T.end};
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
    // The block ends with the whistle: after it the two linemen stand up straight.
    c.z = start[r.C].z + dir * .15 * k; c.pose = time < T.whistle ? 'block' : 'stance';
    dl.z = start[r.DL].z - dir * .1 * k; dl.pose = time < T.whistle ? 'block' : 'stance';
    if (time >= T.handoff) { qb.x = mix(start[r.QB].x, -.6, ease((time - T.handoff) / .8)); qb.pose = moving ? 'run' : 'stance'; }
    const chase = ease((time - T.snap) / (T.contact - T.snap));
    tk.x = mix(start[p.tackler].x, p.meet.x, chase); tk.z = mix(start[p.tackler].z, p.meet.z, chase);
    if (moving) tk.pose = 'run';
    for (const id of [r.LB, r.S]) if (id !== p.tackler) {
      const a = actors[id], k2 = chase * .65;
      a.x = mix(start[id].x, p.meet.x + 1.2, k2); a.z = mix(start[id].z, p.meet.z + dir * 2.2, k2);
      if (moving) a.pose = 'run';
    }
  }
  const contact = time >= T.contact;
  if (contact) {
    const fall = ease((time - T.contact) / .35);
    rb.pose = 'tackled'; rb.fall = fall; tk.pose = 'tackling'; tk.fall = fall;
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
// control: Hodu tackles their runner. m1: Hodu carries the ball on our drive.
function defender(id, x, z, extra = {}) { return {id, x, z, vx: 0, vz: 0, facing: 0, phase: 'set', clock: 0, ...extra}; }
function liveSetup(kind, s, slow, opts = {}) {
  return {...liveLayout(kind, s, slow, opts), dir: s.direction, cap: !!opts.cap};
}
function liveLayout(kind, s, slow, {lean = 1, flip = false, depths = null, x = 0, first = false, wide = false, scripted = false, line = false} = {}) {
  const spot = s.spotZ, dir = s.direction, speed = slow ? SLOW : 1;
  if (kind === 'control') {
    // lean: which sideline the runner drifts toward, so two plays do not look alike.
    // x: where the last play ended, so the runner lines up where the runner went down.
    const runner = {x: x + .4 * lean, z: spot - .47 - 2.0, vx: 0, vz: 0, facing: 0};
    // Level 2: three linemen a side. Their center snaps the ball, and the guard on the runner's side opens the hole.
    const c = x - 1.4 * lean, W = G.LINE.split, more = line ? {g64: pose(c - W, spot + .85, Math.PI, 'block'), r93: pose(c - W, spot - .55, 0, 'block'), g66: pose(c + W, spot + .85, Math.PI, 'block'), r97: pose(c + W, spot - .55, 0, 'block')} : {};
    const hole = lean > 0 ? ['g66', 'r97'] : ['g64', 'r93'];
    return {kind, speed, lean, hero: {x: x - 2.6 * lean, z: spot + 2.9, vx: 0, vz: 0, facing: Math.PI}, runner, defenders: [],
      // Their quarterback carries out a fake: away from the run, where nobody is in anybody's way.
      roll: {x: Math.max(-5.8, Math.min(5.8, x - 3.7 * lean)), z: spot - 3.5},
      ...(line && {ready: {holder: 'r91'}, snapFrom: 'r91', slide: {[hole[0]]: {x: x + 2.7 * lean, z: spot + .85}, [hole[1]]: {x: x + 2.7 * lean, z: spot - .55}}}),
      extras: {bori: pose(x + 3.2 * lean, spot + 6.8, Math.PI), mond: pose(c, spot + .85, Math.PI, 'block'), r91: pose(c, spot - .55, 0, 'block'), r21: pose(x - 1.2 * lean, spot - 2.3, 0), ...more}};
  }
  const facing = facingFor(dir), hero = {x, z: spot - dir * 1.0 + .91, vx: 0, vz: 0, facing};
  if (kind === 'm1') {
    // Our blocker ties up their lineman off to one side, so the lane in front
    // of Hodu is open. Two defenders wait downfield. Each one crouches, then
    // dives in a straight line at where Hodu is heading: change direction
    // during the crouch and the dive misses. flip mirrors the play.
    const back = (z, limit) => Math.max(z, GOAL - limit), sx = flip ? -1 : 1;
    return {kind, speed, hero, extras: {bori: pose(x + 1.6 * sx, spot + 2.3, facing), mond: pose(x - 1.7 * sx, spot + .7, facing, 'block')},
      defenders: [defender('r91', x - 2.4 * sx, spot - .55, {role: 'blocked'}),
        defender('r54', x + .9 * sx, back(spot - (depths?.lb ?? RUSH.lb.depth), 1.2), {role: 'rush', ...RUSH.lb}),
        defender('r21', x - 1.5 * sx, back(spot - (depths?.safety ?? RUSH.safety.depth), 2.4), {role: 'rush', ...RUSH.safety})]};
  }
  return teamLayout(kind, s, speed, {x, flip, first, wide, scripted});
}
// Level 2 plays. run: Bori hands the ball over and Mond's block opens the lane beside it.
// pass: Hodu starts wide without the ball, and Bori throws once Hodu is open.
// Level 2 plays on a 52.5-yard window of the real field. Its near edge is midfield, not Hodu's end zone, so a
// play that loses ground is spotted no deeper than this: there is always room to line up, and never a safety.
const DEEPEST = HOME_GOAL - 3.6;
const END_ROOM = 1.8; // how far into the end zone a receiver may run, in field units
function teamLayout(kind, s, speed, {x, flip, first, wide, scripted}) {
  const spot = s.spotZ, facing = Math.PI, sx = flip ? -1 : 1, side = v => Math.max(-5.3, Math.min(5.3, v)), back = (z, limit) => Math.max(z, GOAL - limit);
  if (kind === 'l2_run') {
    const R = G.RUN;
    // Before the snap it is a real formation: the center over the ball, a guard on each side, Bori a few steps behind
    // Mond and Hodu beside Bori. At the snap the line opens the hole: Mond drives #91 to one side, and the others clear out.
    // #64 and #93 are always on the left, #66 and #97 on the right: nobody has to cross the line between plays.
    const W = G.LINE.split, oz = spot + G.LINE.ours, dz = spot - G.LINE.theirs, edge = v => Math.max(-6.2, Math.min(6.2, v));
    const near = sx > 0 ? ['g66', 'r97'] : ['g64', 'r93'], far = sx > 0 ? ['g64', 'r93'] : ['g66', 'r97'];
    return {kind, speed, sx, retreat: Math.min(R.retreat, HOME_GOAL - .4 - spot), hero: {x: x + R.beside * sx, z: spot + R.back + .91, vx: 0, vz: 0, facing},
      slide: {bori: {x: x - .5 * sx, z: spot + R.qb + .7}, mond: {x: x - 1.7 * sx, z: spot + .7}, r91: {x: x - 2.4 * sx, z: spot - .55},
        [far[0]]: {x: edge(x - 3.05 * sx), z: oz}, [far[1]]: {x: edge(x - 3.75 * sx), z: spot - .55}, [near[0]]: {x: x + 3.05 * sx, z: oz}, [near[1]]: {x: x + 3.05 * sx, z: dz}},
      extras: {bori: pose(x, spot + R.qb, facing), mond: pose(x, oz, facing, 'block'), g64: pose(x - W, oz, facing, 'block'), g66: pose(x + W, oz, facing, 'block')},
      defenders: [defender('r91', x, dz, {role: 'blocked', hold: R.hold}), defender('r93', x - W, dz, {role: 'blocked', hold: 99}), defender('r97', x + W, dz, {role: 'blocked', hold: 99}),
        // At the goal line there is little room behind their line: #54 still stands a full step behind it.
        defender('r54', side(x + R.lb.wide * sx), Math.min(dz - 1.4, back(spot - R.lb.depth, 1.2)), {role: 'rush', ...R.lb}),
        defender('r21', x - R.safety.wide * sx, back(spot - (first ? R.safety.firstDepth : R.safety.depth), 2.4), {role: 'contain'})]};
  }
  if (kind === 'l2_pass') {
    const P = G.PASS, hx = side(x + P.split * sx);
    return {kind, speed, sx, retreat: 1.6, hero: {x: hx, z: spot + .9, vx: 0, vz: 0, facing},
      pass: {stage: 'route', side: sx, openFor: 0, time: 0, over: !!scripted, first, ...G.passEase(wide)},
      extras: {bori: pose(x, spot + P.set, facing), mond: pose(x, spot + G.LINE.ours, facing, 'block'), g64: pose(x - G.LINE.split, spot + G.LINE.ours, facing, 'block'), g66: pose(x + G.LINE.split, spot + G.LINE.ours, facing, 'block')},
      defenders: [defender('r91', x - .1 * sx, spot - G.LINE.theirs, {role: 'blocked', hold: 9}), defender('r93', x - G.LINE.split, spot - G.LINE.theirs, {role: 'blocked', hold: 99}), defender('r97', x + G.LINE.split, spot - G.LINE.theirs, {role: 'blocked', hold: 99}),
        defender('r54', side(hx - .6 * sx), back(spot - P.man.depth, 1.6), {role: 'man', trail: []}),
        defender('r21', x + .5 * sx, back(spot - P.deep.depth, 1.9), {role: 'deep'})]};
  }
  return null;
}
// Scene 2, our kickoff: it leaves from our 35, and a moment later the picture jumps ahead to the catch at their end.
function coverLayout() {
  const C = G.COVER, z = yardZ(C.line);
  return {kind: 'l2_cover', dir: -1, speed: 1, stage: 'kick', hide: ['r54'], ready: {holder: null, x: 0, z, y: .35},
    hero: {x: 2.6, z: z + 1.1, vx: 0, vz: 0, facing: Math.PI}, runner: {x: 0, z: C.runner.z, vx: 0, vz: 0, facing: 0}, defenders: [],
    extras: {bori: pose(-.45, z + 2.1, Math.PI), mond: pose(-2.6, z + 1.1, Math.PI), r91: pose(-1.9, z - 4.2, 0), r21: pose(2, z - 5.6, 0),
      g64: pose(-4.9, z + 1.1, Math.PI), g66: pose(4.9, z + 1.1, Math.PI), r93: pose(-4.6, z - 5, 0), r97: pose(4.7, z - 4, 0)}};
}
// Scene 3, their kick: Hodu runs under the ball, catches it (or picks it up) and runs. No down is being played, so
// rules.mjs has nothing to resolve here: the spot where the return ends starts a new series.
function returnLayout(how, spot, slow) {
  const R = G.RETURN, K = R[how], punt = how === 'punt';
  const at = punt ? {r91: [0, spot - .55], r21: [0, spot - K.back], r54: [3.5, spot - .75], mond: [0, spot + .85], bori: [3.4, spot + 5.4]}
    : {r91: [-1.6, -5.4], r21: [.2, -9.8], r54: [1.7, -8.2], mond: [-1.6, -4], bori: [3.6, 3.4]};
  // The other blocks: on a punt beside the snapper, on a kickoff spread across the field.
  const W = G.LINE.split, more = punt ? {g64: [-W, spot + .85], r93: [-W, spot - .55], g66: [W, spot + .85], r97: [W, spot - .55]} : {g64: [-4.5, -1.6], r93: [-4.5, -3], g66: [4.3, -5.6], r97: [4.3, -7]};
  return {kind: 'l2_return', dir: -1, speed: slow ? SLOW : 1, retreat: 99, far: !punt, how, hero: {...K.hero, vx: 0, vz: 0, facing: Math.PI},
    ready: punt ? {holder: 'r91'} : {holder: null, hidden: true},
    kick: {stage: 'snap', time: 0, flight: K.flight, high: K.high, snap: K.snap, windup: K.windup, radius: R.radius, target: {...K.target}, from: punt ? {x: 0, z: spot - K.back + .5} : {x: 0, z: yardZ(K.from)}},
    extras: {mond: pose(...at.mond, Math.PI, 'block'), bori: pose(...at.bori, Math.PI), g64: pose(...more.g64, Math.PI, 'block'), g66: pose(...more.g66, Math.PI, 'block')},
    defenders: [defender('r91', ...at.r91, {role: 'blocked', hold: R.hold}), defender('r54', ...at.r54, {role: 'cover'}), defender('r21', ...at.r21, {role: 'cover'}),
      defender('r93', ...more.r93, {role: 'blocked', hold: 99, phase: 'block'}), defender('r97', ...more.r97, {role: 'blocked', hold: 99, phase: 'block'})]};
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
const burst = time => Math.min(1, RUSH.start + (1 - RUSH.start) * time / RUSH.ramp);
// How far Hodu runs in the next `ahead` seconds without changing course.
function runAhead(time, ahead) { let run = 0; for (let k = 0; k < ahead; k += .02) run += HERO_SPEED * burst(time + k) * Math.min(.02, ahead - k); return run; }
function stepDefender(L, d, dt) {
  const h = L.hero, sp = L.speed, t = L.time - (L.from ?? 0);
  d.clock -= dt;
  if (d.role === 'blocked') {
    // The lineman only breaks free late, to hurry a runner who waits behind the line.
    const free = L.time > (d.hold ?? 2.6);
    if (free) chase(d, lead(d, h, 2.6 * sp), 2.6 * sp, dt);
    d.phase = free ? 'chase' : 'block';
    return;
  }
  if (d.role === 'contain') {
    // The last defender keeps between Hodu and the end zone and closes in when Hodu is near.
    const C = d.last ?? G.RUN.contain, passed = !!d.catchUp && h.z < d.z, near = passed || Math.hypot(h.x - d.x, h.z - d.z) < C.near, pace = passed ? d.catchUp : (near ? C.close : C.pace) * sp;
    d.phase = 'chase'; chase(d, near ? lead(d, h, pace) : {x: h.x, z: Math.max(GOAL - 2.4, Math.min(d.z, h.z - C.cushion))}, pace, dt);
    return;
  }
  if (d.phase === 'windup') { d.vx = d.vz = 0; if (d.clock <= 0) { d.phase = 'lunge'; d.clock = d.reach; d.vx = d.aimX * RUSH.lungeSpeed * sp; d.vz = d.aimZ * RUSH.lungeSpeed * sp; } return; }
  if (d.phase === 'lunge') { d.x += d.vx * dt; d.z += d.vz * dt; if (d.clock <= 0) { d.phase = 'recover'; d.clock = RUSH.recover; d.vx = d.vz = 0; d.spent = true; } return; }
  if (d.phase === 'recover') { if (d.clock <= 0) d.phase = 'chase'; return; }
  const dist = Math.hypot(h.x - d.x, h.z - d.z);
  // One crouch at a time, so the player always has a single signal to read.
  const busy = L.defenders.some(o => o !== d && o.phase === 'windup');
  if (!d.spent && !busy && dist < d.trigger) {
    // Aim at where Hodu will be if Hodu keeps going: holding course is a tackle.
    const w = (d.windup ?? RUSH.windup) / sp, v = RUSH.lungeSpeed * sp;
    let reach = 0, px = h.x, pz = h.z;
    const hv = Math.hypot(h.vx, h.vz), ux = hv > .1 ? h.vx / hv : 0, uz = hv > .1 ? h.vz / hv : 0;
    for (; reach <= RUSH.lungeMax; reach += .02) { const run = runAhead(t, w + reach); px = h.x + ux * run; pz = h.z + uz * run; if (Math.hypot(px - d.x, pz - d.z) <= v * reach) break; }
    const n = Math.hypot(px - d.x, pz - d.z) || 1;
    d.phase = 'windup'; d.clock = w; d.reach = reach + .1; d.aimX = (px - d.x) / n; d.aimZ = (pz - d.z) / n; d.vx = d.vz = 0;
    d.facing = Math.atan2(d.aimX, d.aimZ); L.rushes = (L.rushes ?? 0) + 1;
    return;
  }
  // A defender who already dived only trails the play.
  const pace = (d.spent ? 3.0 : d.pace) * sp;
  d.phase = 'chase'; chase(d, lead(d, h, pace), pace, dt);
}
// The line opens the hole in the first half second: each blocker takes a man to the spot the play was tuned for.
function slideLine(L) {
  const k = ease(clamp01(L.time / G.LINE.open)); L.set ??= {};
  for (const [id, to] of Object.entries(L.slide)) {
    const a = L.extras[id] ?? L.defenders.find(d => d.id === id); if (!a) continue;
    const from = L.set[id] ??= {x: a.x, z: a.z};
    a.x = mix(from.x, to.x, k); a.z = mix(from.z, to.z, k);
  }
  if (k >= 1) L.slid = true;
}
const liveFrame = L => ({time: L.time, hero: {...L.hero}, runner: L.runner && {...L.runner}, defenders: L.defenders.map(d => ({...d})), ballHolder: L.ballHolder, contact: L.contactId ?? null});
function tickLive(L, s, input, dt) {
  const old = {hero: {...L.hero}, runner: L.runner && {...L.runner}, defenders: L.defenders.map(d => ({...d}))};
  L.time += dt;
  if (L.kind === 'l2_cover') return stepCover(L, input, dt, old);
  if (L.slide && !L.slid) slideLine(L);
  if (L.others) stepOthers(L, [...Object.values(L.extras), ...L.defenders], dt);
  // Taking the handoff, Hodu builds up to full speed: time to read the first crouch.
  moveRunner(L.hero, {x: input.x || 0, z: input.z || 0, speed: HERO_SPEED * (L.kind === 'control' ? 1 : burst(L.time - (L.from ?? 0))), back: L.pass ? GOAL - END_ROOM : undefined}, dt);
  if (Math.hypot(L.hero.vx, L.hero.vz) > .1) L.hero.facing = Math.atan2(L.hero.vx, L.hero.vz);
  if (L.kind === 'control') {
    const r = L.runner, v = 3.5 * L.speed, n = Math.hypot(.25, 1);
    r.vx = L.lean * .25 / n * v; r.vz = 1 / n * v; r.x = Math.max(-5.6, Math.min(5.6, r.x + r.vx * dt)); r.z += r.vz * dt; r.facing = 0;
    watchers(L, dt);
    // The runner holds a line; a teammate in the way steps aside, and Hodu goes around the block.
    const extras = Object.values(L.extras);
    separate([r, ...extras], {pin: a => a === r}); separate([L.hero, ...extras], {pin: a => a !== L.hero});
    // Their center snaps it straight to the runner.
    if (L.snapFrom) { const c = L.extras[L.snapFrom], k = L.time / G.LINE.snap; L.ball = k < 1 ? {holder: null, x: mix(c.x, r.x, k), z: mix(c.z, r.z, k), y: 1.3} : {holder: 'r54'}; }
    const hit = sweepHit(old.hero, L.hero, old.runner, r, CONTACT);
    const before = carriedBallZ(old.runner), after = carriedBallZ(r);
    // In Level 2 the near edge of the picture is midfield: a runner who gets well past yellow is through, not scoring.
    const line = L.limit ?? HOME_GOAL, score = after >= line ? (before >= line ? 0 : (line - before) / (after - before)) : null;
    if (score !== null && (hit === null || score <= hit)) { lerpTo(r, old.runner, score); return end(L, s, line, null); }
    if (hit !== null) { lerpTo(L.hero, old.hero, hit); lerpTo(r, old.runner, hit); return end(L, s, carriedBallZ(r), 'r54'); }
    return null;
  }
  if (L.time > .35) L.ballHolder = 'hodu';
  // Hodu cannot retreat far behind the line: there is nothing to learn back there.
  L.hero.z = L.dir < 0 ? Math.min(L.hero.z, s.spotZ + (L.retreat ?? RUSH.retreat)) : Math.max(L.hero.z, s.spotZ - RUSH.retreat);
  if (L.pass && L.pass.stage !== 'caught') return stepPass(L, s, dt);
  if (L.kick) { if (L.kick.stage !== 'run') return stepReceive(L, s, dt); escort(L, dt); L.ball = {holder: 'hodu'}; }
  if (L.kind === 'l2_run') L.ball = handoffBall(L);
  for (const d of L.defenders) stepDefender(L, d, dt);
  // Nobody runs through anybody. Teammates and an engaged lineman hold their ground, a dive keeps its line,
  // and Hodu slides around whoever cannot make the tackle: the block, and a defender still on the grass.
  const engaged = d => d.role === 'blocked' && d.phase === 'block', extras = Object.values(L.extras);
  separate([...L.defenders, ...extras], {pin: a => extras.includes(a) || engaged(a) || a.phase === 'lunge' || a.phase === 'windup' || a.phase === 'recover', turn: .35});
  // Behind the line in Level 2, a dive that meets Bori or Mond is stopped by them.
  if (L.kind !== 'm1') { const wall = [...extras, ...L.defenders.filter(engaged)]; separate([...L.defenders.filter(d => !engaged(d)), ...wall], {pin: a => wall.includes(a)}); }
  separate([L.hero, ...extras, ...L.defenders.filter(d => engaged(d) || d.phase === 'recover'), ...Object.values(L.others ?? {})], {pin: a => a !== L.hero, rounds: L.others ? 2 : 1});
  for (const d of L.defenders) stepNote(L, d);
  let first = null, who = null;
  L.defenders.forEach((d, i) => { if (engaged(d) || d.phase === 'recover') return; const k = sweepHit(old.hero, L.hero, old.defenders[i], d, CONTACT); if (k !== null && (first === null || k < first)) { first = k; who = i; } });
  const before = carriedBallZ(old.hero), after = carriedBallZ(L.hero);
  const goal = after <= GOAL ? (before <= GOAL ? 0 : (GOAL - before) / (after - before)) : null;
  // Fourth-try plays stop at yellow: the question is whether Hodu gets there, not how far past it.
  const cap = L.cap && L.dir < 0 ? (after <= s.targetZ ? (before <= s.targetZ ? 0 : (s.targetZ - before) / (after - before)) : null) : null;
  if (cap !== null && (first === null || cap <= first) && (goal === null || cap <= goal)) { lerpTo(L.hero, old.hero, cap); return end(L, s, s.targetZ, null); }
  if (goal !== null && (first === null || goal <= first)) { lerpTo(L.hero, old.hero, goal); return end(L, s, GOAL, null); }
  if (first !== null) {
    lerpTo(L.hero, old.hero, first); lerpTo(L.defenders[who], old.defenders[who], first);
    return end(L, s, carriedBallZ(L.hero), L.defenders[who].id);
  }
  return null;
}
// Our defense: the two who are not in the play still play it. Their quarterback rolls away from the run after
// the fake. Our last defender keeps the runner in front: across the field with the runner, and back as the runner
// comes. Neither can end the play, and both keep clear of Hodu: the tackle is still Hodu's to make.
const WATCH = Object.freeze({roll: 2.6, mirror: 2.9, wide: 2.2, cushion: 4.4, clear: 2.6});
function watchers(L, dt) {
  const {bori, r21} = L.extras, r = L.runner, h = L.hero;
  const look = (a, moving) => { a.pose = moving ? 'run' : 'stance'; if (!moving) a.facing = Math.atan2(r.x - a.x, r.z - a.z); };
  if (r21 && L.roll) { chase(r21, L.roll, WATCH.roll * L.speed, dt); look(r21, Math.hypot(r21.vx, r21.vz) > .1); }
  if (!bori) return;
  const to = {x: Math.max(-5.6, Math.min(5.6, r.x + WATCH.wide * L.lean)), z: Math.min(HOME_GOAL + 1.2, Math.max(bori.z, r.z + WATCH.cushion))};
  // Hodu has the right of way: with Hodu close to that spot, Bori waits.
  const yields = Math.hypot(h.x - to.x, h.z - to.z) < WATCH.clear || Math.hypot(h.x - bori.x, h.z - bori.z) < WATCH.clear;
  if (yields) bori.vx = bori.vz = 0; else chase(bori, to, WATCH.mirror * L.speed, dt);
  const moving = Math.hypot(bori.vx, bori.vz) > .1; bori.pose = moving ? 'run' : 'stance';
  // Backing up, Bori still looks at the runner.
  if (!moving || bori.vz > 0) bori.facing = Math.atan2(r.x - bori.x, r.z - bori.z);
}
// ---------- Level 3: eleven against eleven ----------
// The Level 2 run, tuned lane and all, inside a full formation: only the places before the snap are different, and
// twelve more players fight in pairs outside the lane. They bump into each other but never make a tackle.
function elevenRun(s, slow) {
  const L = liveSetup('l2_run', s, slow), at = E.lineup11('run', {spot: s.spotZ});
  for (const a of [...Object.entries(L.extras).map(([id, a]) => Object.assign(a, {id})), ...L.defenders]) Object.assign(a, at[a.id]);
  Object.assign(L.hero, at.hodu);
  L.others = others11(E.EXTRAS, at, E.RUN_PATHS, s.spotZ); L.eleven = true; L.laneEnd = s.spotZ - G.RUN.lane.depth;
  return L;
}
const others11 = (ids, at, paths, spot) => Object.fromEntries(ids.map(id => [id, {id, ...pose(at[id].x, at[id].z, TEAM[id] === 'us' ? Math.PI : 0), from: at[id], path: (paths[id] ?? []).map(([t, x, z]) => [t, x, spot + z])}]));
// Tied-up players follow their paths and give way to everyone who matters to the play.
function stepOthers(L, fixed, dt) {
  const all = Object.values(L.others), edge = E.ELEVEN.edge, was = all.map(a => ({x: a.x, z: a.z}));
  for (const a of all) chase(a, E.along(a.path, L.time, a.from), E.ELEVEN.pace, dt);
  separate([...all, ...fixed], {pin: a => !all.includes(a), turn: .35, rounds: 5});
  for (const a of all) a.x = Math.max(-edge, Math.min(edge, a.x));
  separate([...all, ...fixed], {pin: a => !all.includes(a), rounds: 2});
  all.forEach((a, i) => {
    // The pose follows how fast the player really gets anywhere, not how hard they try: somebody held up by a
    // body is in a block, not running. Each pose is a little sticky, so nobody flickers between two of them.
    const real = dt > 0 ? Math.hypot(a.x - was[i].x, a.z - was[i].z) / dt : 0; a.pace = (a.pace ?? real) + (real - (a.pace ?? real)) * (1 - Math.exp(-dt * 10));
    const id = E.partner(a.id), mate = L.others[id] ?? L.extras[id] ?? L.defenders.find(d => d.id === id), held = a.pose === 'block';
    const near = mate && Math.hypot(mate.x - a.x, mate.z - a.z) < (held ? 2.3 : 1.9);
    if (near && a.pace < (held ? 3.6 : 2.6)) { a.pose = 'block'; a.facing = Math.atan2(mate.x - a.x, mate.z - a.z); }
    else a.pose = a.pace > (a.pose === 'run' ? .25 : .6) ? 'run' : 'stance';
  });
}
// The two quarterback drills. Hodu stands still behind the center: the only control is one direction.
function quarterback(kind, s, {easy = false, attempt = 0} = {}) {
  const spot = s.spotZ, at = E.lineup11('qb', {spot}), T = E.tune(kind === 'l3_give' ? E.GIVE : E.THROW, easy), side = kind === 'l3_give' ? E.GIVE_SIDE : E.openSide(attempt);
  const paths = kind === 'l3_give' ? E.RUN_PATHS : E.throwPaths(side, T.openAt), {hodu, bori, r91, r54, r21, ...rest} = at;
  return {kind, T, side, easy, attempt, speed: 1, dir: -1, eleven: true, still: true, spotZ: spot, hero: {...hodu, vx: 0, vz: 0, facing: Math.PI},
    extras: {bori: pose(bori.x, bori.z, Math.PI)}, others: others11(Object.keys(rest), at, paths, spot),
    defenders: [defender('r91', r91.x, r91.z, {role: 'blocked'}), defender('r54', r54.x, r54.z, {role: 'cover'}), defender('r21', r21.x, r21.z, {role: 'cover'})]};
}
const runTo = (a, x, z, pace, dt) => { chase(a, {x, z}, pace, dt); a.pose = Math.hypot(a.vx, a.vz) > .1 ? 'run' : 'stance'; };
const fly = (a, b, k, y = 1.5) => ({holder: null, x: mix(a.x, b.x, k), z: mix(a.z, b.z, k), y});
function tickQuarterback(L, s, dir, dt) {
  L.time += dt;
  const t = L.time, T = L.T, h = L.hero, {bori} = L.extras, [r91, r54, r21] = L.defenders, mond = L.others.mond, spot = L.spotZ;
  const give = L.kind === 'l3_give', snapped = t >= T.snap;
  if (give) {
    if (!L.result && snapped) { const result = E.judgeGive(t, dir, T); if (result) { L.result = result; L.resultAt = t; } }
    // Bori jogs by; with the ball Bori is off up the lane, without it Bori just runs on.
    const go = L.result ? t - L.resultAt : 0, by = E.boriBy(t, T);
    if (L.result === 'ok') runTo(bori, bori.z > spot + .9 ? 1 : .75, bori.z > spot + .9 ? spot + .5 : spot - 9, E.GIVE.pace * Math.min(1, .45 + go * 1.4), dt); else runTo(bori, by.x, spot + by.z, 4, dt);
    r91.phase = 'block'; const w = E.along(E.RUN_PATHS.r91, t, {x: 0, z: -G.LINE.theirs}); r91.x = w.x; r91.z = spot + w.z;
    const meet = L.result === 'ok' && go > .25;
    r54.phase = 'chase'; chase(r54, meet ? {x: bori.x + .5, z: Math.min(bori.z - .4, spot - 2.3)} : {x: 2, z: spot - 3.1}, meet ? 3.4 : 1.2, dt);
    r21.phase = 'chase'; chase(r21, {x: -.5, z: spot - 4.9}, 1.2, dt);
    L.ball = !snapped ? fly(mond, h, t / T.snap) : L.result !== 'ok' ? {holder: 'hodu'} : go < T.hand ? fly(h, bori, go / T.hand) : {holder: 'bori'};
  } else {
    const u = Math.min(1, t / T.pocket), over = (path, a) => { const w = E.along(path, u, {x: 0, z: a === r91 ? -G.LINE.theirs : G.LINE.ours}); a.x = w.x; a.z = spot + w.z; };
    if (!L.result && snapped) { const result = E.judgeThrow(t, dir, L.side, T); if (result === 'early') L.earlyAt = t; else if (result) { L.result = result; L.resultAt = t; L.throwDir = dir; } }
    if (!L.result || L.result === 'sack') over(E.POCKET.r91, r91);
    r91.phase = u < .55 ? 'block' : 'chase'; r91.vx = r91.vz = 0; r91.facing = Math.atan2(h.x - r91.x, h.z - r91.z);
    mond.path = E.POCKET.mond.map(([k, x, z]) => [k * T.pocket, x, spot + z]);
    h.z = spot + G.RUN.qb + T.drop * ease(t / .8);
    runTo(bori, 2, spot + 2.7, 2.2, dt); if (bori.pose === 'stance') bori.facing = Math.PI;
    r54.phase = 'chase'; chase(r54, {x: .9, z: spot - 3.7}, 2.4, dt); r21.phase = 'chase'; chase(r21, {x: .4, z: spot - 7}, 2.4, dt);
    L.ball = !snapped ? fly(mond, h, t / T.snap) : {holder: 'hodu'};
    if (L.throwDir) {
      const mate = L.others[E.mateOn(L.throwDir)], k = (t - L.resultAt) / T.flight;
      L.target ??= {id: mate.id, from: {x: h.x, z: h.z}, ...E.along(mate.path, L.resultAt + T.flight, mate.from)};
      // The ball bends to the hands at the end; a covered pass is knocked down just before them.
      const to = {x: mix(L.target.x, mate.x, clamp01(k * 2 - 1)), z: mix(L.target.z, mate.z, clamp01(k * 2 - 1)) + (L.result === 'covered' ? .55 : .3)};
      L.ball = k < 1 ? {...fly(L.target.from, to, k), y: 1.9 + 5.2 * k * (1 - k) + .1 * k} : L.result === 'ok' ? {holder: mate.id} : L.ball;
      if (k >= 1 && L.result === 'covered') L.ball = {holder: null, x: to.x, z: to.z, y: 1.6};
    }
  }
  stepOthers(L, [h, bori, r91, r54, r21], dt);
  separate([h, bori, r54, r21, r91], {pin: a => a === h || a === r91 || a === bori});
  if (L.target && !L.caughtAt && t >= L.resultAt + T.flight) { L.caughtAt = t; L.deadBallAt = t; }
  // How each one ends. Only what really counts as a play goes to the rules: a handoff nobody took does not.
  if (give && L.result === 'miss' && t >= L.resultAt + T.miss) return close11(L, s, 'miss', null);
  if (give && L.result === 'ok' && carriedBallZ({...bori, facing: Math.PI}) <= spot - T.gain * YARD) { L.contactId = 'r54'; L.carrier = 'bori'; return close11(L, s, 'ok', spot - T.gain * YARD); }
  if (L.result === 'sack') { L.contactId = 'r91'; return close11(L, s, 'sack', carriedBallZ(h)); }
  if (L.caughtAt && L.result === 'covered') { L.incomplete = true; return close11(L, s, 'covered', s.playStartZ); }
  if (L.caughtAt && t >= L.caughtAt + T.after) return close11(L, s, 'ok', carriedBallZ({...L.others[L.target.id], facing: Math.PI}));
  return null;
}
function close11(L, s, result, spot) {
  L.result = result; L.pre = snapshot(s); L.gain = 0; L.spot = s.playStartZ;
  if (spot !== null) { L.spot = result === 'covered' ? spot : wholeYardSpot(s, spot); L.play = resolvePlay(s, L.spot); L.gain = round1(s.gain); }
  L.outcome = result; stopAll(L); for (const a of Object.values(L.others)) { a.vx = a.vz = 0; if (a.pose === 'run') a.pose = 'stance'; }
  return result;
}
function stepQuarterback(t, input, dt) {
  const L = t.live, T = L.T, moving = Math.hypot(input.x || 0, input.z || 0) > .05;
  let dir = E.direction(input);
  if (L.needsRelease) { if (!moving) L.needsRelease = false; dir = 0; }
  if (!L.started) {
    // The snap comes by itself. A key held since an earlier screen never counts.
    if (t.time < (L.attempt || t.e.shown[L.kind] ? T.again : T.ready)) { syncLive(t); return; }
    L.started = true; t.e.shown[L.kind] = true; release(t); emit(t, 'sound', 'snap');
    emit(t, 'track', 'drill_start', {drill: L.kind.slice(3), attempt: L.attempt + 1, assisted: L.easy}); t.firstControl = true;
  }
  if (L.auto) dir = L.kind === 'l3_give' ? (L.time > T.at + T.window * .5 ? L.side : 0) : L.time > T.openAt + .4 ? L.side : 0;
  // Only a fresh press throws: a direction held since before "open" has to be let go first.
  if (L.kind === 'l3_throw') { const fresh = dir !== 0 && dir !== L.lastDir; L.lastDir = dir; if (!fresh) dir = 0; }
  const before = L.result, thrown = !!L.throwDir, caught = !!L.caughtAt;
  for (let left = dt; left > 1e-9 && !L.outcome; left -= 1 / 120) { tickQuarterback(L, t.series, dir, Math.min(left, 1 / 120)); if (L.kind === 'l3_throw') dir = 0; }
  if (L.earlyAt !== undefined && L.time - L.earlyAt < 1 && !L.result && !(L.time >= T.openAt)) t.status = 'l3_early'; else if (t.status === 'l3_early') t.status = '';
  if (!before && L.result === 'ok' && L.kind === 'l3_give') emit(t, 'sound', 'ui');
  if (!thrown && L.throwDir) emit(t, 'sound', 'pass_throw');
  if (!caught && L.caughtAt) emit(t, 'sound', L.result === 'ok' ? 'pass_catch' : 'pass_drop');
  syncLive(t);
  if (!L.outcome) return;
  settle(t);
  if (L.incomplete) { emit(t, 'sound', 'down_end'); L.deadAt = t.clock; }
  if (L.contactId) {
    emit(t, 'sound', 'tackle'); emit(t, 'sound', 'down_end');
    const a = t.actors[L.carrier ?? 'hodu'], b = t.actors[L.contactId]; a.pose = 'tackled'; b.pose = 'tackling'; b.facing = Math.atan2(a.x - b.x, a.z - b.z); t.tackleAt = t.clock;
  }
  finish(t);
}
// The snap to Bori, then the handoff, both drawn: the ball never jumps from one player to the next.
function handoffBall(L) {
  const R = G.RUN, {bori, mond} = L.extras, h = L.hero, t = L.time;
  return t < R.snap ? fly(mond, bori, t / R.snap) : t < R.give ? {holder: 'bori'} : t < R.handoff ? fly(bori, h, (t - R.give) / (R.handoff - R.give)) : {holder: 'hodu'};
}
// A pass play until the ball is caught. Nobody tackles a player without the ball, so here the
// defenders only cover. After the catch the play goes on like a run.
function stepPass(L, s, dt) {
  const p = L.pass, h = L.hero, sp = L.speed, P = G.PASS, {bori, mond} = L.extras, t = L.time;
  const man = L.defenders.find(d => d.role === 'man'), deep = L.defenders.find(d => d.role === 'deep'), line = L.defenders.find(d => d.role === 'blocked');
  const dropped = s.spotZ + P.set + P.drop * ease(t / .8);
  bori.pose = Math.abs(dropped - bori.z) > .002 ? 'run' : 'stance'; bori.z = dropped; bori.facing = Math.atan2(h.x - bori.x, h.z - bori.z);
  line.phase = 'block';
  // #54 follows where Hodu was a moment ago, so a sharp change of direction opens a gap. #21 stays deep.
  man.trail.push({t, x: h.x, z: h.z}); while (man.trail.length > 1 && man.trail[1].t <= t - P.man.lag) man.trail.shift();
  const flying = p.stage === 'flight' && !p.over, seen = man.trail[0];
  chase(man, flying ? p.target : {x: seen.x, z: seen.z - .5}, P.man.pace * sp * (flying ? P.air : 1), dt); man.phase = 'chase';
  chase(deep, flying ? {x: p.target.x, z: p.target.z - P.deep.cushion} : {x: mix(bori.x, h.x, P.deep.shade), z: Math.max(GOAL - END_ROOM, Math.min(deep.z, h.z - P.deep.stay))}, P.deep.pace * sp, dt); deep.phase = 'chase';
  const wall = L.defenders.filter(d => d.role === 'blocked' && d !== line); for (const d of wall) d.phase = 'block';
  const others = [bori, mond, line, ...wall, ...['g64', 'g66'].map(id => L.extras[id]).filter(Boolean)];
  separate([man, deep, ...others], {pin: a => others.includes(a), turn: .35});
  separate([h, man, deep, ...others], {pin: a => others.includes(a), rounds: 2});
  if (p.stage === 'route') {
    L.ball = t < P.snap ? {holder: null, x: mix(mond.x, bori.x, t / P.snap), z: mix(mond.z, bori.z, t / P.snap), y: 1.4} : {holder: 'bori'};
    L.ballHolder = 'bori';
    const read = G.readOpen(bori, h, [man, deep], s.spotZ, p.gap);
    p.openFor = read.open && t > P.early ? p.openFor + dt : 0; p.reason = read.open ? null : read.reason;
    if (p.openFor >= P.settle) {
      p.stage = 'flight'; p.time = 0; p.thrownAt = t; p.from = {x: bori.x, z: bori.z};
      p.target = p.over ? G.overthrowSpot(bori, h, {side: 6.4, back: GOAL - 5.6}) : G.landingSpot(h, {side: 5.4, back: p.first && h.z > GOAL + P.short ? GOAL + P.short : GOAL - END_ROOM + .1});
    } else if (t >= P.patience) { L.outcome = 'covered'; L.gain = 0; L.spot = s.spotZ; stopAll(L); }
    return L.outcome ?? null;
  }
  p.time += dt; L.ballHolder = null; L.ball = G.flightBall(p, h);
  if (p.time < (p.over ? P.overFlight : P.flight)) return null;
  if (!p.over && G.catches(h, p.target, p.radius)) {
    p.stage = 'caught'; p.caughtAt = t; p.catchZ = h.z; L.ball = {holder: 'hodu'}; L.ballHolder = 'hodu'; L.retreat = 99;
    // Hodu turns upfield with the ball and has to build up speed again.
    L.from = t - .05; L.dodges = 0;
    Object.assign(man, {role: 'rush', ...P.after.man}); Object.assign(deep, {role: p.first ? 'contain' : 'rush', ...P.after.deep}); line.hold = 0;
    h.facing = Math.PI;
    if (carriedBallZ(h) <= GOAL) return end(L, s, GOAL, null);
    return null;
  }
  // Nobody has it: the ball is dead, the next play starts from the same line, and one try is gone.
  p.stage = 'dropped'; L.pre = snapshot(s); L.outcome = resolvePlay(s, s.playStartZ); L.gain = 0; L.spot = s.playStartZ; L.incomplete = true; L.contactId = null;
  stopAll(L);
  return L.outcome;
}
// Our kickoff. Nobody can fail here: Hodu makes the tackle, or Mond does.
function stepCover(L, input, dt, old) {
  const C = G.COVER, h = L.hero, r = L.runner, t = L.time, {bori, mond, r91, r21} = L.extras;
  moveRunner(h, {x: input.x || 0, z: input.z || 0, speed: HERO_SPEED * burst(t)}, dt);
  if (Math.hypot(h.vx, h.vz) > .1) h.facing = Math.atan2(h.vx, h.vz);
  const run = (a, target, pace) => { chase(a, target, pace, dt); a.pose = Math.hypot(a.vx, a.vz) > .1 ? 'run' : 'stance'; };
  if (L.stage === 'kick') {
    const tee = L.ready, off = Math.max(0, t - C.windup);
    bori.pose = t < C.windup + .4 ? 'kick' : 'stance'; bori.swing = t / C.windup;
    if (t < C.windup) bori.z = mix(tee.z + 2.1, tee.z + .75, ease(t / C.windup));
    run(mond, {x: mond.x, z: GOAL}, 5.4);
    L.ball = {holder: null, x: 0, z: tee.z - off * 13, y: .35 + off * 9};
    separate([h, bori, mond, r91, r21], {pin: a => a === r91 || a === r21 || a === bori});
    if (t < C.cut) return null;
    L.stage = 'air'; L.base = G.THEIR_HALF; L.hide = [];
    Object.assign(h, {x: Math.max(1, Math.min(4.4, h.x)), z: C.hero.z}); Object.assign(mond, C.mond); Object.assign(bori, {x: -.4, z: 9.4, pose: 'stance'});
    Object.assign(r91, C.r91, {pose: 'block'}); Object.assign(r21, C.r21, {pose: 'block'});
    old.hero = {...h}; r.pose = 'reach';
  }
  const stop = yardZ(C.stop - G.THEIR_HALF);
  if (L.stage === 'air') {
    const u = clamp01((t - C.cut) / (C.catch - C.cut));
    L.ball = {holder: null, x: 0, z: mix(r.z + 5, r.z + .4, u), y: mix(8.5, 2, u)};
    if (u >= 1) { L.stage = 'run'; L.ball = {holder: 'r54'}; L.ballHolder = 'r54'; r.pose = null; }
  } else {
    const n = Math.hypot(C.drift, 1); r.vx = -C.drift / n * C.pace; r.vz = C.pace / n; r.x += r.vx * dt; r.z += r.vz * dt; r.facing = 0;
  }
  // Mond paces the run to arrive just when the runner, who comes the other way, gets to the 14.
  const left = Math.max(.02, (stop - carriedBallZ(r)) / C.pace), reach = Math.hypot(mond.x - r.x, mond.z - r.z) - CONTACT + .1;
  run(mond, r, L.stage === 'run' ? Math.max(0, Math.min(9, reach / left - C.pace)) : C.mondPace);
  run(bori, {x: -.4, z: 3}, 3.4);
  separate([h, r91, r21, bori, mond], {pin: a => a === r91 || a === r21, turn: .35, rounds: 2});
  separate([r, r91, r21], {pin: a => a === r});
  if (L.stage !== 'run') return null;
  const hit = sweepHit(old.hero, h, old.runner, r, CONTACT), late = carriedBallZ(r) >= stop;
  if (hit !== null) { lerpTo(h, old.hero, hit); lerpTo(r, old.runner, hit); return endKick(L, carriedBallZ(r), 'hodu'); }
  return late ? endKick(L, stop, 'mond') : null;
}
// Their kick until Hodu has it. Real rules: nobody may touch Hodu before the catch, so the coverage waits in
// front, and a ball that hits the grass is still live: Hodu can pick it up.
function stepReceive(L, s, dt) {
  const R = G.RETURN, k = L.kick, h = L.hero, t = L.time, {bori, mond} = L.extras, [r91, r54, r21] = L.defenders, sp = L.speed, foot = k.snap + k.windup;
  r91.phase = 'block'; L.ballHolder = null;
  if (t < foot) {
    r21.phase = 'kick'; r21.swing = clamp01((t - k.snap) / (k.windup || 1));
    L.ball = t < k.snap ? {holder: null, x: 0, z: mix(r91.z, r21.z + .5, t / k.snap), y: 1.2} : {holder: null, x: 0, z: r21.z + .5, y: mix(1.2, .5, r21.swing)};
  } else {
    if (k.stage === 'snap') k.stage = 'air';
    if (t - foot > .35) { r21.phase = 'chase'; const wide = L.how === 'punt' && r21.z < mond.z + 1; chase(r21, {x: wide ? -2.3 : k.target.x * .4, z: k.target.z - R.deep}, R.cover * sp, dt); } // the punter runs around the block, not into it else { r21.phase = L.how === 'punt' ? 'kick' : 'chase'; r21.swing = 1 + (t - foot) / .35; }
    r54.phase = 'chase'; chase(r54, {x: k.target.x + (k.target.x > 0 ? -.7 : .7), z: k.target.z - R.cushion}, R.cover * sp, dt);
    chase(bori, {x: k.target.x + (k.target.x > 0 ? -3 : 3), z: k.target.z - 1.6}, 3.6, dt);
  }
  bori.pose = Math.hypot(bori.vx, bori.vz) > .1 ? 'run' : 'stance'; if (bori.pose === 'run') bori.facing = Math.atan2(bori.vx, bori.vz);
  const still = [mond, r91, L.extras.g64, L.extras.g66, ...L.defenders.slice(3)];
  separate([h, bori, r54, r21, ...still], {pin: a => still.includes(a), turn: .35, rounds: 2});
  if (k.stage === 'air') {
    k.time = t - foot; L.ball = G.kickBall(k, h);
    if (k.time < k.flight) return null;
    if (G.catches(h, k.target, k.radius)) return takeKick(L);
    k.stage = 'loose'; k.landedAt = t;
  }
  if (k.stage === 'loose') {
    L.ball = G.deadBall(k.target, t - k.landedAt);
    if (G.catches(h, k.target, R.pick)) return takeKick(L);
    if (t - k.landedAt >= R.downed) return endKick(L, k.target.z, null);
  }
  return null;
}
function takeKick(L) {
  const R = G.RETURN, [, r54, r21] = L.defenders, h = L.hero;
  L.kick.stage = 'run'; L.kick.at = h.z; L.ball = {holder: 'hodu'}; L.ballHolder = 'hodu'; L.from = L.time - .05; L.dodges = 0; h.facing = Math.PI;
  Object.assign(r54, {role: 'rush', ...R.lb}); Object.assign(r21, {role: 'contain', last: R.last, catchUp: L.far ? R.catchUp : 0});
  return null;
}
// Bori runs along beside and a little behind, out of Hodu's way.
function escort(L, dt) {
  const b = L.extras.bori, h = L.hero, side = b.x >= h.x ? 1 : -1;
  chase(b, {x: Math.max(-5.6, Math.min(5.6, h.x + side * 2.3)), z: h.z + 1.6}, G.RETURN.escort, dt);
  b.pose = Math.hypot(b.vx, b.vz) > .1 ? 'run' : 'stance';
}
// The end of a kick play: a real yard line, no down used. The next series starts there.
function endKick(L, spot, contactId) {
  const real = Math.max(Math.ceil(L.base) || 1, Math.min(F.REAL - 1, Math.round(yardOf(spot) + L.base))), scored = L.kind === 'l2_return' && !L.far && spot <= GOAL + 1e-6;
  L.contactId = contactId; L.real = scored ? F.REAL : real; L.spot = scored ? GOAL : yardZ(real - L.base);
  L.outcome = scored ? 'touchdown' : 'tackled'; L.gain = L.kick?.at === undefined ? 0 : Math.round((L.kick.at - L.spot) / YARD); // whole yards, like the spot
  stopAll(L); if (L.runner) L.runner.vx = L.runner.vz = 0;
  return L.outcome;
}
// The whistle: everybody lets go and stands up straight. Only the two in the tackle are on the grass, and the
// stage gets them back on their feet a moment later.
const BUSY = ['block', 'windup', 'lunge', 'run'];
function settle(t) { for (const id of ACTORS) if (BUSY.includes(t.actors[id]?.pose)) t.actors[id] = {...t.actors[id], pose: 'stance'}; }
function stopAll(L) { for (const a of [L.hero, ...L.defenders]) a.vx = a.vz = 0; for (const a of Object.values(L.extras)) if (a.pose === 'run') a.pose = 'stance'; }
// Remember each dive that missed: the result line praises the dodge.
function stepNote(L, d) { if (d.phase === 'recover' && !d.noted) { d.noted = true; L.dodges = (L.dodges ?? 0) + 1; } }
function lerpTo(a, old, k) { a.x = old.x + (a.x - old.x) * k; a.z = old.z + (a.z - old.z) * k; a.vx = a.vz = 0; }
function end(L, s, spot, contactId) {
  if (L.kick) return endKick(L, spot, contactId);
  if (L.pass || L.kind === 'l2_run') spot = Math.min(spot, DEEPEST);
  spot = wholeYardSpot(s, spot);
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
// A line that waits for the player to turn it: used where something new is explained.
const tell = (key, who = 'bori', vars = null) => say(key, who, {hold: true, ...(vars && {vars: () => vars})});
const status = key => ({status: key});
const goal = key => ({goal: key});
const cam = (mode, extra = {}) => ({cam: {mode, ...extra}});
const fn = f => ({fn: f});

// ---------- The beat scripts ----------
// Rookie Training is one practice game. The opening tells the rule; here the
// player uses it: our drive to a touchdown, then one defensive stand.
export const FIELD_YARDS = (HOME_GOAL - GOAL) / YARD;
export const DRIVE = Object.freeze({from: 20, toGo: 10});            // our ball, yards from their goal line
export const STAND = Object.freeze({from: 20, toGo: 5, down: 3});    // their ball, yards from our goal line
// A line that stays up until the player starts the next play.
function hold(t, key, vars = null, who = 'bori') { t.line = {key, who, vars, hold: Infinity}; t.holdLine = true; remember(t); }
// The last lines are kept, so a player who lost the thread can read them again.
function remember(t) {
  const l = t.line, last = t.said.at(-1);
  if (!(last && last.key === l.key && last.who === l.who && JSON.stringify(last.vars) === JSON.stringify(l.vars ?? null))) { t.said.push({key: l.key, who: l.who, vars: l.vars ?? null}); if (t.said.length > 12) t.said.shift(); }
  t.review = null;
}
// Only while the game waits for the player: a held line, a choice, or a play that has not started.
function canReview(t) { const s = t.step; return !!t.line && !t.replay && !t.question && !t.judge && !!(s?.say && s.hold || s?.button || s?.live && !t.live?.started); }
export function reviewTraining(t, dir) {
  if (!canReview(t)) return false;
  const last = t.said.length - 1, next = (t.review ?? last) + dir;
  if (next < 0 || next > last) return false;
  t.review = next === last ? null : next;
  return true;
}
function release(t) { if (t.holdLine) { t.holdLine = false; t.line = null; } }
const copyOf = v => JSON.parse(JSON.stringify(v));
function startDrive(t, from = DRIVE) {
  // A failed series is replayed from where that series began.
  t.series = t.seriesStart ? copyOf(t.seriesStart) : stagedPossession({side: 'us', spotYard: FIELD_YARDS - from.from, toGo: from.toGo, down: 1}); syncHud(t);
  if (!t.seriesStart) t.seriesX = 0;
  t.spotX = t.seriesX; t.seriesStart = copyOf(t.series);
  t.marks = marks({blue: t.series.spotZ, yellow: Math.abs(t.series.targetZ - t.series.goalZ) < 1e-6 ? null : t.series.targetZ, arrow: -1});
}
// The next play of our drive starts where Hodu went down, across the field as well as along it.
// Near a side, the block sets up on that side and leaves the middle open.
function driveSetup(t) { return liveSetup('m1', t.series, t.assist.m1, {x: t.spotX, flip: Math.abs(t.spotX) > 1 ? t.spotX > 0 : t.missionPlays % 2 === 1}); }
function startStand(t) {
  t.spotX = 0;
  t.series = stagedPossession({side: 'them', spotYard: STAND.from, toGo: STAND.toGo, down: STAND.down}); syncHud(t);
  t.marks = marks({blue: t.series.spotZ, yellow: t.series.targetZ, arrow: 1, path: true});
}
const BEATS = {
  // Our ball, 20 yards out: reach yellow inside four tries, then the end zone.
  offense: () => [
    fn(t => { t.chapter = 2; t.scene = 'field'; t.goal = null; t.score = 0; t.seriesStart = null; startDrive(t); place(t, formation(t.series.spotZ, -1, 'us')); t.ball = {holder: 'mond'}; }),
    cam('follow'), {transition: 2}, fn(t => checkpoint(t, 'L1-2')),
    {beat: 'drive'},
  ],
  drive: () => [
    fn(t => { t.mission = 1; t.missionPlays = 0; t.live = null; t.celebrate = null; startDrive(t); }),
    {branch: t => t.settings.judge ? [{beat: 'judge1'}] : [
      fn(t => { t.live = driveSetup(t); placeLive(t); }), cam('follow'), goal('goal_drive'),
      fn(t => hold(t, t.failures.m1 ? 'drive_again' : 'drive_start')),
      {beat: 'drive_play'},
    ]},
  ],
  drive_play: () => [
    fn(t => { if (!t.live) { t.live = driveSetup(t); placeLive(t); } }),
    {live: 'm1'},
    {branch: t => driveResult(t)},
  ],
  // Their ball: two tries left. Stop them before yellow and the ball is ours.
  defense: () => [
    fn(t => { t.chapter = 3; t.scene = 'field'; t.goal = null; t.musicLow = false; if (!t.settings.judge && !t.cleared.m1 && !t.skippedDrive) t.score = Math.max(t.score, 6); /* resumed after the drive */ startStand(t); place(t, formation(t.series.spotZ, 1, 'them')); t.ball = {holder: 'r91'}; }),
    cam('follow'), {transition: 3}, fn(t => checkpoint(t, 'L1-3')),
    {beat: 'stand'},
  ],
  stand: () => [
    fn(t => { t.mission = 2; t.standPlays = 0; t.live = null; t.celebrate = null; startStand(t); }),
    {branch: t => t.settings.judge ? [{beat: 'judge2'}] : [
      fn(t => { t.live = liveSetup('control', t.series, t.assist.m2, {lean: 1}); placeLive(t); }), cam('follow'), goal('goal_stop'),
      fn(t => hold(t, t.failures.m2 ? 'stand_again' : 'stand_start')),
      {beat: 'stand_play'},
    ]},
  ],
  stand_play: () => [
    {live: 'control'},
    {branch: t => standResult(t)},
  ],
  judge1: () => judgeScenes(1),
  judge2: () => judgeScenes(2),
  level: () => [
    fn(t => { t.musicLow = false; t.chapter = 5; const already = t.level >= 1; t.level = 1; if (!already) emit(t, 'save', 'level'); t.levelShownAt = t.clock;
      t.hud = null; t.goal = null; t.marks = marks(); t.live = null; t.levelCard = true; emit(t, 'sound', 'result'); }),
    status('level_one'), {button: ['continue']}, fn(t => { t.levelCard = false; }), status(''),
    {branch: t => t.jerseyConfirmed ? [{beat: 'invite'}] : [{beat: 'locker'}]},
  ],
  locker: () => [
    fn(t => { t.chapter = 5; t.level = Math.max(1, t.level); checkpoint(t, 'jersey'); t.scene = 'locker'; t.marks = marks(); t.hud = null; t.ball = {holder: null, hidden: true}; t.celebrate = null; emit(t, 'theme', 'menu'); }),
    cam('locker'), say('hook_line'), goal('goal_jersey'),
    {jersey: true},
    fn(t => { t.jerseyConfirmed = true; t.goal = null; emit(t, 'save', 'jersey'); checkpoint(t, 'L2-1'); t.pose = 'highfive'; emit(t, 'sound', 'ui'); }), {wait: 1.1},
    fn(t => { t.pose = 'photo'; emit(t, 'photo'); emit(t, 'sound', 'result'); }), {wait: 2.4},
    {beat: 'invite'},
  ],
  invite: () => [
    fn(t => { t.chapter = 5; t.scene = 'locker'; t.pose = 'photo'; t.hud = null; t.marks = marks(); t.ball = {holder: null, hidden: true}; }), cam('locker'),
    say('invite'), {button: ['fourth', 'save_exit']},
    {branch: t => t.pressed === 'fourth' ? [{beat: 'fourth'}] : [fn(t => { t.exit = 'home'; })]},
  ],
  ...fourthBeats(),
  ...teamBeats(), ...elevenBeats(),
};
// One play of our drive. Tackled short: a try is spent and we go again from
// the spot. Past yellow: four new tries. Out of tries: the ball changes hands.
function driveResult(t) {
  const L = t.live, out = L.outcome;
  t.missionPlays++;
  emit(t, 'track', 'drill_result', {drill: 'drive', outcome: out, gain: L.gain, play: t.missionPlays, dodges: L.dodges ?? 0, assisted: !!t.assist.m1});
  const gained = fn(t => { t.marks.gain = {from: L.pre.spotZ, to: L.spot, yards: L.gain}; });
  if (out === 'touchdown') {
    return [fn(t => { t.score += 6; t.marks.yellow = null; emit(t, 'sound', 'touchdown'); emit(t, 'photo', 'match'); t.celebrate = {side: 'us', at: t.clock, runIn: true, touchdown: true}; hold(t, t.missionPlays === 1 ? 'td_one_play' : 'td_line'); t.hud = null; t.goal = null; t.musicLow = false; }),
      status('touchdown_six'), {gather: true, seconds: .8}, {wait: 2.2}, fn(t => clearMission(t, 1, 'touchdown')), {button: ['continue']},
      fn(t => { release(t); t.celebrate = null; t.live = null; }), status(''), {beat: 'defense'}];
  }
  if (out === 'first_down') {
    // The moment to design around: tackled, but past yellow.
    return [gained, fn(t => { emit(t, 'sound', 'first_down'); t.celebrate = {side: 'us', at: t.clock}; t.marks.oldYellow = L.pre.targetZ; resume(t); t.spotX = t.seriesX = spotAcross(L.hero.x); t.seriesStart = copyOf(t.series); t.renewedAt = t.clock; t.learning.first_down = true;
      hold(t, L.pre.down === 1 ? 'fd_first_try' : 'fd_line'); }),
      status('first_down'), {wait: 2.4},
      fn(t => { t.celebrate = null; t.marks.gain = null; t.marks.oldYellow = null; t.live = driveSetup(t); }), status(''), {lineupLive: true, seconds: 1.1},
      {beat: 'drive_play'}];
  }
  if (out === 'turnover' || out === 'safety') {
    t.failures.m1++; t.learning.turnover_on_downs = true;
    const short = round1(Math.abs(t.series.targetZ - L.spot) / YARD);
    return [gained, fn(t => { emit(t, 'sound', 'possession_lost'); t.marks.missing = {from: L.spot, to: t.series.targetZ, yards: short}; t.failedShort = short; turnover(t, false); t.goal = null; t.musicLow = false; hold(t, 'drive_lost'); }),
      status('drive_failed'), {wait: 1.2},
      {button: ['retry_series', 'to_defense']},
      {branch: t => { release(t);
        if (t.pressed === 'to_defense') { t.skippedDrive = true; t.paths.m1 = 'skipped'; emit(t, 'track', 'drive_skipped', {failures: t.failures.m1}); t.live = null; t.marks = marks(); return [status(''), {beat: 'defense'}]; }
        // After two lost series the defense eases off without asking.
        if (t.failures.m1 >= 2 && !t.assist.m1) { t.assist.m1 = true; emit(t, 'track', 'hint', {kind: 'slow_defenders', mission: 1, action: 'auto'}); }
        emit(t, 'track', 'retry', {drill: 'drive', failures: t.failures.m1}); return [status(''), {beat: 'drive'}]; }}];
  }
  // Stopped short: keep the gain on the field, then line up at the new spot.
  const left = t.series.chances, first = !t.learning.stopped_play, toGoal = Math.abs(t.series.targetZ - t.series.goalZ) < 1e-6;
  t.learning.stopped_play = true;
  // Down by the sideline, the ball comes in to the hash mark: say so once, or it looks like a mistake.
  const moved = Math.abs(L.hero.x) - HASH > .8 && !t.learning.moved_in;
  if (moved) t.learning.moved_in = true;
  const key = moved ? 'moved_in' : left === 1 ? (toGoal ? 'last_try_goal' : 'last_try') : first ? 'tackled_first' : L.gain <= -1 ? 'pushed_back' : (L.dodges ?? 0) > 0 ? 'dodged_one' : 'tries_left';
  return [gained, fn(t => { resume(t); t.spotX = spotAcross(L.hero.x); hold(t, key, {m: left}); t.musicLow = left === 1; }), {wait: 1.5},
    fn(t => { t.marks.gain = null; t.live = driveSetup(t); }), {lineupLive: true, seconds: 1.1},
    {beat: 'drive_play'}];
}
// One play of their drive. A stop on third down leaves them one try; a stop
// on fourth down hands us the ball. Past yellow, they keep it and we go again.
function standResult(t) {
  const L = t.live, out = L.outcome;
  t.standPlays++; t.drills.control = (t.drills.control ?? 0) + 1;
  emit(t, 'track', 'drill_result', {drill: 'stand', outcome: out, stopped: out === 'turnover' || out === 'continue', play: t.standPlays, assisted: !!t.assist.m2});
  if (out === 'continue') {
    return [fn(t => { emit(t, 'sound', 'home_cheer'); t.marks.gain = {from: L.pre.spotZ, to: L.spot, yards: L.gain, them: true}; resume(t); t.spotX = spotAcross(L.runner.x); hold(t, 'stand_one_more'); t.musicLow = true; }), {wait: 1.5},
      fn(t => { t.marks.gain = null; t.marks.path = true; t.live = liveSetup('control', t.series, t.assist.m2, {lean: t.spotX < 0 ? 1 : -1, x: t.spotX}); }), {lineupLive: true, seconds: 1.1},
      {beat: 'stand_play'}];
  }
  if (out === 'turnover') {
    t.stops = (t.stops ?? 0) + 1; t.learning.turnover_on_downs = true;
    return [fn(t => { t.musicLow = false; t.marks.missing = {from: L.spot, to: t.series.targetZ, yards: round1(Math.abs(t.series.targetZ - L.spot) / YARD)}; emit(t, 'sound', 'home_cheer'); turnover(t, false); t.goal = null;
      t.celebrate = {side: 'us', at: t.clock, runIn: true}; hold(t, t.score > 0 ? 'stand_won' : 'stand_won_even'); }),
      status('stopped_short'), {gather: true, seconds: .8}, {wait: 1.8}, fn(t => clearMission(t, 2, 'stop')), {button: ['continue']},
      fn(t => { release(t); t.celebrate = null; t.live = null; t.marks = marks(); }), status(''), {beat: 'level'}];
  }
  t.failures.m2++;
  const scored = out === 'touchdown';
  return [fn(t => { t.musicLow = false; t.celebrate = {side: 'them', at: t.clock}; emit(t, 'sound', scored ? 'away_touchdown' : 'away_first_down'); hold(t, 'stand_lost'); }),
    status(scored ? 'they_broke' : 'they_reached'), {wait: 1.4},
    {button: ['retry', 'skip_stand']},
    {branch: t => { release(t);
      // Nobody is held at a step they cannot clear: moving on still earns Level 1.
      if (t.pressed === 'skip_stand') { t.paths.m2 = 'skipped'; emit(t, 'track', 'stand_skipped', {failures: t.failures.m2}); t.celebrate = null; t.live = null; t.marks = marks(); return [status(''), {beat: 'level'}]; }
      if (t.failures.m2 >= 2 && !t.assist.m2) { t.assist.m2 = true; emit(t, 'track', 'hint', {kind: 'slow_runner', mission: 2, action: 'auto'}); }
      emit(t, 'track', 'retry', {drill: 'stand', failures: t.failures.m2}); return [status(''), {beat: 'stand'}]; }}];
}
// Judge from the sideline: two unfamiliar stops, team and reason both right.
const JUDGE = {
  1: [{spotYard: 25, toGo: 10, down: 1, stopYard: 29, team: 'our', reason: 'downs'}, {spotYard: 25, toGo: 10, down: 1, stopYard: 37, team: 'our', reason: 'reached'}],
  2: [{spotYard: 34, toGo: 2, down: 4, stopYard: 35, team: 'their', reason: 'fourth'}, {spotYard: 34, toGo: 2, down: 4, stopYard: 37, team: 'our', reason: 'reached'}],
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
    mission === 1 ? {beat: 'defense'} : {beat: 'level'});
  return steps;
}
function clearMission(t, n, how) {
  const path = t.paths[`m${n}`] === 'judge' ? 'judge' : t.assist[`m${n}`] ? 'assisted' : 'play';
  t.paths[`m${n}`] = path; t.cleared[`m${n}`] = true;
  // What later chapters may assume: a cleared half means its rule was played or judged.
  Object.assign(t.learning, n === 1 ? {stopped_play: true, first_down: true} : {turnover_on_downs: true});
  emit(t, 'track', 'mission_clear', {mission: n, path, how, failures: t.failures[`m${n}`]});
}

// ---------- The fourth-try choice ----------
// Three scenes, each one decision and one short play. Any choice is allowed:
// the player gets the result of what they picked, never a "wrong" mark.
const POST_Z = GOAL - .9;
const yardOf = z => round1(zYard(z));
const clampTo = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
// The map of the whole real field. `ball` and `yellow` are real yards from our goal line; `from` leaves a trail
// (a punt, a turnover), `tone` colors the note under the map, `window` is the stretch the 3D field shows.
const fieldMap = (sc, p) => ({yellow: null, from: null, tone: null, window: F.windowOf(sc), ...p});
function fScene(t) {
  const f = t.f, sc = F.SCENES[f.n];
  t.series = stagedPossession({side: 'us', spotYard: sc.spot, toGo: sc.toGo, down: 4}); syncHud(t);
  const goalToGo = Math.abs(t.series.targetZ - t.series.goalZ) < 1e-6;
  t.score = sc.us; t.scoreThem = sc.them; t.live = null; t.kick = null; t.celebrate = null; t.pressed = null;
  // far: the 3D field's far end is not their end zone in this scene, so it is not drawn as one.
  t.marks = marks({blue: t.series.spotZ, yellow: goalToGo ? null : t.series.targetZ, arrow: -1, posts: sc.options.includes('fg'), far: !F.showsTheirGoal(sc)});
  t.posbar = fieldMap(sc, {ball: sc.line, yellow: goalToGo ? null : sc.line + sc.toGo, who: 'us'});
}
function camScene(t) { t.camera = {...t.camera, mode: 'sideline', z: t.series.spotZ - 3, size: 14}; }
// Everything the chapter needs, whether it starts at its card, its talk or one of its scenes.
function fInit(t, n = 1) {
  t.chapter = 4; t.scene = 'field'; t.goal = null; t.musicLow = false; t.levelCard = false; t.status = ''; t.hud = null;
  t.f = {n: Math.max(1, Math.min(3, n)), pick: null, tried: {}, failures: {go: 0, kick: 0}, assist: {go: false, kick: false}, told: {}};
  fScene(t); place(t, formation(t.series.spotZ, -1, 'us')); t.ball = {holder: 'mond'}; camScene(t);
}
function fourthBeats() {
  return {
    fourth: () => [
      fn(t => fInit(t, 1)),
      {transition: 4}, fn(t => checkpoint(t, 'L2-1')),
      {beat: 'f_intro'},
    ],
    // The talk before the first choice. It starts from the situation on the field, Hodu asks what a
    // beginner would ask next, and each answer is one idea shown on the map. The last line leads into
    // the first choice. Field goal points wait for scene 2, where a field goal can be kicked.
    f_intro: () => { const sc = F.SCENES[1], here = sc.line, far = sc.line + F.KICK.punt.good; return [
      fn(t => { if (t.f?.n !== 1) fInit(t, 1); t.status = ''; t.goal = null; fScene(t); camScene(t); }),
      tell('f_intro_1'),
      tell('f_intro_2', 'hodu'),
      fn(t => { t.posbar = fieldMap(sc, {ball: here, who: 'them', tone: 'danger'}); }),
      tell('f_intro_3'),
      fn(t => fScene(t)),
      tell('f_intro_4'),
      tell('f_intro_5', 'hodu'),
      fn(t => { t.posbar = fieldMap(sc, {ball: far, from: here, who: 'them', tone: 'safe'}); }),
      tell('f_intro_6'),
      fn(t => { t.posbar = fieldMap(sc, {ball: F.REAL - 20, who: 'us'}); }),
      tell('f_intro_7'),
      fn(t => fScene(t)),
      tell('f_intro_8', 'hodu'),
      {beat: 'f_scene'},
    ]; },
    f_scene: t => { const sc = F.SCENES[t.f.n]; return [
      fn(t => { t.status = ''; fScene(t); camScene(t); t.goal = null; }),
      {lineup: {side: 'us', spot: yardZ(sc.spot)}, seconds: .9},
      // What is new here is talked through once; choosing again goes straight to the choice.
      ...(t.f.told[sc.n] ? [] : [fn(t => { t.f.told[sc.n] = true; }), ...sc.talk.map(([key, who]) => tell(key, who))]),
      fn(t => hold(t, sc.ask)),
      {button: [...sc.options]},
      {branch: t => fPick(t)},
    ]; },
    f_go_play: () => [
      {live: 'm1'},
      {branch: t => fGoDone(t, t.live.outcome, t.live.spot, t.live)},
    ],
    f_kick: () => [
      fn(t => kickSetup(t)), {kick: true},
      {branch: t => kickDone(t)},
    ],
    f_end: () => [
      fn(t => { t.hud = null; t.goal = null; t.marks = marks(); t.posbar = null; t.live = null; t.kick = null; t.celebrate = null; t.status = '';
        t.levelCard = 'fourth'; t.fourthDone = true; emit(t, 'save', 'fourth'); emit(t, 'sound', 'result'); emit(t, 'track', 'fourth_done', {assisted: {...t.f.assist}}); }),
      {button: ['continue']},
      fn(t => { t.levelCard = false; }),
      {beat: 'f_locker'},
    ],
    f_locker: () => [
      fn(t => { t.chapter = 5; t.scene = 'locker'; t.marks = marks(); t.hud = null; t.ball = {holder: null, hidden: true}; t.pose = 'highfive'; emit(t, 'theme', 'menu'); emit(t, 'sound', 'ui'); }),
      cam('locker'), {wait: 1.1},
      fn(t => { t.pose = 'photo'; emit(t, 'sound', 'result'); }),
      // The dodging page is no longer offered here: the practice game already teaches the dodge.
      fn(t => hold(t, 'f_done')), {button: ['l2_start', 'save_exit']},
      {branch: t => { release(t); return t.pressed === 'l2_start' ? [{beat: 'l2_intro'}] : [fn(t => { t.exit = 'home'; })]; }},
    ],
  };
}
function fPick(t) {
  const f = t.f, sc = F.SCENES[f.n], pick = t.pressed;
  f.pick = pick; f.tried[pick] = true; release(t);
  emit(t, 'track', 'fourth_choice', {scene: f.n, choice: pick, judged: !!t.settings.judge});
  if (pick !== 'go') return [{beat: 'f_kick'}];
  if (t.settings.judge) {
    // Sideline route: the choice is the player's, the play is shown. The first "go" in scene 1 comes
    // up short so the risk is seen; asking again, or any other scene, reaches the line.
    const short = f.n === 1 && f.failures.go === 0, stop = f.n === 3 ? F.FIELD : short ? sc.spot + 4 : sc.spot + sc.toGo + 1;
    return [cam('sideline', {z: yardZ(sc.spot - 3), size: 12}), fn(t => { t.goal = null; }),
      {play: t => scriptedPlay({side: 'us', spot: t.series.spotZ, stop: yardZ(stop)}), id: `F${f.n}`},
      {branch: t => fGoDone(t, t.series.outcome, t.series.spotZ, null)}];
  }
  return [
    fn(t => { t.live = liveSetup('m1', t.series, f.assist.go, {flip: f.n % 2 === 0, depths: sc.depths, cap: true}); }), cam('follow'), goal('goal_drive'),
    fn(t => hold(t, 'f_go_start')), {lineupLive: true, seconds: .9}, {beat: 'f_go_play'}];
}
// After a result: a win moves on (or tries the other choice). Anything else may be asked again
// or passed: the result was the lesson, so nobody has to repeat a scene until it goes well.
function fAfter(t, win) {
  const both = Object.keys(t.f.tried).length >= 2;
  return [{button: win ? ['continue', ...(both ? [] : ['other'])] : ['again', 'skip']},
    {branch: t => {
      release(t); t.status = ''; t.celebrate = null; t.live = null; t.kick = null; t.marks.gain = null; t.marks.missing = null;
      if (t.pressed === 'again' || t.pressed === 'other') return [{beat: 'f_scene'}];
      if (t.pressed === 'skip') emit(t, 'track', 'fourth_skip', {scene: t.f.n, choice: t.f.pick});
      if (t.f.n < 3) { t.f.n++; t.f.tried = {}; return [{beat: 'f_scene'}]; }
      return [{beat: 'f_end'}];
    }}];
}
function fGoDone(t, out, spot, L) {
  const f = t.f, n = f.n, sc = F.SCENES[n], ok = out === 'touchdown' || out === 'first_down';
  // Where the ball stopped, as a real yard line.
  const at = Math.max(1, Math.min(F.REAL - 1, Math.round(F.realYard(sc, yardOf(spot)))));
  emit(t, 'track', 'fourth_result', {scene: n, choice: 'go', outcome: out, dodges: L?.dodges ?? 0, assisted: f.assist.go});
  const gained = fn(t => { if (L) t.marks.gain = {from: L.pre.spotZ, to: L.spot, yards: L.gain}; });
  if (out === 'touchdown') {
    return [fn(t => { t.score += 6; t.marks.yellow = null; t.posbar = fieldMap(sc, {ball: F.REAL, who: 'us'}); emit(t, 'sound', 'touchdown'); emit(t, 'photo', 'fourth');
        t.celebrate = {side: 'us', at: t.clock, runIn: true, touchdown: true}; t.hud = null; t.goal = null; hold(t, 'f3_go_td'); }),
      status('touchdown_six'), {gather: true, seconds: .8}, {wait: 2.2}, ...fAfter(t, true)];
  }
  if (ok) {
    return [gained, fn(t => { emit(t, 'sound', 'first_down'); t.celebrate = {side: 'us', at: t.clock}; resume(t); t.renewedAt = t.clock; t.goal = null;
        t.posbar = fieldMap(sc, {ball: at, who: 'us'}); hold(t, `f${n}_go_ok`); }),
      status('first_down'), {wait: 2.2}, ...fAfter(t, true)];
  }
  f.failures.go++;
  if (n === 3) {
    // The last play of the game: nobody attacks next. It ends here.
    return [gained, fn(t => { emit(t, 'sound', 'possession_lost'); gameOver(t);
        if (f.failures.go >= 2 && !f.assist.go) { f.assist.go = true; emit(t, 'track', 'hint', {kind: 'slow_defenders', mission: 'fourth', action: 'auto'}); }
        hold(t, 'f3_go_fail'); }),
      status('game_over'), {wait: 1.2}, ...fAfter(t, false)];
  }
  return [gained, fn(t => { emit(t, 'sound', 'possession_lost'); turnover(t, false); t.goal = null;
      // They take over where the ball stopped. Deep in our half that is the danger the punt avoids.
      t.posbar = fieldMap(sc, {ball: at, who: 'them', tone: at <= 45 ? 'danger' : null});
      if (f.failures.go >= 2 && !f.assist.go) { f.assist.go = true; emit(t, 'track', 'hint', {kind: 'slow_defenders', mission: 'fourth', action: 'auto'}); }
      hold(t, `f${n}_go_fail`, {n: at}); }),
    status('drive_failed'), {wait: 1.2}, ...fAfter(t, false)];
}

function gameOver(t) { t.hud = null; t.goal = null; t.posbar = null; }

// ---------- Kicking ----------
// What is being kicked and from where: a scene of the fourth-try drill, or a play of the team game.
function kickPlan(t) {
  if (t.chapter === 6) return {type: t.g.call, sc: G.windowScene(yardOf(t.series.spotZ), t.g.base), slow: t.g.assist.kick, zone: t.g.call === 'xp' ? G.XP[t.g.assist.kick ? 'slowZone' : 'zone'] : null};
  return {type: t.f.pick, sc: F.SCENES[t.f.n], slow: t.f.assist.kick};
}
function kickFormation(t) {
  const spot = t.series.spotZ, fg = kickPlan(t).type !== 'punt', ballZ = fg ? spot + F.SNAP_BACK : spot + 2.4;
  // Level 2 kicks behind a line of three, with their rushers a step wider.
  const more = t.chapter === 6 ? {g64: pose(-1.5, spot + .2, Math.PI, 'block'), g66: pose(1.5, spot + .2, Math.PI, 'block'), r93: pose(-3, spot - 1.2, 0, 'block'), r97: pose(3, spot - 1.2, 0, 'block')} : {};
  return fg ? {
    mond: pose(0, spot + .2, Math.PI, 'block'), bori: pose(1.2, ballZ, -Math.PI / 2), hodu: pose(-.8, ballZ + 1.7, Math.PI),
    r91: pose(0, spot - 1.2, 0, 'block'), r54: pose(1.5, spot - 1.3, 0, 'block'), r21: pose(-1.5, spot - 1.3, 0, 'block'), ...more,
  } : {
    mond: pose(0, spot + .2, Math.PI, 'block'), bori: pose(-1.7, spot + 1.3, Math.PI), hodu: pose(0, ballZ + 1.1, Math.PI),
    r91: pose(0, spot - 1.2, 0, 'block'), r54: pose(-1.5, spot - 2.1, 0), r21: pose(1.6, spot - 1.6, 0), ...more,
  };
}
function kickSetup(t) {
  const spot = t.series.spotZ, fg = kickPlan(t).type !== 'punt', ballZ = fg ? spot + F.SNAP_BACK : spot + 2.4;
  t.live = null; t.goal = 'goal_f_kick'; t.pressed = null;
  place(t, kickFormation(t));
  t.ball = {holder: null, x: 0, z: ballZ, y: .3};
  t.camera = {...t.camera, ...(fg ? {mode: 'kick', z: spot} : {mode: 'sideline', z: spot - 4.4, size: 17})};
}
function launchKick(t, pos) {
  const K = t.kick, {sc} = kickPlan(t), b = t.ball;
  K.phase = 'fly'; K.fly = 0; K.pressPos = pos; K.good = F.inZone(pos, K.zone); t.buttons = [];
  K.z0 = b.z; K.x0 = b.x; K.hz0 = t.actors.hodu.z;
  if (K.type === 'punt') {
    // A real punt flies farther than the 3D field shows, so the ball leaves the picture and the map follows it.
    K.yards = F.puntYards(pos, K.zone); K.landYard = t.chapter === 6 ? G.puntResult(sc.line, K.yards).land : Math.min(F.REAL - 5, sc.line + K.yards);
    K.zEnd = yardZ(sc.spot + K.yards); K.xEnd = (pos - .5) * 3; K.apex = 5.2;
    t.posbar = fieldMap(sc, {ball: K.landYard, from: sc.line, who: 'us', flying: true});
  } else {
    K.xEnd = F.fieldGoalX(pos, K.zone); K.zEnd = POST_Z - 2.2; K.apex = 3.6;
    K.pass = (K.z0 - POST_Z) / (K.z0 - K.zEnd);
  }
  emit(t, 'sound', 'snap');
}
function stepKick(t, input, dt) {
  const K = t.kick; K.time += dt;
  if (K.phase === 'aim') {
    K.pos = F.meterPos(K.time, K.period);
    const pressed = Math.hypot(input.x || 0, input.z || 0) > .05 || !!input.boost;
    if (K.needsRelease) { if (!pressed) K.needsRelease = false; }
    else if (pressed) launchKick(t, K.pos);
    else if (K.autoAt !== null && K.time >= K.autoAt) launchKick(t, .5);
    return;
  }
  K.fly += dt;
  const delay = .3, dur = F.KICK.flight[K.type] ?? F.KICK.flight.fg, u = clamp01((K.fly - delay) / dur), step = ease(Math.min(1, K.fly / delay));
  const h = t.actors.hodu;
  t.actors.hodu = {...h, z: K.hz0 - .9 * step, pose: K.fly < delay + .15 ? 'run' : 'stance', facing: Math.PI};
  if (K.fly >= delay) { const z = mix(K.z0, K.zEnd, u); t.ball = {holder: null, x: mix(K.x0, K.xEnd, u), z, y: .3 + 4 * K.apex * u * (1 - u), hidden: z < GOAL - 3.4}; }
  if (K.type !== 'punt' && !K.passed && u >= K.pass) { K.passed = true; if (K.good) emit(t, 'sound', 'result'); }
  if (u >= 1 && K.landedAt === undefined) { K.landedAt = K.fly; emit(t, 'sound', 'down_end'); }
  if (K.landedAt !== undefined && K.fly >= K.landedAt + .7) finish(t);
}
function kickDone(t) {
  const f = t.f, K = t.kick, n = f.n;
  emit(t, 'track', 'fourth_result', {scene: n, choice: K.type, good: K.good, timing: Math.round(K.pressPos * 100) / 100, assisted: K.slow});
  if (K.type === 'punt') {
    const yard = K.landYard, sc = F.SCENES[n];
    return [fn(t => { emit(t, 'sound', 'home_cheer');
        // Their ball now, far downfield and outside the 3D picture: the HUD and the map carry it.
        t.hud = {side: 'them', dir: 1, down: 1, toGo: 10, goalToGo: false, chances: 4, changed: true};
        t.marks = marks({arrow: 1, far: true}); t.goal = null; t.ball = {holder: null, hidden: true};
        t.posbar = fieldMap(sc, {ball: yard, from: sc.line, who: 'them', tone: 'safe'});
        hold(t, 'f1_punt', {d: K.yards, n: Math.round(yard)}); }), ...fAfter(t, true)];
  }
  if (K.good) {
    return [fn(t => { t.score += 3; emit(t, 'sound', 'home_cheer'); if (n === 3) emit(t, 'photo', 'fourth'); t.celebrate = {side: 'us', at: t.clock}; t.hud = null; t.goal = null;
        t.posbar = null; hold(t, `f${n}_fg_ok`); }),
      status('fg_good'), ...(n === 3 ? [{gather: true, seconds: .8}, {wait: 2.2}] : [{wait: 1.6}]), ...fAfter(t, true)];
  }
  f.failures.kick++;
  return [fn(t => { emit(t, 'sound', 'down_end'); t.goal = null;
      if (n === 3) { gameOver(t); hold(t, 'f3_fg_miss'); }
      else { hold(t, 'f_fg_miss'); t.posbar = fieldMap(F.SCENES[n], {ball: F.SCENES[n].line, who: 'them'}); }
      if (f.failures.kick >= 2 && !f.assist.kick) { f.assist.kick = true; emit(t, 'track', 'hint', {kind: 'wide_zone', mission: 'fourth', action: 'auto'}); } }),
    ...(n === 3 ? [status('game_over')] : []), {wait: .8}, ...fAfter(t, false)];
}

// ---------- Level 2 · First team game ----------
// Scene 1, our offense. The lessons come one at a time, each right before it is used: the handoff and
// the block, then TV's "2nd & 4", then the pass, then the play call. `t.series` owns the down, the
// distance and the spot; `t.g` holds what has been taught, what was called and what went wrong.
// base: the real yard at the near edge of the picture. from: the real yard where their drive began after our kickoff, or
// null when we never kicked off. def: the score and that yard when scene 3 began, for "again" and "previous step".
const teamState = () => ({stage: 'run', told: {}, plays: 0, misses: 0, lost: 0, kicks: 0, stands: 0, assist: {run: false, pass: false, kick: false, stand: false}, over: false, caught: false, call: null,
  base: G.THEIR_HALF, from: null, def: null, next: null, how: null, done: false, part: 2, p3: null, toPart3: false, last: false, p5: null, result: null});
const tvNow = t => G.downLabel(situation(t.series));
const ordKey = down => `ord_${down}`;
// The whole game in one object, in real yards from our goal line. Scenes 2 to 4 carry it on.
export function gameState(t) {
  if (!t.g || !t.series) return null;
  const s = situation(t.series), line = G.windowScene(yardOf(t.series.spotZ), t.g.base).line;
  return {us: t.score, them: t.scoreThem, side: t.hud?.side ?? s.side, down: s.down, toGo: s.toGo, goalToGo: s.goalToGo, ball: Math.round(line)};
}
function teamMap(t, p = {}) {
  const s = situation(t.series), sc = G.windowScene(yardOf(t.series.spotZ), t.g.base);
  return fieldMap(sc, {ball: sc.line, yellow: s.goalToGo ? null : sc.line - s.dir * s.toGo, who: s.side, ...p});
}
// `mid`: the near edge of this part of the field is midfield, so no end zone is drawn there when the ball turns over.
function teamDrive(t) { startDrive(t, G.OFFENSE); t.marks.mid = true; t.posbar = teamMap(t); }
function teamSetup(t, kind) {
  const g = t.g, x = t.spotX, down = situation(t.series).down, flip = Math.abs(x) > 1 ? x > 0 : kind === 'l2_run' && g.plays % 2 === 1;
  // Bori's first throw always sails over Hodu's head, so the rule is seen without anybody playing badly.
  const L = liveSetup(kind, t.series, g.assist.run, {x, flip, first: kind === 'l2_run' ? g.plays === 0 : !g.caught, wide: g.assist.pass, scripted: !g.over && !g.caught && down < 4});
  if (t.settings.judge) L.auto = true;
  return L;
}
function teamInit(t) {
  t.chapter = 6; t.scene = 'field'; t.goal = null; t.musicLow = false; t.levelCard = false; t.status = ''; t.f = null; t.kick = null; t.celebrate = null; t.pose = null;
  t.score = 0; t.scoreThem = 0; t.seriesStart = null; t.g = teamState();
  teamDrive(t); t.live = teamSetup(t, 'l2_run'); placeLive(t); t.camera = {...t.camera, mode: 'follow'};
}
// A scene opened by itself (a saved game, "previous step"): the score and the spot come from the save.
function teamOpen(t, {us = 0, them = 0, from = null, at = null, down = 1, toGo = 0} = {}) {
  teamInit(t); t.g.stage = 'call'; t.score = us; t.scoreThem = them; t.g.from = from; t.live = null;
  // Part 3 opens in the middle of our drive: the down and the spot come from the save.
  if (at) {
    const g = t.g; g.stage = 'pass'; g.plays = 2; g.told.tv = true;
    t.series = stagedPossession({side: 'us', spotYard: at - g.base, toGo: toGo || F.REAL - at, down}); syncHud(t); t.spotX = t.seriesX = 0; t.seriesStart = copyOf(t.series);
    t.marks = marks({blue: t.series.spotZ, yellow: Math.abs(t.series.targetZ - t.series.goalZ) < 1e-6 ? null : t.series.targetZ, arrow: -1, mid: true}); t.posbar = teamMap(t);
  }
}
// Part 1: the two teams meet at midfield for the coin toss. Nothing has been played yet.
function tossInit(t) {
  t.chapter = 6; t.scene = 'field'; t.goal = null; t.musicLow = false; t.levelCard = false; t.status = ''; t.f = null; t.kick = null; t.celebrate = null; t.pose = null; t.live = null; t.hud = null; t.posbar = null;
  t.score = 0; t.scoreThem = 0; t.seriesStart = null; t.g = {...teamState(), part: 1, base: G.OUR_HALF}; t.line = null; t.holdLine = false; t.coin = null;
  const z = yardZ(G.TOSS.line);
  t.series = stagedPossession({side: 'us', spotYard: G.TOSS.line, toGo: 10, down: 1}); t.marks = marks({arrow: null, far: true}); t.ball = {holder: null, hidden: true};
  // Seen from behind our three, like a play: two rows facing each other, nobody in front of anybody.
  place(t, {hodu: pose(0, z + 1.5, Math.PI), bori: pose(-2, z + 1.5, Math.PI), mond: pose(2, z + 1.5, Math.PI), r54: pose(0, z - 1.5, 0), r21: pose(-2, z - 1.5, 0), r91: pose(2, z - 1.5, 0)});
  t.camera = {...t.camera, mode: 'follow'};
}
// A part of the game begins: its card, once.
function partCard(t, n, after = null) {
  if (t.g?.part === n) return [];
  return [fn(t => { t.g.part = n; t.live = null; t.kick = null; t.celebrate = null; t.status = ''; t.goal = null; t.hud = null; t.posbar = null; t.line = null; t.holdLine = false; }),
    {transition: 6, part: n}, ...(after ? [fn(after)] : [])];
}
// A cut, like on TV: the picture jumps, and so do the players.
function cut(t) { t.cuts++; }
const xpTalk = [['l2_xp_1', 'hodu'], ['l2_xp_2', 'bori'], ['l2_xp_3', 'hodu'], ['l2_xp_4', 'bori']], koTalk = [['l2_ko_1', 'bori'], ['l2_ko_2', 'hodu'], ['l2_ko_3', 'bori']],
  puntTalk = [['l2_punt_1', 'hodu'], ['l2_punt_2', 'bori'], ['l2_punt_3', 'hodu']];
const talkOnce = (t, id, lines) => { const g = t.g; if (g.told[id]) return []; g.told[id] = true; return lines.map(([key, who]) => tell(key, who)); };
const others = L => Object.values(L.others ?? {});
function teamBeats() {
  return {
    l2_intro: () => [
      fn(t => { t.chapter = 5; t.scene = 'locker'; t.pose = 'photo'; t.hud = null; t.goal = null; t.status = ''; t.posbar = null; t.live = null; t.marks = marks(); t.ball = {holder: null, hidden: true}; }), cam('locker'),
      tell('l2_intro_1'), tell('l2_intro_2', 'hodu'), tell('l2_intro_3'), tell('l2_intro_4', 'mond'),
      {beat: 'l2_toss'},
    ],
    // Part 1. A game starts with a coin toss. Whoever wins it, we get the ball first: either we chose to,
    // or they chose to play defense first. Then their kickoff, which Hodu brings back.
    l2_toss: () => [
      fn(tossInit), {transition: 6, part: 1}, fn(t => checkpoint(t, 'L2-T')),
      tell('l2_toss_1'), tell('l2_toss_2', 'hodu'), fn(t => hold(t, 'l2_toss_3')), {button: ['coin_heads', 'coin_tails']},
      fn(t => { const g = t.g; release(t); g.pick = t.pressed === 'coin_heads' ? 'heads' : 'tails'; g.face = t.settings.coin ?? (Math.floor(t.clock * 997) % 2 ? 'heads' : 'tails');
        t.coin = {state: 'spin'}; emit(t, 'sound', 'ui'); emit(t, 'track', 'l2_toss', {pick: g.pick, face: g.face}); }),
      {wait: 1.3},
      {branch: t => { const g = t.g; t.coin = {state: g.face}; emit(t, 'sound', g.pick === g.face ? 'home_cheer' : 'down_end'); return [tell(`l2_toss_${g.pick === g.face ? 'win' : 'lose'}_${g.face}`)]; }},
      fn(t => { t.coin = null; }), tell('l2_toss_4', 'hodu'), tell('l2_toss_5'),
      {beat: 'l2_open'},
    ],
    l2_open: () => [
      fn(t => { if (t.g?.part !== 1) tossInit(t); const g = t.g; g.how = 'kickoff'; cut(t); g.base = G.OUR_HALF; t.coin = null; t.hud = null; t.goal = null; t.status = ''; t.posbar = null; t.celebrate = null; t.kick = null; t.marks = marks({arrow: -1, far: true}); t.live = returnSetup(t); placeLive(t); }), cam('follow'),
      {branch: t => returnSnap(t, 'l2_open_go')},
    ],
    // Part 2. A few plays later we are in their half: two runs, to learn the handoff, the block and how TV writes the down.
    l2_offense: () => [
      fn(teamInit), {transition: 6, part: 2}, fn(t => checkpoint(t, 'L2-2')),
      {beat: 'l2_play'},
    ],
    // Part 3. The same drive goes on with the pass and the play call, until it ends.
    l2_pass: () => [
      fn(t => { const g = t.g, s = situation(t.series); g.part = 3; g.toPart3 = false; if (g.stage !== 'call') g.stage = 'pass';
        g.p3 = {us: t.score, them: t.scoreThem, at: Math.round(G.windowScene(yardOf(t.series.spotZ), g.base).line), down: s.down, toGo: s.goalToGo ? 0 : s.toGo};
        t.line = null; t.holdLine = false; t.celebrate = null; t.marks.gain = null; t.marks.oldYellow = null; t.goal = null; t.status = ''; }),
      {transition: 6, part: 3}, fn(t => checkpoint(t, 'L2-P', {game: {...t.g.p3}})),
      {beat: 'l2_play'},
    ],
    l2_play: t => teamBefore(t),
    l2_kick: () => [
      fn(t => { kickSetup(t); t.marks.posts = kickPlan(t).type === 'fg'; }), {kick: true},
      {branch: t => teamKickDone(t)},
    ],
    // Scene 2. One bonus kick after a touchdown: explained the first time, just kicked after that.
    l2_xp: t => [
      fn(t => { const g = t.g; g.call = 'xp'; g.base = G.THEIR_HALF; t.live = null; t.kick = null; t.celebrate = null; t.status = ''; t.goal = null; t.hud = null; t.posbar = null; t.musicLow = false;
        t.series = stagedPossession({side: 'us', spotYard: G.XP.from - g.base, toGo: F.REAL - G.XP.from, down: 1}); t.marks = marks({arrow: -1, posts: true, mid: true}); t.camera = {...t.camera, mode: 'kick', z: t.series.spotZ}; }),
      // Like on TV, the picture cuts from the celebration to the kick: ten players do not walk the length of the field.
      fn(t => { cut(t); place(t, kickFormation(t)); t.ball = {holder: 'mond'}; }), {wait: .5}, ...talkOnce(t, 'xp', xpTalk),
      fn(kickSetup), {kick: true}, {branch: teamXpDone},
    ],
    // Whoever scores kicks off. The kick is the scene: Hodu runs down the field and makes the tackle.
    l2_kickoff: t => [
      ...partCard(t, 4, t => checkpoint(t, 'L2-K', {game: {us: t.score, them: t.scoreThem}})),
      fn(t => { const g = t.g; cut(t); g.base = G.OUR_HALF; t.kick = null; t.celebrate = null; t.status = ''; t.goal = null; t.hud = null; t.musicLow = false; t.marks = marks({arrow: -1, far: true});
        t.live = {...coverLayout(), base: g.base, auto: !!t.settings.judge}; placeLive(t); t.posbar = fieldMap(G.windowScene(G.COVER.line, g.base), {ball: G.COVER.line, who: 'us', note: 'map_ko'}); }), cam('follow'),
      ...talkOnce(t, 'ko', koTalk),
      goal(t.settings.judge ? 'goal_watch' : 'goal_l2_cover'), fn(t => hold(t, 'l2_ko_go')), ...(t.settings.judge ? [{button: ['watch']}] : []),
      {live: 'l2_cover'}, {branch: teamCoverDone},
    ],
    // Scene 3. Their ball, close to their own end zone, third down.
    l2_defense: t => { const g = t.g, kicked = g.from !== null, first = !g.told.def, later = t.g.from === null; g.told.def = true; return [
      ...partCard(t, 4),
      fn(t => { g.def = {us: t.score, them: t.scoreThem, from: g.from}; cut(t); t.kick = null; t.live = null; t.celebrate = null; t.goal = null; t.musicLow = false; teamTheirs(t); place(t, formation(t.series.spotZ, 1, 'them')); t.live = standSetup(t); placeLive(t);
        checkpoint(t, 'L2-3', {game: {...g.def}}); }), cam('follow'), status(kicked ? 'l2_later_two' : 'l2_later_many'),
      ...(first ? [{branch: t => [tell(later ? 'l2_def_1_later' : 'l2_def_1', 'bori', {s: tvNow(t)})]}, status(''), tell('l2_def_2', 'hodu'), tell('l2_def_3')] : []),
      {branch: t => standSnap(t, first ? ['l2_def_4', 'mond'] : ['l2_def_again', 'bori'])},
    ]; },
    l2_stand: () => [
      fn(t => { t.marks.gain = null; t.celebrate = null; teamTheirs(t); t.live = standSetup(t); }), {lineupLive: true, seconds: 1.1},
      {branch: t => standSnap(t, ['l2_def_again', 'bori'])},
    ],
    // Their fourth down: they punt it away, and Hodu brings it back.
    l2_punt: t => [
      fn(t => { t.g.how = 'punt'; t.marks.gain = null; t.marks.path = false; t.celebrate = null; t.goal = null; t.status = ''; t.posbar = teamMap(t); t.live = returnSetup(t); }), {lineupLive: true, seconds: 1.4},
      ...talkOnce(t, 'punt', puntTalk), {branch: t => returnSnap(t, 'l2_punt_4')},
    ],
    // We let them through and they scored, so this time they kick off to us.
    l2_receive: () => [
      fn(t => { const g = t.g; g.how = 'kickoff'; cut(t); g.base = G.OUR_HALF; t.hud = null; t.goal = null; t.status = ''; t.posbar = null; t.celebrate = null; t.kick = null; t.marks = marks({arrow: -1, far: true}); t.live = returnSetup(t); placeLive(t); }), cam('follow'),
      {branch: t => { const known = t.g.told.ko; t.g.told.ko = true; return returnSnap(t, known ? 'l2_def_skip_2' : 'l2_def_skip_2_new'); }},
    ],
    // Part 5. The last drive, a few plays on, 30 yards out: the score says what is worth trying, and the player calls every play.
    // "Again" comes back here with the score the drive began with.
    l2_last: () => [
      fn(t => { if (!t.g) teamOpen(t, OPENING_SCORE.l2_last); const g = t.g; g.part = 5; g.last = true; g.stage = 'call'; g.told.call = true; g.told.tv = true; g.told.pass = true; g.over = true; g.caught = true; g.done = false; g.next = 'l2_end'; g.base = G.THEIR_HALF; g.result = null;
        g.p5 = g.p5 ?? {us: t.score, them: t.scoreThem}; t.score = g.p5.us; t.scoreThem = g.p5.them;
        t.chapter = 6; t.scene = 'field'; t.live = null; t.kick = null; t.celebrate = null; t.status = ''; t.goal = null; t.hud = null; t.posbar = null; t.line = null; t.holdLine = false; t.pose = null; t.levelCard = false; t.musicLow = false; }),
      {transition: 6, part: 5}, fn(t => checkpoint(t, 'L2-L', {game: {...t.g.p5}})),
      fn(t => { cut(t); t.seriesStart = null; startDrive(t, G.LAST); t.marks.mid = true; t.posbar = teamMap(t); t.live = teamSetup(t, 'l2_run'); placeLive(t); }), cam('follow'), status('l2_later_us'),
      tell('l2_last_1'),
      {branch: t => [tell('l2_last_2', 'hodu', {a: t.score, b: t.scoreThem}), tell(t.score > t.scoreThem ? 'l2_last_lead' : t.score === t.scoreThem ? 'l2_last_tie' : 'l2_last_behind')]},
      status(''), {beat: 'l2_play'},
    ],
    // The game is over. A win goes on; a tie or a loss may play the last drive again. Level 2 is earned either way.
    l2_end: () => [
      fn(t => { const g = t.g, key = t.score > t.scoreThem ? 'l2_end_win' : t.score === t.scoreThem ? 'l2_end_tie' : 'l2_end_loss'; g.result = key;
        t.live = null; t.kick = null; t.goal = null; t.hud = null; t.posbar = null; t.musicLow = false; t.marks.gain = null; t.marks.missing = null;
        emit(t, 'sound', key === 'l2_end_win' ? 'home_cheer' : 'result'); if (key === 'l2_end_win') t.celebrate = {side: 'us', at: t.clock};
        emit(t, 'track', 'l2_end', {us: t.score, them: t.scoreThem, result: key.slice(7), last_drives: g.lost + 1}); }),
      status('l2_final'),
      {branch: t => [tell(t.g.result, 'bori', {a: t.score, b: t.scoreThem}), tell('l2_end_hodu', 'hodu')]},
      {branch: t => t.g.result === 'l2_end_win' || !t.g.last ? [{beat: 'l2_card'}] : [
        fn(t => hold(t, t.g.result, {a: t.score, b: t.scoreThem})), {button: ['l2_last_again', 'l2_to_locker']},
        {branch: t => { release(t); t.status = ''; const again = t.pressed === 'l2_last_again'; emit(t, 'track', again ? 'retry' : 'drive_skipped', {drill: 'last', failures: t.g.lost}); return [{beat: again ? 'l2_last' : 'l2_card'}]; }}]},
    ],
    l2_card: () => [
      fn(t => { const already = t.level >= 2; t.level = 2; t.celebrate = null; t.status = ''; t.hud = null; t.goal = null; t.posbar = null; t.live = null; t.kick = null; t.marks = marks(); t.line = null; t.holdLine = false;
        checkpoint(t, 'L2-E', {game: {us: t.score, them: t.scoreThem}}); if (!already) emit(t, 'save', 'level2');
        t.levelCard = 'two'; emit(t, 'sound', 'result'); emit(t, 'track', 'level_two', {us: t.score, them: t.scoreThem}); }),
      {button: ['continue']}, fn(t => { t.levelCard = false; }),
      {beat: 'l2_locker'},
    ],
    l2_locker: () => [
      fn(t => { t.chapter = 5; t.scene = 'locker'; t.marks = marks(); t.hud = null; t.goal = null; t.status = ''; t.posbar = null; t.live = null; t.kick = null; t.celebrate = null; t.musicLow = false; t.levelCard = false;
        t.level = Math.max(t.level, 2); t.ball = {holder: null, hidden: true}; t.pose = 'highfive'; emit(t, 'theme', 'menu'); emit(t, 'sound', 'ui'); }),
      cam('locker'), {wait: 1.1}, fn(t => { t.pose = 'photo'; emit(t, 'sound', 'result'); }),
      tell('l2_lock_1', 'hodu'), fn(t => hold(t, 'l2_lock_2')), {button: ['l3_start', 'l2_again', 'save_exit']},
      {branch: t => { release(t); return t.pressed === 'l3_start' ? [{beat: 'l3_tv'}] : t.pressed === 'l2_again' ? [{beat: 'l2_toss'}] : [fn(t => { t.exit = 'home'; })]; }},
    ],
  };
}
// Everything between two snaps: line up at the new spot, say what is new here once, then either
// name the next play (the lessons) or let the player call it.
function teamBefore(t) {
  const g = t.g, now = situation(t.series), fresh = g.stage === 'run', second = g.stage === 'run2', lesson = g.stage === 'pass' && now.down < 4, kind = lesson ? 'l2_pass' : 'l2_run';
  const talk = []; let cue = null;
  if (fresh) { talk.push(tell('l2_run_1', 'bori', {n: G.OFFENSE.from}), tell('l2_run_2', 'hodu'), tell('l2_run_3')); cue = ['l2_run_5', 'mond']; }
  else if (!g.told.tv) {
    g.told.tv = true;
    const s = tvNow(t), first = s === '1st & 10', d = ordKey(now.down);
    talk.push(tell('l2_down_1', 'hodu', {s}), now.goalToGo ? tell('l2_down_2_goal', 'bori', {d}) : tell('l2_down_2', 'bori', {d, n: now.toGo}));
    if (now.goalToGo) g.told.goal = true;
    talk.push(tell('l2_down_4_first'));
  }
  if (!fresh && now.goalToGo && !g.told.goal) { g.told.goal = true; talk.push(tell('l2_goal')); }
  if (second) cue = ['l2_run_again', 'bori'];
  if (lesson && !g.told.pass) { g.told.pass = true; talk.push(tell('l2_pass_1'), tell('l2_pass_4', 'hodu')); cue = ['l2_pass_5', 'bori']; }
  if (g.stage === 'call' && !g.told.call) { g.told.call = true; talk.push(tell('l2_call_1'), tell('l2_call_3')); }
  // The result of the last play stays up while they line up. With a talk after it, the player turns that page too.
  const last = t.holdLine ? t.line : null;
  if (lesson && !cue && !last) cue = ['l2_pass_again', 'bori'];
  return [
    fn(t => { t.celebrate = null; t.marks.gain = null; t.marks.oldYellow = null; t.marks.missing = null; t.goal = null; t.posbar = teamMap(t); t.live = teamSetup(t, kind); if (fresh) placeLive(t); }), cam('follow'), status(fresh ? 'l2_later_us' : ''),
    ...(fresh ? [] : [{lineupLive: true, seconds: .9}]),
    ...(last && talk.length ? [tell(last.key, last.who, last.vars)] : []), ...talk,
    {branch: t => fresh || second || lesson ? teamSnap(t, kind, cue) : teamAsk(t)},
  ];
}
function teamSnap(t, kind, cue = null) {
  const auto = !!t.live.auto;
  return [
    status(''), goal(auto ? 'goal_watch' : kind === 'l2_run' ? 'goal_l2_run' : 'goal_l2_pass'),
    ...(cue ? [fn(t => hold(t, cue[0], null, cue[1]))] : []),
    ...(auto && t.g.stage !== 'call' ? [{button: ['watch']}] : []),
    {live: kind}, {branch: t => teamAfter(t)},
  ];
}
// The play call. On fourth down the kick they learned in Rookie Training joins the two plays.
function teamAsk(t) {
  const now = situation(t.series), toEndZone = G.yardsToEndZone(yardOf(t.series.spotZ));
  const lastFourth = t.g.last && now.down === 4 && !now.goalToGo;
  return [fn(t => lastFourth ? hold(t, 'l2_last_fourth', {n: now.toGo, m: Math.round(toEndZone)}) : hold(t, now.down === 4 ? 'l2_fourth' : 'l2_call_ask', {s: tvNow(t)})), {button: G.callsFor({down: now.down, toEndZone})}, {branch: t => {
    const call = t.g.call = t.pressed; release(t);
    emit(t, 'track', 'l2_call', {choice: call, down: now.down, to_go: now.toGo, to_end_zone: toEndZone, judged: !!t.settings.judge});
    if (call === 'fg' || call === 'punt') return [fn(t => { t.live = null; const spot = t.series.spotZ; t.camera = {...t.camera, ...(call === 'fg' ? {mode: 'kick', z: spot} : {mode: 'sideline', z: spot - 4.4, size: 17})}; }), {lineupTo: kickFormation, seconds: .9}, {beat: 'l2_kick'}];
    return [...(call === 'l2_pass' ? [fn(t => { t.live = teamSetup(t, 'l2_pass'); }), {lineupLive: true, seconds: .8}] : []), {branch: t => teamSnap(t, call)}];
  }}];
}
function teamAfter(t) {
  const g = t.g, L = t.live, out = L.outcome, pass = L.kind === 'l2_pass', caught = pass && !L.incomplete && out !== 'covered';
  emit(t, 'track', 'drill_result', {drill: L.kind, outcome: L.incomplete ? 'incomplete' : out, gain: L.gain, dodges: L.dodges ?? 0, assisted: !!(g.assist.run || pass && g.assist.pass)});
  t.goal = null;
  if (out === 'covered') return teamCovered(t);
  g.plays++;
  // Part 2 is two runs. After the second one the drive goes on in part 3, with the pass.
  if (g.stage === 'run') g.stage = 'run2'; else if (g.stage === 'run2') { g.stage = 'pass'; g.toPart3 = out !== 'touchdown'; }
  if (L.incomplete && out !== 'turnover') return teamIncomplete(t);
  if (pass && !caught) teamMiss(t);
  const firstCatch = caught && !g.caught;
  if (caught) { g.caught = true; g.misses = 0; g.stage = 'call'; }
  const gained = fn(t => { t.marks.gain = {from: L.pre.spotZ, to: L.spot, yards: L.gain}; });
  if (out === 'touchdown') {
    return [fn(t => { t.score += 6; t.marks.yellow = null; t.hud = null; t.posbar = null; t.musicLow = false; emit(t, 'sound', 'touchdown'); t.celebrate = {side: 'us', at: t.clock, runIn: true, touchdown: true}; hold(t, 'l2_td'); }),
      status('touchdown_six'), {gather: true, seconds: .8}, {wait: 1.6}, tell('l2_td'), tell('l2_td_mond', 'mond'), fn(t => { g.next = g.last ? 'l2_end' : 'l2_kickoff'; }), {beat: 'l2_xp'}];
  }
  if (out === 'turnover') {
    return [...(L.incomplete ? [] : [gained]), fn(t => { emit(t, 'sound', 'possession_lost'); t.marks.missing = {from: L.spot, to: t.series.targetZ, yards: round1(Math.abs(t.series.targetZ - L.spot) / YARD)}; }), ...teamLost(t, 'l2_lost')];
  }
  const past = out === 'first_down', yards = Math.round(L.gain);
  return [gained, fn(t => {
    const moved = Math.abs(L.hero.x) - HASH > .8 && !t.learning.moved_in;
    if (past) { emit(t, 'sound', 'first_down'); t.celebrate = {side: 'us', at: t.clock}; t.marks.oldYellow = L.pre.targetZ; }
    resume(t); t.spotX = spotAcross(L.hero.x); t.posbar = teamMap(t);
    if (past) { t.seriesX = t.spotX; t.seriesStart = copyOf(t.series); t.renewedAt = t.clock; }
    t.musicLow = !past && t.series.chances === 1;
    const m = t.series.chances, usual = past ? (L.pre.down === 1 ? 'fd_first_try' : 'fd_line') : moved ? 'moved_in' : g.plays === 1 && !L.dodges ? 'tackled_first' : L.gain <= -1 ? 'pushed_back' : L.dodges ? 'dodged_one' : 'tries_left';
    if (usual === 'moved_in') t.learning.moved_in = true;
    // One line a play. Only the first catch gets two: what a pass did, then what it means for the tries.
    if (caught && yards > 0) hold(t, yards >= 5 ? 'l2_pass_ok' : 'l2_pass_short', {n: yards}); else hold(t, usual, {m});
    t.g.after = firstCatch && yards > 0 ? {key: usual, vars: {m}} : null;
  }), ...(past ? [status('first_down')] : []), {wait: past ? 1.6 : 1.2},
    {branch: t => { const a = t.g.after, line = t.line; t.g.after = null; return a ? [tell(line.key, line.who, line.vars), fn(t => hold(t, a.key, a.vars))] : []; }},
    {branch: t => { if (!t.g.toPart3) return [{beat: 'l2_play'}]; const l = t.line; return [tell(l.key, l.who, l.vars), {beat: 'l2_pass'}]; }}];
}
// Two passes that did not work: "open" and the catch get wider, without a word.
function teamMiss(t) {
  const g = t.g; g.misses++;
  if (g.misses >= 2 && !g.assist.pass) { g.assist.pass = true; emit(t, 'track', 'hint', {kind: 'wide_pass', mission: 'team', action: 'auto'}); }
}
// Nobody was open, so Bori kept the ball. That is not a play in the rules: no try is spent.
function teamCovered(t) {
  teamMiss(t);
  const L = t.live, behind = L.pass.reason === 'depth' && L.hero.z > t.series.spotZ - 1;
  return [fn(t => hold(t, behind ? 'l2_pass_behind' : 'l2_pass_covered')), {button: ['retry', 'skip']}, {branch: t => {
    const g = t.g; release(t);
    if (t.pressed === 'skip') { if (g.stage === 'pass') { g.stage = 'call'; emit(t, 'track', 'pass_skipped', {misses: g.misses}); } return [{beat: 'l2_play'}]; }
    return [fn(t => { t.live = teamSetup(t, 'l2_pass'); }), {lineupLive: true, seconds: .9}, {branch: t => teamSnap(t, 'l2_pass')}];
  }}];
}
// The field map waits until they line up again, so it does not cover the ball on the grass.
function teamIncomplete(t) {
  const g = t.g;
  if (!t.live.pass.over) {
    teamMiss(t);
    const asks = g.stage === 'call' || situation(t.series).down === 4;
    return [fn(t => { resume(t); t.posbar = null; t.musicLow = t.series.chances === 1; hold(t, 'l2_inc_again'); }), {wait: asks ? 1.9 : 1}, {beat: 'l2_play'}];
  }
  // Bori's overthrow: what an incomplete pass is, asked and answered while the ball lies on the grass.
  g.over = true;
  return [fn(t => { t.posbar = null; }), {wait: .7}, tell('l2_inc_1'), tell('l2_inc_2', 'hodu'), tell('l2_inc_3'),
    fn(t => { resume(t); t.posbar = teamMap(t); t.musicLow = t.series.chances === 1; hold(t, 'l2_inc_5', {s: tvNow(t)}); t.live = teamSetup(t, 'l2_pass'); }), {lineupLive: true, seconds: .9},
    {branch: t => [tell('l2_inc_5', 'bori', {s: tvNow(t)}), ...teamSnap(t, 'l2_pass', ['l2_pass_retry', 'bori'])]}];
}
// The ball is theirs: attack again from where these four tries began, or move on.
function teamLost(t, key, vars = null, {hud = true} = {}) {
  if (t.g.last && key === 'l2_lost') key = 'l2_last_lost'; // no "attack again?" in the last drive
  return [fn(t => { const g = t.g; g.lost++; t.musicLow = false; t.goal = null; if (hud) { t.posbar = teamMap(t, {yellow: null, who: 'them'}); turnover(t, false); } hold(t, key, vars);
      if (g.lost >= 2 && !g.assist.run) { g.assist.run = true; emit(t, 'track', 'hint', {kind: 'slow_defenders', mission: 'team', action: 'auto'}); } }),
    ...(key === 'l2_lost' || key === 'l2_last_lost' ? [status('drive_failed')] : []), {wait: 1},
    // The last drive has no second series: the game ends here, and the end offers the drive again.
    ...(t.g.last ? [tell(key, 'bori', vars), tell('l2_last_over'), {beat: 'l2_end'}] : []),
    {button: ['retry_series', 'skip']},
    {branch: t => {
      const g = t.g; release(t); t.live = null; t.kick = null; t.status = '';
      if (t.pressed === 'skip') { emit(t, 'track', 'drive_skipped', {failures: g.lost}); g.from = null; return [{beat: 'l2_defense'}]; }
      emit(t, 'track', 'retry', {drill: 'team', failures: g.lost});
      if (g.stage === 'pass' && g.told.pass) g.stage = 'call'; // both plays were tried: from here the player calls them
      teamDrive(t); return [{beat: 'l2_play'}];
    }}];
}
function teamKickDone(t) {
  const g = t.g, K = t.kick;
  emit(t, 'track', 'l2_kick', {choice: K.type, good: K.good, timing: Math.round(K.pressPos * 100) / 100, assisted: K.slow});
  if (K.type === 'punt') {
    const {sc} = kickPlan(t), {start} = G.puntResult(sc.line, K.yards), out = start !== K.landYard;
    return [fn(t => { emit(t, 'sound', 'home_cheer'); t.hud = {side: 'them', dir: 1, down: 1, toGo: 10, goalToGo: false, chances: 4, changed: true}; t.marks = marks({arrow: 1, mid: true}); t.ball = {holder: null, hidden: true};
        t.posbar = fieldMap(sc, {ball: start, from: sc.line, who: 'them', tone: 'safe'}); }),
      ...teamLost(t, out ? 'l2_punt_out' : 'f1_punt', {d: Math.round(K.landYard - sc.line), n: Math.round(start)}, {hud: false})];
  }
  if (K.good) {
    return [fn(t => { t.score += 3; t.hud = null; t.goal = null; t.posbar = null; t.musicLow = false; emit(t, 'sound', 'home_cheer'); t.celebrate = {side: 'us', at: t.clock}; hold(t, 'f2_fg_ok'); }),
      status('fg_good'), {wait: 1.6}, tell('f2_fg_ok'), {beat: g.last ? 'l2_end' : 'l2_kickoff'}];
  }
  g.kicks++;
  if (g.kicks >= 2 && !g.assist.kick) { g.assist.kick = true; emit(t, 'track', 'hint', {kind: 'wide_zone', mission: 'team', action: 'auto'}); }
  // A missed field goal hands the ball over like a failed fourth try, so the HUD and the map turn over too.
  return [fn(t => { emit(t, 'sound', 'down_end'); t.series = {...t.series, playEnded: true, outcome: 'turnover'}; }), ...teamLost(t, 'f_fg_miss')];
}

// ---------- Level 2, scene 2 · extra point and kickoff ----------
function teamXpDone(t) {
  const g = t.g, K = t.kick, next = {beat: g.next ?? 'l2_kickoff'};
  emit(t, 'track', 'l2_kick', {choice: 'xp', good: K.good, timing: Math.round(K.pressPos * 100) / 100, assisted: K.slow});
  if (K.good) {
    const key = g.told.seven ? 'l2_xp_ok_again' : 'l2_xp_ok', vars = {a: t.score + 1, b: t.scoreThem}; g.told.seven = true;
    return [fn(t => { t.score += 1; t.goal = null; emit(t, 'sound', 'home_cheer'); t.celebrate = {side: 'us', at: t.clock}; hold(t, key, vars, 'hodu'); }), status('xp_good'), {wait: 1.2}, tell(key, 'hodu', vars), next];
  }
  g.kicks++;
  if (g.kicks >= 2 && !g.assist.kick) { g.assist.kick = true; emit(t, 'track', 'hint', {kind: 'wide_zone', mission: 'team', action: 'auto'}); }
  return [fn(t => { emit(t, 'sound', 'down_end'); t.goal = null; hold(t, 'l2_xp_miss'); }), {wait: .8}, {button: ['l2_kick_again', 'skip']},
    {branch: t => { release(t); emit(t, 'track', t.pressed === 'skip' ? 'kick_skipped' : 'retry', {drill: 'xp', failures: g.kicks}); return [t.pressed === 'skip' ? next : {beat: 'l2_xp'}]; }}];
}
// In the three results below the field map waits a moment, so it does not cover the tackle.
function teamCoverDone(t) {
  const g = t.g, L = t.live, line = L.contactId === 'hodu' ? ['l2_ko_hodu', 'bori'] : ['l2_ko_4', 'mond'], vars = {n: F.REAL - L.real};
  g.from = L.real;
  emit(t, 'track', 'drill_result', {drill: 'l2_cover', outcome: L.contactId === 'hodu' ? 'tackle' : 'helped', spot: L.real, seconds: round1(L.time)});
  return [fn(t => { emit(t, 'sound', 'home_cheer'); t.goal = null; t.celebrate = {side: 'us', at: t.clock}; hold(t, line[0], vars, line[1]); }),
    {wait: .9}, fn(t => { t.posbar = fieldMap(G.windowScene(L.real - g.base, g.base), {ball: L.real, who: 'them'}); }), tell(line[0], line[1], vars), {beat: 'l2_defense'}];
}

// ---------- Level 2, scene 3 · their ball, their kick ----------
function teamTheirs(t) {
  const g = t.g, T = G.THEIRS; g.base = G.THEIR_HALF;
  t.series = stagedPossession({side: 'them', spotYard: (g.from ?? T.from) - T.gained - g.base, toGo: T.toGo, down: T.down}); syncHud(t); t.spotX = 0;
  t.marks = marks({blue: t.series.spotZ, yellow: t.series.targetZ, arrow: 1, path: true, mid: true}); t.posbar = teamMap(t);
}
function standSetup(t) {
  return {...liveSetup('control', t.series, t.g.assist.stand, {lean: t.g.stands % 2 ? -1 : 1, line: true}), limit: t.series.targetZ + G.THEIRS.past, auto: !!t.settings.judge};
}
function standSnap(t, cue) {
  const auto = !!t.settings.judge;
  return [goal(auto ? 'goal_watch' : 'goal_stop'), fn(t => hold(t, cue[0], null, cue[1])), ...(auto ? [{button: ['watch']}] : []), {live: 'control'}, {branch: teamStandDone}];
}
function teamStandDone(t) {
  const g = t.g, L = t.live, stopped = L.outcome === 'continue';
  emit(t, 'track', 'drill_result', {drill: 'l2_stand', outcome: L.outcome, stopped, play: ++g.stands, assisted: !!g.assist.stand});
  t.goal = null; t.posbar = null;
  if (stopped) {
    return [fn(t => { emit(t, 'sound', 'home_cheer'); t.celebrate = {side: 'us', at: t.clock}; t.marks.path = false; t.marks.gain = {from: L.pre.spotZ, to: L.spot, yards: L.gain, them: true}; resume(t); hold(t, 'l2_def_stop', {s: tvNow(t)}); }), {wait: 1.2}, fn(t => { t.posbar = teamMap(t); }),
      {branch: t => [tell('l2_def_stop', 'bori', {s: tvNow(t)}), {beat: 'l2_punt'}]}];
  }
  g.failures = (g.failures ?? 0) + 1;
  if (g.failures >= 2 && !g.assist.stand) { g.assist.stand = true; emit(t, 'track', 'hint', {kind: 'slow_runner', mission: 'team', action: 'auto'}); }
  return [fn(t => { t.celebrate = {side: 'them', at: t.clock}; emit(t, 'sound', 'away_first_down'); hold(t, 'l2_def_lost'); }), status('they_reached'), {wait: 1.2}, {button: ['l2_stop_again', 'skip']},
    {branch: t => {
      release(t); t.status = ''; t.celebrate = null;
      emit(t, 'track', t.pressed === 'skip' ? 'stand_skipped' : 'retry', {drill: 'l2_stand', failures: g.failures});
      return t.pressed !== 'skip' ? [{beat: 'l2_stand'}]
        : [fn(t => { t.live = null; t.scoreThem += 3; t.hud = null; t.posbar = null; t.marks = marks({arrow: 1, mid: true}); emit(t, 'sound', 'away_touchdown'); }), tell('l2_def_skip_1'), {beat: 'l2_receive'}];
    }}];
}
function returnSetup(t) { const g = t.g; return {...returnLayout(g.how, t.series.spotZ, g.assist.run), base: g.base, auto: !!t.settings.judge}; }
function returnSnap(t, key) {
  const auto = !!t.settings.judge;
  return [goal(auto ? 'goal_watch' : 'goal_l2_return'), fn(t => hold(t, key)), ...(auto ? [{button: ['watch']}] : []), {live: 'l2_return'}, {branch: teamReturnDone}];
}
// Where Hodu goes down is where our last drive starts.
function teamReturnDone(t) {
  const g = t.g, L = t.live, out = L.outcome, left = F.REAL - L.real;
  emit(t, 'track', 'drill_result', {drill: 'l2_return', kick: g.how, outcome: out, gain: L.gain, spot: L.real, dodges: L.dodges ?? 0, caught: !L.kick.landedAt, assisted: !!g.assist.run});
  t.goal = null; t.line = null;
  if (out === 'touchdown') {
    return [fn(t => { t.score += 6; t.hud = null; t.posbar = null; t.marks = marks({arrow: -1, mid: true}); g.done = true; g.next = 'l2_end'; emit(t, 'sound', 'touchdown'); t.celebrate = {side: 'us', at: t.clock, runIn: true, touchdown: true}; hold(t, 'l2_ret_td'); }),
      status('touchdown_six'), {gather: true, seconds: .8}, {wait: 1.6}, tell('l2_ret_td'), {beat: 'l2_xp'}];
  }
  return [fn(t => {
    t.series = stagedPossession({side: 'us', spotYard: L.real - g.base, toGo: Math.min(10, left), down: 1}); t.hud = {...snapshot(t.series), changed: true};
    if (L.kick.at !== undefined) t.marks.gain = {from: L.kick.at, to: L.spot, yards: L.gain};
    emit(t, 'sound', 'home_cheer'); hold(t, 'l2_ret', {n: left}); }),
    {wait: 1.2}, fn(t => { t.posbar = teamMap(t, {yellow: null}); }), tell('l2_ret', 'bori', {n: left}), fn(t => { g.p5 = null; }), {beat: g.part === 1 ? 'l2_offense' : 'l2_last'}];
}

// ---------- Level 3 · Eleven on offense ----------
// `t.e` is what Level 3 remembers while it runs: the part, failures per drill, and what has been explained.
// Cards live in `t.cards`; they come from the save and are never taken back.
const elevenState = () => ({part: 0, shown: {}, fails: {give: 0, throw: 0}, tries: {give: 0, throw: 0}, told: {}, learned: []});
function elevenInit(t, part) {
  t.e ??= elevenState(); t.e.part = part; if (part > 1 && !t.e.learned.includes('rb')) t.e.learned.push('rb');
  Object.assign(t, {chapter: 7, scene: 'field', goal: null, musicLow: false, levelCard: false, status: '', f: null, kick: null, celebrate: null, pose: null, posbar: null, card: null, team: null, tvAt: null, line: null, holdLine: false, seriesStart: null, g: teamState()});
  startDrive(t, G.OFFENSE); t.marks.mid = true; cut(t);
}
const litGroups = t => E.GROUPS.filter(g => t.e.learned.includes(g) || t.cards[g]);
// The team diagram: large while a place is named, small in the corner until the snap.
const showTeam = (mode, lineup, focus = null, face = null) => fn(t => { if (focus && !t.e.learned.includes(focus)) t.e.learned.push(focus); t.team = {mode, lineup, focus, face}; });
function earnCard(id, result = () => ({})) {
  return [fn(t => {
    const old = t.cards[id], card = t.cards[id] = E.mergeCard(id, old, {earned: true, ...result(t)});
    t.card = {id, flipped: false, where: 'earn'}; t.team = null; t.status = ''; t.goal = null; t.celebrate = null; emit(t, 'sound', 'result'); emit(t, 'card', id, {card: {...card}});
    if (!old?.earned || card.gold && !old.gold) emit(t, 'track', 'card_earned', {card: id, gold: card.gold});
  }), {card: id, button: ['card_next', 'card_flip']}, fn(t => { t.card = null; })];
}
const elevenPart = (t, id, part) => { checkpoint(t, id); emit(t, 'track', 'l3_part', {part}); };
// Skipping is on every page of the TV scene, so nobody has to sit through it.
const tvStep = step => [{...step, button: ['tv_skip']}, {branch: t => { if (t.pressed !== 'tv_skip') return []; t.queue = []; emit(t, 'track', 'l3_skip', {part: 0, drill: null}); return tvEnd(); }}];
const tvEnd = () => [fn(t => { t.tvAt = null; t.line = null; t.holdLine = false; }), {transition: 7}, {beat: 'l3_rb'}];
function elevenBeats() {
  return {
    // Part 0. Twenty-two players on the locker TV, and nobody can tell where the ball is.
    l3_tv: () => [
      fn(t => { t.e = elevenState(); Object.assign(t, {chapter: 7, scene: 'locker', marks: marks(), hud: null, goal: null, status: '', posbar: null, live: null, kick: null, celebrate: null, musicLow: true, levelCard: false, line: null, holdLine: false, card: null, team: null, pose: null, ball: {holder: null, hidden: true}, tvAt: t.clock});
        emit(t, 'theme', 'menu'); emit(t, 'track', 'l3_start'); elevenPart(t, 'L3-T', 0); }),
      cam('locker'), ...tvStep({wait: t => t.settings.reduced ? 1.2 : 4}),
      ...tvStep(tell('l3_tv_1', 'hodu')), ...tvStep(tell('l3_tv_2')), ...tvStep(tell('l3_tv_3', 'mond')), ...tvEnd(),
    ],
    // Part 1. Hodu's own place: running back. One Level 2 run inside a full formation.
    l3_rb: () => [
      fn(t => { elevenInit(t, 1); elevenPart(t, 'L3-1', 1); t.live = runSetup(t); placeLive(t); Object.assign(t.actors.hodu, {x: 4.4, z: t.series.spotZ + 4.5}); }), cam('follow'),
      showTeam('big', 'run'), tell('l3_rb_1'), tell('l3_rb_2', 'hodu'), showTeam('big', 'run', 'rb', 'rb'), tell('l3_rb_3'),
      showTeam('small', 'run', 'rb', 'rb'), {lineupLive: true, seconds: .8},
      {branch: t => [goal(t.live.auto ? 'goal_watch' : 'goal_l2_run'), ...(t.live.auto ? [{button: ['watch']}] : []), {live: 'l2_run'}, {branch: elevenRan}]},
    ],
    // Part 2. Hodu stands in Bori's place: hand it over once, throw it once.
    l3_qb: () => [
      fn(t => { elevenInit(t, 2); elevenPart(t, 'L3-2', 2); t.live = giveSetup(t); placeLive(t);
        // They start in their own places, then trade them.
        const own = E.lineup11('run', {spot: t.series.spotZ}); Object.assign(t.actors.hodu, own.hodu); Object.assign(t.actors.bori, own.bori); }), cam('follow'),
      showTeam('big', 'run', 'qb'), tell('l3_qb_1'), showTeam('big', 'qb', 'qb', 'qb'), tell('l3_qb_2'),
      showTeam('small', 'qb', 'qb', 'qb'), {lineupLive: true, seconds: 1}, {branch: giveSnap},
    ],
    // Until the next part is built, Level 3 rests in the locker. The save already points at part 3.
    l3_soon: () => [
      fn(t => { t.e ??= elevenState(); t.e.part = 3; Object.assign(t, {chapter: 7, scene: 'locker', marks: marks(), hud: null, goal: null, status: '', posbar: null, live: null, celebrate: null, musicLow: false, card: null, team: null, tvAt: null, pose: 'stand', ball: {holder: null, hidden: true}});
        emit(t, 'theme', 'menu'); checkpoint(t, 'L3-3'); }), cam('locker'),
      tell('l3_soon_1'), fn(t => hold(t, 'l3_soon_2', null, 'mond')), {button: ['save_exit', 'l3_again']},
      {branch: t => { release(t); return t.pressed === 'l3_again' ? [fn(t => emit(t, 'track', 'retry', {drill: 'level_three'})), {beat: 'l3_tv'}] : [fn(t => { t.exit = 'home'; })]; }},
    ],
  };
}
function runSetup(t) { return Object.assign(elevenRun(t.series, false), {auto: !!t.settings.judge}); }
// One play, however it ends: a tackle, past yellow or a touchdown.
function elevenRan(t) {
  const L = t.live, yards = Math.max(0, Math.round(L.gain)), td = L.outcome === 'touchdown', past = L.outcome === 'first_down';
  emit(t, 'track', 'drill_result', {drill: 'l2_run', outcome: L.outcome, gain: L.gain, dodges: L.dodges ?? 0, assisted: false, level: 3});
  return [fn(t => {
    t.goal = null; t.marks.gain = {from: L.pre.spotZ, to: L.spot, yards: L.gain}; if (td || past) t.celebrate = {side: 'us', at: t.clock, touchdown: td};
    emit(t, 'sound', td ? 'touchdown' : past ? 'first_down' : 'home_cheer'); if (td) { t.hud = null; t.marks.yellow = null; } else resume(t);
  }), ...(td ? [status('l3_td')] : past ? [status('first_down')] : []), {wait: 1.1}, tell(yards ? 'l3_rb_gain' : 'l3_rb_none', 'bori', {n: yards}),
  ...earnCard('rb', () => ({best: yards})), tell('l3_rb_ask', 'hodu'), {beat: 'l3_qb'}];
}
const drillEase = (t, drill) => E.eased(t.e.fails[drill], t.settings.reduced);
function giveSetup(t) { return Object.assign(quarterback('l3_give', t.series, {easy: drillEase(t, 'give'), attempt: t.e.tries.give}), {auto: !!t.settings.judge}); }
function throwSetup(t) { return Object.assign(quarterback('l3_throw', t.series, {easy: drillEase(t, 'throw'), attempt: t.e.tries.throw}), {auto: !!t.settings.judge}); }
const giveSnap = t => [goal(t.live.auto ? 'goal_watch' : 'goal_l3_give'), ...(t.live.auto ? [{button: ['watch']}] : []), {live: 'l3_give'}, {branch: gaveBall}];
const throwSnap = t => [goal(t.live.auto ? 'goal_watch' : 'goal_l3_throw'), {live: 'l3_throw'}, {branch: threwBall}];
function drillDone(t, drill) {
  const L = t.live, ok = L.outcome === 'ok'; t.goal = null; t.status = ''; t.e.tries[drill]++; if (!ok) t.e.fails[drill]++;
  emit(t, 'track', 'drill_result', {drill, result: L.outcome, attempt: L.attempt + 1, assisted: L.easy});
  return ok;
}
// Every failure offers the same two ways on. A new try starts from the same line, and moving on still earns the card.
function drillAgain(drill, again, next) {
  return [{button: ['l3_retry', 'l3_skip']}, {branch: t => {
    release(t); const skip = t.pressed === 'l3_skip';
    emit(t, 'track', skip ? 'l3_skip' : 'retry', {part: 2, drill, failures: t.e.fails[drill]});
    return skip ? next(t) : again(t);
  }}];
}
const freshSeries = t => { t.seriesStart = null; startDrive(t, G.OFFENSE); t.marks.mid = true; t.celebrate = null; };
function gaveBall(t) {
  const L = t.live;
  if (drillDone(t, 'give')) return [fn(t => { t.marks.gain = {from: L.pre.spotZ, to: L.spot, yards: L.gain}; resume(t); }), {wait: .9}, tell('l3_qb_give_ok'), ...throwIntro()];
  return [fn(t => hold(t, 'l3_qb_give_miss')), ...drillAgain('give', () => [fn(t => { t.live = giveSetup(t); }), {lineupLive: true, seconds: .9}, {branch: giveSnap}], throwIntro)];
}
// The throw always starts from 1st & 10, whatever the handoff did.
const throwIntro = () => [fn(t => { freshSeries(t); t.live = throwSetup(t); }), {lineupLive: true, seconds: 1.2}, tell('l3_qb_throw_1'), {branch: throwSnap}];
const throwAgain = () => [fn(t => { freshSeries(t); t.live = throwSetup(t); }), {lineupLive: true, seconds: 1}, {branch: throwSnap}];
const throwEnd = won => [tell('l3_qb_ask', 'hodu'), tell('l3_qb_answer'), ...earnCard('qb', () => won ? {gold: true, best: won.seconds} : {}), {beat: 'l3_soon'}];
function threwBall(t) {
  const L = t.live;
  if (drillDone(t, 'throw')) return [fn(t => { t.marks.gain = {from: L.pre.spotZ, to: L.spot, yards: L.gain}; t.marks.oldYellow = L.pre.targetZ; t.celebrate = {side: 'us', at: t.clock}; resume(t); emit(t, 'sound', 'home_cheer'); }), {wait: 1}, tell('l3_qb_throw_ok'), ...throwEnd({seconds: L.resultAt})];
  const again = drillAgain('throw', throwAgain, () => throwEnd(null));
  if (L.outcome === 'covered') return [{wait: .6}, fn(t => { resume(t); hold(t, 'l3_qb_covered'); }), ...again];
  const first = !t.e.told.sack; t.e.told.sack = true; // what a sack is comes up once
  return [fn(t => { t.marks.gain = {from: L.pre.spotZ, to: L.spot, yards: L.gain}; resume(t); }), {wait: .9},
    ...(first ? [tell('l3_sack_1'), fn(t => hold(t, 'l3_sack_2'))] : [fn(t => hold(t, 'l3_sack_again'))]), ...again];
}

// ---------- State helpers ----------
function marks(extra = {}) {
  return {posts: false, blue: null, yellow: null, oldYellow: null, arrow: null, gain: null, missing: null, highlight: null, lastYard: null, bracket: false, togo: false, path: false, far: false, mid: false, ...extra};
}
function place(t, positions) { for (const id of ACTORS) t.actors[id] = positions[id] ? {...positions[id]} : {...t.actors[id], hidden: true}; }
function placeLive(t) {
  const L = t.live;
  for (const id of ACTORS) { const a = L.extras[id] ?? L.others?.[id]; t.actors[id] = {...(a ?? t.actors[id]), hidden: LINEMEN.includes(id) && !a}; }
  t.actors.hodu = {...L.hero, pose: 'stance', fall: 0};
  if (L.runner) t.actors.r54 = {...L.runner, pose: 'stance', fall: 0, hidden: !!L.hide?.includes('r54')};
  for (const d of L.defenders) t.actors[d.id] = {...d, pose: 'stance', fall: 0};
  L.ballHolder = L.ready ? (L.snapFrom ? 'r54' : L.ready.holder) : L.kind === 'control' ? 'r54' : 'mond';
  t.ball = readyBall(t);
  L.time = 0; L.started = false; L.needsRelease = true; L.frames = [liveFrame(L)];
}
// Before our snap Mond, the center, has the ball on the line. A kickoff waits on the ground.
function readyBall(t) { return t.live.ready ? {...t.live.ready} : {holder: t.live.kind === 'control' ? 'r54' : 'mond'}; }
function syncHud(t) { t.hud = snapshot(t.series); }
function resume(t, hud = true) { if (!resumePossession(t.series)) return; if (hud) syncHud(t); t.marks.blue = t.series.spotZ; t.marks.yellow = Math.abs(t.series.targetZ - t.series.goalZ) < 1e-6 ? null : t.series.targetZ; }
function turnover(t, apply = true) {
  const next = possessionAfterTurnover(t.series);
  if (!next) return;
  if (apply) { t.series = next; syncHud(t); t.marks.blue = next.spotZ; t.marks.yellow = next.targetZ; t.marks.arrow = next.direction; }
  else { t.hud = {...situation(next), chances: next.chances, changed: true}; t.marks.arrow = next.direction; }
}
function checkpoint(t, id, props) {
  if (CHECKPOINTS.indexOf(id) > CHECKPOINTS.indexOf(t.checkpoint)) t.checkpoint = id;
  emit(t, 'checkpoint', id, props);
}
function emit(t, type, name, props = {}) { t.events.push({type, name, ...props}); }

// ---------- Machine ----------
export function createTraining({start = 'offense', judge = false, reduced = false, level = 0, jerseyConfirmed = false, jersey = '13', checkpoint = null, fourth = false, scene = 1, skippedDrive = false, game = null, coin = null, cards = null} = {}) {
  const t = {
    beat: null, queue: [], step: null, time: 0, clock: 0, chapter: 1, scene: 'field', checkpoint,
    series: null, hud: null, marks: marks(), actors: {}, ball: {holder: null}, caption: null, linkAt: null, renewedAt: null,
    line: null, status: '', statusVars: null, goal: null, camera: {mode: 'sideline', z: 0, size: 14}, celebrate: null, pose: null,
    play: null, replay: null, live: null, question: null, judge: null, pressed: null, buttons: [], transition: null,
    answers: {}, predictions: 0, settings: {judge, reduced, coin}, assist: {m1: false, m2: false}, failures: {m1: 0, m2: 0}, paths: {}, cleared: {},
    drills: {}, stops: 0, score: 0, level, jersey, jerseyConfirmed, jerseyView: 'front', exit: null, musicLow: false, mission: 0, missionPlays: 0, spotX: 0, seriesX: 0,
    learning: {}, events: [], said: [], review: null, holdLine: false, levelCard: false, standPlays: 0, skippedDrive,
    f: null, g: null, kick: null, posbar: null, scoreThem: 0, fourthDone: fourth, cuts: 0, coin: null, cardPart: null,
    e: null, cards: E.readCards(cards), card: null, team: null, tvAt: null,
  };
  for (const id of ACTORS) t.actors[id] = {x: 0, z: 0, facing: Math.PI, pose: 'stance', fall: 0, hidden: true};
  if (start === 'f_intro' || start === 'f_scene') fInit(t, start === 'f_scene' ? scene : 1);
  if (OPENING_SCORE[start]) teamOpen(t, game ?? OPENING_SCORE[start]);
  // The Level 2 locker comes back with the final score for its photo.
  if ((start === 'l2_locker' || start.startsWith('l3_')) && game) { t.score = game.us; t.scoreThem = game.them; }
  enter(t, start);
  return t;
}
// What the scoreboard shows when a scene opens without a saved score: scene 1 went well.
const OPENING_SCORE = {l2_last: {us: 7}, l2_pass: {at: 70}, l2_xp: {us: 6}, l2_kickoff: {us: 7}, l2_defense: {us: 7, from: G.THEIRS.from}};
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
    if (s.branch) { const next = s.branch(t); t.queue.unshift(...next); continue; } // the branch first: it may clear the queue
    if (s.goto || s.beat) { enter(t, s.goto ?? s.beat); return; }
    begin(t, s); return;
  }
}
function begin(t, s) {
  t.step = s; t.time = 0; t.pressed = null;
  if (s.say) { t.holdLine = false; t.line = {key: s.say, who: s.who, vars: s.vars?.(t) ?? null, hold: s.hold ? Infinity : holdFor(s.say)}; remember(t); }
  if (s.button) t.buttons = typeof s.button === 'function' ? s.button(t) : s.button;
  if (s.transition) { t.transition = s.transition; t.chapter = s.transition; t.cardPart = s.part ?? null; }
  if (s.play) {
    const spec = typeof s.play === 'function' ? s.play(t) : s.play;
    t.play = {spec, time: 0, id: s.id, pre: snapshot(t.series), resolved: false, cues: {}};
  }
  if (s.ask) { t.question = {...s.ask, choice: null, replays: 0}; }
  if (s.judge) { t.judge = {answerTeam: s.judge.team, answerReason: s.judge.reason, team: null, reason: null, checked: null, tries: 0}; }
  if (s.live) { const L = t.live; L.needsRelease = true; L.started = false; }
  if (s.kick) {
    const plan = kickPlan(t), slow = plan.slow || t.settings.reduced;
    t.kick = {type: plan.type, time: 0, phase: 'aim', pos: 0, needsRelease: true, slow, period: F.kickPeriod(slow), zone: plan.zone ?? F.kickZone(slow), autoAt: t.settings.judge ? 1.1 : null};
    t.buttons = ['kick'];
  }
  if (s.lineup) { t.lineup = {from: Object.fromEntries(ACTORS.map(id => [id, {...t.actors[id]}])), to: formation(s.lineup.spot, s.lineup.side === 'us' ? -1 : 1, s.lineup.side)}; t.ball = {holder: ROLES[s.lineup.side].C}; }
  if (s.lineupTo) { t.lineup = {from: Object.fromEntries(ACTORS.map(id => [id, {...t.actors[id]}])), to: s.lineupTo(t)}; }
  if (s.lineupLive) { t.lineup = {from: Object.fromEntries(ACTORS.map(id => [id, {...t.actors[id]}])), to: liveTargets(t.live)}; t.ball = readyBall(t); }
  if (s.gather) {
    // Bori and Mond run to Hodu, and all three turn to the camera.
    // Near a sideline both stand on the inside, so a narrow screen still shows all three.
    const h = t.actors.hodu, wide = Math.abs(h.x) > 1.6, side = h.x > 0 ? -1 : 1, near = (dx, dz) => ({x: Math.max(-6, Math.min(6, h.x + dx)), z: h.z + dz, facing: 0, pose: 'stance', fall: 0});
    t.lineup = {from: Object.fromEntries(ACTORS.map(id => [id, {...t.actors[id]}])), to: wide ? {hodu: near(0, 0), bori: near(side * 1.8, .2), mond: near(side * 3.5, .7)} : {hodu: near(0, 0), bori: near(1.8, .2), mond: near(-1.8, .7)}};
  }
  if (s.jersey) { t.jerseyOpen = true; }
}
function liveTargets(L) {
  const out = {...L.extras, ...L.others, hodu: {...L.hero, pose: 'stance'}};
  if (L.runner) out.r54 = {...L.runner, pose: 'stance'};
  for (const d of L.defenders) out[d.id] = {...d, pose: 'stance'};
  return out;
}
// Lines advance on their own; Enter or a click moves on early.
export function lineHold(chars) { return Math.max(2.1, Math.min(4.6, 1.2 + chars * .05)); }
function holdFor(key) { const [en, ko] = COPY[key] ?? ['', '']; return lineHold(Math.max(en.length, ko.length * 1.6)); }
function finish(t) { const s = t.step; t.step = null; t.review = null; if (!t.holdLine) t.line = null; t.buttons = []; t.transition = null; if (s?.lineup || s?.lineupLive || s?.lineupTo || s?.gather) t.lineup = null; run(t); }

// Enter / click on the dialogue. Only lines and chapter cards can be skipped;
// questions and buttons wait for their own input.
export function advanceTraining(t) {
  const s = t.step;
  if (!s) return false;
  if (t.review !== null && canReview(t)) return reviewTraining(t, 1);
  if (s.say && t.time >= .25) { finish(t); return true; }
  if (s.transition && t.time >= .4) { finish(t); return true; }
  return false;
}
export function pressTraining(t, id) {
  const s = t.step; t.review = null;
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
  if (id === 'kick' && s?.kick && t.kick?.phase === 'aim' && !t.replay) { launchKick(t, t.kick.pos); return true; }
  if (!s?.button || !t.buttons.includes(id) || t.replay) return false;
  // Turning a card over is not an answer: the card stays until the player goes on.
  if (id === 'card_flip') { t.card.flipped = !t.card.flipped; emit(t, 'track', 'card_flip', {card: t.card.id, where: t.card.where}); return true; }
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
  if (s.wait !== undefined && t.time >= (typeof s.wait === 'function' ? s.wait(t) : s.wait)) { finish(t); return; }
  if (s.transition && t.time >= 2.6) { finish(t); return; }
  if (s.lineup || s.lineupLive || s.lineupTo || s.gather) {
    if (walkTo(t, s.seconds, dt)) { if (s.lineupLive) placeLive(t); finish(t); }
    return;
  }
  if (s.card) return;
  if (s.kick) { stepKick(t, input, dt); return; }
  if (s.play) { stepPlay(t, dt); return; }
  if (s.live) { stepLive(t, input, dt); return; }
}
// Everyone walks to their place at once and around each other. True when all have arrived.
function walkTo(t, seconds, dt) {
  const {from, to} = t.lineup, k = ease(t.time / seconds), shown = ACTORS.filter(id => to[id] || !t.actors[id].hidden);
  const at = t.lineup.at ??= Object.fromEntries(shown.map(id => [id, {id, x: from[id].x, z: from[id].z}])), bodies = Object.values(at);
  for (let left = dt; left > 1e-9; left -= 1 / 60) {
    const step = Math.min(left, 1 / 60) * 11;
    for (const a of bodies) {
      const b = to[a.id]; if (!b) continue;
      const dx = mix(from[a.id].x, b.x, k) - a.x, dz = mix(from[a.id].z, b.z, k) - a.z, n = Math.hypot(dx, dz), m = n > step ? step / n : 1;
      a.x += dx * m; a.z += dz * m;
    }
    // Late in the walk, whoever has arrived stands firm and the rest go around: two players who must swap sides do not block each other.
    const home = a => k >= 1 && to[a.id] && Math.hypot(to[a.id].x - a.x, to[a.id].z - a.z) < .05;
    separate(bodies, {turn: k >= 1 ? 1.1 : .6, rounds: 3, pin: home});
    if (k >= 1) separate(bodies, {rounds: 2, pin: home});
  }
  let away = 0;
  for (const a of bodies) {
    const b = to[a.id]; if (!b) { t.actors[a.id] = {...t.actors[a.id], x: a.x, z: a.z}; continue; }
    const n = Math.hypot(b.x - a.x, b.z - a.z), moving = n > .08; away = Math.max(away, n);
    t.actors[a.id] = {...b, x: a.x, z: a.z, hidden: false, pose: moving ? 'walk' : b.pose ?? 'stance', fall: 0, facing: moving ? Math.atan2(b.x - a.x, b.z - a.z) : b.facing};
  }
  if (k < 1 || away > .08 && t.time < seconds + 3) return false; // ten players take longer to sort themselves out than six
  for (const a of bodies) if (to[a.id]) t.actors[a.id] = {...to[a.id], pose: to[a.id].pose ?? 'stance', fall: 0, hidden: false};
  return true;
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
  }
  if (f.done) { t.lastPlay = P.spec; t.lastPlayId = P.id; t.play = null; finish(t); }
}
function cue(t, P, key, when, sound) { if (when && !P.cues[key]) { P.cues[key] = true; emit(t, 'sound', sound); } }
function applyFrame(t, f) {
  for (const id of Object.keys(f.actors)) t.actors[id] = {...f.actors[id], hidden: false};
  t.ball = f.ball;
}
function stepLive(t, input, dt) {
  const L = t.live;
  if (L.still) return stepQuarterback(t, input, dt);
  // Shown, not steered ("Judge from the sideline"): the play runs by itself.
  if (L.auto) { L.needsRelease = false; input = G.autoRun(L); if (!L.started && t.time < .5) { syncLive(t); return; } if (!L.started) input = {x: 0, z: -1}; }
  const moving = Math.hypot(input.x || 0, input.z || 0) > .05;
  if (L.needsRelease) { if (!moving) L.needsRelease = false; syncLive(t); return; }
  if (!L.started) {
    if (!moving) { syncLive(t); return; }
    L.started = true; release(t); emit(t, 'sound', 'snap'); emit(t, 'track', 'drill_start', {drill: L.kind === 'control' ? (t.g ? 'l2_stand' : 'stand') : L.kind === 'm1' ? 'drive' : L.kind});
    if (!t.firstControl) { t.firstControl = true; }
  }
  let remaining = dt; const stage = L.pass?.stage, kick = L.kick?.stage, cover = L.stage;
  while (remaining > 1e-9 && !L.outcome) {
    const step = Math.min(remaining, 1 / 120);
    tickLive(L, t.series, input, step);
    remaining -= step;
  }
  L.frames.push(liveFrame(L));
  if (L.frames.length > 2400) L.frames.shift();
  syncLive(t);
  if (L.pass && L.pass.stage !== stage) { const cue = {flight: 'pass_throw', caught: 'pass_catch', dropped: 'pass_drop'}[L.pass.stage]; if (cue) emit(t, 'sound', cue); if (L.pass.stage === 'caught' && !L.outcome) t.line = {key: 'l2_catch', who: 'bori', vars: null, hold: Infinity}; }
  // The kick has left the picture: the last down is over, and from here the field shows where the ball comes down.
  if (L.kick && L.kick.stage !== kick) {
    if (L.kick.stage === 'air' || kick === 'snap') { t.hud = null; t.marks.blue = t.marks.yellow = null; t.posbar = null; if (L.how === 'punt') emit(t, 'sound', 'snap'); }
    if (L.kick.stage === 'loose') { emit(t, 'sound', 'pass_drop'); t.line = {key: 'l2_pick', who: 'bori', vars: null, hold: Infinity}; }
    if (L.kick.stage === 'run') { emit(t, 'sound', 'pass_catch'); t.line = {key: 'l2_catch', who: 'bori', vars: null, hold: Infinity}; }
  }
  if (cover === 'kick' && L.stage !== 'kick') { t.g.base = L.base; t.posbar = null; t.marks = marks({arrow: -1, mid: true}); cut(t); }
  if (cover === 'air' && L.stage === 'run') emit(t, 'sound', 'pass_catch');
  if (L.outcome) {
    settle(t);
    if (L.incomplete) { emit(t, 'sound', 'down_end'); L.deadAt = t.clock; }
    if (L.contactId) { emit(t, 'sound', 'tackle'); emit(t, 'sound', 'down_end'); }
    if (L.contactId) { const carrier = L.runner ? 'r54' : 'hodu', tackler = L.kind === 'control' ? 'hodu' : L.contactId; t.actors[carrier].pose = 'tackled'; t.actors[tackler].pose = 'tackling'; t.actors[tackler].facing = Math.atan2(t.actors[carrier].x - t.actors[tackler].x, t.actors[carrier].z - t.actors[tackler].z); t.tackleAt = t.clock; }
    t.lastLive = {kind: L.kind, frames: L.frames.slice()};
    finish(t);
  }
}
function syncLive(t) {
  const L = t.live, speed = a => Math.hypot(a.vx ?? 0, a.vz ?? 0);
  t.actors.hodu = {...t.actors.hodu, ...L.hero, hidden: false, pose: speed(L.hero) > .1 ? 'run' : 'stance'};
  if (L.runner) t.actors.r54 = {...t.actors.r54, ...L.runner, hidden: !!L.hide?.includes('r54'), pose: L.runner.pose ?? (speed(L.runner) > .1 ? 'run' : 'stance')};
  for (const d of L.defenders) t.actors[d.id] = {...t.actors[d.id], ...d, hidden: false, pose: d.phase === 'kick' ? 'kick' : d.phase === 'windup' ? 'windup' : d.phase === 'lunge' || d.phase === 'recover' ? 'lunge' : d.phase === 'block' ? 'block' : speed(d) > .1 ? 'run' : 'stance'};
  for (const a of others(L)) t.actors[a.id] = {...t.actors[a.id], x: a.x, z: a.z, facing: a.facing, ...(L.started && {pose: a.pose})};
  for (const id of Object.keys(L.extras)) { const a = L.extras[id]; t.actors[id] = {...t.actors[id], x: a.x, z: a.z, ...((L.pass || L.kick || L.stage || L.still || L.kind === 'control' && L.started) && {pose: a.pose, facing: a.facing, swing: a.swing})}; }
  if (L.pass) {
    const p = L.pass;
    if (p.stage === 'flight' && p.time < .35) t.actors.bori.pose = 'throw';
    if (p.stage === 'flight' && p.time > G.PASS.flight - .4) t.actors.hodu.pose = 'reach';
  }
  if (L.throwDir && !L.caughtAt) {
    const k = (L.time - L.resultAt) / L.T.flight;
    if (k < .45) t.actors.hodu.pose = 'throw'; if (k > .5) t.actors[L.target.id].pose = 'reach';
  }
  if (L.kick?.stage === 'air' && L.kick.time > L.kick.flight - .45) t.actors.hodu.pose = 'reach';
  if (L.ball && L.started) { t.ball = {...L.ball}; return; }
  t.ball = L.kind !== 'control' && !L.started ? readyBall(t) : {holder: L.kind === 'control' ? 'r54' : L.time > .35 ? 'hodu' : 'bori'};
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
  if (R.time >= last.time + .8) { t.replay = null; settle(t); }
}

// ---------- What the stage draws ----------
export function trainingView(t) {
  const s = t.step, q = t.question, L = t.live, inPlay = !!s?.live && !!L?.started;
  const waitingAnswer = !!q || !!t.judge, reviewing = t.review !== null && canReview(t);
  const kicking = !!s?.kick && t.kick?.phase === 'aim', controllable = (!!s?.live && !L?.auto || kicking) && !t.replay;
  const buttons = t.replay ? [] : [...t.buttons];
  if ((q || t.judge) && t.lastPlay) buttons.unshift('replay');
  return {
    beat: t.beat, chapter: t.chapter, scene: t.scene, transition: s?.transition ? t.transition : null, part: t.chapter === 6 && t.scene === 'field' ? t.g?.part ?? null : null, cardPart: s?.transition ? t.cardPart ?? null : null, coin: t.coin ?? null,
    line: reviewing ? {...t.said[t.review]} : t.line && {key: t.line.key, who: t.line.who, vars: t.line.vars ?? null}, canAdvance: !!(s?.say || s?.transition) || reviewing,
    reviewing, canBack: canReview(t) && (t.review ?? t.said.length - 1) > 0,
    status: t.status, statusVars: t.statusVars, goal: t.goal, caption: t.caption,
    question: q && {id: q.id, prompt: q.prompt, options: q.options}, judge: t.judge && {team: t.judge.team, reason: t.judge.reason, checked: t.judge.checked, mission: t.mission},
    buttons, controllable, waitingReady: !!s?.live && controllable && !L?.started && !L?.still, needsRelease: !!s?.live && controllable && L?.needsRelease,
    kick: t.kick && s?.kick ? {phase: t.kick.phase, pos: t.kick.pos, zone: t.kick.zone, type: t.kick.type} : null, posbar: t.posbar, scoreThem: t.scoreThem, cardKind: t.levelCard === 'fourth' ? 'fourth' : t.levelCard === 'two' ? 'two' : null, photo: t.beat === 'l2_locker' ? 'team' : null,
    hud: t.hud, toGoLive: liveToGo(t), scoreboard: t.scene === 'field' && !t.levelCard && (t.chapter === 4 || t.chapter === 6 || !t.settings.judge && (t.chapter === 2 || t.chapter === 3)), levelCard: !!t.levelCard, won: !!(t.cleared.m1 && t.cleared.m2) && !t.settings.judge, stopped: !!t.cleared.m2 && !t.cleared.m1 && !t.settings.judge,
    renewed: t.renewedAt !== null && t.clock - t.renewedAt < 1.6, link: t.linkAt === null ? null : t.clock - t.linkAt < 1.6 ? 'down' : t.clock - t.linkAt < 3.4 ? 'distance' : null,
    marks: t.marks, camera: t.camera, actors: t.actors, ball: L?.deadAt !== undefined && !t.ball.holder ? G.deadBall(t.ball, t.clock - L.deadAt) : t.ball, cuts: t.cuts, celebrate: t.celebrate && {...t.celebrate, time: t.clock - t.celebrate.at}, pose: t.pose, replaying: !!t.replay,
    jerseyOpen: !!t.jerseyOpen, jersey: t.jersey, jerseyConfirmed: !!t.jerseyConfirmed, jerseyView: t.jerseyView, level: t.level, score: t.score,
    musicLow: waitingAnswer || t.musicLow, waitingAnswer, live: L && {kind: L.kind, started: L.started, spot: L.spot, spotZ: L.spotZ ?? null, outcome: L.outcome, kick: L.kick && L.kick.stage !== 'run' ? L.kick.target.z : null},
    tv: t.chapter === 6 || t.chapter === 7, eleven: t.chapter === 7 && t.scene === 'field', l3part: t.chapter === 7 ? t.e?.part ?? 0 : null, tvTime: t.tvAt === null ? null : t.clock - t.tvAt,
    plainBori: t.chapter === 7 && !litGroups(t).includes('qb'), team: t.team && !inPlay && !t.card ? {...t.team, lit: litGroups(t)} : null, card: t.card && {...t.card, ...t.cards[t.card.id]},
    cues: playCues(t), playing: !!s?.live && !!L?.started,
    // Blocks are a fight only while the ball is live: not before the snap, not after the whistle.
    fighting: !!t.replay || (s?.play && t.play ? t.play.time >= t.play.spec.T.snap && t.play.time < t.play.spec.T.whistle : !!s?.live && !!L?.started && !L.outcome),
    exit: t.exit,
  };
}
// Level 2: what the field points out during a play. The lane beside Mond's block, and where a pass comes down.
function playCues(t) {
  const L = t.live;
  if (!t.step?.live || !L || L.outcome) return null;
  if (L.still) return quarterbackCues(L);
  if (L.kind === 'l2_run') { const R = G.RUN.lane, z = t.series.spotZ; return {block: true, lane: {x: t.spotX + R.x * L.sx, width: R.width, from: z + .4, to: Math.max(GOAL, z - R.depth)}}; }
  if (L.kick) return {target: L.kick.stage === 'run' ? null : {...L.kick.target, radius: L.kick.stage === 'loose' ? G.RETURN.pick : L.kick.radius, loose: L.kick.stage === 'loose'}};
  if (L.kind === 'l2_pass') return {target: L.pass.stage === 'flight' && !L.pass.over ? {...L.pass.target, radius: L.pass.radius} : null};
  return null;
}
// The quarterback drills: when to press, who is open and how much time is left. Each has words, not only a color.
function quarterbackCues(L) {
  const T = L.T; if (!L.started) return {};
  if (L.kind === 'l3_give') return {now: !L.result && E.giveOpen(L.time, T) ? 'bori' : null};
  const waiting = !L.result && L.time >= T.snap;
  return {open: L.time >= T.openAt && L.result !== 'sack' ? E.mateOn(L.side) : null, pocket: waiting ? Math.max(0, 1 - L.time / T.pocket) : null};
}
// Yards still to go while a play is running, so the HUD counts down as Hodu runs.
function liveToGo(t) {
  const L = t.live, s = t.series;
  if (!t.step?.live || !L?.started || L.outcome || !s || !t.hud || L.kick || L.still || L.pass && L.pass.stage !== 'caught') return null;
  const ball = carriedBallZ(L.kind === 'control' ? L.runner : L.hero);
  const left = (s.targetZ - ball) * s.direction / YARD;
  if (left <= 1e-6) return 0;
  const yards = Math.max(1, Math.round(left)); // the same rounding as the spot after the play
  // A handoff happens a few yards behind the line: the number does not grow while Hodu is still coming up to it.
  // The same when their runner starts behind the line: "3rd & 5" does not turn into 10 yards.
  return L.kind === 'l2_run' || L.kind === 'control' ? Math.min(yards, situation(s).toGo) : yards;
}
// The jersey number and lessons that travel into later chapters.
export function trainingResult(t) {
  return {level: t.level, jersey: t.jersey, jerseyConfirmed: t.jerseyConfirmed, paths: {...t.paths}, assist: {...t.assist},
    learning: Object.fromEntries(Object.entries(t.learning).filter(([, v]) => v === true)), checkpoint: t.checkpoint, fourth: !!t.fourthDone};
}
// Pop events for the stage (sounds, saves, analytics).
export function drainTraining(t) { const out = t.events; t.events = []; return out; }
// "Previous step" in the pause card: the start of the step before the one on screen.
// The chain is offense → defense → locker → the fourth-try talk → its three scenes → locker.
// Before offense comes Part 2 of the opening, which the page owns ('part2').
export function previousStep(t) {
  const b = t.beat, n = t.f?.n ?? 1;
  if (['offense', 'drive', 'drive_play', 'judge1'].includes(b)) return {start: 'part2'};
  if (['defense', 'stand', 'stand_play', 'judge2'].includes(b)) return {start: 'offense'};
  if (['level', 'locker', 'invite'].includes(b)) return {start: 'defense', skippedDrive: t.skippedDrive};
  if (b === 'fourth' || b === 'f_intro') return {start: t.jerseyConfirmed ? 'invite' : 'locker'};
  if (['f_scene', 'f_go_play', 'f_kick'].includes(b)) return n > 1 ? {start: 'f_scene', scene: n - 1} : {start: 'f_intro'};
  if (b === 'f_end' || b === 'f_locker') return {start: 'f_scene', scene: 3};
  // Level 2: locker talk ← locker, scene 1 ← locker talk, the break after it ← scene 1.
  if (b === 'l2_intro') return {start: 'f_locker'};
  if (b === 'l2_toss') return {start: 'l2_intro'};
  if (b === 'l2_open') return {start: 'l2_toss'};
  // Level 3: each part ← the one before it, and the TV ← the Level 2 locker. Earned cards stay.
  if (b === 'l3_tv') return {start: 'l2_locker', game: {us: t.score, them: t.scoreThem}};
  if (b === 'l3_rb') return {start: 'l3_tv'};
  if (b === 'l3_qb') return {start: 'l3_rb'};
  if (b === 'l3_soon') return {start: 'l3_qb'};
  // Part 2 ← the toss, part 3 ← part 2, and what follows the drive ← part 3 as it began.
  // Part 5 ← the defense as it began; the end, the card and the Level 2 locker ← the last drive as it began.
  const five = t.g?.part === 5, score = {us: t.score, them: t.scoreThem};
  if (['l2_end', 'l2_card', 'l2_locker'].includes(b)) return {start: 'l2_last', ...(t.g?.p5 && {game: {...t.g.p5}})};
  if (b === 'l2_last' || five && ['l2_play', 'l2_kick', 'l2_xp'].includes(b)) return {start: 'l2_defense', game: t.g?.def ?? {...(t.g?.p5 ?? score), from: null}};
  const playing = ['l2_play', 'l2_kick'].includes(b), pass = t.g?.p3 ? {start: 'l2_pass', game: t.g.p3} : {start: 'l2_offense'};
  if (b === 'l2_offense' || playing && (t.g?.part ?? 2) <= 2) return {start: 'l2_toss'};
  if (b === 'l2_pass' || playing) return {start: 'l2_offense'};
  // Scene 2 ← scene 1, scene 3 ← the kickoff (or scene 1, when we never scored), with the score each one began with.
  const g = t.g;
  if (g) {
    const def = {start: 'l2_defense', game: g.def};
    if (b === 'l2_xp') return g.done ? def : pass;
    if (b === 'l2_kickoff') return t.score === 3 ? pass : {start: 'l2_xp', game: {us: 6, them: 0}};
    if (b === 'l2_defense' || b === 'l2_stand') return g.from === null ? pass : {start: 'l2_kickoff', game: score};
    if (g.def && ['l2_punt', 'l2_receive'].includes(b)) return def;
  }
  return null;
}
// Where a resumed player starts: a stable chapter boundary, never mid-play.
export function startBeatFor(checkpoint, {jerseyConfirmed = false, fourth = false} = {}) {
  // Parts 3 to 5 of Level 3 are not built yet: a save that is past part 2 waits in the locker.
  const three = {'L3-T': 'l3_tv', 'L3-1': 'l3_rb', 'L3-2': 'l3_qb', 'L3-3': 'l3_soon', 'L3-D': 'l3_soon', 'L3-E': 'l3_soon'}[checkpoint];
  if (three) return three;
  if (checkpoint === 'L2-E') return 'l2_locker';
  if (checkpoint === 'L2-L') return 'l2_last';
  if (checkpoint === 'L2-3') return 'l2_defense';
  if (checkpoint === 'L2-2') return 'l2_offense';
  if (checkpoint === 'L2-T') return 'l2_toss';
  if (checkpoint === 'L2-P') return 'l2_pass';
  if (checkpoint === 'L2-K') return 'l2_kickoff';
  if (fourth) return 'f_locker';
  if (checkpoint === 'jersey' && jerseyConfirmed) return 'invite';
  return {'L1-2': 'offense', 'L1-3': 'defense', 'L1-4': 'defense', jersey: 'locker', 'L2-1': 'fourth'}[checkpoint] ?? 'offense';
}
