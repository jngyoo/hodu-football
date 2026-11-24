import * as THREE from './vendor/three.module.js';
import {animateCharacter} from './characters.mjs';
import {currentPositionIntro} from './position-intro.mjs';
import {sound} from './audio.mjs';

let lastSoundDemo = null, lastSoundTime = 0;

// Only rendered transforms change here. Formation, possession and stats stay frozen.
export function renderPositionDemo({match, models, camera, renderer, scene, ring, ball, attackArrow, dt, reduced}) {
  const lesson = currentPositionIntro(match);
  const time = reduced ? 5 : match.roleIntro.elapsed;
  if (lastSoundDemo !== match.roleIntro || time < lastSoundTime) {lastSoundDemo = match.roleIntro; lastSoundTime = 0;}
  if (!reduced && lesson.demo === 'snap_block' && lastSoundTime < .3 && time >= .3) sound.play('snap', {point:models.block.root.position});
  if (!reduced && ((lesson.demo === 'snap_block' && lastSoundTime < 1.6 && time >= 1.6) || (lesson.demo === 'handoff' && lastSoundTime < 2.4 && time >= 2.4))) sound.play('pass_catch', {point:models[lesson.demo === 'handoff' ? 'hodu' : 'qb'].root.position});
  lastSoundTime = time;
  const progress = THREE.MathUtils.smoothstep(time, .45, 2.4);
  const poses = {};
  let ballPosition = null;
  const place = (id, x, z, face = Math.PI, moving = false) => {
    poses[id] = {x, z, face, moving};
  };
  const snapProgress = THREE.MathUtils.smoothstep(time, .3, 1.6);
  const blockProgress = THREE.MathUtils.smoothstep(time, 2.2, 4.2);
  if (lesson.demo === 'snap_block') {
    place('block', -.9 * blockProgress, -1.2 * blockProgress, Math.PI, time > 2.2 && time < 4.2);
    place('qb', 0, 2.7);
    place('edge', -.9, -2.2, 0);
    if (time < 1.6) ballPosition = [0, .35 + .65 * snapProgress, .3 + 2.15 * snapProgress];
    else models.qb.football.visible = true;
  } else if (lesson.demo === 'handoff') {
    place('qb', -1, 0, Math.PI / 2);
    place('hodu', 1.7 - .4 * progress, 0, -Math.PI / 2);
    ballPosition = [-.6 + 1.6 * progress, 1, .25];
  } else if (lesson.demo === 'run') {
    place('hodu', 0, 2 - 4 * progress, Math.PI, time < 2.4);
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
    if (id === 'block' && lesson.demo === 'snap_block') {
      model.body.rotation.x = -.5 * (1 - snapProgress);
      model.arms.forEach(arm => { arm.rotation.x = -.7; });
    }
    if (lesson.demo === 'defensive_line' || (lesson.demo === 'snap_block' && time > 2.2 && id !== 'qb')) {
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
  attackArrow.visible = lesson.demo === 'run';
  attackArrow.position.set(1.5, .2, match.rules.playStartZ + 1.2);

  const mobile = innerWidth <= 800;
  const card = document.querySelector('#position-intro').getBoundingClientRect();
  const width = mobile ? innerWidth : Math.max(1, card.left - 12);
  // [U7] Use the space below the caption instead of leaving a 205px blank header.
  const height = mobile ? Math.max(1, card.top - 122) : innerHeight - 240;
  const bottom = mobile ? innerHeight - card.top + 12 : 35;
  const size = lesson.demo === 'handoff' ? 4.8 : 6;
  camera.left = -size * width / height / 2;
  camera.right = -camera.left;
  camera.top = size / 2;
  camera.bottom = -size / 2;
  camera.updateProjectionMatrix();
  const target = new THREE.Vector3(0, .8, match.rules.playStartZ + .4);
  camera.position.copy(target).add(new THREE.Vector3(lesson.demo === 'run' ? 0 : 5, 6, 10));
  camera.lookAt(target);
  renderer.setViewport(0, bottom, width, height);
  renderer.render(scene, camera);
}
