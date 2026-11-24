import test from 'node:test';
import assert from 'node:assert/strict';
import {createTeamMatch,continueTeamMatch,stepTeamMatch,choosePlayer,finishTeamPlay,formation,replayMatch} from '../dist/team-match.mjs';
import {currentPositionIntro,advancePositionIntro,openPositionIntro,replayPositionDemo} from '../dist/position-intro.mjs';
function start() {
  const match = createTeamMatch();
  return match;
}
function finishIntroduction(match) {
  while (match.roleIntro) advancePositionIntro(match);
  if(match.phase==='story')continueTeamMatch(match);
}
test('normal team entry teaches center/blocking, QB and Hodu in order and waits for the user', () => {
  const match = start();
  assert.equal(match.phase, 'story');
  for (const role of ['몬드 · 센터(C) / 공격 라인','보리 · 쿼터백(QB)','러닝백 호두 · RB']) {
    assert.equal(currentPositionIntro(match).role, role);
    const actors = structuredClone(match.actors);
    for (let i = 0; i < 200; i++) stepTeamMatch(match, {x:1,z:-1}, .1);
    assert.deepEqual(match.actors, actors);
    assert.equal(match.matchSeconds, 0);
    assert.equal(match.rules.history.length, 0);
    assert.equal(choosePlayer(match, 'qb'), false);
    advancePositionIntro(match);
  }
  assert.equal(match.roleIntro, null);
  assert.equal(match.learning.seen.offense_positions, true);
  assert.equal(match.prepared, 0);
  assert.equal(match.needsRelease, true);
});
test('replay and previous restart the demo without changing the formation or advancing the card', () => {
  const match = start();
  advancePositionIntro(match);
  stepTeamMatch(match, {x:0,z:0}, .1);
  assert.ok(match.roleIntro.elapsed > 0);
  assert.equal(replayPositionDemo(match), true);
  assert.equal(match.roleIntro.elapsed, 0);
  assert.equal(match.roleIntro.index, 1);
  advancePositionIntro(match, -1);
  assert.equal(match.roleIntro.index, 0);
  assert.equal(advancePositionIntro(match, -1), false);
});
test('first opponent possession teaches current home defensive roles, once per session', () => {
  const match = start();
  finishIntroduction(match);
  match.phase = 'live';
  finishTeamPlay(match, match.rules.goalZ, 'touchdown');
  continueTeamMatch(match);
  assert.equal(match.phase, 'change');
  continueTeamMatch(match);
  assert.equal(match.roleIntro.side, 'defense');
  for (const [role,actor] of [['몬드 · 수비 라인(DL)','block'],['라인배커 · LB','hodu'],['보리 · 세이프티(S)','qb']]) {
    assert.equal(currentPositionIntro(match).role, role);
    assert.equal(currentPositionIntro(match).actor, actor);
    advancePositionIntro(match);
  }
  assert.equal(match.learning.seen.defense_positions, true);
  match.phase = 'trial_done';
  replayMatch(match);
  assert.equal(match.roleIntro, null);
  assert.equal(match.learning.seen.offense_positions, true);
  assert.equal(openPositionIntro(match), true);
});
test('reopening introduction is restricted to preparation and does not reset actual progress', () => {
  const match = start();
  finishIntroduction(match);
  match.rules.playStartZ = -8;
  formation(match);
  const rules = structuredClone(match.rules);
  assert.equal(openPositionIntro(match), true);
  finishIntroduction(match);
  assert.deepEqual(match.rules, rules);
  match.phase = 'live';
  assert.equal(openPositionIntro(match), false);
});
