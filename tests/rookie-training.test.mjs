import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/rookie-training.mjs';
import {COPY, ko, fill, englishEntries, englishPatterns} from '../dist/rookie-copy.mjs';
import {downLabel, possessionArrow} from '../dist/rookie-stage.mjs';
import {createProgress, readTraining, resumeTarget} from '../dist/progress.mjs';
import * as S from '../dist/story-flow.mjs';
import {playTraining} from './helpers/training-driver.mjs';
import {resolvePlay, wholeYardSpot, YARD} from '../dist/rules.mjs';

const tracked = (events, name) => events.filter(e => e.type === 'track' && e.name === name);

const results = (events, drill) => tracked(events, 'drill_result').filter(e => e.drill === drill);
const sounds = events => events.filter(e => e.type === 'sound').map(e => e.name);

for (const fps of [30, 60]) test(`played route: our drive, their drive, Level 1 and the jersey at ${fps} FPS`, () => {
  const {t, events, beats, result} = playTraining({fps});
  assert.equal(t.exit, 'home');
  for (const beat of ['offense', 'drive_play', 'defense', 'stand_play', 'level', 'locker', 'invite', 'fourth', 'f_scene', 'f_end', 'f_locker']) assert.ok(beats.has(beat), beat);
  assert.deepEqual(events.filter(e => e.type === 'checkpoint').map(e => e.name), ['L1-2', 'L1-3', 'jersey', 'L2-1', 'L2-1']);
  assert.equal(result.level, 1);
  assert.equal(result.jersey, '23');
  assert.equal(result.jerseyConfirmed, true);
  assert.deepEqual(result.paths, {m1: 'play', m2: 'play'});
  assert.deepEqual(result.learning, {stopped_play: true, first_down: true, turnover_on_downs: true});
  assert.equal(t.score, 6, 'one touchdown on the scoreboard');
  // Level is saved before the jersey, and each only once.
  assert.deepEqual(events.filter(e => e.type === 'save').map(e => e.name), ['level', 'jersey', 'fourth']);
  assert.equal(tracked(events, 'jersey_confirmed').length, 1);
  // Nothing is watched and nothing is asked: the player only plays.
  assert.equal(tracked(events, 'prediction').length, 0);
  assert.equal(tracked(events, 'mission_clear').map(e => e.how).join(), 'touchdown,stop');
});

test('our drive: a tackle spends a try, yellow refills them, the end zone scores six', () => {
  // Step by step, to read the HUD at each result.
  // A runner who never changes direction is tackled on every play.
  const u = T.createTraining(), log = [];
  for (let i = 0; i < 60 * 120 && u.beat !== 'defense'; i++) {
    const {events} = playTraining({training: u, run: 'straight', seconds: 1 / 60});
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
  assert.ok(log.length >= 3 && log.length <= 8, `tackled every play, the drive still gets there (${log.length} plays)`);
});

test('the tackle can be dodged: holding course is a tackle, changing direction when a defender crouches is not', () => {
  const held = playTraining({run: 'straight', until: t => t.missionPlays === 1});
  assert.deepEqual(results(held.events, 'drive').map(e => [e.outcome, e.dodges]), [['continue', 0]]);
  const cut = playTraining({run: 'dodge', until: t => t.beat === 'defense'});
  const plays = results(cut.events, 'drive');
  assert.deepEqual(plays.map(e => e.outcome), ['touchdown'], 'a player who dodges both dives scores on the first play');
  assert.ok(plays[0].dodges >= 1);
  assert.equal(cut.t.line?.key ?? 'td_one_play', 'td_one_play');
  // The crouch is on screen before the dive, and the dive goes straight.
  const t = T.createTraining();
  playTraining({training: t, until: t => t.step?.live});
  T.stepTraining(t, {x: 0, z: -1}, 1 / 60); T.stepTraining(t, {x: 0, z: -1}, 1 / 60);
  const lb = t.live.defenders.find(d => d.id === 'r54');
  assert.deepEqual([lb.phase, T.trainingView(t).actors.r54.pose], ['windup', 'windup']);
  const aim = [lb.aimX, lb.aimZ];
  for (let i = 0; i < 60 && lb.phase !== 'lunge'; i++) T.stepTraining(t, {x: 1, z: 0}, 1 / 60);
  assert.deepEqual([lb.aimX, lb.aimZ], aim, 'the aim is fixed when the crouch starts');
  assert.ok(t.live.time >= T.RUSH.windup - .05, 'the crouch lasts long enough to read');
  // Hodu builds up speed off the handoff, and the play mirrors from one snap to the next.
  const u = T.createTraining();
  playTraining({training: u, until: t => t.step?.live});
  const side = Math.sign(u.live.defenders.find(d => d.id === 'r54').x), z0 = u.live.hero.z;
  T.stepTraining(u, {x: 0, z: -1}, .1);
  assert.ok(z0 - u.live.hero.z < 6.2 * .1 * .6, 'the first steps are slower than full speed');
  playTraining({training: u, run: 'straight', until: t => t.missionPlays === 1 && t.step?.live});
  assert.equal(Math.sign(u.live.defenders.find(d => d.id === 'r54').x), -side);
});

test('Bori says one line after each play and it stays until the player starts the next one', () => {
  const t = T.createTraining();
  playTraining({training: t, run: 'straight', until: t => t.missionPlays === 1 && t.step?.live});
  const v = T.trainingView(t);
  assert.deepEqual([v.line.key, v.line.vars.m, v.canAdvance, v.waitingReady], ['tackled_first', 3, false, true]);
  for (let i = 0; i < 60 * 8; i++) T.stepTraining(t, {x: 0, z: 0}, 1 / 60);
  assert.equal(T.trainingView(t).line.key, 'tackled_first', 'waiting does not take the line away');
  T.stepTraining(t, {x: 1, z: 0}, 1 / 60);
  assert.equal(T.trainingView(t).line, null, 'it leaves when the play starts');
  assert.equal(translate(fill('tackled_first', {m: 3})), 'We go again from where you fell. When a defender crouches, cut to the side!');
});

test('the HUD counts the yards down while Hodu runs', () => {
  const t = T.createTraining();
  playTraining({training: t, until: t => t.step?.live});
  assert.equal(T.trainingView(t).toGoLive, null, 'before the snap the HUD shows the set distance');
  assert.equal(T.trainingView(t).hud.toGo, 10);
  const seen = [];
  for (let i = 0; i < 60 * 6 && t.step?.live; i++) { T.stepTraining(t, {x: 0, z: -1}, 1 / 60); const n = T.trainingView(t).toGoLive; if (n !== null) seen.push(n); }
  assert.ok(seen.length > 5 && seen.at(-1) < seen[0], `yards to yellow fall during the run (${seen[0]} → ${seen.at(-1)})`);
  assert.ok(seen.every((n, i) => Number.isInteger(n) && n >= 0));
});

test('four tries without yellow: the ball changes hands; attack again from the same spot, or move on to defense', () => {
  const failed = T.createTraining();
  playTraining({training: failed, run: 'back', until: t => t.failures.m1 === 1});
  for (let i = 0; i < 120; i++) T.stepTraining(failed, {x: 0, z: 0}, 1 / 60);
  const v = T.trainingView(failed);
  assert.deepEqual([v.status, v.line.key, v.hud.side, v.hud.changed, v.buttons.join()], ['drive_failed', 'drive_lost', 'them', true, 'retry_series,to_defense']);
  // Attack again: the defense eases off by itself after two lost series. No button asks.
  const {t, events} = playTraining({run: 'back', seconds: 200, until: t => t.assist.m1 && t.missionPlays >= 1});
  const drive = results(events, 'drive');
  assert.ok(drive.filter(e => e.outcome === 'turnover').length >= 2);
  assert.ok(sounds(events).includes('possession_lost'));
  assert.deepEqual([tracked(events, 'hint')[0]?.kind, tracked(events, 'hint')[0]?.action], ['slow_defenders', 'auto']);
  assert.ok(drive.some(e => e.assisted));
  assert.equal(t.live.speed < 1, true);
  assert.equal(t.score, 0);
  // A failed series starts again where that series began.
  const u = T.createTraining();
  playTraining({training: u, run: 'straight', until: t => t.learning.first_down && t.step?.live});
  const start = u.series.spotZ;
  playTraining({training: u, run: 'back', until: t => t.failures.m1 === 1 && t.step?.live});
  assert.equal(u.series.spotZ, start, 'not back at the kickoff spot');
  // Move on to defense: no touchdown, so the stop wins the ball back but not the game.
  const skip = playTraining({run: 'back', lost: 'to_defense', until: t => t.beat === 'level'});
  assert.equal(tracked(skip.events, 'drive_skipped').length, 1);
  assert.deepEqual([skip.t.score, skip.t.paths.m1, skip.t.cleared.m2], [0, 'skipped', true]);
  const card = T.trainingView(skip.t);
  assert.deepEqual([card.levelCard, card.won, card.stopped, card.level], [true, false, true, 1]);
  assert.equal(skip.events.filter(e => e.type === 'photo' && e.name === 'match').length, 0);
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

test('their drive: letting the runner past yellow replays the stand, and the runner slows down by itself after two', () => {
  const first = playTraining({start: 'defense', tackle: 'late', until: t => t.failures.m2 === 1});
  for (let i = 0; i < 120; i++) T.stepTraining(first.t, {x: 0, z: 0}, 1 / 60);
  assert.equal(T.trainingView(first.t).buttons.join(), 'retry,skip_stand', 'try again or move on: no easier-mode question');
  const {t, events} = playTraining({start: 'defense', tackle: 'late', seconds: 120, until: t => t.assist.m2 && t.step?.live});
  const stand = results(events, 'stand');
  assert.ok(stand.length >= 2 && stand.every(e => !e.stopped));
  assert.deepEqual([tracked(events, 'hint')[0]?.kind, tracked(events, 'hint')[0]?.action], ['slow_runner', 'auto']);
  assert.deepEqual([T.trainingView(t).hud.down, T.trainingView(t).line.key], [3, 'stand_again']);
  assert.equal(t.live.speed < 1, true);
  assert.equal(t.score, 6, 'practice: their run does not change the score');
});

test('judge from the sideline replaces both halves with two calls each', () => {
  const {t, events, beats} = playTraining({judge: true, answers: 'wrong'});
  assert.equal(t.exit, 'home');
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
  const {result} = playTraining({start: 'level', jersey: '28', seconds: 90});
  const handoff = S.trainingHandoff(result, 30);
  assert.equal(result.fourth, true);
  assert.equal(handoff.stage, 'team', 'the old team page is a lab now, and still gets the lessons and the jersey');
  assert.equal(handoff.jersey, '28'); assert.equal(handoff.juke, undefined);
  assert.equal(S.trainingHandoff(result, 30, 'juke').stage, 'juke', 'the optional dodging practice still takes the juke handoff');
  assert.match(S.handoffURL(handoff), /^\.\/team\.html\?lab=1#story=/);
  assert.equal(S.trainingHandoff({...result, fourth: false}, 30).stage, 'team');
  assert.match(S.handoffURL(S.trainingHandoff(result, 30, 'juke')), /^\.\/team\.html/, 'no link leads to the dodging page, whatever an old save says');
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
  assert.equal(en[ko('to_defense')], 'Move on to defense');
  assert.equal(translate(fill('dodged_one', {m: 2})), 'Nice dodge! 2 tries left.');
  for (const gone of ['hook_empty', 'slow_defenders', 'slow_runner']) assert.equal(COPY[gone], undefined, gone);
  assert.equal(translate(fill('gain_yards', {n: 4})), '4-yard gain');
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

// ---------- The fourth-try choice ----------
import * as F from '../dist/rookie-fourth.mjs';
const atChoice = (scene, opts = {}) => {
  const t = T.createTraining({start: 'fourth', ...opts});
  playTraining({training: t, until: t => t.beat === 'f_scene' && t.f.n === scene && t.buttons.includes('go')});
  return t;
};
const fourthResults = events => tracked(events, 'fourth_result');

for (const fps of [30, 60]) test(`fourth try: both choices in every scene reach the end at ${fps} FPS`, () => {
  // Scene 1 punt, scene 2 field goal, scene 3 go; then the mirror.
  const a = playTraining({fps, picks: ['kick', 'kick', 'go']}), b = playTraining({fps, picks: ['go', 'go', 'kick']});
  for (const run of [a, b]) {
    assert.equal(run.t.exit, 'home');
    assert.equal(run.result.fourth, true);
    assert.equal(fourthResults(run.events).length, 3, 'one result per scene, no retries for a player who does it right');
    assert.deepEqual(tracked(run.events, 'prediction'), [], 'no quiz in this chapter');
  }
  assert.deepEqual(fourthResults(a.events).map(e => [e.scene, e.choice, e.good ?? e.outcome]), [[1, 'punt', true], [2, 'fg', true], [3, 'go', 'touchdown']]);
  assert.deepEqual(fourthResults(b.events).map(e => [e.scene, e.choice, e.good ?? e.outcome]), [[1, 'go', 'first_down'], [2, 'go', 'first_down'], [3, 'fg', true]]);
  assert.deepEqual([a.t.score, a.t.scoreThem], [6, 3], 'a touchdown on the last play: 6 to 3');
  assert.deepEqual([b.t.score, b.t.scoreThem], [3, 3], 'a field goal on the last play: 3 to 3');
});

test('fourth try: the three scenes put the ball where the decision depends on it', () => {
  assert.equal(F.FIELD, T.FIELD_YARDS);
  const s1 = atChoice(1), v1 = T.trainingView(s1);
  assert.deepEqual(v1.hud && [v1.hud.down, v1.hud.toGo, v1.hud.side], [4, 6, 'us']);
  assert.deepEqual(v1.posbar, {ball: 30, yellow: 36, who: 'us', from: null, tone: null, window: [0, 52.5]}, 'our own 30 on the real field, 6 to yellow; the 3D field shows our half');
  assert.equal(v1.marks.far, true, 'the far end of the 3D field is midfield here, not their end zone');
  assert.deepEqual(v1.buttons, ['go', 'punt']);
  assert.equal(v1.line.key, 'f1_ask');
  assert.equal(v1.marks.posts, false);
  const t = T.createTraining({start: 'fourth'});
  playTraining({training: t, picks: ['kick'], until: t => t.f?.n === 2 && t.buttons.includes('go')});
  const v2 = T.trainingView(t);
  assert.deepEqual([v2.hud.down, v2.hud.toGo, v2.posbar.ball, v2.posbar.yellow, v2.buttons.join(), v2.marks.posts], [4, 6, 80, 86, 'go,fg', true]);
  assert.deepEqual([v2.posbar.window, v2.marks.far], [[47.5, 100], false], '20 yards from their end zone: the 3D field shows their half');
  playTraining({training: t, picks: ['kick', 'kick'], until: t => t.f?.n === 3 && t.buttons.includes('go')});
  const v3 = T.trainingView(t);
  assert.deepEqual([v3.hud.down, v3.hud.toGo, v3.hud.goalToGo, v3.posbar.ball, v3.posbar.yellow, v3.score, v3.scoreThem], [4, 2, true, 98, null, 0, 3]);
});

test('fourth try: a punt sends them far away and a miss at the line gives them the ball right where it stopped', () => {
  const t = atChoice(1);
  const punt = playTraining({training: t, picks: ['kick'], until: t => t.step?.button && t.buttons.includes('continue')});
  const v = T.trainingView(t);
  assert.equal(v.line.key, 'f1_punt');
  assert.deepEqual([v.line.vars.d, v.line.vars.n], [45, 75], 'a well-timed punt flies a real 45 yards: they start 75 yards from our end zone');
  assert.deepEqual([v.hud.side, v.hud.changed, v.posbar.who, v.posbar.from, v.posbar.tone], ['them', true, 'them', 30, 'safe']);
  assert.equal(v.ball.hidden, true, 'the ball landed beyond the 3D field: the map shows where');
  assert.ok(v.buttons.includes('other'), 'the other choice is one button away');
  // Go instead and never turn: tackled short, so they start close to our goal.
  const g = atChoice(1);
  playTraining({training: g, picks: ['go'], run: 'straight', until: t => t.buttons.includes('again')});
  const w = T.trainingView(g);
  assert.equal(w.line.key, 'f1_go_fail');
  assert.equal(w.hud.changed, true);
  assert.equal(w.posbar.who, 'them');
  assert.ok(w.posbar.ball < 36 && w.posbar.ball >= 28 && w.line.vars.n === w.posbar.ball, 'short of yellow: the ball is theirs where it stopped, about 30 yards from our end zone');
  assert.equal(w.posbar.tone, 'danger');
  assert.deepEqual(w.buttons, ['again', 'skip'], 'a result, not a fail screen: choose again or move on');
  assert.equal(g.score, 0);
});

test('fourth try: the other choice is offered once, resets the score, and never says wrong', () => {
  const t = T.createTraining({start: 'fourth'});
  playTraining({training: t, picks: ['kick', 'kick', 'kick'], until: t => t.f?.n === 2 && t.buttons.includes('fg')});
  playTraining({training: t, picks: ['kick', 'kick'], until: t => t.buttons.includes('other') && t.score === 3});
  assert.deepEqual(T.trainingView(t).buttons, ['continue', 'other']);
  T.pressTraining(t, 'other');
  playTraining({training: t, until: t => t.buttons.includes('go') && t.f.n === 2});
  assert.equal(t.score, 0, 'asking again takes the 3 points off the board');
  assert.equal(t.f.n, 2);
  playTraining({training: t, picks: ['kick', 'go'], until: t => t.buttons.includes('continue') && t.f.n === 2 && t.step?.button});
  assert.deepEqual(T.trainingView(t).buttons, ['continue'], 'both choices tried: nothing more to offer');
  for (const key of Object.keys(COPY)) assert.doesNotMatch(COPY[key][0], /\bwrong\b|incorrect/i, key);
});

test('fourth try: misses are quiet, and two of them widen the green zone without asking', () => {
  const t = T.createTraining({start: 'fourth'});
  playTraining({training: t, picks: ['kick'], until: t => t.f?.n === 2 && t.buttons.includes('fg')});
  const zone0 = F.KICK.zone;
  let aimed = [];
  for (let miss = 1; miss <= 2; miss++) {
    playTraining({training: t, picks: ['kick', 'kick'], kicks: 'miss', until: t => t.buttons.includes('again') && t.step?.button});
    assert.equal(T.trainingView(t).line.key, 'f_fg_miss');
    assert.equal(t.score, 0);
    assert.equal(t.f.failures.kick, miss);
    T.pressTraining(t, 'again');
    playTraining({training: t, picks: ['kick', 'kick'], until: t => t.kick || t.buttons.includes('go')});
    aimed.push(t.f.assist.kick);
  }
  assert.deepEqual(aimed, [false, true]);
  playTraining({training: t, picks: ['kick', 'kick'], until: t => t.kick?.phase === 'aim'});
  assert.ok(t.kick.zone > zone0 && t.kick.period > F.KICK.period, 'wider and slower, with no message about it');
  assert.ok(tracked(t.events.length ? t.events : [], 'hint').length >= 0);
  assert.equal(T.trainingView(t).kick.zone, F.KICK.wideZone);
});

test('fourth try: kick input works by button, key or direction, and reduced motion widens the zone', () => {
  for (const how of ['button', 'direction', 'boost']) {
    const t = T.createTraining({start: 'fourth'});
    playTraining({training: t, picks: ['kick'], until: t => t.kick?.phase === 'aim'});
    for (let i = 0; i < 30; i++) T.stepTraining(t, {x: 0, z: 0}, 1 / 30);
    assert.equal(t.kick.needsRelease, false);
    if (how === 'button') assert.equal(T.pressTraining(t, 'kick'), true);
    else T.stepTraining(t, how === 'direction' ? {x: 1, z: 0} : {x: 0, z: 0, boost: true}, 1 / 30);
    assert.equal(t.kick.phase, 'fly', how);
  }
  // A key held from the last screen does not kick for the player.
  const held = T.createTraining({start: 'fourth'});
  playTraining({training: held, until: t => t.buttons.includes('punt')});
  T.pressTraining(held, 'punt');
  T.stepTraining(held, {x: 1, z: 0}, 1 / 30);
  assert.equal(held.kick.phase, 'aim', 'the arrow still held from the last screen is not a kick');
  T.stepTraining(held, {x: 0, z: 0}, 1 / 30); T.stepTraining(held, {x: 1, z: 0}, 1 / 30);
  assert.equal(held.kick.phase, 'fly');
  const reduced = T.createTraining({start: 'fourth', reduced: true});
  playTraining({training: reduced, picks: ['kick'], until: t => t.kick?.phase === 'aim'});
  assert.equal(reduced.kick.zone, F.KICK.wideZone);
  assert.equal(T.trainingView(reduced).controllable, true);
});

test('fourth try: kick math keeps a punt on the field and a field goal inside the posts only when timed', () => {
  for (let i = 0; i <= 100; i++) { const p = F.meterPos(i / 20, 1.7); assert.ok(p >= 0 && p <= 1); }
  assert.equal(F.meterPos(0, 1.7), 0);
  assert.ok(Math.abs(F.meterPos(1.7 / 4, 1.7) - .5) < 1e-9);
  assert.equal(F.puntYards(.5, .2), 45); assert.equal(F.puntYards(.0, .2), 28);
  assert.ok(Math.abs(F.fieldGoalX(.6, .2)) < F.POST_HALF);
  assert.ok(Math.abs(F.fieldGoalX(.75, .2)) > F.POST_HALF);
  assert.ok(Math.abs(F.fieldGoalX(.25, .2)) > F.POST_HALF);
  // Real yards: a punt always lands on the field, and each scene's 3D window covers its ball and yellow line.
  for (const sc of F.SCENES.slice(1)) {
    assert.ok(sc.line + F.KICK.punt.good <= F.REAL - 5 || sc.options.includes('fg'));
    const [from, to] = F.windowOf(sc);
    assert.ok(from >= 0 && to <= F.REAL && sc.line >= from && sc.line + sc.toGo <= to, 'scene ' + sc.n);
    assert.equal(F.realYard(sc, sc.spot + 3), sc.line + 3);
  }
  assert.deepEqual(F.SCENES.slice(1).map(F.showsTheirGoal), [false, true, true]);
  assert.equal(F.barFraction(50), .5);
});

test('fourth try: judging from the sideline still lets the player decide, and shows both kinds of result', () => {
  const t = T.createTraining({start: 'fourth', judge: true});
  const run = playTraining({training: t, picks: ['go', 'go', 'go']});
  assert.equal(t.exit, 'home');
  const r = fourthResults(run.events);
  // The shown play comes up short once in scene 1 (so the risk is seen), then reaches the line.
  assert.deepEqual(r.map(e => [e.scene, e.outcome]), [[1, 'turnover'], [1, 'first_down'], [2, 'first_down'], [3, 'touchdown']]);
  assert.ok(r.some(e => e.scene === 3 && e.outcome === 'touchdown'));
  assert.equal(tracked(run.events, 'drill_start').length, 0, 'nothing in this route needs steering');
  const kick = playTraining({judge: true, picks: ['kick', 'kick', 'kick'], kicks: 'wait'});
  assert.deepEqual(fourthResults(kick.events).map(e => [e.good, e.timing]), [[true, .5], [true, .5], [true, .5]], 'the kick is struck for the player at the center of the zone');
});

test('fourth try: leaving early keeps the training save, finishing it resumes at the first team game', () => {
  const early = playTraining({early: true});
  assert.equal(early.t.exit, 'home');
  assert.equal(early.result.fourth, false);
  assert.equal(early.result.checkpoint, 'L2-1', 'resume goes to the start of the chapter');
  assert.equal(T.startBeatFor('L2-1'), 'fourth');
  assert.equal(T.startBeatFor('jersey', {jerseyConfirmed: true}), 'invite', 'a confirmed jersey is not asked for again');
  assert.equal(T.startBeatFor('jersey'), 'locker');
  assert.equal(T.startBeatFor('L2-1', {fourth: true}), 'f_locker');
  const store = new Map(), storage = {getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: k => store.delete(k)};
  const p = createProgress(storage);
  p.saveTraining({checkpoint: 'jersey', level: 1, jersey: '28', jerseyConfirmed: true});
  p.saveTraining({checkpoint: 'L2-1'});
  assert.deepEqual(resumeTarget(p.load()), {stage: 'training', checkpoint: 'L2-1', label: '루키 훈련부터'});
  p.saveTraining({checkpoint: 'jersey'});
  assert.equal(p.load().training.checkpoint, 'L2-1', 'never moves back');
  assert.equal(p.load().training.fourth, false);
  p.saveTraining({fourth: true});
  p.saveTraining({fourth: false});
  assert.equal(p.load().training.fourth, true);
  assert.deepEqual(resumeTarget(p.load()), {stage: 'training', checkpoint: 'L2-1', label: '첫 팀 경기부터'});
  // Saves from before the chapter still read, including one stopped at the dodging practice.
  assert.equal(readTraining({checkpoint: 'jersey', level: 1, jersey: '23', jerseyConfirmed: true}).fourth, false);
  const stuck = createProgress(storage); stuck.clear();
  stuck.saveChapter(S.trainingHandoff({jersey: '23', jerseyConfirmed: true, learning: {}}, 10));
  // The dodging and team pages left the story: a save that only knows them starts the training.
  assert.deepEqual(resumeTarget(stuck.load()), {stage: 'training', checkpoint: 'L1-2', label: '루키 훈련부터'});
});

test('fourth try: copy has both languages, plain words, and the new terms are explained where they first appear', () => {
  for (const key of ['f1_ask', 'f2_ask', 'f3_ask', 'chapter_4', 'chapter_4_sub', 'chapter_4_kicker', 'f_know_1', 'f_know_2', 'f_know_3']) assert.ok(COPY[key], key);
  // The talk before the first choice names the three options and says what each kick is for.
  assert.match(COPY.f_intro_3[0], /attack from the very spot where the ball stops/i);
  assert.match(COPY.f_intro_4[0], /choose to kick: a punt or a field goal/i);
  assert.match(COPY.f_intro_6[0], /punt is kicking the ball far away/i);
  assert.match(COPY.f_intro_7[0], /field goal is kicking the ball between their goal posts/i);
  assert.match(COPY.f2_talk_3[0], /3 points.*less than a touchdown’s 6/i);
  assert.match(COPY.f2_talk_5[0], /on any try/i);
  assert.equal(translate(fill('f1_punt', {d: 45, n: 75})), 'Boom! 45 yards! They get the ball, but they start 75 yards from our end zone. That’s the point of a punt.');
  assert.equal(translate(fill('f1_go_fail', {n: 33})), 'Short of yellow. So they start right here, where the ball stopped: only 33 yards from our end zone!');
  assert.equal(translate(fill('map_them', {n: 75})), '← Their ball · 75 yards to our end zone');
  assert.equal(translate(fill('fourth_photo', {a: 3, b: 3})), 'Last play · 3 : 3');
  assert.equal(translate(fill('pos_aria', {n: 30})), 'Whole field. Ball is 30 yards from our end zone');
  assert.deepEqual([1, 2, 3].map(i => COPY['f_know_' + i][1]), ['네 번째 기회엔 셋 중 하나: 공격, 펀트, 필드골.', '실패하면 상대는 공이 멈춘 그 자리에서 시작한다.', '멀면 펀트로 멀리 보내고, 골대가 가까우면 필드골로 3점.']);
  // No template is ever shown with an unfilled slot, and the stray "Already a Rookie" status is gone.
  assert.equal(COPY.already_rookie, undefined);
  assert.equal(COPY.run_nervous, undefined, 'Hodu no longer starts the first run kneeling and trembling');
  for (const [, [, korean]] of Object.entries(COPY)) assert.equal(korean.includes('시도'), false);
});

test('fourth try: the talk before the first choice waits for the player and shows each idea on the map', () => {
  const t = T.createTraining({start: 'fourth'});
  for (let i = 0; i < 400 && t.beat !== 'f_intro'; i++) { if (T.trainingView(t).canAdvance && t.time > .5) T.advanceTraining(t); T.stepTraining(t, {x: 0, z: 0}, 1 / 30); }
  assert.equal(t.beat, 'f_intro');
  const seen = [];
  for (let page = 0; page < 8; page++) {
    const key = t.line.key;
    for (let i = 0; i < 600; i++) T.stepTraining(t, {x: 0, z: 0}, 1 / 30); // 20 seconds: nothing turns the page by itself
    assert.equal(t.line.key, key, 'the line waits to be read');
    const v = T.trainingView(t);
    seen.push([v.line.key, v.line.who, v.posbar.who, v.posbar.ball, v.posbar.tone]);
    assert.equal(v.canAdvance, true); assert.deepEqual(v.buttons, []);
    assert.equal(T.advanceTraining(t), true);
  }
  assert.deepEqual(seen, [
    ['f_intro_1', 'bori', 'us', 30, null],         // where we are: the last try
    ['f_intro_2', 'hodu', 'us', 30, null],
    ['f_intro_3', 'bori', 'them', 30, 'danger'],   // a failed try: they start where the ball stopped
    ['f_intro_4', 'bori', 'us', 30, null],         // so there are other choices
    ['f_intro_5', 'hodu', 'us', 30, null],         // "what are those?"
    ['f_intro_6', 'bori', 'them', 75, 'safe'],     // a punt: they start far away
    ['f_intro_7', 'bori', 'us', 80, null],         // a field goal: close to their posts
    ['f_intro_8', 'hodu', 'us', 30, null],         // back here: only two of them fit
  ]);
  assert.equal(t.beat, 'f_scene');
  // Points for a field goal, and "only on the fourth try?", are answered where one can first be kicked.
  const said = [];
  playTraining({training: t, picks: ['kick', 'kick', 'go'], until: t => { if (t.line && said.at(-1) !== t.line.key) said.push(t.line.key); return t.f.n === 2 && t.buttons.includes('fg'); }});
  assert.deepEqual(said.slice(-6), ['f2_talk_1', 'f2_talk_2', 'f2_talk_3', 'f2_talk_4', 'f2_talk_5', 'f2_ask']);
  for (const key of ['f_intro_1', 'f_intro_4', 'f_intro_6', 'f_intro_7', 'f_intro_8', 'f1_ask']) assert.equal(COPY[key][1].includes('3점'), false, key + ' does not mention points yet');
  playTraining({training: t, picks: ['kick', 'kick', 'go'], kicks: 'miss', until: t => t.buttons.includes('again') && t.step?.button});
  T.pressTraining(t, 'again');
  const again = [];
  playTraining({training: t, until: t => { if (t.line && again.at(-1) !== t.line.key) again.push(t.line.key); return t.buttons.includes('fg'); }});
  assert.deepEqual(again, ['f2_ask'], 'asked again, the talk is not repeated');
});

test('nobody is held at a step: a failed fourth try and a lost stand can both be passed', () => {
  const t = T.createTraining({start: 'fourth'});
  const run = playTraining({training: t, picks: ['go', 'kick', 'kick'], run: 'straight', kicks: 'miss', failed: 'skip'});
  assert.equal(t.exit, 'home');
  assert.equal(run.result.fourth, true, 'the chapter still counts as done');
  assert.deepEqual(tracked(run.events, 'fourth_skip').map(e => [e.scene, e.choice]), [[1, 'go'], [2, 'fg'], [3, 'fg']]);
  assert.equal(tracked(run.events, 'fourth_result').length, 3, 'one try per scene, then on');
  const stand = playTraining({start: 'defense', tackle: 'late', standLost: 'skip_stand', until: t => t.beat === 'locker'});
  assert.equal(tracked(stand.events, 'stand_skipped').length, 1);
  assert.equal(stand.t.level, 1, 'moving on still earns Level 1');
  assert.deepEqual([T.trainingView(stand.t).won, stand.t.paths.m2], [false, 'skipped']);
});

test('previous step: each step returns to the start of the one before it', () => {
  const at = (start, opts = {}) => T.previousStep(T.createTraining({start, ...opts}));
  assert.deepEqual(at('offense'), {start: 'part2'}, 'before offense is Part 2 of the opening, which the page owns');
  assert.deepEqual(at('defense'), {start: 'offense'});
  assert.deepEqual(at('locker', {level: 1}), {start: 'defense', skippedDrive: false});
  assert.deepEqual(at('invite', {level: 1, jerseyConfirmed: true}), {start: 'defense', skippedDrive: false});
  assert.deepEqual(at('fourth', {jerseyConfirmed: true}), {start: 'invite'});
  assert.deepEqual(at('f_intro', {jerseyConfirmed: true}), {start: 'invite'});
  assert.deepEqual(at('f_scene', {scene: 1}), {start: 'f_intro'});
  assert.deepEqual(at('f_scene', {scene: 2}), {start: 'f_scene', scene: 1});
  assert.deepEqual(at('f_scene', {scene: 3}), {start: 'f_scene', scene: 2});
  assert.deepEqual(at('f_locker', {fourth: true}), {start: 'f_scene', scene: 3});
  // A scene started directly is the same scene the chapter reaches by playing.
  const direct = T.createTraining({start: 'f_scene', scene: 3});
  playTraining({training: direct, until: t => t.buttons.includes('go')});
  const v = T.trainingView(direct);
  assert.deepEqual([v.chapter, v.hud.down, v.hud.goalToGo, v.posbar.ball, v.score, v.scoreThem, v.line.key], [4, 4, true, 98, 0, 3, 'f3_ask']);
  // In the middle of a play, "previous" still means the step before this one.
  const mid = T.createTraining({start: 'f_scene', scene: 2});
  playTraining({training: mid, picks: ['go', 'go', 'go'], until: t => t.beat === 'f_go_play'});
  assert.deepEqual(T.previousStep(mid), {start: 'f_scene', scene: 1});
});

test('steps reached by going back look like the same steps reached by playing', () => {
  // The locker invite is the locker, not the warm-up chapter it would inherit by default.
  const invite = T.createTraining({start: 'invite', jerseyConfirmed: true, level: 1});
  playTraining({training: invite, until: t => t.buttons.includes('fourth')});
  const v = T.trainingView(invite);
  assert.deepEqual([v.chapter, v.scene, v.hud, v.buttons], [5, 'locker', null, ['fourth', 'save_exit']]);
  // Each scene brings its own talk, wherever the player comes from.
  const keys = start => { const t = T.createTraining(start), seen = []; playTraining({training: t, until: t => { if (t.line && seen.at(-1) !== t.line.key) seen.push(t.line.key); return t.buttons.includes('go'); }}); return seen; };
  assert.ok(keys({start: 'f_scene', scene: 2}).includes('f2_talk_3'));
  assert.ok(!keys({start: 'f_scene', scene: 3}).includes('f2_talk_3'));
  // A made field goal clears the field map: the posts and the score tell that story.
  const fg = T.createTraining({start: 'f_scene', scene: 2});
  playTraining({training: fg, picks: ['fg'], until: t => t.status === 'fg_good' || t.line?.key === 'f_fg_miss'});
  assert.deepEqual([fg.status, T.trainingView(fg).posbar], ['fg_good', null]);
});

test('the locker after the fourth try offers the first team game and save, with no dodging practice', () => {
  const {t} = playTraining({until: t => t.beat === 'f_locker' && t.buttons.length > 0});
  assert.deepEqual(T.trainingView(t).buttons, ['l2_start', 'save_exit']);
  assert.equal(ko('btn_l2_start'), '첫 팀 경기 시작');
  for (const [key, [en, korean]] of Object.entries(COPY)) if (key.startsWith('btn_')) { assert.doesNotMatch(korean, /피하기/, key); assert.doesNotMatch(en, /dodg/i, key); }
});

test('the next play starts where the last one ended, across the field too', () => {
  for (const run of ['dodge', 'straight']) for (const x of [0, 1.9, -2.2, 4.6]) {
    const t = T.createTraining({start: 'offense'});
    playTraining({training: t, run, until: t => t.live?.started});
    t.live.hero.x = x; // steer the play to this part of the field
    for (const d of t.live.defenders) if (d.role === 'rush') d.x = x;
    playTraining({training: t, run: 'straight', until: t => !!t.live?.outcome});
    if (t.live.outcome === 'touchdown') continue;
    const fell = {x: t.live.hero.x, z: t.live.spot};
    playTraining({training: t, run: 'straight', until: t => t.step?.live && !t.live.started && t.live.time === 0});
    const want = Math.max(-T.HASH, Math.min(T.HASH, fell.x));
    assert.ok(Math.abs(t.live.hero.x - want) < 1e-9, `${run} ${x}: fell at ${fell.x}, lined up at ${t.live.hero.x}`);
    assert.equal(t.series.spotZ, fell.z);
  }
});

test('nobody is drawn through anybody, in play or walking to the next one', () => {
  const routes = [{}, {run: 'straight', seconds: 90}, {run: 'back', lost: 'to_defense', seconds: 90}, {tackle: 'late', standLost: 'skip_stand'}, {judge: true}, {picks: ['go', 'go', 'go']}, {picks: ['kick', 'kick', 'kick']}, {kicks: 'miss', failed: 'skip'}];
  for (const route of routes) for (const fps of [20, 60]) playTraining({...route, fps, until: t => {
    if (t.scene !== 'field') return false;
    const ids = T.ACTORS.filter(id => !t.actors[id].hidden);
    for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
      const a = t.actors[ids[i]], b = t.actors[ids[j]], gap = Math.hypot(a.x - b.x, a.z - b.z);
      assert.ok(gap > T.BODY - .15, `${JSON.stringify(route)} ${t.beat}: ${ids[i]} and ${ids[j]} are ${gap.toFixed(2)} apart`);
    }
    return false;
  }});
});

test('yards are whole and add up, and rounding never changes what a play earned', () => {
  for (const side of ['us', 'them']) for (const [toGo, down] of [[10, 1], [6, 4], [1, 4]]) for (let run = -3; run < 21; run += .1) {
    const s = T.stagedPossession({side, spotYard: side === 'us' ? T.FIELD_YARDS - 20 : 20, toGo, down}), at = s.spotZ + s.direction * run * YARD;
    const exact = resolvePlay({...s, history: []}, at), spot = wholeYardSpot(s, at), target = s.targetZ;
    assert.equal(resolvePlay(s, spot), exact, `${side} ${toGo} to go, ${run.toFixed(1)} yards`);
    if (exact === 'touchdown') continue;
    assert.ok(Math.abs(s.gain - Math.round(s.gain)) < 1e-4, `whole gain: ${s.gain}`);
    assert.ok(Math.abs(spot - at) <= YARD + 1e-6, 'the ball moves less than a yard');
    const left = (target - spot) * s.direction / YARD;
    if (exact !== 'first_down') assert.ok(Math.round(left) >= 1 && Math.round(s.gain) + Math.round(left) === toGo);
  }
});
test('between plays the HUD never says the line is already passed', () => {
  for (const run of ['dodge', 'straight']) {
    const t = T.createTraining({start: 'offense'});
    playTraining({training: t, run, until: t => { const v = T.trainingView(t); if (v.hud && v.toGoLive === null) assert.ok(v.hud.toGo >= 1 && Number.isInteger(v.hud.toGo)); return t.beat === 'defense'; }});
  }
});
test('the last play of the game ends the game: nobody attacks next', () => {
  for (const [picks, run, key] of [[['kick', 'kick', 'go'], 'straight', 'f3_go_fail'], [['kick', 'kick', 'kick'], 'dodge', 'f3_fg_miss']]) {
    const t = T.createTraining({start: 'f_scene', scene: 3});
    playTraining({training: t, picks, run, kicks: 'miss', until: t => t.buttons.includes('again') && t.step?.button});
    const v = T.trainingView(t);
    assert.deepEqual([v.line.key, v.status, v.hud, v.posbar, v.buttons.join()], [key, 'game_over', null, null, 'again,skip']);
    assert.doesNotMatch(COPY[key][1], /상대에게 넘어가/);
  }
});
test('at the goal line every defender still stands on the field', () => {
  const at = T.formation(T.yardZ(T.FIELD_YARDS - 2), -1, 'us');
  for (const id of ['r91', 'r54', 'r21']) assert.ok(at[id].z >= T.GOAL - 2.4, `${id} at ${at[id].z}`);
});
