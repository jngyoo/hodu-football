import test from 'node:test';
import assert from 'node:assert/strict';
import {createPossession, resolvePlay, possessionAfterTurnover, YARD} from '../dist/rules.mjs';
import {spectatorPlay, spectatorFrame, fieldYards, spectatorSession, PLAY_SECONDS} from '../dist/spectator.mjs';
import {spectatorWords} from '../dist/spectator-ui.mjs';
import {translate} from '../dist/i18n.mjs';
import en from '../dist/locales/en.mjs';

const korean = spectatorWords(t => t);
const english = spectatorWords(t => translate(t, en));
for (const [index, down, toGo, gain, outcome, team, nextDown, nextToGo, target, text] of [
  [0, 1, 10, 4, 'continue', 'hodu', 2, 6, 10, /6 yards still to go/],
  [1, 3, 2, 3, 'first_down', 'hodu', 1, 10, 13, /3-yard run/],
  [2, 4, 2, 1, 'turnover', 'opponent', 1, 10, -9, /1 yard short/],
]) {
  test('spectator ' + 'ABC'[index] + ' agrees on the tackle, next team, target and explanation', () => {
    const p = spectatorPlay(index);
    assert.deepEqual([p.before.team, p.before.down, p.before.toGo], ['hodu', down, toGo]);
    assert.equal(p.outcome, outcome);
    assert.deepEqual([p.after.team, p.after.down, p.after.toGo], [team, nextDown, nextToGo]);
    assert.equal(p.after.spotZ, p.stoppedZ);
    assert.equal(Math.round(fieldYards(p, p.after.targetZ)), target);
    assert.equal(p.after.direction, team === 'hodu' ? -1 : 1);
    const end = spectatorFrame(p, PLAY_SECONDS);
    assert.equal(Math.round(end.ball), gain);
    assert.equal(end.contact, 1);
    assert.deepEqual(end, spectatorFrame(p, PLAY_SECONDS * 2));
    assert.match(english.reason[p.outcome](p), text);
    assert.doesNotMatch(english.fieldDescription(p, 'feedback'), /[가-힣{}]/);
    assert.match(english.fieldDescription(p, 'question'), /tackled/);
    assert.match(korean.reason[p.outcome](p), /[가-힣]/);
    assert.doesNotMatch(korean.fieldDescription(p, 'feedback'), /[{}]/);
    const snapshots = [0, .5, 1.3, PLAY_SECONDS].map(t => spectatorFrame(p, t));
    assert.deepEqual(snapshots, [0, .5, 1.3, PLAY_SECONDS].map(t => spectatorFrame(spectatorPlay(index), t)));
  });
}

test('a fourth-down turnover swaps either team and goals at the actual spot', () => {
  for (const [team, dir] of [['hodu', -1], ['opponent', 1]]) {
    const s = createPossession({team, direction: dir, spotZ: 0, goalZ: dir * 20, ownGoalZ: -dir * 20});
    assert.equal(possessionAfterTurnover(s), null);
    s.chances = 1;
    resolvePlay(s, dir * YARD);
    const next = possessionAfterTurnover(s);
    assert.notEqual(next.team, team);
    assert.deepEqual([next.playStartZ, next.direction, next.goalZ, next.ownGoalZ, next.chances], [s.spotZ, -dir, s.ownGoalZ, s.goalZ, 4]);
  }
});

test('responses are locked until the freeze and only the first answer per scene counts as first', () => {
  const events = [];
  const s = spectatorSession('menu', (name, props) => events.push({name, ...props}));
  s.answer('continue'); s.next(); s.replay(); assert.equal(s.phase, 'setup');
  s.start(); s.step(.4); s.answer('turnover'); assert.equal(s.phase, 'playing');
  s.step(5); const frozen = spectatorFrame(s.play, s.elapsed);
  s.replay(); s.step(PLAY_SECONDS); assert.deepEqual(spectatorFrame(s.play, s.elapsed), frozen);
  s.answer('turnover'); s.answer('continue'); assert.equal(s.selection, 'turnover');
  s.replay(); s.step(3); s.answer('continue'); s.next();
  for (let i = 1; i < 3; i++) {
    assert.equal(s.index, i); s.start(); s.step(3); s.answer('continue'); s.next();
  }
  s.exit('escape');
  assert.equal(s.phase, 'closed');
  assert.deepEqual(events.map(e => e.name.replace('spectator_', '')), [
    'start','replay','first_answer','replay','retry_answer','next','first_answer','next','first_answer','next','exit',
  ]);
  assert.deepEqual(events.filter(e => e.name.endsWith('answer')).map(e => [e.scene, e.attempt, e.correct]), [
    ['A', 1, false], ['A', 2, true], ['B', 1, false], ['C', 1, false],
  ]);
  assert.equal(new Set(events.map(e => e.run)).size, 1);
  assert.equal(events.at(-1).completed, true);
});

test('leaving mid-play logs one partial exit, and reopening starts an independent run', () => {
  const events = [];
  const track = (name, props) => events.push({name, ...props});
  const first = spectatorSession('pause', track);
  first.start(); first.step(1); first.exit('escape'); first.step(3); first.exit();
  const next = spectatorSession('recap', track);
  assert.deepEqual([next.phase, next.elapsed, next.index], ['setup', 0, 0]);
  assert.equal(events.length, 3);
  assert.deepEqual([events[1].phase, events[1].answered, events[1].completed], ['playing', 0, false]);
  assert.notEqual(events[0].run, events[2].run);
});
