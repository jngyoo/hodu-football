import * as THREE from './vendor/three.module.js';
import {animateCharacter} from './characters.mjs';
import {currentPositionIntro} from './position-intro.mjs';

// Only rendered transforms change here. Formation, possession and stats stay frozen.
export function renderPositionDemo({match, models, camera, renderer, scene, ring, ball, dt, reduced}) {
  const lesson = currentPositionIntro(match);
  const time = reduced ? 3 : match.roleIntro.elapsed;
  const progress = THREE.MathUtils.smoothstep(time, .45, 2.4);
  const poses = {};
  let ballPosition = null;
  const place = (id, x, z, face = Math.PI, moving = false) => {
    poses[id] = {x, z, face, moving};
  };
  if (lesson.demo === 'snap') {
    place('block', 0, 0, Math.PI);
    place('qb', 0, 2.7);
    ballPosition = [0, .35 + .65 * progress, .3 + 2.15 * progress];
  } else if (lesson.demo === 'handoff') {
    place('qb', -1, 0, Math.PI / 2);
    place('hodu', 1.7 - .4 * progress, 0, -Math.PI / 2);
    ballPosition = [-.6 + 1.6 * progress, 1, .25];
  } else if (lesson.demo === 'run') {
    place('hodu', 0, 2 - 4 * progress, Math.PI, time < 2.4);
    models.hodu.football.visible = true;
  } else if (lesson.demo === 'block') {
    place('block', -1, .3 - progress, Math.PI, time < 2.4);
    place('edge', -1, -1.7, 0);
    place('hodu', 1.3, 2 - 4 * progress, Math.PI, time < 2.4);
    models.hodu.football.visible = true;
  } else if (lesson.demo === 'defensive_line') {
    place('block', 0, -.7, 0);
    place('safety', 0, 1.3 - progress, Math.PI, time < 2.4);
  } else if (lesson.demo === 'tackle') {
    place('hodu', -2 + 1.5 * progress, -.5, Math.PI / 2, time < 2.4);
    place('rival', 1.5 - progress, -.5, -Math.PI / 2, time < 2.4);
    models.rival.football.visible = true;
  } else {
    place('qb', 0, 2.7, Math.PI);
    place('rival', 0, -1 + 2.7 * progress, 0, time < 2.4);
    models.rival.football.visible = true;
  }
  for (const [id, model] of Object.entries(models)) {
    const pose = poses[id];
    model.root.visible = !!pose;
    if (!pose) continue;
    model.root.position.set(pose.x, .12, match.rules.playStartZ + pose.z);
    model.face = pose.face;
    model.root.rotation.y = pose.face;
    animateCharacter(model, dt, pose.moving ? 1.7 : 0, time, false, reduced);
    if (id === 'block' && lesson.demo === 'snap') {
      model.body.rotation.x = -.5 * (1 - progress);
      model.arms.forEach(arm => { arm.rotation.x = -.7; });
    }
    if (['block', 'defensive_line'].includes(lesson.demo)) {
      model.arms.forEach(arm => { arm.rotation.x = -1.1; });
    }
    if (lesson.demo === 'handoff') {
      model.arms.forEach(arm => { arm.rotation.x = -1; });
    }
  }
  const focus = poses[lesson.actor];
  ring.visible = true;
  ring.position.set(focus.x, .13, match.rules.playStartZ + focus.z);
  ball.visible = !!ballPosition;
  if (ballPosition) ball.position.set(ballPosition[0], ballPosition[1], match.rules.playStartZ + ballPosition[2]);
  ball.rotation.set(0, 0, Math.PI / 2);

  const mobile = innerWidth <= 800;
  const card = document.querySelector('#position-intro').getBoundingClientRect();
  const width = mobile ? innerWidth : Math.max(1, card.left - 12);
  const height = mobile ? Math.max(1, card.top - 100) : innerHeight - 145;
  const bottom = mobile ? innerHeight - card.top : 35;
  const size = mobile ? 8 : 9;
  camera.left = -size * width / height / 2;
  camera.right = -camera.left;
  camera.top = size / 2;
  camera.bottom = -size / 2;
  camera.updateProjectionMatrix();
  const target = new THREE.Vector3(0, .8, match.rules.playStartZ + .4);
  camera.position.copy(target).add(new THREE.Vector3(5, 6, 10));
  camera.lookAt(target);
  renderer.setViewport(0, bottom, width, height);
  renderer.render(scene, camera);
}
