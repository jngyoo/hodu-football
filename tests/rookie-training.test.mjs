import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/rookie-training.mjs';
import {COPY, ko, fill, englishEntries, englishPatterns} from '../dist/rookie-copy.mjs';
import {downLabel, possessionArrow} from '../dist/rookie-stage.mjs';
import {createProgress, readTraining, resumeTarget} from '../dist/progress.mjs';
import * as S from '../dist/story-flow.mjs';
import {playTraining, openSide} from './helpers/training-driver.mjs';

const tracked = (events, name) => events.filter(e => e.type === 'track' && e.name === name);

const results = (events, drill) => tracked(events, 'drill_result').filter(e => e.drill === drill);
const sounds = events => events.filter(e => e.type === 'sound').map(e => e.name);

for (const fps of [30, 60]) test(`played route: our drive, their drive, Level 1 and the jersey at ${fps} FPS`, () => {
  const {t, events, beats, result} = playTraining({fps});
  assert.equal(t.exit, 'juke');
  for (const beat of ['offense', 'drive_play', 'defense', 'stand_play', 'level', 'locker', 'invite']) assert.ok(beats.has(beat), beat);
  assert.deepEqual(events.filter(e => e.type === 'checkpoint').map(e => e.name), ['L1-2', 'L1-3', 'jersey']);
  assert.equal(result.level, 1);
  assert.equal(result.jersey, '23');
  assert.equal(result.jerseyConfirmed, true);
  assert.deepEqual(result.paths, {m1: 'play', m2: 'play'});
  assert.deepEqual(result.learning, {stopped_play: true, first_down: true, turnover_on_downs: true});
  assert.equal(t.score, 6, 'one touchdown on the scoreboard');
  // Level is saved before the jersey, and each only once.
  assert.deepEqual(events.filter(e => e.type === 'save').map(e => e.name), ['level', 'jersey']);
  assert.equal(tracked(events, 'jersey_confirmed').length, 1);
  // Nothing is watched and nothing is asked: the player only plays.
  assert.equal(tracked(events, 'prediction').length, 0);
  assert.equal(tracked(events, 'mission_clear').map(e => e.how).join(), 'touchdown,stop');
});

test('our drive: a tackle spends a try, yellow refills them, the end zone scores six', () => {
  // Step by step, to read the HUD at each result.
  const u = T.createTraining(), log = [];
  for (let i = 0; i < 60 * 120 && u.beat !== 'defense'; i++) {
    const {events} = playTraining({training: u, seconds: 1 / 60});
    for (const e of events) if (e.type === 'track' && e.name === 'drill_result') log.push({outcome: e.outcome, hud: {...T.trainingView(u).hud}, renewed: T.trainingView(u).renewed, line: u.line?.key});
  }
  assert.equal(log[0].outcome, 'continue', 'the first play is stopped short of yellow');
  assert.deepEqual([log[0].hud.down, log[0].hud.side], [2, 'us'], 'one try spent, still our ball');
  assert.equal(log[0].line, 'tackled_first');
  const first = log.find(e => e.outcome === 'first_down');
  assert.ok(first, 'the drive crosses yellow');
  assert.deepEqual([first.hud.down, first.hud.goalToGo, first.renewed], [1, true, true], 'four new tries, and the next line is the goal line');
  assert.ok(['fd_line', 'fd_first_try'].includes(first.line));
  assert.equal(log.at(-1).outcome, 'touchdown');
  assert.equal(u.score, 6);
  assert.ok(log.length <= 8, `a clean drive is short (${log.length} plays)`);
});

test('the first play is defended tightly once, and the open side changes from play to play', () => {
  const t = T.createTraining();
  playTraining({training: t, until: t => t.step?.live});
  const safety = t.live.defenders.find(d => d.role === 'safety');
  assert.equal(safety.pace > 5, true);
  const sides = [openSide(t.live)];
  playTraining({training: t, until: t => t.missionPlays === 1 && t.step?.live});
  sides.push(openSide(t.live));
  assert.equal(t.live.defenders.find(d => d.role === 'safety').pace < 5, true, 'later plays are defended normally');
  assert.notEqual(sides[0], sides[1]);
});

test('Bori says one line after each play and it stays until the player starts the next one', () => {
  const t = T.createTraining();
  playTraining({training: t, until: t => t.missionPlays === 1 && t.step?.live});
  const v = T.trainingView(t);
  assert.deepEqual([v.line.key, v.line.vars.m, v.canAdvance, v.waitingReady], ['tackled_first', 3, false, true]);
  for (let i = 0; i < 60 * 8; i++) T.stepTraining(t, {x: 0, z: 0}, 1 / 60);
  assert.equal(T.trainingView(t).line.key, 'tackled_first', 'waiting does not take the line away');
  T.stepTraining(t, {x: 1, z: 0}, 1 / 60);
  assert.equal(T.trainingView(t).line, null, 'it leaves when the play starts');
  assert.equal(translate(fill('tackled_first', {m: 3})), 'Good! We go again from where you fell. 3 tries left.');
});

test('the HUD counts the yards down while Hodu runs', () => {
  const t = T.createTraining();
  playTraining({training: t, until: t => t.step?.live});
  assert.equal(T.trainingView(t).toGoLive, null, 'before the snap the HUD shows the set distance');
  assert.equal(T.trainingView(t).hud.toGo, 10);
  const seen = [];
  for (let i = 0; i < 60 * 6 && t.step?.live; i++) { T.stepTraining(t, {x: i < 30 ? openSide(t.live) : 0, z: -1}, 1 / 60); const n = T.trainingView(t).toGoLive; if (n !== null) seen.push(n); }
  assert.ok(seen.length > 5 && seen.at(-1) < seen[0], `yards to yellow fall during the run (${seen[0]} → ${seen.at(-1)})`);
  assert.ok(seen.every((n, i) => Number.isInteger(n) && n >= 0));
});

test('four tries without yellow: the ball changes hands, the same series is replayed, slower defenders are offered', () => {
  const {t, events} = playTraining({run: 'straight', slow: true, seconds: 160, until: t => t.assist.m1 && t.missionPlays >= 1});
  const drive = results(events, 'drive');
  assert.ok(drive.filter(e => e.outcome === 'turnover').length >= 2);
  assert.ok(sounds(events).includes('possession_lost'));
  assert.equal(tracked(events, 'hint')[0]?.kind, 'slow_defenders');
  assert.ok(drive.some(e => e.assisted), 'retries after accepting run with slower defenders');
  assert.equal(t.score, 0);
  // A failed series starts again where that series began.
  const u = T.createTraining();
  playTraining({training: u, until: t => t.learning.first_down && t.step?.live});
  const start = u.series.spotZ;
  playTraining({training: u, run: 'straight', until: t => t.failures.m1 === 1 && t.step?.live});
  if (u.failures.m1) assert.equal(u.series.spotZ, start, 'not back at the kickoff spot');
  const failed = T.createTraining();
  playTraining({training: failed, run: 'straight', until: t => t.failures.m1 === 1});
  const v = T.trainingView(failed);
  assert.deepEqual([v.status, v.line.key, v.hud.side, v.hud.changed], ['drive_failed', 'drive_lost', 'them', true]);
});

test('their drive: a stop leaves them one try, a second stop hands us the ball', () => {
  const {t, events} = playTraining({start: 'defense', until: t => t.beat === 'level'});
  const stand = results(events, 'stand');
  assert.deepEqual(stand.map(e => e.outcome), ['continue', 'turnover']);
  assert.ok(stand.every(e => e.stopped));
  assert.equal(t.cleared.m2, true);
  assert.equal(t.score, 6, 'a player who resumes on defense had already scored');
  // After the first stop it is fourth down and the runner drifts the other way.
  const u = T.createTraining({start: 'defense'});
  playTraining({training: u, until: t => t.step?.live});
  assert.deepEqual([T.trainingView(u).hud.down, T.trainingView(u).hud.toGo, T.trainingView(u).hud.side, u.live.lean], [3, 5, 'them', 1]);
  playTraining({training: u, until: t => t.standPlays === 1 && t.step?.live});
  assert.deepEqual([T.trainingView(u).hud.down, u.live.lean, T.trainingView(u).line.key], [4, -1, 'stand_one_more']);
});

test('their drive: letting the runner past yellow replays the stand and offers a slower runner', () => {
  const {t, events} = playTraining({start: 'defense', tackle: 'late', slow: true, seconds: 120, until: t => t.assist.m2 && t.step?.live});
  const stand = results(events, 'stand');
  assert.ok(stand.length >= 2 && stand.every(e => !e.stopped));
  assert.equal(tracked(events, 'hint')[0]?.kind, 'slow_runner');
  assert.deepEqual([T.trainingView(t).hud.down, T.trainingView(t).line.key], [3, 'stand_again']);
  assert.equal(t.live.speed < 1, true);
  assert.equal(t.score, 6, 'practice: their run does not change the score');
});

test('judge from the sideline replaces both halves with two calls each', () => {
  const {t, events, beats} = playTraining({judge: true, answers: 'wrong'});
  assert.equal(t.exit, 'juke');
  assert.ok(beats.has('judge1') && beats.has('judge2'));
  assert.deepEqual(t.paths, {m1: 'judge', m2: 'judge'});
  const answers = tracked(events, 'judge_answer');
  assert.equal(answers.filter(e => e.first).length, 4);
  assert.equal(answers.filter(e => e.correct).length, 4);
  assert.equal(tracked(events, 'drill_result').length, 0);
  assert.deepEqual(T.trainingResult(t).learning, {stopped_play: true, first_down: true, turnover_on_downs: true});
});

test('the screen states one goal: scoreboard on the field, Level 1 says what the player now knows', () => {
  const t = T.createTraining();
  assert.deepEqual([T.trainingView(t).transition, T.trainingView(t).scoreboard, T.trainingView(t).score], [2, true, 0]);
  playTraining({training: t, until: t => t.step?.live});
  assert.equal(T.trainingView(t).goal, 'goal_drive');
  // Touchdown: the HUD steps aside, the score changes, and the team runs to Hodu.
  playTraining({training: t, until: t => t.cleared.m1});
  const td = T.trainingView(t), near = id => Math.hypot(td.actors[id].x - td.actors.hodu.x, td.actors[id].z - td.actors.hodu.z);
  assert.deepEqual([td.hud, td.goal, td.score, td.status, td.celebrate.touchdown], [null, null, 6, 'touchdown_six', true]);
  assert.ok(near('bori') < 2.5 && near('mond') < 3.8, 'Bori and Mond celebrate beside Hodu');
  assert.ok(Math.abs(td.actors.bori.x) <= Math.abs(td.actors.hodu.x) + 1.9 && Math.abs(td.actors.mond.x) < 4, 'and stay inside the picture');
  playTraining({training: t, until: t => t.beat === 'level'});
  const v = T.trainingView(t);
  assert.deepEqual([v.levelCard, v.won, v.score, v.scoreboard, v.buttons.join()], [true, true, 6, false, 'continue']);
  assert.equal(v.hud, null);
  const judged = T.createTraining({judge: true});
  assert.equal(T.trainingView(judged).scoreboard, false, 'no score when the halves are judged, not played');
});

test('resume starts at a stable boundary; saves never move backwards and report blocked storage', () => {
  for (const [checkpoint, beat] of [['L1-2', 'offense'], ['L1-3', 'defense'], ['L1-4', 'defense'], ['jersey', 'locker'], [null, 'offense']]) assert.equal(T.startBeatFor(checkpoint), beat);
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

const en = englishEntries(), patterns = englishPatterns();
function translate(text) { for (const [re, fn] of patterns) { const m = text.match(re); if (m) return fn(m); } return en[text]; }
test('copy: English first, Korean through the locale, templates fill both ways', () => {
  for (const [key, pair] of Object.entries(COPY)) { assert.equal(pair.length, 2, key); assert.ok(pair[0] && pair[1], key); }
  assert.equal(en[ko('fd_line')], 'Tackled, but past yellow! That’s four new tries. Now the end zone!');
  assert.equal(translate(fill('togo_yellow', {n: 6})), '6 yards to yellow');
  assert.equal(translate(fill('togo_goal', {n: 8})), '8 yards to the end zone');
  assert.equal(translate(fill('tries_left', {m: 2})), 'Keep going! 2 tries left.');
  assert.equal(translate(fill('tv_label', {s: '2nd & 6'})), 'On TV: 2nd & 6');
  assert.equal(translate(fill('score_line', {a: 6, b: 0})), 'Hodu’s team 6 : 0 Visitors');
  assert.equal(translate(fill('level_won', {a: 6, b: 0})), 'First practice game won 6 : 0');
  assert.equal(translate(fill('gain_yards', {n: 4})), '+4 yards');
  for (const n of [1, 2, 3]) assert.ok(COPY['chapter_' + n] && COPY['chapter_' + n + '_sub'] && COPY['chapter_' + n + '_kicker'], `chapter ${n} card`);
  // The opening says "기회" for a try; training says the same word.
  for (const [key, [, korean]] of Object.entries(COPY)) assert.equal(korean.includes('시도'), false, key);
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
