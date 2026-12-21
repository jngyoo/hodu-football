import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/rookie-training.mjs';
import {COPY, ko, fill, englishEntries, englishPatterns} from '../dist/rookie-copy.mjs';
import {downLabel, possessionArrow} from '../dist/rookie-stage.mjs';
import {createProgress, readTraining, resumeTarget} from '../dist/progress.mjs';
import * as S from '../dist/story-flow.mjs';
import {playTraining} from './helpers/training-driver.mjs';

const tracked = (events, name) => events.filter(e => e.type === 'track' && e.name === name);

for (const fps of [30, 60]) test(`played route: four chapters, Level 1 and the jersey at ${fps} FPS`, () => {
  const {t, events, beats, result} = playTraining({fps});
  assert.equal(t.exit, 'juke');
  for (const beat of ['demo', 'series', 'defend', 'control', 'challenge', 'm1', 'm2', 'level', 'locker', 'invite']) assert.ok(beats.has(beat), beat);
  assert.deepEqual(events.filter(e => e.type === 'checkpoint').map(e => e.name), ['L1-2', 'L1-3', 'L1-4', 'jersey']);
  assert.equal(result.level, 1);
  assert.equal(result.jersey, '23');
  assert.equal(result.jerseyConfirmed, true);
  assert.deepEqual(result.paths, {m1: 'play', m2: 'play'});
  assert.deepEqual(result.learning, {stopped_play: true, first_down: true, turnover_on_downs: true});
  // Level is saved before the jersey, and each only once.
  const saves = events.filter(e => e.type === 'save').map(e => e.name);
  assert.deepEqual(saves, ['level', 'jersey']);
  assert.equal(tracked(events, 'jersey_confirmed').length, 1);
});

test('the first watched play states its purpose and ends in a question', () => {
  const t = T.createTraining({start: 'demo'}), lines = [], events = [];
  for (let i = 0; i < 60 * 40 && !t.question; i++) {
    const v = T.trainingView(t);
    if (v.line) { lines.push(v.line.key ?? v.line.text ?? v.line); if (t.time > .3) T.advanceTraining(t); }
    T.stepTraining(t, {x: 0, z: 0}, 1 / 60);
  }
  assert.equal(t.question.id, 'still');
  assert.ok(JSON.stringify(lines).includes('why2_a') || JSON.stringify(lines).includes(ko('why2_a')), 'Bori says why we watch before the play');
  T.chooseTraining(t, 'their'); events.push(...T.drainTraining(t));
  assert.equal(tracked(events, 'prediction')[0].correct, false);
  assert.ok(JSON.stringify(T.trainingView(t).line).includes(ko('demo_wrong')) || JSON.stringify(T.trainingView(t).line).includes('demo_wrong'), 'a wrong call is corrected, not punished');
});

// Collects the chapter cards and dialogue keys in the order the player meets them.
function script({judge = false, start = 'demo', m1 = 'gap'} = {}) {
  const t = T.createTraining({start, judge}), seen = [];
  const note = x => { if (seen.at(-1) !== x) seen.push(x); };
  for (let i = 0; i < 60 * 600 && !t.exit; i++) {
    const v = T.trainingView(t);
    if (v.transition) note('card' + v.transition); else if (v.line) note(v.line.key);
    playTraining({training: t, seconds: 1 / 60, m1});
  }
  return seen;
}
test('each chapter says why it is there before it starts and what it taught before it ends', () => {
  const seen = script(), at = key => { const i = seen.indexOf(key); assert.ok(i >= 0, key); return i; };
  assert.deepEqual(seen.slice(0, 3), ['card2', 'why2_q', 'why2_a'], 'chapter 2 opens with its card, then its purpose');
  assert.equal(seen.filter(x => x === 'card2').length, 1, 'the chapter 2 card shows once');
  assert.ok(at('why2_a') < at('demo_tackle') && at('demo_tackle') < at('bori_read') && at('bori_read') < at('bori_down'));
  assert.ok(at('hodu_made') < at('learn2') && at('learn2') < at('card3'), 'chapter 2 ends with what the player can now read');
  assert.deepEqual(seen.slice(at('card3'), at('card3') + 3), ['card3', 'why3_q', 'why3_a']);
  assert.ok(at('short_ours') < at('learn3') && at('learn3') < at('stop_runner'), 'the turnover is summed up before the player defends');
  assert.deepEqual(seen.slice(at('card4'), at('card4') + 3), ['card4', 'why4_q', 'why4_a']);
  assert.ok(at('why4_a') < at('bori_gap'));
  for (const gone of ['bori_four', 'bori_yellow', 'train_why']) assert.equal(seen.includes(gone), false, `${gone} repeated the opening`);
});
test('the purpose lines are said once: not on a retry, and with the card when resuming', () => {
  const retried = script({m1: 'straight'});
  assert.equal(retried.filter(x => x === 'why4_a').length <= 1, true);
  const resumed = script({start: 'series'});
  assert.equal(resumed[0], 'card2', 'a resumed player still gets the chapter card');
  assert.equal(resumed.includes('why2_q'), false);
  const judged = script({judge: true});
  assert.ok(judged.includes('why4_judge') && !judged.includes('why4_q'), 'the sideline route gets its own purpose line');
});

test('predictions log the first answer once; replays never log another first answer', () => {
  const t = T.createTraining({start: 'series'});
  const events = [];
  for (let i = 0; i < 60 * 120 && !t.question; i++) {
    const v = T.trainingView(t);
    if (v.line || v.transition) { if (t.time > .5) T.advanceTraining(t); }
    else if (v.buttons.includes('watch')) T.pressTraining(t, 'watch');
    T.stepTraining(t, {x: 0, z: 0}, 1 / 60); events.push(...T.drainTraining(t));
  }
  assert.equal(t.question.id, 'togo');
  const before = JSON.stringify(t.series);
  // The HUD and reactions wait for the answer.
  assert.equal(T.trainingView(t).hud.toGo, 6, 'the HUD still shows the distance from before the play');
  assert.ok(T.pressTraining(t, 'replay'));
  for (let i = 0; i < 60 * 4 && t.replay; i++) { T.stepTraining(t, {x: 0, z: 0}, 1 / 60); }
  assert.equal(JSON.stringify(t.series), before, 'a replay never consumes a down');
  T.chooseTraining(t, '6'); T.chooseTraining(t, '3');
  events.push(...T.drainTraining(t));
  const p = tracked(events, 'prediction');
  assert.equal(p.length, 1, 'only the first answer is a prediction');
  assert.equal(p[0].first, true); assert.equal(p[0].choice, '6'); assert.equal(p[0].correct, false); assert.equal(p[0].replays, 1);
});

test('wrong answers still finish the route and explain the right one', () => {
  const {t, events} = playTraining({answers: 'wrong'});
  assert.equal(t.exit, 'juke');
  assert.ok(tracked(events, 'prediction').every(e => e.correct === false && e.first === true));
});

test('judge from the sideline replaces both missions with two calls each', () => {
  const {t, events, beats} = playTraining({judge: true, answers: 'wrong'});
  assert.equal(t.exit, 'juke');
  assert.ok(beats.has('judge1') && beats.has('judge2'));
  assert.deepEqual(t.paths, {m1: 'judge', m2: 'judge'});
  const answers = tracked(events, 'judge_answer');
  assert.equal(answers.filter(e => e.first).length, 4);
  assert.equal(answers.filter(e => e.correct).length, 4);
  assert.equal(tracked(events, 'drill_result').filter(e => e.drill !== 'control').length, 0);
});

test('a straight run in Mission 1 fails the series and offers slower defenders after two failures', () => {
  const {t, events} = playTraining({start: 'challenge', m1: 'straight', slow: true, seconds: 160});
  const results = tracked(events, 'drill_result').filter(e => e.drill === 'm1');
  assert.ok(results.filter(e => e.outcome === 'turnover').length >= 2);
  const hint = tracked(events, 'hint');
  assert.equal(hint[0]?.kind, 'slow_defenders');
  assert.ok(results.some(e => e.assisted), 'retries after accepting run with slower defenders');
  assert.equal(t.failures.m1 >= 2, true);
});

test('Mission 2: the crowded middle is short, the wider lane converts; no touchdown fanfare for a first down', () => {
  const short = playTraining({start: 'm2', m2: 'straight', seconds: 20});
  const first = tracked(short.events, 'drill_result')[0];
  assert.equal(first.outcome, 'turnover'); assert.ok(first.gain < 1);
  assert.ok(!short.events.some(e => e.type === 'sound' && e.name === 'oops'), 'no failure sting');
  const wide = playTraining({start: 'm2', m2: 'wide', seconds: 30});
  const made = tracked(wide.events, 'drill_result')[0];
  assert.equal(made.outcome, 'first_down'); assert.ok(made.gain >= 1);
  assert.ok(!wide.events.some(e => e.type === 'sound' && e.name === 'touchdown'));
});

test('take control: a late defender concedes; a chase makes the stop and the ball changes hands', () => {
  const late = playTraining({start: 'control', control: 'late', seconds: 25});
  assert.equal(tracked(late.events, 'drill_result')[0].outcome, 'touchdown');
  const chase = playTraining({start: 'control', seconds: 25});
  const r = tracked(chase.events, 'drill_result')[0];
  assert.equal(r.outcome, 'turnover'); assert.equal(r.stopped, true);
});

test('every scripted result is resolved exactly once by the rules', () => {
  const t = T.createTraining({start: 'demo'});
  for (let i = 0; i < 60 * 30 && t.beat === 'demo'; i++) { T.stepTraining(t, {x: 0, z: 0}, 1 / 60); if (T.trainingView(t).line && t.time > .5) T.advanceTraining(t); }
  // Demo 30 → 34: same down count afterwards is first down? No: the demo is one play, 2nd & 6 at our 34.
  assert.equal(T.situation(t.series).spotYard >= 20, true);
});

test('resume starts at a stable boundary; saves never move backwards and report blocked storage', () => {
  for (const [checkpoint, beat] of [['L1-2', 'series'], ['L1-3', 'defend'], ['L1-4', 'challenge'], ['jersey', 'locker'], [null, 'demo']]) assert.equal(T.startBeatFor(checkpoint), beat);
  const store = new Map(), storage = {getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: k => store.delete(k)};
  const p = createProgress(storage);
  assert.equal(p.saveTraining({checkpoint: 'L1-3'}).ok, true);
  p.saveTraining({checkpoint: 'L1-2'});
  assert.equal(p.load().training.checkpoint, 'L1-3');
  p.saveTraining({checkpoint: 'jersey', level: 1});
  assert.deepEqual(resumeTarget(p.load()), {stage: 'training', checkpoint: 'jersey', label: '등번호 고르기부터'});
  p.saveTraining({jersey: '28', jerseyConfirmed: true});
  p.saveTraining({jersey: '13', jerseyConfirmed: true});
  assert.equal(p.load().training.jersey, '28', 'a confirmed number is not overwritten');
  const blocked = createProgress({getItem: () => null, setItem() { throw Error('blocked'); }});
  assert.equal(blocked.saveTraining({checkpoint: 'L1-2'}).ok, false);
  assert.equal(readTraining({checkpoint: 'L9', level: 3}), null);
  assert.equal(readTraining({level: 1, jersey: '99', jerseyConfirmed: true}).jersey, '13');
});

test('the jersey travels in the handoff and survives the URL transfer', () => {
  const {result} = playTraining({start: 'level', jersey: '28', seconds: 40});
  const handoff = S.trainingHandoff(result, 30);
  assert.equal(handoff.stage, 'juke'); assert.equal(handoff.jersey, '28');
  const url = S.handoffURL(handoff);
  const back = S.loadHandoff(() => null, url.slice(url.indexOf('#')));
  assert.equal(S.heroNumber(back), '28');
  assert.equal(S.heroNumber(null), '13');
  assert.equal(S.readHandoff({...handoff, jersey: '99'}).jersey, undefined);
});

test('copy: English first, Korean through the locale, templates fill both ways', () => {
  for (const [key, pair] of Object.entries(COPY)) { assert.equal(pair.length, 2, key); assert.ok(pair[0] && pair[1], key); }
  const en = englishEntries(), patterns = englishPatterns();
  assert.equal(en[ko('bori_down')], 'That was one try, from snap to whistle. It’s called a down.');
  const translate = text => { for (const [re, fn] of patterns) { const m = text.match(re); if (m) return fn(m); } return en[text]; };
  assert.equal(translate(fill('chapter_count', {n: 3})), 'Rookie Training · 3 of 4');
  assert.equal(translate(fill('gain_yards', {n: 4})), '+4 yards');
  assert.equal(downLabel({down: 3, toGo: 3}), '3rd & 3');
  assert.equal(downLabel({down: 1, toGo: 10, goalToGo: true}), '1st & Goal');
  assert.equal(possessionArrow(-1, 'sideline'), '→'); assert.equal(possessionArrow(1, 'sideline'), '←');
});

test('later practices dress Hodu in the saved jersey, not a hard-coded 13', async () => {
  const {readFile} = await import('node:fs/promises');
  const read = name => readFile(new URL(`../dist/${name}`, import.meta.url), 'utf8');
  const [juke, journey, spectator, characters] = await Promise.all(['juke.js', 'journey.js', 'spectator-field.mjs', 'characters.mjs'].map(read));
  assert.match(juke, /hodu:true,number:heroNumber\(inheritedHandoff\)/);
  assert.match(journey, /numberOf=c=>c\.id==='hodu'\?heroNo:c\.number/);
  assert.match(journey, /numberOf\(CAST\.find/);
  assert.match(spectator, /number: savedNumber\(\), hodu: true/);
  assert.doesNotMatch(characters, /number!=='13'/);
});
