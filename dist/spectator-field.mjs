import * as THREE from './vendor/three.module.js';
import {createCharacter, animateCharacter} from './characters.mjs';
import {createProgress} from './progress.mjs';
// Replays show Hodu in the jersey saved at Level 1.
const savedNumber = () => { try { const t = createProgress().load().training; return t?.jerseyConfirmed ? t.jersey : '13'; } catch { return '13'; } };
import {groundPose} from './grounded-poses.mjs';
import {fieldYards, spectatorFrame} from './spectator.mjs';

const LEFT = -12, RIGHT = 16;
const percent = yards => (yards - LEFT) * 100 / (RIGHT - LEFT) + '%';

export function createSpectatorField(field, words) {
  const find = selector => field.querySelector(selector);
  const start = find('.sp-start'), target = find('.sp-target'), oldTarget = find('.sp-old-target');
  const spot = find('.sp-spot'), path = find('.sp-gain'), direction = find('.sp-direction');
  const canvas = find('canvas');
  const fallback = [...field.querySelectorAll('.sp-token')];
  let renderer;
  try { renderer = new THREE.WebGLRenderer({canvas, antialias: true, alpha: true}); }
  catch { canvas.hidden = true; }
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(LEFT, RIGHT, 7, -3, .1, 50);
  camera.position.z = 15;
  let players = [];
  if (renderer) {
    renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio || 1, 1.7));
    scene.add(new THREE.HemisphereLight(0xfff4df, 0xaab99d, 2.2));
    const sun = new THREE.DirectionalLight(0xffe6c5, 2.4);
    sun.position.set(-3, 6, 5); scene.add(sun);
    players = [
      createCharacter(scene, {number: savedNumber(), hodu: true, jersey: '#b34f3d', helmet: '#e4c795'}),
      createCharacter(scene, {number: '54', jersey: '#537f82', helmet: '#a5beb1'}),
    ];
    players[0].football.visible = true; players[1].football.visible = false;
  } else {
    fallback.forEach(el => { el.hidden = false; });
  }
  let width = 0, height = 0, scale = 1;
  function size() {
    const w = field.clientWidth, h = field.clientHeight;
    if (!w || !h || (w === width && h === height)) return;
    width = w; height = h;
    const viewHeight = (RIGHT - LEFT) * h / w;
    camera.top = viewHeight * .73; camera.bottom = -viewHeight * .27;
    camera.updateProjectionMatrix();
    scale = Math.min(1.65, viewHeight * .137);
    players.forEach(p => p.root.scale.setScalar(scale));
    renderer?.setSize(w, h, false);
  }
  function marker(el, yards, label) {
    el.style.left = percent(yards);
    const fraction = (yards - LEFT) / (RIGHT - LEFT);
    el.dataset.edge = fraction > .85 ? 'right' : fraction < .15 ? 'left' : 'middle';
    el.firstElementChild.textContent = label;
  }
  function annotate(play, phase) {
    const reveal = phase === 'feedback';
    const initial = fieldYards(play, play.before.targetZ);
    const next = fieldYards(play, play.after.targetZ);
    const end = fieldYards(play, play.stoppedZ);
    const changed = reveal && Math.abs(initial - next) > .01;
    const stopped = reveal || phase === 'question';
    marker(start, 0, words.startLine); start.hidden = reveal;
    start.firstElementChild.hidden = stopped;
    marker(target, reveal ? next : initial, changed ? words.newTarget : words.target);
    marker(oldTarget, initial, words.oldTarget); oldTarget.hidden = !changed;
    marker(spot, end, reveal ? words.nextSpot : words.tackle(play)); spot.hidden = !stopped;
    path.style.left = percent(0); path.style.width = end * 100 / (RIGHT - LEFT) + '%';
    path.hidden = !stopped;
    const side = reveal ? play.after : play.before;
    const left = side.direction !== play.before.direction;
    direction.textContent = left ? '← ' + words.teams[side.team] : words.teams[side.team] + ' →';
    direction.dataset.side = side.team;
    field.setAttribute('aria-label', words.fieldDescription(play, phase));
  }
  function draw(play, elapsed) {
    size();
    const frame = spectatorFrame(play, elapsed);
    if (!renderer) {
      fallback[0].style.left = percent(frame.ball);
      fallback[1].style.left = percent(frame.defender);
      return;
    }
    // Place the carried ball at the measured spot and the tackler alongside it.
    // Absolute pose time also makes the frozen frame and every replay identical.
    const moving = frame.time > 0 && frame.time < .85;
    for (const [i, p] of players.entries()) {
      const facing = i ? -1.09 : 1.09;
      p.face = facing; p.root.rotation.y = facing;
      p.phase = frame.time * 15 + i * .7;
      p.root.position.set(i ? frame.defender + scale * .22 : frame.ball - scale * .47, 0, i ? -.12 : .12);
      p.body.rotation.x = (i ? .88 : -.56) * frame.contact;
      animateCharacter(p, 0, moving ? 2.6 : 0, frame.time * 2, false, true);
      p.body.rotation.z = (i ? .15 : -.18) * frame.contact;
      if (frame.contact > 0) {
        p.legs.forEach(leg => { leg.userData.knee.rotation.x += .55 * frame.contact; });
        if (i) p.arms.forEach(arm => { arm.rotation.x -= frame.contact; });
        groundPose(p, .01);
      }
    }
    // Anchor the carried football, including during the tackle pose, to the
    // same yard coordinate that resolves the play and positions the spot line.
    const runner = players[0];
    const ballWorld = runner.football.getWorldPosition(ballPosition);
    runner.root.position.x += frame.ball - ballWorld.x;
    renderer.render(scene, camera);
  }
  const ballPosition = new THREE.Vector3();
  return {annotate, draw};
}
