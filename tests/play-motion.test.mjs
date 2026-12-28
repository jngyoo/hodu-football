// Players who are not carrying the ball still play: blocks are a fight, a cheer comes back to the grass,
// and nobody is left frozen in a pose after the whistle.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../dist/play-motion.mjs';
import * as T from '../dist/rookie-training.mjs';
import {playTraining} from './helpers/training-driver.mjs';

const near = (a, b, eps = 1e-6) => Math.abs(a - b) < eps;

test('a cheer is two jumps that start and end on the grass, then it is over', () => {
  const end = M.CHEER.hop * M.CHEER.hops;
  let top = 0, airborne = 0;
  for (let t = 0; t < 6; t += 1 / 120) {
    const j = M.cheerJump(t);
    top = Math.max(top, j.y);
    if (j.lift > 0) { airborne += 1 / 120; assert.ok(j.y > 0, `feet leave the grass only while the body is up (${t.toFixed(2)} s)`); }
    if (j.y <= 0) assert.equal(j.lift, 0, `knees bent, feet down (${t.toFixed(2)} s)`);
    if (t >= end) assert.deepEqual(j, {y: 0, lift: 0}, `standing after the second jump (${t.toFixed(2)} s)`);
  }
  assert.ok(top > .25 && top <= M.CHEER.height + 1e-9, 'a real jump, not a bob');
  assert.ok(airborne < end * .6, 'in the air for less than the time on the grass plus the bend');
  assert.ok(near(M.cheerJump(0).y, 0) && M.cheerJump(0).lift === 0, 'it starts from standing');
  assert.ok(M.cheerJump(.1).y < 0, 'the knees bend before the take-off');
  assert.equal(M.cheerArms(0), 1); assert.equal(M.cheerArms(M.CHEER.rest + M.CHEER.lower), 0, 'the arms come down: a cheer does not last a whole conversation');
});

test('bent legs keep the foot where it was put', () => {
  // Forward kinematics of the same two bones: the ankle must land on the requested spot.
  for (const [ahead, lift, sink] of [[0, 0, 0], [.16, 0, -.2], [-.2, .11, -.2], [0, .3, .3], [.1, 0, -.16]]) {
    const {thigh, knee} = M.legAngles(ahead, lift, sink), L = M.LEG;
    const kneeZ = -Math.sin(thigh) * L.thigh, kneeY = -Math.cos(thigh) * L.thigh, footZ = kneeZ - Math.sin(thigh + knee) * L.shin, footY = kneeY - Math.cos(thigh + knee) * L.shin;
    assert.ok(near(footZ, ahead, 1e-3), `foot ${ahead} ahead: ${footZ}`);
    assert.ok(near(L.hip + sink + footY, L.ankle + lift, 1e-3), `ankle height with hips ${sink}: ${L.hip + sink + footY}`);
    assert.ok(knee >= -1e-9, 'a knee only bends one way');
  }
});

test('a block shoves both players of a pair the same way, and every pair in its own rhythm', () => {
  assert.equal(M.pairSeed('mond', 'r91'), M.pairSeed('r91', 'mond'), 'both of a pair get the same seed');
  assert.notEqual(M.pairSeed('mond', 'r91'), M.pairSeed('g64', 'r93'));
  let low = 1, high = -1, steps = 0, last = 0;
  for (let t = 0; t < 10; t += 1 / 60) {
    const d = M.blockDrive(t, M.pairSeed('g66', 'r97'));
    for (const k of ['push', 'sway', 'step']) assert.ok(d[k] >= -1 - 1e-9 && d[k] <= 1 + 1e-9);
    low = Math.min(low, d.push); high = Math.max(high, d.push);
    if (Math.sign(d.step) !== last) { steps++; last = Math.sign(d.step); }
  }
  assert.ok(low < -.6 && high > .6, 'who is winning goes back and forth');
  assert.ok(steps > 20, 'the feet never stop');
  assert.equal(M.stillDown(0), 1); assert.equal(M.stillDown(M.GET_UP.after + M.GET_UP.takes), 0, 'after a tackle both get up');
});

// Runs the practice game and looks at every frame of every live play.
function watch(opts, each) {
  const seen = {plays: 0, fights: 0};
  playTraining({...opts, until: t => {
    const v = T.trainingView(t), L = t.live;
    if (t.step?.live && L) each(t, v, L, seen);
    return false;
  }});
  return seen;
}

test('blocks are a fight only while the ball is live, and the whistle ends every pose', () => {
  for (const start of ['offense', 'l2_offense']) {
    const seen = watch({training: T.createTraining({start}), seconds: 60, run: 'lane', calls: 'run'}, (t, v, L, seen) => {
      if (!L.started) assert.equal(v.fighting, false, 'set before the snap');
      else if (!L.outcome) { assert.equal(v.fighting, true); seen.fights++; }
    });
    assert.ok(seen.fights > 30, `${start}: some of a play was seen (${seen.fights})`);
  }
  // After the whistle nobody is left blocking, crouching, diving or running on the spot.
  for (const start of ['offense', 'defense', 'l2_offense', 'l2_defense']) {
    const t = T.createTraining({start}); let ended = 0;
    playTraining({training: t, seconds: 50, run: 'straight', tackle: 'chase', until: t => {
      if (t.live?.outcome && t.step && !t.step.live && !t.replay) {
        ended++;
        for (const id of T.ACTORS) assert.ok(!['block', 'windup', 'lunge', 'run'].includes(t.actors[id]?.pose) || t.step.lineup || t.step.lineupLive || t.step.lineupTo || t.step.gather, `${start}: ${id} is still in "${t.actors[id]?.pose}" at ${t.beat}`);
        assert.equal(T.trainingView(t).fighting, false);
      }
      return false;
    }});
    assert.ok(ended > 0, `${start}: a play ended`);
  }
});

test('on our defense their quarterback and our last defender play too, and leave the tackle to Hodu', () => {
  for (const start of ['defense', 'l2_defense']) for (const tackle of ['chase', 'late']) {
    const t = T.createTraining({start}), moved = {bori: 0, r21: 0}, from = {}; let frames = 0;
    playTraining({training: t, seconds: 45, tackle, until: t => {
      const L = t.live;
      if (!t.step?.live || L?.kind !== 'control' || !L.started || L.outcome) { if (!L?.started) for (const id of ['bori', 'r21']) delete from[id]; return false; }
      frames++;
      for (const id of ['bori', 'r21']) {
        const a = L.extras[id]; from[id] ??= {x: a.x, z: a.z};
        moved[id] = Math.max(moved[id], Math.hypot(a.x - from[id].x, a.z - from[id].z));
        // Neither gets in the runner's way or in Hodu's.
        assert.ok(Math.hypot(a.x - L.runner.x, a.z - L.runner.z) >= T.BODY - 1e-6, `${start}/${tackle}: ${id} stays off the runner`);
      }
      return false;
    }});
    assert.ok(frames > 20, `${start}/${tackle}: a defensive play was seen (${frames})`);
    assert.ok(moved.r21 > 1, `${start}/${tackle}: their quarterback rolls out (${moved.r21.toFixed(2)})`);
    if (tackle === 'late') assert.ok(moved.bori > 1, `${start}: Bori keeps the runner in front (${moved.bori.toFixed(2)})`);
  }
});

test('Level 3: the tied-up players settle into a pose and do not flicker between two', () => {
  const t = T.createTraining({start: 'l3_rb'}), flips = {}, last = {}; let frames = 0;
  playTraining({training: t, seconds: 40, run: 'lane', until: t => {
    const L = t.live;
    if (!t.step?.live || !L?.others || !L.started || L.outcome) { if (!L?.started) for (const id of Object.keys(last)) delete last[id]; return false; }
    frames++;
    for (const a of Object.values(L.others)) { if (last[a.id] !== undefined && last[a.id] !== a.pose) flips[a.id] = (flips[a.id] ?? 0) + 1; last[a.id] = a.pose; }
    return false;
  }});
  assert.ok(frames > 60, `a Level 3 run was seen (${frames})`);
  const plays = Math.max(1, Math.round(frames / 150));
  for (const [id, n] of Object.entries(flips)) assert.ok(n <= 3 * plays, `${id} changed pose ${n} times in ${plays} play(s)`);
});
