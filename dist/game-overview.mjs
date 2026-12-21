import * as THREE from './vendor/three.module.js';
import {ko} from './rookie-copy.mjs';

// L0 · Welcome to Football. Eight short scenes with 22 players on a regulation
// field, staged in their own scene graph so the practice field stays untouched.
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
const SPOT = -25, GAIN = 4;
const KICK = {contact: .9, land: 3.2, stop: 6};
// Plays are authored around the 12-yard line (ball at x = 38) and shifted.
const RUN = {path: [[0, 34, -1.4], [.7, 34.6, -.6], [1.4, 37, 1], [2.1, 39.8, 2.2], [2.6, 42, 3]], stop: 2.6, tackled: true, shift: SPOT - 38, seconds: 5};
const SCORE = {path: [[0, 34, -1.4], [.7, 34.6, -.6], [1.4, 37.6, 2.4], [2.1, 41, 6.5], [2.7, 45, 8], [3.35, 50.6, 8.5], [3.9, 53, 8.2], [4.6, 54, 8]], stop: 3.6, cross: 3.35, shift: 0, seconds: 8};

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
// On the four-yard run the middle linebackers meet the runner instead of missing.
const TACKLERS = {'56': {delay: 1.5, speed: 4.6, dive: 2.35}, '52': {delay: 1.6, speed: 4.6}, '50': {delay: 1.9, speed: 4}, '31': {delay: 1.6, speed: 4}, '27': {role: 'pursue', dive: 0, delay: 1.6, speed: 4}};

// Precompute every path at 30 Hz so each scene is deterministic: going back,
// pausing and reduced motion all read the same frames.
function choreograph(players, play) {
  const frames = Math.ceil(play.seconds / STEP) + 1;
  const cast = players.map(p => play.tackled && TACKLERS[p.number] ? {...p, ...TACKLERS[p.number]} : p);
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

function sample(track, p) {
  if (p <= 0) return track[0];
  const at = p / STEP, i = Math.min(track.length - 2, Math.floor(at)), k = Math.min(1, at - i);
  const a = track[i], b = track[i + 1];
  return {x: mix(a.x, b.x, k), z: mix(a.z, b.z, k), fall: mix(a.fall, b.fall, k)};
}

// ---------- Scenes ----------
// seconds: length of the motion before the scene holds.
// clock:   play time (seconds after the play's start) for scene time t.
// still:   the one frame shown with reduced motion.
// cues:    [scene time, sound].
// scale:   enlarges players in the wide shots so they stay readable.
// cam:     keyframes [time, box to keep in view, view direction]; `tall` replaces
//          it on portrait screens, where the field runs up the screen.
const box = (x0, x1, z0, z1, h = 2.5) => [x0, x1].flatMap(x => [z0, z1].flatMap(z => [[x, 0, z], [x, h, z]]));
const FIELD = box(-60, 60, -27, 31, 0), HIGH = [0, 1, .95], SIDE = [.05, .42, 1], UP = [-.42, 1, 0], BEHIND = [-1, .62, 0];
const LINEUP = box(SPOT - 7, SPOT + 7, -5, 5, 4), CLOSE = box(SPOT - 6, SPOT + 3, -2.6, 2.6, 4.4), OVER = [-.35, .62, 1], SERIES = box(SPOT - 6, SPOT + 12, -7, 8);
export const SCENES = [
  {id: 'field', seconds: 2.6, still: 2.6, cam: [[0, box(-60, 60, -27, 31, 14), [0, .7, 1]], [2.6, FIELD, HIGH]], tall: [[0, FIELD, UP]]},
  {id: 'ten', seconds: 3.6, still: 3.6, cam: [[0, box(-36, -4, -27, 27, 0), HIGH], [1.3, box(-36, -4, -27, 27, 0), HIGH], [2.7, FIELD, HIGH]], tall: [[0, box(-40, 0, -27, 27, 0), UP], [1.3, box(-40, 0, -27, 27, 0), UP], [2.7, FIELD, UP]]},
  {id: 'teams', seconds: 1.8, still: 1.8, play: 'kick', scale: 1.8, clock: () => 0, cam: [[0, box(-47, 24, -24, 24), [0, .8, 1]]], tall: [[0, box(-47, 24, -24, 24), UP]]},
  {id: 'kickoff', seconds: 6.9, still: 4.2, play: 'kick', scale: 1.4, clock: t => t, cues: [[KICK.contact, 'snap'], [KICK.land, 'pass_catch'], [KICK.stop, 'tackle'], [KICK.stop + .25, 'down_end']],
    cam: [[0, box(-4, 24, -14, 14), SIDE], [KICK.contact, box(-4, 24, -14, 14), SIDE], [1.9, box(-32, 6, -12, 14, 12), SIDE], [2.9, box(-49, -14, -12, 14), SIDE], [4, box(-49, -14, -12, 14), SIDE], [6, box(-36, -12, -9, 11), SIDE]],
    tall: [[0, box(-2, 24, -14, 14), UP], [KICK.contact, box(-2, 24, -14, 14), UP], [2.6, box(-49, -14, -14, 14), UP], [4, box(-49, -14, -14, 14), UP], [6, box(-36, -10, -11, 13), UP]]},
  {id: 'snap', seconds: 3.6, still: 2.1, play: 'run', clock: t => Math.max(0, t - 1.5) * .32, cues: [[1.5, 'snap']], cam: [[0, LINEUP, OVER], [1.4, CLOSE, OVER]], tall: [[0, LINEUP, OVER], [1.4, CLOSE, OVER]]},
  {id: 'tackle', seconds: 5, still: 5, play: 'run', clock: t => Math.max(0, t - .7), cues: [[.7, 'snap'], [.7 + RUN.stop, 'tackle'], [1 + RUN.stop, 'down_end']], cam: [[0, SERIES, [.05, .6, 1]]], tall: [[0, SERIES, [.05, .6, 1]]]},
  {id: 'score', seconds: 5.6, still: 5.6, play: 'score', clock: t => Math.max(0, t - .7), cues: [[.7, 'snap'], [.7 + SCORE.cross, 'touchdown']],
    cam: [[0, box(31, 51, -6, 10), SIDE], [1.6, box(31, 51, -4, 12), SIDE], [4.2, box(44, 60, 0, 14), SIDE]], tall: [[0, box(31, 54, -7, 11), BEHIND], [4.2, box(44, 60, 1, 14), BEHIND]]},
  {id: 'turn', seconds: 2.4, still: 2.4, play: 'score', clock: () => 6, cam: [[0, box(48, 58, 4, 12), SIDE], [2.2, box(26, 62, -16, 20), HIGH]], tall: [[0, box(48, 58, 4, 12), BEHIND], [2.2, box(26, 62, -18, 20), UP]]},
];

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
}

function buildPlayer(scene, team, number, labelTexture) {
  const colors = team === 'home' ? HOME : AWAY;
  const root = new THREE.Group(); scene.add(root);
  const body = new THREE.Group(); root.add(body);
  const jersey = new THREE.MeshStandardMaterial({color: colors.jersey, roughness: 1});
  const pants = new THREE.MeshStandardMaterial({color: colors.pants, roughness: 1});
  const helmet = new THREE.MeshStandardMaterial({color: colors.helmet, roughness: .5});
  const legs = [-1, 1].map(side => {
    const hip = new THREE.Group(); hip.position.set(0, .95, side * .2); body.add(hip);
    const leg = new THREE.Mesh(new THREE.BoxGeometry(.26, .95, .26), pants); leg.position.y = -.47; hip.add(leg);
    return hip;
  });
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(.36, .5, 4, 10), jersey); torso.position.y = 1.42; torso.scale.set(.75, 1, 1.15); body.add(torso);
  const arms = [-1, 1].map(side => {
    const shoulder = new THREE.Group(); shoulder.position.set(0, 1.72, side * .48); body.add(shoulder);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(.2, .7, .2), jersey); arm.position.y = -.33; shoulder.add(arm);
    return shoulder;
  });
  const head = new THREE.Mesh(new THREE.SphereGeometry(.31, 16, 12), helmet); head.position.y = 2.08; body.add(head);
  const tx = labelTexture(number, '#fff1d6', null, 256, 256, 170);
  const numMat = new THREE.MeshBasicMaterial({map: tx, transparent: true, depthWrite: false, side: THREE.DoubleSide});
  for (const side of [-1, 1]) {
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(.55, .55), numMat);
    plate.position.set(side * .29, 1.48, 0); plate.rotation.y = side * Math.PI / 2; body.add(plate);
  }
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(.55, 20), new THREE.MeshBasicMaterial({color: '#2f3d30', transparent: true, opacity: .22, depthWrite: false}));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = .03; root.add(shadow);
  return {root, body, legs, arms, phase: 0};
}

export function createGameOverview({doc, labelTexture, reduced, onCue = () => {}, onScene = () => {}}) {
  const $ = id => doc.querySelector('#overview-' + id);
  const panel = doc.querySelector('#game-overview');
  const caption = $('caption'), speaker = $('speaker'), homeScore = $('home'), awayScore = $('away');
  const note = $('note'), down = $('down'), tries = $('tries');
  const back = $('back'), nextLabel = $('next-label'), count = $('count');
  const dots = SCENES.map((_, i) => $('dot-' + (i + 1)));
  const tags = [1, 2, 3].map(i => $('tag-' + i));
  const viewport = doc.documentElement;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#f6f1e7');
  scene.fog = new THREE.Fog('#f6f1e7', 90, 190);
  scene.add(new THREE.HemisphereLight(0xfff7ed, 0xa69787, 1.9));
  const sun = new THREE.DirectionalLight(0xfff3e5, 2.2); sun.position.set(-20, 40, 25); scene.add(sun);
  buildField(scene, labelTexture);
  const players = roster();
  const plays = {kick: kickoff(players), run: choreograph(players, RUN), score: choreograph(players, SCORE)};
  const actors = players.map(p => buildPlayer(scene, p.team, p.number, labelTexture));
  const runnerIndex = players.findIndex(p => p.role === 'runner');
  const centerIndex = players.findIndex(p => p.role === 'center');
  const qbIndex = players.findIndex(p => p.role === 'qb');
  const football = new THREE.Mesh(new THREE.SphereGeometry(.24, 16, 10), new THREE.MeshStandardMaterial({color: '#8a4f2f', roughness: .7}));
  football.scale.set(1.5, 1, 1); scene.add(football);
  const diamond = new THREE.Mesh(new THREE.OctahedronGeometry(.42), new THREE.MeshBasicMaterial({color: '#ffcf68', fog: false}));
  scene.add(diamond);

  // Teaching marks lie flat on the grass. Colors and dash styles match the
  // sideline lesson: solid blue start, dashed yellow target.
  const mark = (w, d, color, x, z, opacity = 1) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({color, transparent: true, opacity, depthWrite: false, fog: false}));
    m.rotation.x = -Math.PI / 2; m.position.set(x, .06, z); scene.add(m); return m;
  };
  const ruler = mark(100, .9, '#c98a12', 0, 29.4);
  const boxes = Array.from({length: 10}, (_, i) => mark(9.5, 52.4, i === 2 ? '#ffcf68' : '#fff3c4', -45 + i * 10, 0, i === 2 ? .72 : .4));
  const startLine = mark(.4, 53.3, '#3b7fd9', SPOT, 0);
  const nextLine = mark(.4, 53.3, '#3b7fd9', SPOT + GAIN, 0);
  const gained = mark(GAIN, 53.3, '#73ded0', SPOT + GAIN / 2, 0, .42);
  const target = new THREE.Group(); scene.add(target);
  for (let i = 0; i < 14; i++) target.add(mark(.45, 2.3, '#f2c230', SPOT + 10, -24.7 + i * 3.8));
  const trail = Array.from({length: 22}, () => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(.2, 8, 6), new THREE.MeshBasicMaterial({color: '#ffcf68', transparent: true, opacity: .8, fog: false}));
    scene.add(m); return m;
  });

  const camera = new THREE.PerspectiveCamera(38, 1, .5, 700), probe = new THREE.PerspectiveCamera(38, 1, .5, 700);
  const look = new THREE.Vector3(), point = new THREE.Vector3(), right = new THREE.Vector3(), up = new THREE.Vector3();
  let index = 0, elapsed = 0, waved = 0, fired = 0, shown = -1, frames = null, total = 0;
  const now = () => SCENES[index];
  const time = () => reduced ? now().still : Math.min(elapsed, now().seconds);

  // ---------- Camera ----------
  function size() {return {w: viewport.clientWidth || 1, h: viewport.clientHeight || 1};}
  // Solves for the camera that keeps `points` inside the space between the
  // score and the caption, on any screen shape.
  function solve(points, direction) {
    const {w, h} = size(), short = h < 480, narrow = w <= 580;
    const top = (short ? 100 : narrow ? 180 : 140) / h, bottom = (short ? 78 : narrow ? 200 : 165) / h;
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
    camera.lookAt(look); camera.updateMatrixWorld();
  }

  // ---------- Players and ball ----------
  function poseActors(p, t, seconds) {
    const s = now(), track = plays[s.play];
    for (let i = 0; i < actors.length; i++) {
      const a = actors[i], pl = players[i];
      a.root.visible = !!track;
      if (!track) continue;
      const at = sample(track[i], p), prev = sample(track[i], Math.max(0, p - .1));
      const speed = Math.hypot(at.x - prev.x, at.z - prev.z) * 10;
      a.root.position.set(at.x, 0, at.z);
      const enter = s.id === 'teams' && !reduced ? smooth(0, .35, t - (i % 11) * .06 - (pl.team === 'away' ? .5 : 0)) : 1;
      a.root.scale.setScalar(Math.max(.001, enter * (s.scale ?? 1)));
      a.root.rotation.y = speed > .4 ? Math.atan2(-(at.z - prev.z), at.x - prev.x) : pl.team === 'home' ? 0 : Math.PI;
      if (!reduced) a.phase += seconds * Math.min(9, speed) * 1.6;
      const swing = reduced ? 0 : Math.sin(a.phase) * Math.min(.9, speed * .12);
      a.legs[0].rotation.z = swing; a.legs[1].rotation.z = -swing;
      a.arms[0].rotation.z = -swing * .8; a.arms[1].rotation.z = swing * .8;
      const stance = s.play !== 'kick' && p <= 0 && pl.role !== 'qb' && pl.role !== 'runner' && pl.team === 'home' ? .35 : 0;
      a.body.rotation.z = -(at.fall * 1.35 + stance + Math.min(.25, speed * .03));
      // A small breath keeps a held scene from looking frozen.
      const breath = reduced || speed > .4 || at.fall ? 0 : Math.sin(waved * 2.2 + i * 1.7) * .035;
      a.body.position.y = -at.fall * .5 + breath;
    }
    if (s.play === 'score' && p > SCORE.stop) actors[runnerIndex].arms[1].rotation.z = Math.PI * .85 * (reduced ? 1 : smooth(3.6, 4, p));
  }
  function kickArc(k, out) {
    const catchAt = sample(plays.kick[runnerIndex], KICK.land);
    return out.set(mix(15, catchAt.x + .3, k), mix(.3, 1.4, k) + Math.sin(k * Math.PI) * 8, mix(0, catchAt.z, k));
  }
  function placeBall(p) {
    const s = now(), shownBall = !!s.play;
    football.visible = diamond.visible = shownBall;
    trail.forEach(m => {m.visible = false;});
    if (!shownBall) return;
    const c = actors[centerIndex].root.position, qb = actors[qbIndex].root.position, r = actors[runnerIndex].root.position;
    if (s.play === 'kick') {
      if (p < KICK.contact) football.position.set(15, .3, 0);
      else if (p < KICK.land) kickArc((p - KICK.contact) / (KICK.land - KICK.contact), football.position);
      else football.position.set(r.x + .2, 1.35 - .9 * smooth(KICK.stop, KICK.stop + .35, p), r.z + .4);
      const reached = (p - KICK.contact) / (KICK.land - KICK.contact);
      trail.forEach((m, i) => {const k = (i + .5) / trail.length; m.visible = reached > k && p < KICK.land + 1; if (m.visible) kickArc(k, m.position);});
    } else if (p <= 0) football.position.set(c.x + .7, .25, c.z);
    else if (p < .35) {const k = p / .35; football.position.set(mix(c.x + .7, qb.x + .4, k), .25 + 1.1 * k + Math.sin(k * Math.PI) * .4, mix(c.z, qb.z, k));}
    else if (p < .7) football.position.set(qb.x + .4, 1.35, qb.z);
    else if (s.play === 'run') football.position.set(r.x + .15, 1.35 - .95 * smooth(RUN.stop, RUN.stop + .35, p), r.z + .35);
    else if (p < SCORE.stop) football.position.set(r.x + .15, 1.35, r.z + .35);
    else football.position.set(r.x, 1.35 + 1.1 * smooth(3.6, 4, p), r.z - .3);
    diamond.position.set(football.position.x, football.position.y + (s.id === 'snap' ? 1.1 : 2.2), football.position.z);
    if (!reduced) diamond.rotation.y = waved * 1.8;
  }

  // ---------- Marks, labels and text ----------
  // Remember the source text: the page translates it in place, so comparing with
  // textContent would rewrite (and re-measure) every label on every frame.
  const written = new Map();
  function write(el, text) {if (el && written.get(el) !== text) {written.set(el, text); el.textContent = text;}}
  function placeTag(el, text, x, y, z, kind) {
    if (!el) return;
    if (!text) {el.hidden = true; return;}
    point.set(x, y, z).project(camera);
    const off = point.z > 1 || Math.abs(point.x) > 1.02 || Math.abs(point.y) > 1.02;
    el.hidden = off;
    if (off) return;
    write(el, text);
    el.setAttribute('data-kind', kind);
    const {w, h} = size(), half = Math.min(w / 2, (el.offsetWidth || 0) / 2 + 6);
    el.style.left = Math.min(w - half, Math.max(half, (point.x + 1) * w / 2)) + 'px';
    el.style.top = (1 - point.y) * h / 2 + 'px';
  }
  function placeMarks(t, p) {
    const id = now().id, stopped = id === 'tackle' && p > RUN.stop + .5;
    ruler.visible = id === 'field';
    if (ruler.visible) {const k = reduced ? 1 : Math.max(.001, smooth(.3, 1.8, t)); ruler.scale.x = k; ruler.position.x = -50 + 50 * k;}
    boxes.forEach((m, i) => {
      const order = i < 2 ? i : i - 1;
      m.visible = id === 'ten' && (i === 2 || reduced || t > 1.7 + order * .18);
    });
    startLine.visible = id === 'tackle' && !stopped;
    nextLine.visible = gained.visible = stopped;
    target.visible = id === 'tackle';
  }
  function placeLabels(t, p) {
    const id = now().id, ball = football.position, r = actors[runnerIndex].root.position, qb = actors[qbIndex].root.position;
    const set = (i, key, x, y, z, kind) => placeTag(tags[i], key && ko(key), x, y, z, kind);
    let used = 0;
    const tag = (key, x, y, z, kind) => set(used++, key, x, y, z, kind);
    if (id === 'field') {tag('l0_tag_100', 0, 0, 29.4, 'ball'); tag('l0_tag_endzone_any', -55, 0, 0, 'field'); tag('l0_tag_endzone_any', 55, 0, 0, 'field');}
    else if (id === 'ten') tag('l0_tag_10', SPOT, 0, 4, 'ball');
    else if (id === 'teams') {tag('l0_tag_home11', -20, 6, -14, 'home'); if (t > .5 || reduced) tag('l0_tag_away11', 14, 6, -14, 'away');}
    else if (id === 'kickoff') {if (p < KICK.land) tag('l0_tag_ball', ball.x, ball.y + 3.2, ball.z, 'ball'); else tag('l0_tag_offense', r.x, 4.8, r.z, 'home');}
    else if (id === 'snap') {tag('l0_tag_qb', qb.x - .4, 3.1, qb.z, 'home'); if (ball.x - qb.x > 1.6) tag('l0_tag_ball', ball.x, ball.y + 1.6, ball.z, 'ball');}
    else if (id === 'tackle') {tag('l0_tag_target', SPOT + 10, 0, 4, 'goal'); if (p > RUN.stop + .5) tag('l0_tag_next', SPOT + GAIN, 0, 11, 'start');}
    else if (id === 'score') {if (p < SCORE.cross) tag('l0_tag_ball', ball.x, ball.y + 3.2, ball.z, 'ball'); tag('l0_tag_endzone', 55, 0, 13, 'away');}
    for (; used < 3; used++) placeTag(tags[used], '');
  }
  function setText() {
    if (shown === index) return;
    shown = index;
    const id = now().id;
    panel.dataset.beat = id;
    caption.textContent = ko('l0_c_' + id);
    if (speaker) {speaker.hidden = id !== 'turn'; speaker.textContent = ko('l0_bori');}
    if (back) back.disabled = index === 0;
    if (nextLabel) nextLabel.textContent = ko(index === SCENES.length - 1 ? 'l0_play' : 'l0_next');
    if (count) count.textContent = `${index + 1} / ${SCENES.length}`;
    dots.forEach((d, i) => {d?.classList?.toggle?.('on', i === index); d?.classList?.toggle?.('done', i < index);});
  }
  function render(seconds) {
    const t = time(), s = now(), p = s.clock ? s.clock(t) : 0;
    setText();
    const cues = s.cues ?? [];
    if (reduced) {if (!fired && cues.length) onCue(cues.filter(([at]) => at <= t).at(-1)?.[1] ?? cues[0][1]); fired = cues.length;}
    else while (fired < cues.length && t >= cues[fired][0]) onCue(cues[fired++][1]);
    const scored = s.id === 'turn' || s.id === 'score' && p >= SCORE.cross;
    if (homeScore) homeScore.textContent = scored ? '6' : '0';
    if (awayScore) awayScore.textContent = '0';
    panel.classList?.toggle?.('scored', scored);
    panel.classList?.toggle?.('waiting', reduced || elapsed >= s.seconds);
    if (note) {
      const second = p > RUN.stop + .5;
      note.hidden = s.id !== 'tackle' && s.id !== 'score';
      write(down, s.id === 'tackle' ? second ? '2nd & 6' : '1st & 10' : '');
      write(tries, ko(s.id !== 'tackle' ? 'l0_later' : second ? 'l0_try2' : 'l0_try1'));
    }
    poseActors(p, t, t < s.seconds ? seconds : 0);
    placeBall(p);
    placeMarks(t, p);
    frameCamera(t);
    placeLabels(t, p);
  }
  function enter(i, via) {
    index = i; elapsed = 0; fired = 0;
    for (const a of actors) a.phase = 0;
    solveScene();
    render(0);
    onScene({scene: now().id, index: i + 1, via});
  }
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(layout).observe(viewport);
  return {
    camera, scene, layout,
    get index() {return index;},
    get id() {return now().id;},
    // Seconds into the current scene, and seconds since the opening began.
    get elapsed() {return elapsed;},
    get total() {return total;},
    get waiting() {return reduced || elapsed >= now().seconds;},
    // Plays the current scene and holds its last frame. It never turns the page.
    step(seconds) {elapsed += seconds; waved += seconds; total += seconds; render(seconds);},
    // Turns the page; returns true when there is nothing left to show.
    next() {if (index === SCENES.length - 1) return true; onCue('stop'); enter(index + 1, 'next'); return false;},
    back() {if (index === 0) return; onCue('stop'); enter(index - 1, 'back');},
    open() {
      total = waved = 0; shown = -1;
      panel.hidden = false;
      const {w, h} = size(); camera.aspect = w / h; camera.updateProjectionMatrix();
      enter(0, 'open');
    },
    close() {
      panel.hidden = true;
      for (const tag of tags) if (tag) tag.hidden = true;
      onCue('stop');
    },
  };
}
