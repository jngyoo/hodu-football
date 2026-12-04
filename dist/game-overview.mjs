import * as THREE from './vendor/three.module.js';

// This timeline stages the existing field and actors. It never steps a possession.
const beats = [
  {id: 'teams', until: 3.2, line: '두 팀이 겨뤄. 경기가 끝났을 때 점수가 더 높은 팀이 이겨.'},
  {id: 'offense', until: 6.7, line: '공격은 공을 들고 상대 엔드존에 들어가 점수를 얻으려 해.'},
  {id: 'defense', until: 9.9, line: '수비는 공을 든 선수를 멈춰서 자기 엔드존을 지켜.'},
  {id: 'practice', until: 13.8, line: '득점하는 방법은 여러 가지야. 먼저 공을 들고 엔드존에 들어가 보자.'},
];

export function createGameOverview({doc, scene, hodu, runner, partner, defenders, animate, practiceBall, marker, endGlow, reduced}) {
  const panel = doc.querySelector('#game-overview');
  const field = doc.querySelector('#overview-field');
  const caption = doc.querySelector('#overview-caption');
  const tag = doc.querySelector('#overview-tag');
  const runnerTag = doc.querySelector('#overview-runner-tag');
  const viewport = doc.documentElement;
  const teams = [runner, partner, ...defenders];
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 150);
  camera.position.set(0, 35, 24);
  camera.lookAt(0, 1, 0);
  camera.updateMatrixWorld();

  const shape = new THREE.Shape();
  shape.moveTo(-.16, 0);
  for (const [x, y] of [[.16, 0], [.16, 3], [.67, 3], [0, 4.2], [-.67, 3], [-.16, 3]]) shape.lineTo(x, y);
  const arrow = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshBasicMaterial({color: '#9a3f2f', toneMapped: false, fog: false}));
  arrow.rotation.x = -Math.PI / 2;
  arrow.visible = false;
  scene.add(arrow);

  let elapsed = 0, current = '';
  const point = new THREE.Vector3();
  function layout() {
    if (panel.hidden) return;
    // Fit both end zones and the goalpost between the score and the actual wrapped caption.
    const rect = field.getBoundingClientRect();
    const scale = Math.max(1, Math.min((rect.width - 12) / 19, (rect.height - 8) / 30));
    const cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2;
    camera.left = -cx / scale;
    camera.right = (viewport.clientWidth - cx) / scale;
    camera.top = cy / scale;
    camera.bottom = (cy - viewport.clientHeight) / scale;
    camera.updateProjectionMatrix();
  }
  function placeTag(element, x, y, z) {
    point.set(x, y, z).project(camera);
    element.style.left = (point.x + 1) * viewport.clientWidth / 2 + 'px';
    element.style.top = (1 - point.y) * viewport.clientHeight / 2 + 'px';
  }
  function pose(actor, x, z, facing, speed, dt) {
    actor.root.position.set(x, .25, z);
    actor.face = actor.root.rotation.y = facing;
    animate(actor, dt, reduced ? 0 : speed);
  }
  // Translation and font loading can rewrap the caption after a beat is drawn.
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(layout).observe(field);
  function step(seconds) {
    elapsed += seconds;
    const index = beats.findIndex(beat => elapsed < beat.until);
    if (index < 0) return true;
    const beat = beats[index];
    const start = index ? beats[index - 1].until : 0;
    const progress = reduced ? 1 : THREE.MathUtils.smoothstep(elapsed, start, beat.until - .35);
    const attacking = beat.id === 'offense', defending = beat.id === 'defense', solo = beat.id === 'practice';
    if (current !== beat.id) {
      current = panel.dataset.beat = beat.id;
      caption.textContent = beat.line;
      tag.hidden = solo;
      runnerTag.hidden = defending || solo;
      tag.textContent = attacking ? '상대 엔드존' : defending ? '수비' : '상대 팀';
      runnerTag.textContent = attacking ? '공을 든 선수' : '우리 팀';
      layout();
    }
    for (const actor of teams) actor.root.visible = !solo;
    hodu.root.visible = practiceBall.visible = solo;
    runner.football.visible = !solo;
    endGlow.material.opacity = attacking || solo ? .85 : 0;
    arrow.visible = attacking;
    marker.visible = true;
    if (solo) {
      marker.position.copy(practiceBall.position).y += .85;
      return false;
    }
    const advance = defending ? 1 : attacking ? progress : 0;
    const close = defending ? progress : 0;
    const z = 5.5 - 9.8 * advance - .9 * close;
    const moving = !reduced && progress < 1;
    pose(runner, -1.8, z, Math.PI, attacking && moving ? 3.1 : 0, seconds);
    pose(partner, 2.1, 4.8 - 7.3 * advance, Math.PI, attacking && moving ? 2.4 : 0, seconds);
    pose(defenders[0], 1.1 - 2.9 * close, -7.3 + .65 * close, -.98, defending && moving ? 1.5 : 0, seconds);
    pose(defenders[1], 3.8 - 1.2 * close, -5.5 + .9 * close, -.7, defending && moving ? .8 : 0, seconds);
    marker.position.set(-1.8, 4.35, z);
    arrow.position.set(-1.8, .38, z - 2);
    if (attacking) placeTag(tag, 2.9, .35, -11.5);
    else placeTag(tag, defenders[0].root.position.x, 4.1, defenders[0].root.position.z);
    if (!runnerTag.hidden) placeTag(runnerTag, -3, 1.5, z);
    return false;
  }
  return {
    camera, layout, step,
    open() {
      elapsed = 0;
      current = '';
      panel.hidden = false;
      hodu.football.visible = false;
      hodu.root.position.set(0, .25, 11.2);
      step(0);
    },
    close() {
      panel.hidden = true;
      arrow.visible = marker.visible = runner.football.visible = false;
      for (const actor of teams) {
        actor.root.visible = false;
        actor.phase = actor.face = actor.root.rotation.y = actor.body.rotation.x = 0;
        animate(actor, 0, 0);
      }
      hodu.root.visible = true;
    },
  };
}
