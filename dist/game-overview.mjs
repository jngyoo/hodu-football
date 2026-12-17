import * as THREE from './vendor/three.module.js';
import {ko} from './rookie-copy.mjs';

// L0 · Welcome to Football. A 22-player scoring play on a regulation field,
// staged in its own scene so the practice field and its actors stay untouched.
// One world unit is one yard. Home attacks +x; their goal line is x = 50.
// It never touches saves or possession state: skipping or finishing both hand
// over to the same untouched practice.
export const SNAP = 6;
export const TOUCHDOWN = SNAP + 3.35;
export const LENGTH = 18.6;
export const SHOTS = [
  {id: 'field', until: 4.5},
  {id: 'snap', until: 8.2},
  {id: 'score', until: 13},
  {id: 'turn', until: LENGTH},
];
const CAPTIONS = [
  [0, 'l0_quarters'], [4.5, 'l0_offense'], [6.4, 'l0_defense'], [8.2, 'l0_goal'],
  [TOUCHDOWN, 'l0_td'], [13, 'l0_your_turn'], [15.6, 'l0_practice'],
];
const HOME = {jersey: '#a84335', helmet: '#d4a65d', pants: '#efe2c6'};
const AWAY = {jersey: '#537f82', helmet: '#a5beb1', pants: '#e9dfc4'};
const smooth = (a, b, x) => THREE.MathUtils.smoothstep(x, a, b);

// Ball-carrier path, in seconds after the snap.
const RUN = [[0, 34, -1.4], [.7, 34.6, -.6], [1.4, 37.6, 2.4], [2.1, 41, 6.5], [2.7, 45, 8], [3.35, 50.6, 8.5], [3.9, 53, 8.2], [4.6, 54, 8]];
function along(path, p) {
  if (p <= path[0][0]) return {x: path[0][1], z: path[0][2]};
  for (let i = 1; i < path.length; i++) {
    const [t1, x1, z1] = path[i], [t0, x0, z0] = path[i - 1];
    if (p <= t1) {const k = smooth(0, 1, (p - t0) / (t1 - t0)) * .35 + (p - t0) / (t1 - t0) * .65; return {x: x0 + (x1 - x0) * k, z: z0 + (z1 - z0) * k};}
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

// Precompute every path at 30 Hz so watching is deterministic and pausing,
// replaying or reduced motion all read the same frames.
function choreograph(players) {
  const dt = 1 / 30, frames = Math.ceil((LENGTH - SNAP) / dt) + 1;
  const state = players.map(p => ({x: p.x, z: p.z, fall: 0}));
  const tracks = players.map(() => []);
  for (let f = 0; f < frames; f++) {
    const p = f * dt, rb = along(RUN, p), ahead = along(RUN, p + .45), done = p > 3.6;
    players.forEach((pl, i) => {
      const s = state[i];
      if (pl.role === 'runner') {s.x = rb.x; s.z = rb.z;}
      else if (pl.role === 'qb') {const k = smooth(0, .4, p); s.x = 34 - .3 * k - .8 * smooth(.7, 1.6, p); s.z = -.9 * smooth(.7, 1.6, p);}
      else if (pl.role === 'line' || pl.role === 'center') s.x = pl.x + .8 * smooth(0, .6, p) + .4 * smooth(.6, 3, p);
      else if (pl.role === 'dline') s.x = pl.x - .3 * smooth(.2, .8, p);
      else if (pl.role === 'end') {s.x = pl.x + 2.5 * smooth(0, 1.2, p); s.z = pl.z + 1.4 * smooth(0, 1.2, p);}
      else if (pl.role === 'route') {const k = smooth(.1, 2.6, p); s.x = pl.x + (pl.to[0] - pl.x) * k; s.z = pl.z + (pl.to[1] - pl.z) * k;}
      else if (pl.role === 'cover') {const wr = state[pl.mark]; s.x += (wr.x + 1.2 - s.x) * Math.min(1, dt * 3); s.z += (wr.z - s.z) * Math.min(1, dt * 3);}
      else if (pl.role === 'shed' || pl.role === 'pursue' || pl.role === 'dive') {
        const delay = pl.role === 'shed' ? 1.7 : pl.delay, speed = pl.role === 'shed' ? 5 : pl.speed;
        if (pl.dive && p >= pl.dive) s.fall = Math.min(1, (p - pl.dive) / .35);
        if (p > delay && !done && s.fall < 1) {
          const tx = ahead.x - s.x, tz = ahead.z - s.z, len = Math.hypot(tx, tz) || 1;
          const v = speed * (s.fall ? 1.6 * (1 - s.fall) : 1) * dt;
          s.x += tx / len * Math.min(v, len); s.z += tz / len * Math.min(v, len);
        }
      }
      tracks[i].push({x: s.x, z: s.z, fall: s.fall});
    });
  }
  return {tracks, dt};
}

function sample(track, dt, p) {
  if (p <= 0) return track[0];
  const at = p / dt, i = Math.min(track.length - 2, Math.floor(at)), k = Math.min(1, at - i);
  const a = track[i], b = track[i + 1];
  return {x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, fall: a.fall + (b.fall - a.fall) * k};
}

function buildField(scene, labelTexture) {
  const add = (geo, color, pos, opts = {}) => {
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({color, roughness: 1, ...opts}));
    m.position.set(...pos); scene.add(m); return m;
  };
  const flat = (w, d, color, x, z, y = 0) => {const m = add(new THREE.PlaneGeometry(w, d), color, [x, y, z]); m.rotation.x = -Math.PI / 2; return m;};
  flat(150, 80, '#d6d8bb', 0, 0, -.05);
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

export function createGameOverview({doc, labelTexture, reduced, onCue = () => {}}) {
  const panel = doc.querySelector('#game-overview');
  const caption = doc.querySelector('#overview-caption');
  const speaker = doc.querySelector('#overview-speaker');
  const homeScore = doc.querySelector('#overview-home');
  const awayScore = doc.querySelector('#overview-away');
  const tags = [1, 2, 3].map(i => doc.querySelector('#overview-tag-' + i));
  const viewport = doc.documentElement;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#f6f1e7');
  scene.fog = new THREE.Fog('#f6f1e7', 90, 190);
  scene.add(new THREE.HemisphereLight(0xfff7ed, 0xa69787, 1.9));
  const sun = new THREE.DirectionalLight(0xfff3e5, 2.2); sun.position.set(-20, 40, 25); scene.add(sun);
  buildField(scene, labelTexture);
  const players = roster();
  const {tracks, dt} = choreograph(players);
  const actors = players.map(p => buildPlayer(scene, p.team, p.number, labelTexture));
  const runnerIndex = players.findIndex(p => p.role === 'runner');
  const centerIndex = players.findIndex(p => p.role === 'center');
  const qbIndex = players.findIndex(p => p.role === 'qb');
  const football = new THREE.Mesh(new THREE.SphereGeometry(.2, 16, 10), new THREE.MeshStandardMaterial({color: '#8a4f2f', roughness: .7}));
  football.scale.set(1.5, 1, 1); scene.add(football);
  const diamond = new THREE.Mesh(new THREE.OctahedronGeometry(.42), new THREE.MeshBasicMaterial({color: '#ffcf68', fog: false}));
  scene.add(diamond);
  const camera = new THREE.PerspectiveCamera(38, 1, .5, 400);
  const look = new THREE.Vector3(), point = new THREE.Vector3();
  let elapsed = 0, shot = '', line = '', scored = false, snapped = false, finished = false;

  function aspect() {return Math.max(.3, (viewport.clientWidth || 1) / (viewport.clientHeight || 1));}
  function layout() {camera.aspect = aspect(); camera.updateProjectionMatrix();}
  // Portrait screens need the camera further back to keep the whole play in view.
  const reach = () => Math.max(1, 1.45 / aspect());
  function placeTag(el, text, x, y, z, kind) {
    if (!el) return;
    if (!text) {el.hidden = true; return;}
    point.set(x, y, z).project(camera);
    const off = point.z > 1 || Math.abs(point.x) > 1.05 || Math.abs(point.y) > 1.05;
    el.hidden = off;
    if (off) return;
    if (el.textContent !== text) el.textContent = text;
    el.setAttribute('data-kind', kind);
    el.style.left = (point.x + 1) * viewport.clientWidth / 2 + 'px';
    el.style.top = (1 - point.y) * viewport.clientHeight / 2 + 'px';
  }
  function frameCamera(t, rb) {
    const r = reach(), still = reduced;
    const mix = (a, b, k) => a + (b - a) * k;
    if (t < 4.5) {
      const k = still ? .5 : smooth(0, 4.5, t);
      camera.position.set(mix(10, 24, k), mix(58, 44, k) * r, mix(50, 42, k) * r);
      look.set(mix(18, 30, k), 0, 0);
    } else if (t < 8.2) {
      const k = still ? .5 : smooth(4.5, 8.2, t);
      camera.position.set(mix(66, 63, k) + 4 * (r - 1), 6.5 + 2 * (r - 1), mix(9, 5, k) * r);
      look.set(38, 1.2, 0);
    } else if (t < 13) {
      const k = still ? 1 : smooth(8.2, 9, t);
      const fx = Math.min(rb.x, 52.5);
      camera.position.set(fx - 3, 8 * r, rb.z + 24 * r);
      look.set(mix(42, fx + 2, k), 1, mix(4, rb.z, k));
    } else {
      const k = still ? 1 : smooth(13, 17.4, t);
      camera.position.set(mix(51, 30, k), mix(8, 46, k) * r, mix(30, 50, k) * r);
      look.set(mix(54, 45, k), 0, mix(8, 2, k));
    }
    camera.lookAt(look);
    camera.updateMatrixWorld();
  }
  function poseActors(p, seconds) {
    for (let i = 0; i < actors.length; i++) {
      const a = actors[i], pl = players[i], s = sample(tracks[i], dt, p);
      const prev = sample(tracks[i], dt, Math.max(0, p - .1));
      const speed = Math.hypot(s.x - prev.x, s.z - prev.z) * 10;
      a.root.position.set(s.x, 0, s.z);
      const facing = speed > .4 ? Math.atan2(-(s.z - prev.z), s.x - prev.x) : pl.team === 'home' ? 0 : Math.PI;
      a.root.rotation.y = facing;
      if (!reduced) a.phase += seconds * Math.min(9, speed) * 1.6;
      const swing = reduced ? 0 : Math.sin(a.phase) * Math.min(.9, speed * .12);
      a.legs[0].rotation.z = swing; a.legs[1].rotation.z = -swing;
      a.arms[0].rotation.z = -swing * .8; a.arms[1].rotation.z = swing * .8;
      const stance = p <= 0 && pl.role !== 'qb' && pl.role !== 'runner' && pl.team === 'home' ? .35 : 0;
      a.body.rotation.z = -(s.fall * 1.35 + stance + Math.min(.25, speed * .03));
      a.body.position.y = -s.fall * .5;
    }
    if (p > 3.6 && !reduced) {
      const a = actors[runnerIndex];
      a.arms[1].rotation.z = Math.PI * .85 * smooth(3.6, 4, p);
    }
  }
  function placeBall(p) {
    const center = actors[centerIndex].root.position, qb = actors[qbIndex].root.position, rb = actors[runnerIndex].root.position;
    if (p <= 0) football.position.set(center.x + .7, .25, center.z);
    else if (p < .35) {const k = p / .35; football.position.set(center.x + .7 + (qb.x + .4 - center.x - .7) * k, .25 + 1.1 * k + Math.sin(k * Math.PI) * .4, center.z + (qb.z - center.z) * k);}
    else if (p < .7) football.position.set(qb.x + .4, 1.35, qb.z);
    else if (p < 3.6) football.position.set(rb.x + .15, 1.35, rb.z + .35);
    else football.position.set(rb.x, 1.35 + 1.1 * smooth(3.6, 4, p), rb.z - .3);
    diamond.position.set(football.position.x, football.position.y + 2.2, football.position.z);
    diamond.rotation.y += .03;
  }
  function setCaption(t) {
    let key = CAPTIONS[0][1];
    for (const [at, k] of CAPTIONS) if (t >= at) key = k;
    if (key === line) return;
    line = key;
    caption.textContent = ko(key);
    const bori = key === 'l0_your_turn' || key === 'l0_practice';
    if (speaker) {speaker.hidden = !bori; speaker.textContent = ko('l0_bori');}
  }
  function setShot(id) {
    if (shot === id) return;
    shot = panel.dataset.beat = id;
  }
  function render(t, seconds) {
    const p = t - SNAP;
    if (!snapped && p >= 0) {snapped = true; onCue('snap');}
    if (!scored && t >= TOUCHDOWN) {scored = true; onCue('touchdown');}
    if (homeScore) homeScore.textContent = scored ? '6' : '0';
    if (awayScore) awayScore.textContent = '0';
    panel.classList?.toggle?.('scored', scored);
    poseActors(Math.max(0, p), p > 0 ? seconds : 0);
    placeBall(p);
    const rb = actors[runnerIndex].root.position;
    frameCamera(t, rb);
    const id = SHOTS.find(s => t < s.until)?.id ?? 'turn';
    setShot(id);
    setCaption(t);
    panel.setAttribute('data-fade', t > LENGTH - 1 ? 'out' : '');
    const offense = actors[players.findIndex(p => p.number === '66')].root.position;
    const defense = actors[players.findIndex(p => p.number === '52')].root.position;
    if (id === 'field') {
      placeTag(tags[0], ko('l0_players'), offense.x - 3, 3, offense.z, 'home');
      placeTag(tags[1], ko('l0_yards'), 0, 0, 27.5, 'field');
      placeTag(tags[2], ko('l0_endzone10'), 55, 0, 27.5, 'field');
    } else if (id === 'snap') {
      placeTag(tags[0], ko('l0_tag_offense'), offense.x - 2, 3.4, offense.z - 4, 'home');
      placeTag(tags[1], ko('l0_tag_defense'), defense.x, 3.4, defense.z - 5, 'away');
      placeTag(tags[2], ko('l0_goal_line'), 50, 0, -14, 'field');
    } else if (id === 'score') {
      placeTag(tags[0], ko('l0_tag_ball'), football.position.x, football.position.y + 3.3, football.position.z, 'ball');
      placeTag(tags[1], ko('l0_tag_endzone'), 55, 0, 16, 'away');
      placeTag(tags[2], '');
    } else for (const tag of tags) placeTag(tag, '');
  }
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(layout).observe(viewport);
  return {
    camera, scene, layout,
    get elapsed() {return elapsed;},
    // Advances the film; returns true once it has finished.
    step(seconds) {
      if (finished) return true;
      elapsed = Math.min(LENGTH, elapsed + seconds);
      render(elapsed, seconds);
      if (elapsed >= LENGTH) finished = true;
      return finished;
    },
    open() {
      elapsed = 0; shot = line = ''; scored = snapped = finished = false;
      for (const a of actors) a.phase = 0;
      panel.hidden = false;
      layout();
      render(0, 0);
    },
    close() {
      panel.hidden = true;
      panel.setAttribute('data-fade', '');
      for (const tag of tags) if (tag) tag.hidden = true;
      onCue('stop');
    },
  };
}
