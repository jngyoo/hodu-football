import * as THREE from './vendor/three.module.js';
import {ko} from './rookie-copy.mjs';

// L0 · Welcome to Football, in two parts hosted by Hodu and Bori.
// Part 1 opens the game: a title card and six scenes that say what the game is.
// Part 2 plays after Hodu's first touchdown, right before Rookie Training: four
// scenes on how an offense moves (four tries for 10 yards).
// Hodu asks what a newcomer would ask and Bori answers. A scene may carry one
// optional extra question that the player opens with a button.
// 22 players stand on a regulation field in their own scene graph, so the
// practice field stays untouched.
// The player turns the pages: each scene plays its motion once, then holds until
// Next. Nothing advances on a timer.
// One world unit is one yard. Home attacks +x; their goal line is x = 50.
// The opening never touches saves or possession state: skipping or finishing
// both hand over to the same untouched practice.
const HOME = {jersey: '#a84335', helmet: '#d4a65d', pants: '#efe2c6'};
const AWAY = {jersey: '#537f82', helmet: '#a5beb1', pants: '#e9dfc4'};
const smooth = (a, b, x) => THREE.MathUtils.smoothstep(x, a, b);
const mix = (a, b, k) => a + (b - a) * k;
const STEP = 1 / 30;

// The home drive starts where the kickoff return ends: their own 25.
const SPOT = -25, GAIN = 4, GAIN2 = 7;
const KICK = {contact: .9, land: 3.2, stop: 6};
const SKIN = ['#efbc93', '#d9a074', '#bd855e', '#f3cdaa'];
// Plays are authored around the 12-yard line (ball at x = 38) and shifted.
// `tacklers` retimes the defenders who stop a run; without it they dive and miss.
const RUN = {path: [[0, 34, -1.4], [.7, 34.6, -.6], [1.4, 37, 1], [2.1, 39.8, 2.2], [2.6, 42, 3]], stop: 2.6, tackled: true, shift: SPOT - 38, seconds: 5,
  tacklers: {'56': {delay: 1.5, speed: 4.6, dive: 2.35}, '52': {delay: 1.6, speed: 4.6}, '50': {delay: 1.9, speed: 4}, '31': {delay: 1.6, speed: 4}, '27': {role: 'pursue', dive: 0, delay: 1.6, speed: 4}}};
const RUN2 = {path: [[0, 34, -1.4], [.7, 34.6, -1.2], [1.4, 37, -2.6], [2.2, 41, -4], [3, 45, -4.6]], stop: 3, tackled: true, shift: SPOT + GAIN - 38, seconds: 5.4,
  tacklers: {'50': {role: 'dive', delay: 2.2, speed: 5, dive: 2.75}, '52': {delay: 2, speed: 5}, '31': {delay: 1.8, speed: 4.5}, '56': {role: 'pursue', dive: 0, delay: 2.2, speed: 4}, '27': {role: 'pursue', dive: 0, delay: 2, speed: 4}}};
const SCORE = {path: [[0, 34, -1.4], [.7, 34.6, -.6], [1.4, 37.6, 2.4], [2.1, 41, 6.5], [2.7, 45, 8], [3.35, 50.6, 8.5], [3.9, 53, 8.2], [4.6, 54, 8]], stop: 3.6, cross: 3.35, shift: 0, seconds: 8};
const PLAYS = {run: RUN, run2: RUN2, score: SCORE};

function along(path, p) {
  if (p <= path[0][0]) return {x: path[0][1], z: path[0][2]};
  for (let i = 1; i < path.length; i++) {
    const [t1, x1, z1] = path[i], [t0, x0, z0] = path[i - 1];
    if (p <= t1) {const u = (p - t0) / (t1 - t0), k = smooth(0, 1, u) * .35 + u * .65; return {x: mix(x0, x1, k), z: mix(z0, z1, k)};}
  }
  const last = path[path.length - 1];
  return {x: last[1], z: last[2]};
}

// Eleven a side: line, backs and receivers for home; a 4-3 with two corners
// and two safeties for away.
function roster() {
  const players = [];
  const add = (team, number, role, x, z, extra = {}) => players.push({team, number, role, x, z, ...extra});
  [-2.4, -1.2, 0, 1.2, 2.4].forEach((z, i) => add('home', ['71', '64', '55', '66', '78'][i], z === 0 ? 'center' : 'line', 37.2, z));
  add('home', '88', 'end', 37.2, 3.7);
  add('home', '12', 'qb', 34, 0);
  add('home', '32', 'runner', 34, -1.4);
  add('home', '81', 'route', 37.5, -18, {to: [46, -17]});
  add('home', '84', 'route', 37.5, 18, {to: [47, 15]});
  add('home', '17', 'route', 36.6, -10, {to: [45, -7]});
  [-1.8, -.6, .6, 1.8].forEach((z, i) => add('away', ['94', '97', '92', '90'][i], i === 3 ? 'shed' : 'dline', 38.9, z));
  add('away', '50', 'pursue', 43, -4, {speed: 6.4, delay: .9});
  add('away', '52', 'pursue', 43, 0, {speed: 6.8, delay: .8});
  add('away', '56', 'dive', 43, 4, {speed: 7.2, delay: .6, dive: 2.0});
  add('away', '24', 'cover', 40.5, -17.4, {mark: 8});
  add('away', '29', 'cover', 40.5, 17.4, {mark: 9});
  add('away', '31', 'pursue', 48, -6, {speed: 7.2, delay: 1});
  add('away', '27', 'dive', 48.5, 7, {speed: 7.6, delay: .9, dive: 3.15});
  return players;
}
// Precompute every path at 30 Hz so each scene is deterministic: going back,
// pausing and reduced motion all read the same frames.
function choreograph(players, play) {
  const frames = Math.ceil(play.seconds / STEP) + 1;
  const cast = players.map(p => play.tacklers?.[p.number] ? {...p, ...play.tacklers[p.number]} : p);
  const state = cast.map(p => ({x: p.x, z: p.z, fall: 0}));
  const tracks = cast.map(() => []);
  for (let f = 0; f < frames; f++) {
    const p = f * STEP, rb = along(play.path, p), ahead = along(play.path, p + .45), done = p > play.stop;
    cast.forEach((pl, i) => {
      const s = state[i];
      if (pl.role === 'runner') {s.x = rb.x; s.z = rb.z; if (play.tackled) s.fall = smooth(play.stop - .05, play.stop + .35, p);}
      else if (pl.role === 'qb') {const k = smooth(0, .4, p); s.x = 34 - .3 * k - .8 * smooth(.7, 1.6, p); s.z = -.9 * smooth(.7, 1.6, p);}
      else if (pl.role === 'line' || pl.role === 'center') s.x = pl.x + .8 * smooth(0, .6, p) + .4 * smooth(.6, 3, p);
      else if (pl.role === 'dline') s.x = pl.x - .3 * smooth(.2, .8, p);
      else if (pl.role === 'end') {s.x = pl.x + 2.5 * smooth(0, 1.2, p); s.z = pl.z + 1.4 * smooth(0, 1.2, p);}
      else if (pl.role === 'route') {const k = smooth(.1, 2.6, p); s.x = mix(pl.x, pl.to[0], k); s.z = mix(pl.z, pl.to[1], k);}
      else if (pl.role === 'cover') {const wr = state[pl.mark]; s.x += (wr.x + 1.2 - s.x) * Math.min(1, STEP * 3); s.z += (wr.z - s.z) * Math.min(1, STEP * 3);}
      else {
        const delay = pl.role === 'shed' ? 1.7 : pl.delay, speed = pl.role === 'shed' ? 5 : pl.speed;
        if (pl.dive && p >= pl.dive) s.fall = Math.min(1, (p - pl.dive) / .35);
        if (p > delay && !done && s.fall < 1) {
          const tx = ahead.x - s.x, tz = ahead.z - s.z, len = Math.hypot(tx, tz) || 1;
          const v = speed * (s.fall ? 1.6 * (1 - s.fall) : 1) * STEP, gap = play.tackled ? 1.1 : 0;
          if (len > gap) {s.x += tx / len * Math.min(v, len - gap); s.z += tz / len * Math.min(v, len - gap);}
        }
      }
      tracks[i].push({x: s.x + play.shift, z: s.z, fall: s.fall});
    });
  }
  return tracks;
}

// Kickoff: away kicks from their 35 and runs downfield; home blocks for #32,
// who catches near the goal line and is stopped at the home 25.
function kickoff(players) {
  const paths = players.map(() => null), falls = players.map(() => null);
  const lane = k => -22.5 + k * 5;
  const front = [0, 2, 4, 7, 9], middle = [1, 3, 8];
  for (let k = 0; k < 10; k++) {
    const z = lane(k), i = 11 + k, start = [[0, 17, z], [KICK.contact - .3, 17, z], [KICK.contact + .2, 14.5, z]];
    const f = front.indexOf(k), m = middle.indexOf(k);
    if (f >= 0) paths[i] = [...start, [3.9, -11, z * .75], [6.4, -14, z * .7]];
    else if (m >= 0) paths[i] = [...start, [4.6, -18, z * .6], [6.4, -20.5, z * .55]];
    else {paths[i] = [...start, [4.3, -10, k === 5 ? 1 : 7], [5.5, -22, k === 5 ? 3 : 5.4], [KICK.stop, -24, k === 5 ? 3.2 : 5.2]]; if (k === 5) falls[i] = 5.65;}
  }
  paths[21] = [[0, 22, 2.4], [KICK.contact, 15.7, .3], [1.5, 13.5, 0], [6.4, -9, 0]];
  front.forEach((k, j) => {const z = lane(k); paths[j] = [[0, 3.5, -16 + j * 8], [KICK.contact, 3.5, -16 + j * 8], [3.9, -12.2, z * .75], [6.4, -15.2, z * .7]];});
  [[5, 1], [8, 3], [10, 8]].forEach(([i, k], j) => {const z = lane(k); paths[i] = [[0, -20, -14 + j * 14], [KICK.contact, -20, -14 + j * 14], [3.2, -27, z * .7], [4.6, -19.2, z * .6], [6.4, -21.7, z * .55]];});
  paths[6] = [[0, -30, -6], [3.2, -36, -2], [5.2, -23, -3], [6.4, -21, -4]];
  paths[9] = [[0, -30, 8], [3.2, -36, 8], [5.2, -23, 10], [6.4, -21, 10]];
  paths[7] = [[0, -45, 0], [KICK.land, -44, 3], [3.9, -40.5, 3.4], [5, -32, 4.5], [KICK.stop, SPOT, 4]];
  return paths.map((path, i) => {
    const track = [];
    for (let p = 0; p <= 7 + STEP; p += STEP) {
      const at = along(path, p);
      track.push({...at, fall: i === 7 ? smooth(KICK.stop - .05, KICK.stop + .35, p) : falls[i] ? smooth(falls[i], falls[i] + .35, p) : 0});
    }
    return track;
  });
}


// Players never stand inside each other. After the paths are authored, anyone
// closer than a body's width is nudged apart, and nobody runs over a player who
// is lying on the grass. The ball carrier keeps the authored path, and a tackler
// may reach the carrier. Each frame also records which way the player faces, so
// a fallen player keeps lying the way they fell.
function separate(tracks, players, runner, width = .95) {
  const n = tracks.length, frames = Math.min(...tracks.map(t => t.length));
  const heading = players.map(p => p.team === 'home' ? 0 : Math.PI);
  const circles = (at, h, out) => {
    const reach = at.fall * width, cx = Math.cos(h), cz = -Math.sin(h);
    out[0] = at.x + cx * reach * .55; out[1] = at.z + cz * reach * .55; out[2] = at.x + cx * reach * 1.6; out[3] = at.z + cz * reach * 1.6;
    return out;
  };
  const A = [0, 0, 0, 0], B = [0, 0, 0, 0];
  for (let f = 0; f < frames; f++) {
    for (let i = 0; i < n; i++) {
      const at = tracks[i][f], was = tracks[i][Math.max(0, f - 3)], dx = at.x - was.x, dz = at.z - was.z;
      if (at.fall < .02 && Math.hypot(dx, dz) > .05) heading[i] = Math.atan2(-dz, dx);
    }
    for (let pass = 0; pass < 4; pass++) for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const a = tracks[i][f], b = tracks[j][f];
      if (Math.abs(a.x - b.x) > 5 * width || Math.abs(a.z - b.z) > 5 * width) continue;
      if ((i === runner && b.fall > 0) || (j === runner && a.fall > 0)) continue;
      const wa = i === runner ? 0 : 1, wb = j === runner ? 0 : 1, need = width * (1 + .15 * Math.max(a.fall, b.fall));
      circles(a, heading[i], A); circles(b, heading[j], B);
      let deep = 0, nx = 0, nz = 0;
      for (let u = 0; u < 4; u += 2) for (let v = 0; v < 4; v += 2) {
        const dx = B[v] - A[u], dz = B[v + 1] - A[u + 1], d = Math.hypot(dx, dz);
        if (need - d > deep) {deep = need - d; nx = d > .001 ? dx / d : 0; nz = d > .001 ? dz / d : (i + j) % 2 ? 1 : -1;}
      }
      if (!deep) continue;
      a.x -= nx * deep * wa / (wa + wb); a.z -= nz * deep * wa / (wa + wb);
      b.x += nx * deep * wb / (wa + wb); b.z += nz * deep * wb / (wa + wb);
    }
    for (let i = 0; i < n; i++) tracks[i][f].h = heading[i];
  }
  return tracks;
}

function sample(track, p) {
  if (p <= 0) return track[0];
  const at = p / STEP, i = Math.min(track.length - 2, Math.floor(at)), k = Math.min(1, at - i);
  const a = track[i], b = track[i + 1];
  return {x: mix(a.x, b.x, k), z: mix(a.z, b.z, k), fall: mix(a.fall, b.fall, k), h: a.h};
}

// ---------- Scenes ----------
// seconds: length of the motion before the scene holds.
// stage:   where the players are at scene time t: a play and its clock, an
//          optional shift downfield (dx), and an optional walk from another pose.
// still:   the one frame shown with reduced motion.
// lines:   who speaks, how they stand and the mark over their head. The text is
//          `l0_<id>_1` and `l0_<id>_2`; the second line lands SAY seconds later.
// cues:    [scene time, sound].   pops: [scene time, word, where it appears].
// react:   [scene time, host, mood, mark] for reactions to the action.
// crouch:  when the two lines are set and still.   cheer: how loud the crowd is.
// scale:   enlarges players in the wide shots so they stay readable.
// cam:     keyframes [time, box to keep in view, view direction]; `tall` replaces
//          it on portrait screens, where the field runs up the screen.
const box = (x0, x1, z0, z1, h = 2.5) => [x0, x1].flatMap(x => [z0, z1].flatMap(z => [[x, 0, z], [x, h, z]]));
const FIELD = box(-60, 60, -27, 31, 0), HIGH = [0, 1, .95], SIDE = [.05, .42, 1], UP = [-.42, 1, 0], BEHIND = [-1, .62, 0];
const LINEUP = box(SPOT - 7, SPOT + 7, -5, 5, 4), CLOSE = box(SPOT - 6, SPOT + 3, -2.6, 2.6, 4.4), OVER = [-.35, .62, 1];
const SERIES = box(SPOT - 6, SPOT + 12, -7, 8), TEN = box(SPOT - 4, SPOT + 15, -9, 9, 0), TEN2 = box(SPOT + 5, SPOT + 24, -9, 9, 0);
const hold = (play, p, dx = 0) => ({play, p, dx});
const walk = (from, to, k) => ({...to, from, k});
const bump = (t, at, width) => Math.exp(-(((t - at) / width) ** 2));
const SAY = .8, CATCH = KICK.land + .3, TACKLED = KICK.stop - CATCH;
const COIN = 1.7; // the coin toss before the kick
// Part 2 follows one series: the snap scene stops `SNAP.hold` seconds into the
// first run and the next scene carries on from that same moment.
const SNAP = {set: .5, go: 1.7, slow: .3, hold: .6};
const DOWN = {end: RUN.stop - SNAP.hold, used: RUN.stop - SNAP.hold + .6, reset: 4.2, set: 5.8};
const NEW = {go: .9, end: .9 + RUN2.stop, made: 4.4, reset: 5.4, set: 7};
const ASK = [['hodu', 'ask', '?'], ['bori', 'explain', '']];
const PART1 = [
  {id: 'hello', seconds: 1.4, still: 1.4, lines: [['hodu', 'wave', '♪'], ['bori', 'wave', '']], cheer: () => .3,
    cam: [[0, box(-62, 62, -40, 40, 4), [.5, .5, 1]]], tall: [[0, box(-62, 62, -30, 30, 0), [-.7, .7, .35]]]},
  {id: 'field', seconds: 2.6, still: 2.6, more: true, lines: [['hodu', 'wow', '!'], ['bori', 'explain', '']],
    cam: [[0, box(-60, 60, -27, 31, 14), [0, .7, 1]], [2.6, FIELD, HIGH]], tall: [[0, FIELD, UP]]},
  {id: 'goal', seconds: 2.8, still: 2.8, more: true, stage: () => hold('kick', 0), scale: 1.8, lines: ASK,
    cam: [[0, box(-47, 60, -24, 24), [0, .8, 1]]], tall: [[0, box(-47, 60, -24, 24), UP]]},
  {id: 'kickoff', seconds: COIN + CATCH + .5, still: COIN + 2.3, more: true, stage: t => hold('kick', Math.min(Math.max(0, t - COIN), CATCH)), scale: 1.4, lines: ASK,
    cues: [[.3, 'ui'], [COIN + KICK.contact, 'snap'], [COIN + KICK.land, 'pass_catch']], pops: [[COIN + KICK.contact, 'l0_pop_kick', 'ball'], [COIN + KICK.land, 'l0_pop_catch', 'runner']],
    react: [[COIN + KICK.contact + .2, 'hodu', 'wow', '!']], cheer: t => .25 + .55 * bump(t, COIN + KICK.contact + .5, .9),
    cam: [[0, box(-4, 24, -14, 14), SIDE], [COIN + KICK.contact, box(-4, 24, -14, 14), SIDE], [COIN + 1.9, box(-32, 6, -12, 14, 12), SIDE], [COIN + 2.9, box(-49, -24, -10, 12), SIDE]],
    tall: [[0, box(-2, 24, -14, 14), UP], [COIN + KICK.contact, box(-2, 24, -14, 14), UP], [COIN + 2.6, box(-49, -20, -14, 14), UP]]},
  {id: 'return', seconds: TACKLED + 1.4, still: TACKLED + 1.4, stage: t => hold('kick', CATCH + t), scale: 1.4, lines: ASK,
    cues: [[TACKLED, 'tackle'], [TACKLED + .25, 'down_end']], pops: [[TACKLED, 'l0_pop_tackle', 'runner']],
    react: [[TACKLED, 'hodu', 'wow', '!']], cheer: t => .35 + .4 * smooth(0, TACKLED, t) - .5 * smooth(TACKLED, TACKLED + .6, t),
    cam: [[0, box(-49, -24, -10, 12), SIDE], [.5, box(-49, -14, -12, 14), SIDE], [TACKLED, box(-36, -12, -9, 11), SIDE]],
    tall: [[0, box(-49, -20, -14, 14), UP], [TACKLED, box(-36, -10, -11, 13), UP]]},
  {id: 'score', seconds: 5.6, still: 5.6, more: true, stage: t => hold('score', t - .7), crouch: t => t < .7, lines: ASK,
    cues: [[.7, 'snap'], [.7 + SCORE.cross, 'touchdown']], pops: [[.7 + SCORE.cross, 'l0_pop_td', 'runner']],
    react: [[.7 + SCORE.cross, 'hodu', 'wow', '!'], [.7 + SCORE.cross, 'bori', 'cheer', '♪']], cheer: t => .3 + .7 * smooth(.2 + SCORE.cross, .9 + SCORE.cross, t),
    cam: [[0, box(31, 51, -6, 10), SIDE], [1.6, box(31, 51, -4, 12), SIDE], [4.2, box(44, 60, 0, 14), SIDE]], tall: [[0, box(31, 54, -7, 11), BEHIND], [4.2, box(44, 60, 1, 14), BEHIND]]},
  {id: 'turn', seconds: 2.4, still: 2.4, stage: () => hold('score', 6), lines: [['bori', 'explain', ''], ['hodu', 'pump', '!']], cheer: () => .7,
    cam: [[0, box(48, 58, 4, 12), SIDE], [2.2, box(26, 62, -16, 20), HIGH]], tall: [[0, box(48, 58, 4, 12), BEHIND], [2.2, box(26, 62, -18, 20), UP]]},
];
const PART2 = [
  // The goal comes first: 10 yards in four tries, none used yet.
  {id: 'aim', seconds: 3, still: 3, more: true, stage: () => hold('run', 0), crouch: () => true, lines: ASK,
    cam: [[0, SERIES, [.05, .6, 1]], [1.5, TEN, [.05, .95, 1]]], tall: [[0, SERIES, [.05, .6, 1]], [1.5, TEN, [-.25, 1, .5]]]},
  // How one try begins.
  {id: 'snap', seconds: SNAP.go + SNAP.hold / SNAP.slow, still: SNAP.go + SNAP.hold / SNAP.slow, more: true, lines: ASK,
    stage: t => hold('run', Math.min(SNAP.hold, Math.max(0, t - SNAP.go) * SNAP.slow)), crouch: () => true,
    cues: [[SNAP.go, 'snap']], pops: [[SNAP.set, 'l0_pop_set', 'line'], [SNAP.go, 'l0_pop_snap', 'ball']],
    cam: [[0, LINEUP, OVER], [SNAP.go - .2, LINEUP, OVER], [SNAP.go + .5, CLOSE, OVER]], tall: [[0, LINEUP, OVER], [SNAP.go - .2, LINEUP, OVER], [SNAP.go + .5, CLOSE, OVER]]},
  // How it ends: the same run carries on, the tackle ends the play and one try is used.
  {id: 'down', seconds: 6.3, still: 6.3, more: true, lines: ASK,
    stage: t => t < DOWN.reset ? hold('run', SNAP.hold + t) : walk(hold('run', SNAP.hold + DOWN.reset), hold('run2', 0), (t - DOWN.reset) / (DOWN.set - DOWN.reset)),
    crouch: t => t > DOWN.set - .1, cues: [[DOWN.end, 'tackle'], [DOWN.used, 'down_end']], pops: [[DOWN.end, 'l0_pop_tackle', 'runner'], [DOWN.used + .1, 'l0_pop_used', 'runner']],
    react: [[DOWN.end, 'hodu', 'wow', '!']], cheer: t => .25 + .3 * bump(t, DOWN.end, .5),
    cam: [[0, SERIES, [.05, .6, 1]]], tall: [[0, SERIES, [.05, .6, 1]]]},
  // Both outcomes: four new tries, or the other team's ball.
  {id: 'renew', seconds: 7.4, still: 7.4, top: 44, more: true, lines: ASK,
    stage: t => t < NEW.reset ? hold('run2', t - NEW.go) : walk(hold('run2', NEW.reset - NEW.go), hold('run2', 0, GAIN2), (t - NEW.reset) / (NEW.set - NEW.reset)),
    crouch: t => t < NEW.go || t > NEW.set - .1, cues: [[NEW.go, 'snap'], [NEW.end, 'tackle'], [NEW.made, 'first_down']], pops: [[NEW.made, 'l0_pop_new', 'target']],
    react: [[NEW.made, 'hodu', 'wow', '!'], [NEW.made, 'bori', 'cheer', '']], cheer: t => .25 + .6 * bump(t, NEW.made + .3, .9),
    cam: [[0, TEN, [.05, .95, 1]], [NEW.made, TEN, [.05, .95, 1]], [NEW.reset + .6, TEN2, [.05, .95, 1]]], tall: [[0, TEN, [-.25, 1, .5]], [NEW.made, TEN, [-.25, 1, .5]], [NEW.reset + .6, TEN2, [-.25, 1, .5]]]},
];
export const PARTS = [PART1, PART2];
export const SCENES = [...PART1, ...PART2];

// A small deterministic generator keeps the crowd identical on every visit.
function seeded(seed) {return () => {seed = seed * 1664525 + 1013904223 >>> 0; return seed / 4294967296;};}

function buildField(scene, labelTexture) {
  const add = (geo, color, pos, opts = {}) => {
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({color, roughness: 1, ...opts}));
    m.position.set(...pos); scene.add(m); return m;
  };
  const flat = (w, d, color, x, z, y = 0) => {const m = add(new THREE.PlaneGeometry(w, d), color, [x, y, z]); m.rotation.x = -Math.PI / 2; return m;};
  flat(460, 320, '#d6d8bb', 0, 0, -.05);
  for (let i = 0; i < 10; i++) flat(10, 53.3, i % 2 ? '#6b9a79' : '#73a481', -45 + i * 10, 0);
  const awayZone = flat(10, 53.3, '#df927e', 55, 0), homeZone = flat(10, 53.3, '#bccd96', -55, 0);
  awayZone.name = 'their-end-zone'; homeZone.name = 'home-end-zone';
  const line = (x, w = .22, color = '#fffaf0') => flat(w, 53.3, color, x, 0, .02);
  for (let x = -50; x <= 50; x += 5) line(x, x % 50 ? .16 : .42);
  for (const x of [-60, 60]) line(x, .3);
  for (const z of [-26.65, 26.65]) flat(120, .3, '#fffaf0', 0, z, .02);
  for (let yard = 10; yard <= 90; yard += 10) {
    const label = String(yard <= 50 ? yard : 100 - yard);
    for (const z of [-20, 20]) {
      const tx = labelTexture(label, '#fffaf0', null, 256, 128, 110);
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(4, 2), new THREE.MeshBasicMaterial({map: tx, transparent: true, depthWrite: false}));
      plane.rotation.x = -Math.PI / 2; plane.rotation.z = z > 0 ? 0 : Math.PI;
      plane.position.set(-50 + yard, .04, z); scene.add(plane);
    }
  }
  for (const side of [-1, 1]) {
    const post = new THREE.Group(); post.position.set(side * 60.5, 0, 0); scene.add(post);
    const gold = new THREE.MeshStandardMaterial({color: '#e1b54f', roughness: .6});
    const bar = (w, h, d, x, y, z) => {const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), gold); m.position.set(x, y, z); post.add(m);};
    bar(.3, 3.3, .3, 0, 1.65, 0); bar(.3, .3, 6.2, 0, 3.3, 0);
    for (const z of [-3, 3]) bar(.25, 7, .25, 0, 6.8, z);
  }
  return awayZone;
}

// Stands on both sidelines, taller on the far side so they never hide the play.
// Every fan is two instanced blobs that bob, and jump when something happens.
function buildCrowd(scene) {
  const random = seeded(7), seats = [];
  const shirts = ['#f2c9a0', '#e9a48f', '#c9d8a8', '#a9cdc6', '#f3e3b0', '#d9b8d4', '#f0b98a', '#b9c7e3'];
  for (const [side, rows] of [[-1, 4], [1, 2]]) for (let row = 0; row < rows; row++) {
    const z = side * (33 + row * 3.3), y = 1 + row * 1.5;
    const tier = new THREE.Mesh(new THREE.BoxGeometry(118, y, 3.3), new THREE.MeshStandardMaterial({color: row % 2 ? '#e3dcc8' : '#ece6d4', roughness: 1}));
    tier.position.set(0, y / 2, z); scene.add(tier);
    for (let x = -57; x <= 57; x += 2.7) seats.push({x: x + (random() - .5) * .8, y, z: z + (random() - .5) * .6, phase: random() * 6.28, size: .85 + random() * .3, shirt: shirts[Math.floor(random() * shirts.length)], skin: SKIN[Math.floor(random() * SKIN.length)]});
  }
  const blob = new THREE.SphereGeometry(1, 10, 8);
  const bodies = new THREE.InstancedMesh(blob, new THREE.MeshStandardMaterial({roughness: 1}), seats.length);
  const heads = new THREE.InstancedMesh(blob, new THREE.MeshStandardMaterial({roughness: 1}), seats.length);
  const color = new THREE.Color(), m = new THREE.Matrix4();
  seats.forEach((s, i) => {bodies.setColorAt(i, color.set(s.shirt)); heads.setColorAt(i, color.set(s.skin));});
  scene.add(bodies, heads);
  let level = .15;
  return {
    seats: seats.length,
    // Each fan carries its own beat forward, so a louder moment speeds the
    // bouncing up without anyone jumping to a different point in their hop.
    update(seconds, cheer) {
      level += (cheer - level) * (seconds > 0 ? Math.min(1, seconds * 2.5) : 1);
      const rate = 2.2 + level * 6, height = .1 + level * 1.1;
      for (let i = 0; i < seats.length; i++) {
        const s = seats[i];
        s.phase += seconds * rate;
        const hop = Math.max(0, Math.sin(s.phase)) * height;
        m.makeScale(.9 * s.size, 1.05 * s.size, .8 * s.size).setPosition(s.x, s.y + .9 * s.size + hop, s.z); bodies.setMatrixAt(i, m);
        m.makeScale(.6 * s.size, .6 * s.size, .6 * s.size).setPosition(s.x, s.y + 2.2 * s.size + hop, s.z); heads.setMatrixAt(i, m);
      }
      bodies.instanceMatrix.needsUpdate = heads.instanceMatrix.needsUpdate = true;
    },
  };
}

// Round little players: a big helmet with a face in it, short limbs, forward is +x.
let GEO;
function buildPlayer(scene, team, number, skin, labelTexture) {
  const curve = points => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p))), 14, .032, 6, false);
  GEO ??= {
    ball: new THREE.SphereGeometry(1, 18, 14), limb: new THREE.CapsuleGeometry(.13, .3, 4, 10), plate: new THREE.PlaneGeometry(.5, .5),
    mask: curve([[.22, -.17, .43], [.46, -.18, .27], [.55, -.18, 0], [.46, -.18, -.27], [.22, -.17, -.43]]),
    stripe: curve([[.36, .32, 0], [.2, .44, 0], [0, .49, 0], [-.25, .41, 0], [-.43, .2, 0]]),
  };
  const colors = team === 'home' ? HOME : AWAY;
  const mat = (color, roughness = 1) => new THREE.MeshStandardMaterial({color, roughness});
  const jersey = mat(colors.jersey), pants = mat(colors.pants), helmet = mat(colors.helmet, .45), skinMat = mat(skin), dark = mat('#2f2a26', .6), trim = mat('#fff1d6');
  const root = new THREE.Group(); scene.add(root);
  const body = new THREE.Group(); root.add(body);
  const part = (geo, material, parent, x, y, z, sx = 1, sy = sx, sz = sx) => {const m = new THREE.Mesh(geo, material); m.position.set(x, y, z); m.scale.set(sx, sy, sz); parent.add(m); return m;};
  const legs = [-1, 1].map(side => {
    const hip = new THREE.Group(); hip.position.set(0, .7, side * .2); body.add(hip);
    part(GEO.limb, pants, hip, 0, -.3, 0, 1.2, 1, 1.2);
    part(GEO.ball, trim, hip, .07, -.62, 0, .22, .12, .15);
    return hip;
  });
  part(GEO.ball, jersey, body, 0, 1.08, 0, .36, .44, .43);
  part(GEO.ball, jersey, body, 0, 1.36, 0, .34, .2, .62);
  const arms = [-1, 1].map(side => {
    const shoulder = new THREE.Group(); shoulder.position.set(0, 1.38, side * .53); body.add(shoulder);
    part(GEO.limb, jersey, shoulder, 0, -.24, 0);
    part(GEO.ball, skinMat, shoulder, 0, -.52, 0, .12);
    return shoulder;
  });
  const head = new THREE.Group(); head.position.y = 1.92; body.add(head);
  part(GEO.ball, helmet, head, 0, 0, 0, .47, .45, .47);
  part(GEO.ball, skinMat, head, .15, -.05, 0, .36, .33, .36);
  const blush = mat('#f0a08c');
  for (const side of [-1, 1]) {
    part(GEO.ball, dark, head, .49, -.02, side * .15, .03, .075, .05);
    part(GEO.ball, blush, head, .45, -.14, side * .25, .03, .045, .06);
  }
  part(GEO.mask, trim, head, 0, 0, 0); part(GEO.stripe, trim, head, 0, 0, 0);
  const numMat = new THREE.MeshBasicMaterial({map: labelTexture(number, '#fff1d6', null, 256, 256, 170), transparent: true, depthWrite: false, side: THREE.DoubleSide});
  for (const side of [-1, 1]) part(GEO.plate, numMat, body, side * .37, 1.1, 0).rotation.y = side * Math.PI / 2;
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(.6, 20), new THREE.MeshBasicMaterial({color: '#2f3d30', transparent: true, opacity: .22, depthWrite: false}));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = .03; root.add(shadow);
  return {root, body, head, legs, arms, phase: 0};
}

// Hodu and Bori host the opening from a small stage of their own, drawn over the
// field into the rectangle that `#overview-hosts` occupies on the page.
function buildBooth(hosts) {
  const booth = new THREE.Scene();
  booth.add(new THREE.HemisphereLight(0xfff7ed, 0xb9a48f, 2.1));
  const key = new THREE.DirectionalLight(0xfff3e5, 1.9); key.position.set(-3, 6, 8); booth.add(key);
  const camera = new THREE.PerspectiveCamera(24, 1, .5, 60);
  camera.position.set(0, 2.45, 10.6); camera.lookAt(0, 2.05, 0);
  for (const [who, x] of [['hodu', -.95], ['bori', .95]]) {
    const c = hosts[who];
    booth.add(c.root); c.root.visible = true; c.root.position.set(x, 0, 0); c.root.rotation.set(0, 0, 0);
    c.football.visible = who === 'bori';
    const shadow = new THREE.Mesh(new THREE.CircleGeometry(.75, 24), new THREE.MeshBasicMaterial({color: '#2f3d30', transparent: true, opacity: .2, depthWrite: false}));
    shadow.rotation.x = -Math.PI / 2; shadow.position.set(x, .01, 0); booth.add(shadow);
  }
  return {booth, camera};
}

const MOODS = {
  listen: [-.2, .06, -.3, 0, .32, 0, 0, 0, .3],
  idle: [-.2, .06, -.3, 0, 0, 0, 0, 0, .1],
  ask: [-.95, -.3, -2.1, -.05, .22, .2, 0, 0, .22],
  explain: [-.35, 1.7, -.45, 0, .16, 0, 0, 0, .12],
  wave: [-.1, 2.5, -.5, 0, 0, .06, 0, 0, 0],
  wow: [-.2, 2.5, -.2, -.14, 0, 0, .22, 7, 0],
  cheer: [-.2, 2.4, -.3, -.1, 0, 0, .16, 5, 0],
  pump: [-2.5, .3, -1.3, -.08, 0, 0, .1, 6, 0],
};
function poseHost(c, who, state, T, dt, reduced) {
  const [fwd, out, bend, nod, turn, tilt, hop, rate, face] = MOODS[state.mood] ?? MOODS.idle;
  const k = reduced || dt <= 0 ? 1 : 1 - Math.exp(-dt * 11), side = who === 'hodu' ? 1 : -1, live = reduced ? 0 : 1;
  const ease = (object, key, value) => {object[key] += (value - object[key]) * k;};
  const gesture = c.arms[0], other = c.arms[1], carrying = c.football.visible;
  const wag = live * (state.mood === 'wave' ? Math.sin(T * 8) * .32 : state.mood === 'explain' ? Math.sin(T * 3.1) * .12 : state.mood === 'pump' ? Math.abs(Math.sin(T * 6)) * .5 : 0);
  ease(gesture.rotation, 'x', fwd + (state.mood === 'pump' ? wag : 0)); ease(gesture.rotation, 'z', -(out + (state.mood === 'pump' ? 0 : wag)));
  ease(gesture.userData.elbow.rotation, 'x', bend);
  const both = (state.mood === 'wow' || state.mood === 'cheer') && !carrying;
  ease(other.rotation, 'x', carrying ? -.82 : -.2); ease(other.rotation, 'z', carrying ? -.25 : both ? 2.4 : -.06);
  ease(other.userData.elbow.rotation, 'x', -.3);
  const talking = live && state.talk > 0 ? 1 : 0;
  ease(c.body.position, 'y', live * (hop ? Math.abs(Math.sin(T * rate + side)) * hop : Math.sin(T * 2.1 + side) * .018 + talking * Math.abs(Math.sin(T * 10)) * .04));
  ease(c.head.rotation, 'x', nod + live * (state.mood === 'explain' ? Math.sin(T * 3.1) * .05 : 0) + talking * Math.sin(T * 10) * .03);
  ease(c.head.rotation, 'y', turn * side); ease(c.head.rotation, 'z', -tilt * side + live * Math.sin(T * .7 + side) * .02);
  ease(c.root.rotation, 'y', face * side);
  const blinkAt = (T + (side > 0 ? 0 : 1.7)) % 4.3, blink = live && blinkAt < .16 ? Math.sin(blinkAt / .16 * Math.PI) : 0, wide = state.mood === 'wow' ? 1.14 : 1;
  for (const eye of c.eyes) eye.scale.set(wide, wide * (1 - blink * .94), 1);
}

export function createGameOverview({doc, labelTexture, reduced, hosts = null, onCue = () => {}, onScene = () => {}}) {
  const $ = id => doc.querySelector('#overview-' + id);
  const panel = doc.querySelector('#game-overview');
  const homeScore = $('home'), awayScore = $('away');
  const note = $('note'), tries = $('tries'), pips = [1, 2, 3, 4].map(i => $('pip-' + i)), pipRow = $('pips'), rule = $('rule');
  const back = $('back'), nextLabel = $('next-label'), count = $('count'), header = $('header'), talk = $('talk'), pop = $('pop');
  const rows = [1, 2].map(i => ({row: $('line-' + i), who: $('who-' + i), text: $('text-' + i)}));
  const hostBox = $('hosts'), emotes = {hodu: $('emote-hodu'), bori: $('emote-bori')};
  const dots = PART1.map((_, i) => $('dot-' + (i + 1)));
  const more = $('more'), moreLabel = $('more-label'), skip = $('skip');
  const tags = [1, 2, 3].map(i => $('tag-' + i));
  const viewport = doc.documentElement;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#f6f1e7');
  scene.fog = new THREE.Fog('#f6f1e7', 90, 190);
  scene.add(new THREE.HemisphereLight(0xfff7ed, 0xa69787, 1.9));
  const sun = new THREE.DirectionalLight(0xfff3e5, 2.2); sun.position.set(-20, 40, 25); scene.add(sun);
  const theirZone = buildField(scene, labelTexture);
  const crowd = buildCrowd(scene);
  const players = roster();
  const runnerIndex = players.findIndex(p => p.role === 'runner');
  const plays = {kick: separate(kickoff(players), players, runnerIndex, .95 * 1.4), run: separate(choreograph(players, RUN), players, runnerIndex),
    run2: separate(choreograph(players, RUN2), players, runnerIndex), score: separate(choreograph(players, SCORE), players, runnerIndex)};
  const actors = players.map((p, i) => buildPlayer(scene, p.team, p.number, SKIN[(i * 7 + 3) % SKIN.length], labelTexture));
  const centerIndex = players.findIndex(p => p.role === 'center');
  const qbIndex = players.findIndex(p => p.role === 'qb');
  const kickerIndex = players.length - 1;
  const football = new THREE.Mesh(new THREE.SphereGeometry(.24, 16, 10), new THREE.MeshStandardMaterial({color: '#8a4f2f', roughness: .7}));
  scene.add(football);
  const diamond = new THREE.Mesh(new THREE.OctahedronGeometry(.42), new THREE.MeshBasicMaterial({color: '#ffcf68', fog: false}));
  scene.add(diamond);
  const coin = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, .16, 28), new THREE.MeshStandardMaterial({color: '#ffcf68', roughness: .35, metalness: .3, emissive: '#7a5a10', emissiveIntensity: .35}));
  coin.visible = false; scene.add(coin);
  const stage = hosts ? buildBooth(hosts) : null;
  const moods = {hodu: {mood: 'idle', talk: 0}, bori: {mood: 'idle', talk: 0}};

  // Teaching marks lie flat on the grass. Colors and dash styles match the
  // sideline lesson: solid blue start, dashed yellow target, gold 10-yard box.
  const mark = (w, d, color, x, z, opacity = 1, geo = new THREE.PlaneGeometry(w, d)) => {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({color, transparent: true, opacity, depthWrite: false, fog: false}));
    m.rotation.x = -Math.PI / 2; m.position.set(x, .06, z); scene.add(m); return m;
  };
  const ruler = mark(100, .9, '#c98a12', 0, 29.4);
  const tenBox = mark(10, 53.3, '#ffcf68', SPOT + 5, 0, .5);
  const startLine = mark(.4, 53.3, '#3b7fd9', SPOT, 0);
  const gained = mark(GAIN, 53.3, '#73ded0', SPOT + GAIN / 2, 0, .5);
  const target = new THREE.Group(); scene.add(target);
  for (let i = 0; i < 14; i++) target.add(mark(.45, 2.3, '#f2c230', 0, -24.7 + i * 3.8));
  const arrow = new THREE.Shape(); arrow.moveTo(1.6, 0); arrow.lineTo(-1, 2.1); arrow.lineTo(-.2, 0); arrow.lineTo(-1, -2.1); arrow.closePath();
  const arrows = Array.from({length: 7}, () => mark(0, 0, '#a84335', 0, 22.6, .8, new THREE.ShapeGeometry(arrow)));
  const trail = Array.from({length: 22}, () => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(.2, 8, 6), new THREE.MeshBasicMaterial({color: '#ffcf68', transparent: true, opacity: .8, fog: false}));
    scene.add(m); return m;
  });
  // Three dizzy stars circle whoever was just tackled; confetti falls after a score.
  const stars = Array.from({length: 3}, () => {
    const m = new THREE.Mesh(new THREE.OctahedronGeometry(.17), new THREE.MeshBasicMaterial({color: '#ffcf68', fog: false}));
    scene.add(m); return m;
  });
  const random = seeded(11), paper = ['#ffcf68', '#a84335', '#73ded0', '#fffaf0', '#f0a08c'];
  const confetti = Array.from({length: 70}, (_, i) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(.5, .3), new THREE.MeshBasicMaterial({color: paper[i % paper.length], side: THREE.DoubleSide, fog: false}));
    m.userData = {x: 42 + random() * 20, z: -4 + random() * 22, at: random() * 14, speed: 2.4 + random() * 2.2, spin: 2 + random() * 5};
    scene.add(m); return m;
  });

  const camera = new THREE.PerspectiveCamera(38, 1, .5, 700), probe = new THREE.PerspectiveCamera(38, 1, .5, 700);
  const look = new THREE.Vector3(), point = new THREE.Vector3(), right = new THREE.Vector3(), up = new THREE.Vector3(), ballFrom = new THREE.Vector3();
  let index = 0, elapsed = 0, waved = 0, fired = 0, popped = 0, reacted = 0, said = 0, popAt = null, shown = -1, frames = null, total = 0;
  let list = PART1, part = 1, extra = false, saidFrom = 0;
  // Level 3 borrows the stadium for the TV in the locker room: one run, with no lesson drawn over it.
  let onAir = null;
  const now = () => onAir ?? list[index];
  const time = () => reduced ? now().still : Math.min(elapsed, now().seconds);

  // ---------- Camera ----------
  function size() {return {w: viewport.clientWidth || 1, h: viewport.clientHeight || 1};}
  // Solves for the camera that keeps `points` inside the space between the
  // score and the dialogue, on any screen shape.
  function solve(points, direction) {
    const {w, h} = size(), short = h < 480, narrow = w <= 580;
    const head = header?.getBoundingClientRect?.(), foot = talk?.getBoundingClientRect?.();
    const top = ((head?.height ? head.top + 92 : short ? 100 : narrow ? 188 : 150) + (short ? 0 : now().top ?? 0)) / h;
    const bottom = (foot?.height ? h - foot.top + (short ? 8 : 100) : short ? 96 : narrow ? 300 : 270) / h;
    const y1 = 1 - 2 * top, y0 = -1 + 2 * bottom, sx = .92, sy = Math.max(.2, (y1 - y0) / 2), cy = (y1 + y0) / 2;
    const dir = new THREE.Vector3(...direction).normalize(), center = new THREE.Vector3();
    for (const p of points) center.add(point.set(...p)); center.divideScalar(points.length);
    probe.aspect = w / h; probe.updateProjectionMatrix();
    const tan = Math.tan(THREE.MathUtils.degToRad(probe.fov / 2));
    let d = 60;
    for (let i = 0; i < 30; i++) {
      probe.position.copy(center).addScaledVector(dir, d); probe.lookAt(center); probe.updateMatrixWorld();
      let x0 = Infinity, x1 = -Infinity, v0 = Infinity, v1 = -Infinity, behind = false;
      for (const p of points) {
        point.set(...p).applyMatrix4(probe.matrixWorldInverse); if (point.z > -1) behind = true;
        point.applyMatrix4(probe.projectionMatrix);
        x0 = Math.min(x0, point.x); x1 = Math.max(x1, point.x); v0 = Math.min(v0, point.y); v1 = Math.max(v1, point.y);
      }
      if (behind) {d *= 1.5; continue;}
      right.setFromMatrixColumn(probe.matrixWorld, 0); up.setFromMatrixColumn(probe.matrixWorld, 1);
      center.addScaledVector(right, (x0 + x1) / 2 * d * tan * probe.aspect * .8).addScaledVector(up, ((v0 + v1) / 2 - cy) * d * tan * .8);
      d *= 1 + (Math.max((x1 - x0) / 2 / sx, (v1 - v0) / 2 / sy) - 1) * .8;
    }
    return {position: center.clone().addScaledVector(dir, d), look: center, d};
  }
  function solveScene() {
    const {w, h} = size(), s = now(), keys = w / h < .8 ? s.tall : s.cam;
    frames = keys.map(([t, points, direction]) => ({t, ...solve(points, direction)}));
  }
  function layout() {const {w, h} = size(); camera.aspect = w / h; camera.updateProjectionMatrix(); solveScene(); if (shown >= 0) render(0);}
  function frameCamera(t) {
    let i = frames.length - 1;
    while (i > 0 && frames[i].t > t) i--;
    const a = frames[i], b = frames[Math.min(frames.length - 1, i + 1)], k = a === b ? 0 : smooth(a.t, b.t, t);
    camera.position.lerpVectors(a.position, b.position, k);
    look.lerpVectors(a.look, b.look, k);
    const d = mix(a.d, b.d, k);
    diamond.scale.setScalar(THREE.MathUtils.clamp(d / 45, .45, 1.6));
    scene.fog.near = d * 1.4; scene.fog.far = d * 1.4 + 200;
    camera.lookAt(look);
    // A slow sway keeps a held scene from looking like a photograph.
    if (!reduced) {right.setFromMatrixColumn(camera.matrixWorld, 0); camera.position.addScaledVector(right, Math.sin(waved * .45) * d * .012); camera.lookAt(look);}
    camera.updateMatrixWorld();
  }

  // ---------- Players and ball ----------
  function where(i, st) {
    const to = sample(plays[st.play][i], st.p);
    if (!st.from || st.k >= 1) return {x: to.x + st.dx, z: to.z, fall: to.fall, h: to.h};
    const from = sample(plays[st.from.play][i], st.from.p), k = smooth(0, 1, THREE.MathUtils.clamp(st.k * 1.3 - (i % 11) / 11 * .3, 0, 1));
    return {x: mix(from.x + st.from.dx, to.x + st.dx, k), z: mix(from.z, to.z, k), fall: mix(from.fall, to.fall, Math.min(1, k * 3))};
  }
  function poseActors(t, seconds) {
    const s = now(), st = s.stage?.(t), before = s.stage?.(Math.max(0, t - .1));
    const crouching = !!s.crouch?.(t), scored = (s.id === 'score' && st.p > SCORE.cross + .25) || s.id === 'turn';
    for (let i = 0; i < actors.length; i++) {
      const a = actors[i], pl = players[i];
      a.root.visible = !!st;
      if (!st) continue;
      const at = where(i, st), prev = where(i, before), home = pl.team === 'home';
      const speed = Math.hypot(at.x - prev.x, at.z - prev.z) * 10;
      a.root.position.set(at.x, 0, at.z);
      const enter = s.id === 'goal' && !reduced ? smooth(0, .4, t - (i % 11) * .06 - (home ? 0 : .5)) : 1;
      a.root.scale.setScalar(Math.max(.001, enter * (1 + .3 * Math.sin(enter * Math.PI)) * (s.scale ?? 1)));
      const facing = at.h ?? (speed > .4 ? Math.atan2(-(at.z - prev.z), at.x - prev.x) : home ? 0 : Math.PI);
      const turn = Math.atan2(Math.sin(facing - a.root.rotation.y), Math.cos(facing - a.root.rotation.y));
      a.root.rotation.y += turn * (seconds > 0 ? Math.min(1, seconds * 12) : 1);
      if (!reduced) a.phase += seconds * Math.min(9, speed) * 1.6;
      const live = reduced ? 0 : 1, lying = at.fall, up = 1 - lying, stride = Math.min(.9, speed * .12) * up, swing = live * Math.sin(a.phase) * stride;
      const lineman = ['line', 'center', 'end', 'dline', 'shed'].includes(pl.role), down = crouching && lineman && speed < .4 ? .4 : 0;
      const party = scored && home && i !== runnerIndex && !lying, sad = scored && !home && speed < .4 && !lying;
      const hop = party ? live * Math.abs(Math.sin(waved * 6.5 + i * 1.3)) * .55 : 0;
      a.legs[0].rotation.z = swing; a.legs[1].rotation.z = -swing;
      // Arms: up for a party, forward on the grass after a fall, otherwise swinging.
      a.arms[0].rotation.z = party ? 2.7 : mix(-swing * .8 + down * 1.4, 2.7, lying); a.arms[1].rotation.z = party ? 2.7 : mix(swing * .8 + down * 1.4, 2.7, lying);
      // A fallen player lies flat on their front with the head up, never under the grass.
      a.body.rotation.z = -(lying * 1.45 + down + Math.min(.25, speed * .03) * up + (sad ? .05 : 0));
      a.head.rotation.z = lying * .55 + (sad ? -.22 : down * .5);
      // A small breath keeps a held scene from looking frozen; runners bounce.
      const breath = live && speed < .4 && !lying ? Math.sin(waved * 2.2 + i * 1.7) * .035 : 0;
      a.body.position.y = lying * .32 + breath + hop + live * Math.abs(Math.sin(a.phase)) * stride * .16;
    }
    if (!st) return;
    const p = st.p;
    if (st.play === 'kick' && !st.from) {
      actors[kickerIndex].legs[1].rotation.z += (reduced ? 0 : 1.5) * bump(p, KICK.contact, .14);
      const reach = smooth(KICK.land - .9, KICK.land - .2, p) * (1 - smooth(KICK.land, KICK.land + .25, p));
      for (const arm of actors[runnerIndex].arms) arm.rotation.z += reach * 2.5;
    }
    if (st.play === 'score' && p > SCORE.stop) actors[runnerIndex].arms[1].rotation.z = Math.PI * .85 * (reduced ? 1 : smooth(3.6, 4, p));
  }
  function kickArc(k, out) {
    const catchAt = sample(plays.kick[runnerIndex], KICK.land);
    return out.set(mix(15, catchAt.x + .3, k), mix(.3, 1.6, k) + Math.sin(k * Math.PI) * 8, mix(0, catchAt.z, k));
  }
  function ballOf(st, out) {
    const tracks = plays[st.play], p = st.p, c = sample(tracks[centerIndex], p), qb = sample(tracks[qbIndex], p), r = sample(tracks[runnerIndex], p);
    if (st.play === 'kick') {
      if (p < KICK.contact) out.set(15, .3, 0);
      else if (p < KICK.land) kickArc((p - KICK.contact) / (KICK.land - KICK.contact), out);
      else out.set(r.x + .25, 1.55 - 1.2 * smooth(KICK.stop, KICK.stop + .35, p), r.z + .45);
    } else {
      const play = PLAYS[st.play];
      if (p <= 0) out.set(c.x + .7, .25, c.z);
      else if (p < .35) {const k = p / .35; out.set(mix(c.x + .7, qb.x + .4, k), .25 + .85 * k + Math.sin(k * Math.PI) * .4, mix(c.z, qb.z, k));}
      else if (p < .7) out.set(qb.x + .4, 1.1, qb.z);
      else if (play.tackled) out.set(r.x + .15, 1.1 - .8 * smooth(play.stop, play.stop + .35, p), r.z + .35);
      else if (p < play.stop) out.set(r.x + .15, 1.1, r.z + .35);
      else out.set(r.x, 1.1 + 1.05 * smooth(3.6, 4, p), r.z - .3);
    }
    out.x += st.dx; return out;
  }
  function placeBall(t) {
    const s = now(), st = s.stage?.(t);
    football.visible = diamond.visible = !!st;
    trail.forEach(m => {m.visible = false;});
    stars.forEach(m => {m.visible = false;});
    if (!st) return;
    ballOf(st, football.position);
    if (st.from && st.k < 1) football.position.lerpVectors(ballOf(st.from, ballFrom), football.position, smooth(0, 1, st.k));
    const big = s.scale ?? 1;
    football.scale.set(1.5 * big, big, big);
    if (st.play === 'kick' && !st.from) {
      const reached = (st.p - KICK.contact) / (KICK.land - KICK.contact);
      trail.forEach((m, i) => {const k = (i + .5) / trail.length; m.visible = reached > k && st.p < KICK.land + 1; if (m.visible) kickArc(k, m.position);});
    }
    diamond.position.set(football.position.x, football.position.y + (s.id === 'snap' && t > SNAP.go - .2 ? 1.1 : 2.2 * big), football.position.z);
    if (!reduced) diamond.rotation.y = waved * 1.8;
    // Dizzy stars over a runner who has just been brought down.
    const down = where(runnerIndex, st).fall;
    if (down > .9 && !(st.from && st.k > .15)) {
      const r = actors[runnerIndex].root, ahead = 1.7 * big;
      stars.forEach((m, i) => {
        const a = (reduced ? 0 : waved * 4) + i * 2.09;
        m.visible = true; m.scale.setScalar(big);
        m.position.set(r.position.x + Math.cos(r.rotation.y) * ahead + Math.cos(a) * .7 * big, 1.1 * big + Math.sin(a * 2) * .1, r.position.z - Math.sin(r.rotation.y) * ahead + Math.sin(a) * .7 * big);
        m.rotation.y = a;
      });
    }
  }

  // ---------- Marks, labels and text ----------
  // Remember the source text: the page translates it in place, so comparing with
  // textContent would rewrite (and re-measure) every label on every frame.
  const written = new Map();
  function write(el, text) {if (el && written.get(el) !== text) {written.set(el, text); el.textContent = text;}}
  function replay(el, name) {if (!el?.classList) return; el.classList.remove(name); void el.offsetWidth; el.classList.add(name);}
  function project(x, y, z) {
    point.set(x, y, z).project(camera);
    const {w, h} = size();
    return {off: point.z > 1 || Math.abs(point.x) > 1.02 || Math.abs(point.y) > 1.02, x: (point.x + 1) * w / 2, y: (1 - point.y) * h / 2, w};
  }
  function placeTag(el, text, x, y, z, kind) {
    if (!el) return;
    if (!text) {el.hidden = true; return;}
    const at = project(x, y, z);
    el.hidden = at.off;
    if (at.off) return;
    write(el, text);
    el.setAttribute('data-kind', kind);
    const half = Math.min(at.w / 2, (el.offsetWidth || 0) / 2 + 6);
    el.style.left = Math.min(at.w - half, Math.max(half, at.x)) + 'px';
    el.style.top = at.y + 'px';
  }
  const made = t => now().id === 'renew' && t >= NEW.made;
  // One try has been used once the first run of Part 2 is over.
  const used = t => now().id === 'down' && t >= DOWN.used || now().id === 'renew' && !made(t);
  function placeMarks(t) {
    const id = now().id, grow = (from, to) => reduced ? 1 : Math.max(.001, smooth(from, to, t));
    ruler.visible = id === 'field';
    if (ruler.visible) {const k = grow(.3, 1.8); ruler.scale.x = k; ruler.position.x = -50 + 50 * k;}
    // The other team's end zone glows while Bori names it as the goal.
    theirZone.material.emissive.set(id === 'goal' ? '#5a1f10' : '#000000');
    theirZone.material.emissiveIntensity = id === 'goal' ? (reduced ? .5 : .5 + .5 * Math.sin(waved * 4)) : 0;
    arrows.forEach((m, i) => {
      const x = -34 + ((i * 11 + (reduced ? 0 : waved * 9)) % 77);
      m.visible = id === 'goal' && (reduced || t > .9); m.position.x = x;
      m.material.opacity = .85 * Math.min(1, (x + 34) / 8, (43 - x) / 8);
    });
    // The coin toss that decides who kicks.
    coin.visible = id === 'kickoff' && !reduced && t < COIN;
    if (coin.visible) {
      const k = THREE.MathUtils.clamp((t - .25) / 1.05, 0, 1);
      coin.position.set(7, .2 + Math.sin(k * Math.PI) * 4.5, 3); coin.rotation.set(k * Math.PI * 7, 0, k * Math.PI * 3);
      coin.scale.setScalar(1.6 * (1 - smooth(COIN - .25, COIN, t)));
    }
    // Part 2 keeps the same line, box and target on the field for the whole series.
    const series = part === 2, from = made(t) ? SPOT + GAIN + GAIN2 : SPOT;
    tenBox.visible = series && (id !== 'aim' || reduced || t > .6);
    if (tenBox.visible) {const k = id === 'aim' ? grow(.6, 1.6) : made(t) ? grow(NEW.made, NEW.made + .7) : 1; tenBox.scale.x = k; tenBox.position.x = from + 5 * k;}
    target.visible = series && (id !== 'aim' || reduced || t > 1.6);
    target.position.x = from + 10;
    startLine.visible = id === 'return' && t > TACKLED + .5 || series;
    startLine.position.x = made(t) ? SPOT + GAIN + GAIN2 : used(t) ? SPOT + GAIN : SPOT;
    gained.visible = used(t);
    const falling = id === 'turn' || id === 'score' && t > .7 + SCORE.cross;
    for (const m of confetti) {
      const u = m.userData, fall = reduced ? u.at : (u.at + waved * u.speed) % 14;
      m.visible = falling; m.position.set(u.x + Math.sin(fall + u.at) * .8, 14 - fall, u.z);
      m.rotation.set(fall * u.spin * .4, fall * u.spin * .25, fall * u.spin * .3);
    }
  }
  function anchor(name) {
    const b = football.position, r = actors[runnerIndex].root.position, big = now().scale ?? 1;
    return name === 'ball' ? [b.x, b.y + 1.6, b.z] : name === 'runner' ? [r.x, 3.4 * big, r.z] : name === 'target' ? [SPOT + 10, 2, -3] : [SPOT, 3.6, 0];
  }
  function placeLabels(t) {
    const s = now(), id = s.id, st = s.stage?.(t), p = st?.p ?? 0, ball = football.position, r = actors[runnerIndex].root.position;
    let n = 0;
    const tag = (key, x, y, z, kind) => placeTag(tags[n++], ko(key), x, y, z, kind);
    if (id === 'field') {tag('l0_tag_100', 0, 0, 29.4, 'ball'); tag('l0_tag_endzone_any', -55, 0, 0, 'field'); tag('l0_tag_endzone_any', 55, 0, 0, 'field');}
    else if (id === 'goal') {tag('l0_tag_us11', -20, 6, -14, 'home'); if (t > .5 || reduced) tag('l0_tag_them11', 16, 6, -14, 'away'); if (t > 1.2 || reduced) tag('l0_tag_goal', 55, 0, 4, 'home');}
    else if (id === 'kickoff') {
      const kicker = actors[kickerIndex].root.position;
      if (t < COIN) {if (coin.visible) tag('l0_tag_coin', coin.position.x, coin.position.y + 2.2, coin.position.z, 'ball');}
      else if (p < KICK.contact + .25) tag('l0_tag_kicker', kicker.x, 4.6, kicker.z, 'away');
      else if (p < KICK.land) tag('l0_tag_ball', ball.x, ball.y + 3.2, ball.z, 'ball');
      else tag('l0_tag_catcher', r.x, 5.2, r.z, 'home');
    }
    else if (id === 'return') {if (t > TACKLED + .5) tag('l0_tag_start', SPOT, 0, 10, 'start'); else if (t < TACKLED) tag('l0_tag_catcher', r.x, 5.2, r.z, 'home');}
    else if (id === 'score') {if (p < SCORE.cross) tag('l0_tag_ball', ball.x, ball.y + 3.2, ball.z, 'ball'); tag('l0_tag_endzone', 55, 0, 13, 'away');}
    else if (id === 'aim') {if (t < 1.5 && !reduced) tag('l0_tag_start', SPOT, 0, 10, 'start'); else {tag('l0_tag_10', SPOT + 5, 0, -8, 'ball'); tag('l0_tag_target', SPOT + 10, 0, 8, 'goal');}}
    else if (id === 'snap') {if (t > SNAP.set && p < SNAP.hold) tag('l0_tag_ball', ball.x, ball.y + 1.5, ball.z, 'ball');}
    else if (id === 'down') {if (used(t)) {if (reduced || t > DOWN.used + 1.5) tag('l0_tag_gain4', SPOT + GAIN / 2, 0, -6.5, 'gain'); if (t > DOWN.reset) tag('l0_tag_next', SPOT + GAIN, 0, 9, 'start'); else tag('l0_tag_target', SPOT + 10, 0, 8, 'goal');}}
    else if (id === 'renew') {if (!made(t)) tag('l0_tag_target', SPOT + 10, 0, 8, 'goal'); else if (t > NEW.made + .8) tag('l0_tag_10', SPOT + GAIN + GAIN2 + 5, 0, -8, 'ball');}
    for (; n < tags.length; n++) placeTag(tags[n], '');
    if (pop && popAt) {
      const at = project(...anchor(popAt.where));
      pop.style.left = Math.min(at.w - 60, Math.max(60, at.x)) + 'px'; pop.style.top = at.y + 'px';
      if (elapsed - popAt.at > 1.5) {pop.hidden = true; popAt = null;}
    }
  }
  // The lines on the card: the scene's own pair, or its optional extra question.
  const script = () => extra ? ASK : now().lines;
  function setLines() {
    const s = now();
    rows.forEach(({row, who, text}, i) => {
      const speaker = script()[i][0];
      write(who, ko('l0_who_' + speaker)); write(text, ko(extra ? `l0_${s.id}_${i ? 'a' : 'q'}` : `l0_${s.id}_${i + 1}`));
      row?.setAttribute('data-who', speaker);
      row?.classList?.remove?.('shown');
    });
    if (more) more.hidden = !s.more || extra;
  }
  function setText() {
    if (shown === index) return;
    shown = index;
    const s = now(), last = index === list.length - 1;
    panel.dataset.beat = s.id; panel.dataset.part = String(part);
    setLines();
    if (back) back.disabled = index === 0;
    write(nextLabel, ko(last ? (part === 1 ? 'l0_play' : 'l0_train') : index === 0 && part === 1 ? 'l0_start' : 'l0_next'));
    write(skip, ko(part === 1 ? 'l0_skip' : 'l0_skip2'));
    write(moreLabel, ko('l0_more'));
    write(count, `${index + 1} / ${list.length}`);
    dots.forEach((d, i) => {if (d) d.hidden = i >= list.length; d?.classList?.toggle?.('on', i === index); d?.classList?.toggle?.('done', i < index);});
  }
  function emote(who, sign) {
    const el = emotes[who];
    if (!el) return;
    el.hidden = !sign; write(el, sign);
    if (sign) replay(el, 'pop');
  }
  // Lines land one after the other; the hosts stand and react to match.
  function speak(t) {
    const s = now(), lines = script(), due = reduced ? lines.length : Math.min(lines.length, 1 + Math.floor((elapsed - saidFrom) / SAY));
    for (; said < due; said++) {
      const [who, mood, sign] = lines[said], other = who === 'hodu' ? 'bori' : 'hodu';
      moods[who].mood = mood; moods[who].talk = 1.4; if (said === 0) moods[other].mood = 'listen'; else if (moods[other].mood === 'ask') moods[other].mood = 'listen';
      emote(who, sign);
      rows[said].row?.classList?.add?.('shown');
      if (!reduced || said === 0) onCue('dialogue', {speaker: who});
    }
    const reactions = s.react ?? [];
    for (; reacted < reactions.length && (reduced || t >= reactions[reacted][0]); reacted++) {
      const [, who, mood, sign] = reactions[reacted];
      moods[who].mood = mood; emote(who, sign);
    }
  }
  function render(seconds) {
    const t = time(), s = now(), st = s.stage?.(t), p = st?.p ?? 0;
    setText();
    speak(t);
    const cues = s.cues ?? [];
    if (reduced) {if (!fired && cues.length) onCue(cues.filter(([at]) => at <= t).at(-1)?.[1] ?? cues[0][1]); fired = cues.length;}
    else while (fired < cues.length && t >= cues[fired][0]) onCue(cues[fired++][1]);
    const pops = reduced ? [] : s.pops ?? [];
    while (popped < pops.length && t >= pops[popped][0]) {
      const [, key, place] = pops[popped++];
      popAt = {where: place, at: elapsed};
      if (pop) {pop.hidden = false; write(pop, ko(key)); replay(pop, 'pop');}
    }
    const scored = s.id === 'turn' || s.id === 'score' && p >= SCORE.cross;
    if (homeScore) homeScore.textContent = scored ? '6' : '0';
    if (awayScore) awayScore.textContent = '0';
    panel.classList?.toggle?.('scored', scored);
    panel.classList?.toggle?.('waiting', reduced || elapsed >= Math.max(s.seconds, saidFrom + SAY * 2));
    if (note) {
      const counting = part === 2 && (s.id !== 'aim' || reduced || t > 1.9), fresh = made(t), spent = used(t);
      note.hidden = !counting && s.id !== 'score';
      if (pipRow) pipRow.hidden = !counting;
      pips.forEach((pip, i) => {pip?.classList?.toggle?.('used', counting && spent && i === 0); pip?.classList?.toggle?.('now', s.id === 'renew' && spent && i === 1);});
      note.classList?.toggle?.('fresh', fresh || s.id === 'aim');
      write(tries, ko(!counting ? 'l0_later' : fresh ? 'l0_renewed' : spent ? 'l0_note_3' : 'l0_note_4'));
      if (rule) rule.hidden = s.id !== 'renew';
    }
    const moving = t < s.seconds ? seconds : 0;
    poseActors(t, moving);
    placeBall(t);
    crowd.update(reduced ? 0 : seconds, s.cheer?.(t) ?? .15);
    frameCamera(t);
    placeMarks(t);
    placeLabels(t);
    if (hosts) for (const who of ['hodu', 'bori']) {moods[who].talk = Math.max(0, moods[who].talk - seconds); poseHost(hosts[who], who, moods[who], waved, seconds, reduced);}
  }
  function enter(i, via) {
    index = i; elapsed = 0; fired = popped = reacted = said = 0; popAt = null; extra = false; saidFrom = 0;
    for (const a of actors) a.phase = 0;
    if (pop) pop.hidden = true;
    for (const {row} of rows) row?.classList?.remove?.('shown');
    for (const who of ['hodu', 'bori']) {moods[who].mood = 'listen'; emote(who, '');}
    setText();
    solveScene();
    render(0);
    onScene({scene: now().id, index: i + 1, via, part});
  }
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(layout).observe(viewport);
  const tv = {camera: new THREE.PerspectiveCamera(30, 16 / 9, .5, 700), target: null, scene: {id: 'tv', seconds: 99, stage: t => hold('run', t), crouch: t => t <= 0}};
  return {
    // Draws one moment of the TV play into a texture. The ball gets no marker: nobody in the locker can find it.
    televise(renderer, p, seconds) {
      tv.target ??= new THREE.WebGLRenderTarget(960, 540, {type: THREE.HalfFloatType, samples: 4});
      const page = part; onAir = tv.scene; part = 0;
      waved += seconds; poseActors(p, seconds); placeBall(p); placeMarks(p); diamond.visible = false; crowd.update(reduced ? 0 : seconds, .3);
      onAir = null; part = page;
      const x = SPOT + 1 + Math.min(5, p * 1.6);
      tv.camera.position.set(x, 13, 40); tv.camera.lookAt(x, 0, 0); scene.fog.near = 90; scene.fog.far = 260;
      const before = renderer.getRenderTarget(); renderer.setRenderTarget(tv.target); renderer.render(scene, tv.camera); renderer.setRenderTarget(before);
      return tv.target.texture;
    },
    camera, scene, layout, fans: crowd.seats,
    get index() {return index;},
    get id() {return now().id;},
    get part() {return part;},
    get length() {return list.length;},
    get asking() {return extra;},
    get ball() {return football.position.toArray().map(v => Math.round(v * 100) / 100);},
    // Seconds into the current scene, and seconds since the opening began.
    get elapsed() {return elapsed;},
    get total() {return total;},
    get waiting() {return reduced || elapsed >= now().seconds;},
    mood: who => moods[who].mood,
    // Plays the current scene and holds its last frame. It never turns the page.
    step(seconds) {elapsed += seconds; waved += seconds; total += seconds; render(seconds);},
    // Draws Hodu and Bori over the field, inside the page's host rectangle.
    drawHosts(renderer) {
      const area = stage && hostBox?.getBoundingClientRect?.();
      if (!area?.width) return;
      const {w, h} = size();
      stage.camera.aspect = area.width / area.height; stage.camera.updateProjectionMatrix();
      renderer.autoClear = false; renderer.clearDepth(); renderer.setScissorTest(true);
      renderer.setViewport(area.left, h - area.bottom, area.width, area.height); renderer.setScissor(area.left, h - area.bottom, area.width, area.height);
      renderer.render(stage.booth, stage.camera);
      renderer.setScissorTest(false); renderer.setViewport(0, 0, w, h); renderer.autoClear = true;
    },
    // Turns the page; returns true when there is nothing left to show.
    next() {if (index === list.length - 1) return true; onCue('stop'); enter(index + 1, 'next'); return false;},
    back() {if (index === 0) return; onCue('stop'); enter(index - 1, 'back');},
    // Hodu asks the scene's extra question; Bori answers on the same card.
    ask() {
      if (!now().more || extra) return false;
      extra = true; said = 0; saidFrom = elapsed;
      setLines(); render(0);
      return true;
    },
    open(which = 1) {
      part = which === 2 ? 2 : 1; list = PARTS[part - 1];
      total = waved = 0; shown = -1;
      panel.hidden = false;
      const {w, h} = size(); camera.aspect = w / h; camera.updateProjectionMatrix();
      enter(0, 'open');
    },
    close() {
      panel.hidden = true;
      for (const tag of tags) if (tag) tag.hidden = true;
      if (pop) pop.hidden = true;
      onCue('stop');
    },
  };
}
