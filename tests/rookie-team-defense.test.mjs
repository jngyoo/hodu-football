// Level 2 · First team game, scenes 2 and 3: the extra point, the kickoff, their ball, their punt and the return.
import test from 'node:test';
import assert from 'node:assert/strict';
import {EXTRAS} from '../dist/rookie-eleven.mjs';
import * as T from '../dist/rookie-training.mjs';
import * as G from '../dist/rookie-team.mjs';
import * as F from '../dist/rookie-fourth.mjs';
import {COPY, ko, fill} from '../dist/rookie-copy.mjs';
import {createProgress, readProgress, resumeTarget} from '../dist/progress.mjs';
import {playTraining} from './helpers/training-driver.mjs';

const tracked = (events, name) => events.filter(e => e.type === 'track' && e.name === name);
// These tests end where part 5 begins: `reached` is true there, or at home.
const reached = t => t.exit === 'home' || ['l2_last', 'l2_end'].includes(t.beat);
function play(opts = {}) {
  const said = [], plays = [], stops = [], captions = new Set(), goals = new Set(); let live = null;
  const run = playTraining({start: 'l2_offense', seconds: 300, run: 'straight', parts: 4, ...opts, until: t => {
    const v = T.trainingView(t), b = t.buttons.join();
    if (v.line && said.at(-1)?.key !== v.line.key) said.push({...v.line, tv: G.downLabel(v.hud), score: [v.score, v.scoreThem], state: T.gameState(t)});
    if (v.status) captions.add(v.status); if (v.goal) goals.add(v.goal);
    if (b && stops.at(-1) !== b) stops.push(b);
    if (t.live?.outcome && t.live !== live) { live = t.live; plays.push(live); }
    return opts.until?.(t);
  }});
  return {...run, said, keys: said.map(l => l.key), line: key => said.find(l => l.key === key), plays, stops, captions: [...captions], goals: [...goals]};
}
const XP = ['l2_xp_1', 'l2_xp_2', 'l2_xp_3', 'l2_xp_4'], KO = ['l2_ko_1', 'l2_ko_2', 'l2_ko_3', 'l2_ko_go'], PUNT = ['l2_punt_1', 'l2_punt_2', 'l2_punt_3', 'l2_punt_4'];
const DEF = ['l2_def_1', 'l2_def_2', 'l2_def_3', 'l2_def_4'];
const from = (keys, key) => keys.slice(keys.indexOf(key));
// Puts Hodu one step from their end zone, with the ball, on a punt return.
const breakAway = t => { const L = t.live; if (L?.how === 'punt' && L.kick.stage === 'run' && !L.outcome && !L.away) { L.away = true; L.hero.z = T.GOAL + 1.4; for (const d of L.defenders) d.z = 8; } return false; };
const toReturn = t => t.live?.kind === 'l2_return' && !!t.step?.live;

for (const fps of [30, 60]) test(`a touchdown leads through the extra point, the kickoff, the stop and the punt in order at ${fps} FPS`, () => {
  const {t, keys, line, goals, captions} = play({fps});
  assert.deepEqual(from(keys, 'l2_xp_1'), [...XP, 'l2_xp_ok', ...KO, 'l2_ko_hodu', ...DEF, 'l2_def_stop', ...PUNT, 'l2_catch', 'l2_ret']);
  assert.equal(new Set(from(keys, 'l2_xp_1')).size, from(keys, 'l2_xp_1').length, 'nothing is explained twice');
  assert.deepEqual([t.score, t.scoreThem, t.beat], [7, 0, 'l2_last']);
  assert.deepEqual(line('l2_xp_ok').vars, {a: 7, b: 0}); assert.equal(fill('l2_xp_ok', {a: 7, b: 0}), '들어갔다, 7 대 0! 그래서 TV에서 점수가 7점씩 올라가는구나!');
  assert.deepEqual(goals.slice(-4), ['goal_f_kick', 'goal_l2_cover', 'goal_stop', 'goal_l2_return']);
  assert.ok(captions.includes('l2_later_two') && !captions.includes('l2_later_many')); assert.equal(ko('l2_later_two'), '플레이 두 번 뒤');
});

test('the numbers in the talk are the numbers of the game: where they start, the down and what is left', () => {
  const {line, plays} = play();
  const ko4 = line('l2_ko_hodu'), def = line('l2_def_1'), stop = line('l2_def_stop'), ret = line('l2_ret');
  const cover = plays.find(p => p.kind === 'l2_cover'), back = plays.find(p => p.kind === 'l2_return');
  assert.equal(ko4.vars.n, 100 - cover.real); assert.ok(ko4.vars.n >= 8 && ko4.vars.n <= 15, 'close to their own end zone: ' + ko4.vars.n);
  // "They ran two plays and got 5 yards": the ball is 5 yards on from there, third down, 5 to go.
  assert.deepEqual([def.vars.s, def.tv], ['3rd & 5', '3rd & 5']);
  assert.deepEqual({...def.state}, {us: 7, them: 0, side: 'them', down: 3, toGo: 5, goalToGo: false, ball: cover.real - 5});
  assert.match(stop.vars.s, /^4th & \d+$/); assert.equal(stop.vars.s, stop.tv);
  // A punt of about 40 yards, and the return starts our next series where Hodu went down.
  const landed = G.THEIR_HALF + T.zYard(G.RETURN.punt.target.z), kicked = stop.state.ball;
  assert.ok(kicked - landed > 30 && kicked - landed < 48, `${kicked - landed} yards`);
  assert.equal(ret.vars.n, 100 - back.real); assert.deepEqual([ret.state.side, ret.state.ball, ret.state.down, ret.state.toGo], ['us', back.real, 1, 10]);
});

test('a missed extra point keeps the 6 points and offers "again" and "move on"; two misses widen the green', () => {
  const miss = play({kicks: 'miss', xpMiss: 'skip'});
  assert.ok(miss.stops.includes('l2_kick_again,skip')); assert.deepEqual([ko('btn_l2_kick_again'), ko('btn_f_skip')], ['다시 차 보기', '다음으로 넘어가기']);
  assert.equal(miss.t.score, 6); assert.deepEqual(from(miss.keys, 'l2_xp_miss').slice(0, 2), ['l2_xp_miss', 'l2_ko_1']);
  const zones = [], again = play({kicks: 'miss', until: t => { if (t.kick?.phase === 'aim' && zones.at(-1)?.kick !== t.kick) zones.push({kick: t.kick, zone: t.kick.zone}); return zones.length === 3; }});
  assert.deepEqual(zones.map(z => z.zone), [G.XP.zone, G.XP.zone, G.XP.slowZone]); assert.ok(G.XP.zone > F.KICK.zone, 'closer than a field goal');
  assert.deepEqual(again.keys.filter(k => k === 'l2_xp_1'), ['l2_xp_1'], 'the talk is not repeated');
  assert.equal(tracked(again.events, 'hint').filter(e => e.kind === 'wide_zone').length, 1);
});

test('a field goal has no extra point: straight to the kickoff, 3 to 0', () => {
  const {t, keys, line} = play({catching: 'away', fourth: 'kick'});
  assert.deepEqual(from(keys, 'f2_fg_ok').slice(0, 5), ['f2_fg_ok', ...KO]); assert.ok(!keys.some(k => k.startsWith('l2_xp')));
  assert.deepEqual([t.score, t.scoreThem], [3, 0]);
});

test('without a score there is no kickoff of ours: the caption says time passed, and a kickoff is explained when they kick', () => {
  const lost = {catching: 'covered', covered: 'skip', run: 'back', calls: 'run', lost: 'skip'};
  const {t, keys, captions, line} = play({...lost, tackle: 'late', stand: 'skip'});
  assert.ok(captions.includes('l2_later_many') && !captions.includes('l2_later_two')); assert.equal(ko('l2_later_many'), '플레이 몇 번 뒤 · 상대 공격');
  assert.ok(!keys.some(k => k.startsWith('l2_xp') || k.startsWith('l2_ko')));
  assert.deepEqual(from(keys, 'l2_def_1_later').slice(0, 4), ['l2_def_1_later', ...DEF.slice(1)]); assert.equal(line('l2_def_1_later').state.ball, G.THEIRS.from - 5);
  assert.ok(keys.includes('l2_def_skip_2_new') && !keys.includes('l2_def_skip_2')); assert.match(ko('l2_def_skip_2_new'), /이게 킥오프야/);
  assert.deepEqual([t.score, t.scoreThem], [0, 3]);
});

test('our kickoff cannot be failed: Hodu makes the tackle, or Mond does', () => {
  const idle = play({cover: 'idle'}), chase = play(), of = r => r.plays.find(p => p.kind === 'l2_cover');
  assert.equal(of(chase).contactId, 'hodu'); assert.equal(of(idle).contactId, 'mond');
  assert.ok(idle.keys.includes('l2_ko_4') && !idle.keys.includes('l2_ko_hodu'));
  assert.ok(of(idle).real < of(chase).real, 'a tackle by Hodu holds them deeper'); assert.equal(of(idle).real, G.COVER.stop);
});

test('their ball gets past yellow: again or move on, slower after two, and moving on costs 3 points and brings a kickoff', () => {
  const {t, stops, keys, line, plays} = play({tackle: 'late', stand: 'skip'});
  assert.ok(stops.includes('l2_stop_again,skip')); assert.equal(ko('btn_l2_stop_again'), '한 번 더 막기');
  assert.deepEqual(from(keys, 'l2_def_lost'), ['l2_def_lost', 'l2_def_skip_1', 'l2_def_skip_2', 'l2_catch', 'l2_ret']);
  assert.deepEqual([t.score, t.scoreThem], [7, 3]); assert.deepEqual(line('l2_def_skip_1').score, [7, 3]);
  const back = plays.at(-1); assert.equal(back.how, 'kickoff'); assert.equal(line('l2_ret').vars.n, 100 - back.real);
  assert.ok(back.real > 5 && back.real < 45, 'their kickoff is run back from our own end: ' + back.real);
  // The runner who gets through is not scoring: the near edge of the picture is midfield.
  assert.equal(plays.find(p => p.kind === 'control').outcome, 'first_down');
  const speeds = [], again = play({tackle: 'late', until: t => { if (t.live?.kind === 'control' && t.step?.live && speeds.at(-1)?.live !== t.live) speeds.push({live: t.live, speed: t.live.speed, state: T.gameState(t)}); return speeds.length === 3; }});
  assert.deepEqual(speeds.map(s => s.speed < 1), [false, false, true]); assert.deepEqual(speeds[2].state, speeds[0].state, 'the same spot, down and distance again');
  assert.equal(tracked(again.events, 'hint').filter(e => e.kind === 'slow_runner').length, 1);
  assert.equal(again.keys.filter(k => k === 'l2_def_2').length, 1);
});

test('under the punt nobody touches Hodu before the catch, and a ball on the grass can be picked up', () => {
  const drop = play({receive: 'drop'}), never = play({receive: 'never'});
  assert.deepEqual(from(drop.keys, 'l2_pick').slice(0, 3), ['l2_pick', 'l2_catch', 'l2_ret']);
  const dead = never.plays.at(-1); assert.deepEqual([dead.contactId, dead.outcome], [null, 'tackled']); assert.equal(dead.kick.stage, 'loose');
  assert.equal(reached(never.t), true, 'a ball nobody picks up is dead there, and the game goes on');
  for (const run of ['straight', 'dodge', 'back']) for (const L of play({run}).plays.filter(L => L.kind === 'l2_return')) assert.ok(Number.isInteger(L.gain), `whole yards on the field, not ${L.gain}`);
  for (const how of ['chase', 'late']) {
    const {t} = play({tackle: how, stand: 'skip', until: t => toReturn(t) && !t.live.needsRelease});
    T.stepTraining(t, {x: 0, z: -1}, 1 / 60);
    for (let i = 0; i < 60 * 2.6; i++) { T.stepTraining(t, {x: 0, z: 0}, 1 / 60); assert.equal(t.live.outcome, undefined); }
    assert.equal(t.live.kick.stage, 'loose'); assert.equal(T.trainingView(t).cues.target.radius, G.RETURN.pick); assert.equal(T.trainingView(t).cues.target.loose, true); assert.equal(ko('label_pick'), '공 주워'); assert.equal(T.trainingView(t).live.kick, t.live.kick.target.z, 'the camera keeps the ball in the picture');
  }
});

test('a return all the way is 6 points, an extra point and the end; the extra point is explained only if it is new', () => {
  const second = play({until: breakAway});
  assert.deepEqual(from(second.keys, 'l2_ret_td'), ['l2_ret_td', 'l2_xp_ok_again', 'l2_end_win']); assert.deepEqual([second.t.score, second.t.scoreThem], [14, 0]);
  const first = play({start: 'l2_defense', game: {us: 0, them: 0, from: null}, until: breakAway});
  assert.deepEqual(from(first.keys, 'l2_ret_td'), ['l2_ret_td', ...XP, 'l2_xp_ok', 'l2_end_win']); assert.deepEqual(first.line('l2_xp_ok').vars, {a: 7, b: 0});
  const short = play({kicks: 'miss', xpMiss: 'skip', until: breakAway}); assert.equal(short.t.score, 12);
  const after3 = play({catching: 'away', fourth: 'kick', until: breakAway}); assert.equal(after3.t.score, 10);
});

test('a kickoff return never reaches an end zone, because midfield is the edge of the picture', () => {
  const {t} = play({tackle: 'late', stand: 'skip', until: t => toReturn(t) && t.live.kick.stage === 'run'});
  t.live.hero.z = T.GOAL + 1.2; t.live.defenders.forEach(d => { d.z = 9; d.x = -5; });
  for (let i = 0; i < 300 && !t.live.outcome; i++) T.stepTraining(t, {x: 0, z: -1}, 1 / 60);
  assert.equal(t.live.outcome, 'tackled'); assert.equal(t.score, 7); assert.ok(t.live.real <= 53); assert.equal(t.marks.far, true);
});

test('every score this far reads right, on the board and in the last line', () => {
  for (const us of [0, 3, 6, 7, 10, 13, 14]) for (const them of [0, 3]) {
    assert.equal(fill('score_line', {a: us, b: them}), `호두 팀 ${us} : ${them} 상대`); for (const key of ['l2_end_win', 'l2_end_tie', 'l2_end_loss', 'l2_last_2']) assert.ok(fill(key, {a: us, b: them}).includes(`${us} 대 ${them}`), key);
    const t = T.createTraining({start: 'l2_defense', game: {us, them, from: 90}}), v = T.trainingView(t);
    assert.deepEqual([v.score, v.scoreThem, v.scoreboard], [us, them, true]); assert.equal(T.gameState(t).us, us);
  }
});

test('previous step works in every part of scenes 2 and 3, with the score that scene began with', () => {
  const chain = [
    [{until: t => t.beat === 'l2_xp' && !!t.step?.kick}, {start: 'l2_pass'}],
    [{until: t => t.beat === 'l2_kickoff'}, {start: 'l2_xp', game: {us: 6, them: 0}}],
    [{catching: 'away', fourth: 'kick', until: t => t.beat === 'l2_kickoff'}, {start: 'l2_pass'}],
    [{until: t => t.beat === 'l2_defense'}, {start: 'l2_kickoff', game: {us: 7, them: 0}}],
    [{tackle: 'late', until: t => t.beat === 'l2_stand'}, {start: 'l2_kickoff', game: {us: 7, them: 0}}],
    [{catching: 'covered', covered: 'skip', run: 'back', calls: 'run', lost: 'skip', until: t => t.beat === 'l2_defense'}, {start: 'l2_pass'}],
    [{until: t => t.beat === 'l2_punt'}, {start: 'l2_defense', us: 7}], [{tackle: 'late', stand: 'skip', until: t => t.beat === 'l2_receive'}, {start: 'l2_defense', us: 7}],
    [{until: t => t.beat === 'l2_last'}, {start: 'l2_defense', us: 7}], [{until: t => breakAway(t) || t.g.done && t.beat === 'l2_xp'}, {start: 'l2_defense', us: 7}],
  ];
  for (const [opts, want] of chain) {
    const {t} = play(opts), to = T.previousStep(t);
    if (want.us !== undefined) assert.deepEqual([to.start, to.game.us, to.game.them], [want.start, want.us, 0]); else if (want.start === 'l2_pass') assert.deepEqual([to.start, to.game.us, to.game.at >= 50 && to.game.at < 100, [1, 2, 3, 4].includes(to.game.down)], ['l2_pass', 0, true, true], 'back to where part 3 began'); else assert.deepEqual(to, want);
    const on = play({...to}); assert.equal(reached(on.t), true, JSON.stringify(to)); assert.equal(on.t.score, 7);
  }
  for (const key of ['back_l2_xp', 'back_l2_kickoff', 'back_l2_defense']) assert.ok(COPY[key], key);
});

test('saves: scene 3 comes back with its score and spot, and older or broken saves still read', () => {
  const store = new Map(), p = createProgress({getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: k => store.delete(k)});
  p.saveTraining({checkpoint: 'L2-2', level: 1, jersey: '23', jerseyConfirmed: true}); assert.equal(p.load().training.game, undefined);
  const {events} = play(), mark = events.find(e => e.type === 'checkpoint' && e.name === 'L2-3');
  p.saveTraining({checkpoint: 'L2-3', game: mark.game}); p.saveTraining({checkpoint: 'L2-2'});
  const saved = p.load().training; assert.equal(saved.checkpoint, 'L2-3'); assert.deepEqual(saved.game, mark.game); assert.equal(saved.game.us, 7);
  assert.deepEqual(resumeTarget(p.load()), {stage: 'training', checkpoint: 'L2-3', label: '첫 팀 경기 수비부터'}); assert.equal(ko('resume_team_defense'), '첫 팀 경기 수비부터');
  assert.equal(T.startBeatFor('L2-3', {fourth: true, jerseyConfirmed: true}), 'l2_defense');
  const t = T.createTraining({start: 'l2_defense', game: saved.game}); assert.equal(T.trainingView(t).cardPart, 4, 'it comes back with the card of part 4');
  playTraining({training: t, until: t => T.gameState(t).side === 'them'}); assert.equal(T.gameState(t).ball, saved.game.from - 5);
  for (const game of [undefined, null, {us: 'x', them: 0}, {us: 7, them: -1}, {us: 7, them: 0, from: 12}]) {
    const read = readProgress({schemaVersion: 1, training: {checkpoint: 'L2-3', level: 1, game}}).training;
    assert.equal(read.checkpoint, 'L2-3'); assert.equal(reached(play({start: 'l2_defense', game: read.game}).t), true);
  }
});

const ROUTES = [{}, {cover: 'idle', receive: 'drop'}, {receive: 'never', kicks: 'miss', xpMiss: 'skip'}, {run: 'dodge'}, {tackle: 'late', stand: 'skip'}, {tackle: 'late', stand: 'skip', run: 'dodge', receive: 'drop'}, {tackle: 'late', stand: 'skip', run: 'back'}, {run: 'back'}, {until: breakAway}, {judge: true}];
test('nobody is drawn through anybody in scenes 2 and 3', () => {
  for (const route of ROUTES) for (const fps of [20, 60]) play({start: 'l2_xp', ...route, fps, until: t => {
    route.until?.(t);
    if (t.scene !== 'field' || t.live?.away) return false;
    const ids = T.ACTORS.filter(id => !t.actors[id].hidden);
    for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
      const a = t.actors[ids[i]], b = t.actors[ids[j]], gap = Math.hypot(a.x - b.x, a.z - b.z);
      assert.ok(gap > T.BODY - .15, `${JSON.stringify(route)} ${fps} ${t.beat} ${t.live?.time?.toFixed(2)}: ${ids[i]} and ${ids[j]} are ${gap.toFixed(2)} apart`);
    }
    return false;
  }});
});

test('players and the ball move without jumps, except where the picture cuts', () => {
  for (const route of ROUTES) {
    let last = null, cuts = 0;
    play({start: 'l2_xp', ...route, until: t => {
      route.until?.(t);
      if (t.scene !== 'field' || t.cuts !== cuts || t.live?.away) { last = null; cuts = t.cuts; if (t.scene !== 'field') return false; }
      const now = Object.fromEntries(T.ACTORS.filter(id => !t.actors[id].hidden).map(id => [id, {x: t.actors[id].x, z: t.actors[id].z}]));
      if (last) for (const id of Object.keys(now)) if (last[id]) { const d = Math.hypot(now[id].x - last[id].x, now[id].z - last[id].z); assert.ok(d < .5, `${JSON.stringify(route)} ${t.beat} ${t.live?.time?.toFixed(2)}: ${id} jumped ${d.toFixed(2)}`); }
      last = now; return false;
    }});
  }
});

test('the field map does not cover a tackle: it comes back a moment after the play', () => {
  const seen = {}; let live = null, at = 0;
  play({until: t => {
    if (t.live?.outcome && t.live !== live) { live = t.live; at = t.clock; }
    if (live && ['control', 'l2_cover', 'l2_return'].includes(live.kind) && t.live === live) { const s = seen[live.kind] ??= {early: [], late: false}; if (t.clock - at < .8) s.early.push(!!t.posbar); else if (t.posbar) s.late = true; }
  }});
  assert.deepEqual(Object.keys(seen).sort(), ['control', 'l2_cover', 'l2_return']);
  for (const [kind, s] of Object.entries(seen)) { assert.ok(s.early.length && !s.early.includes(true), kind); assert.ok(s.late, kind); }
});

test('from the sideline the kicks, the stop and the returns run by themselves', () => {
  const {t, keys, goals} = play({judge: true});
  assert.equal(reached(t), true); assert.equal(t.score, 7); assert.ok(goals.includes('goal_watch') && !goals.includes('goal_l2_cover'));
  for (const key of [...XP, ...KO, ...DEF, ...PUNT, 'l2_ret']) assert.ok(keys.includes(key), key);
});

// ---------- Owner feedback after playing scenes 1 to 3 ----------
test('the line before can be read again, and the game does not move while it is', () => {
  const t = T.createTraining({start: 'l2_offense'});
  const wait = () => { for (let i = 0; i < 20; i++) T.stepTraining(t, {x: 0, z: 0}, 1 / 60); };
  playTraining({training: t, until: t => t.line?.key === 'l2_run_1'}); wait();
  assert.equal(T.trainingView(t).line.key, 'l2_run_1'); assert.equal(T.trainingView(t).canBack, false, 'nothing came before the first line');
  T.advanceTraining(t); wait(); T.advanceTraining(t); wait();
  const now = T.trainingView(t); assert.equal(now.line.key, 'l2_run_3'); assert.equal(now.canBack, true);
  const step = t.step;
  assert.ok(T.reviewTraining(t, -1)); assert.equal(T.trainingView(t).line.key, 'l2_run_2'); assert.equal(T.trainingView(t).line.who, 'hodu'); assert.equal(T.trainingView(t).reviewing, true);
  assert.ok(T.reviewTraining(t, -1)); assert.equal(T.trainingView(t).line.key, 'l2_run_1'); assert.equal(T.reviewTraining(t, -1), false, 'no further back than the first line');
  assert.equal(t.step, step, 'reading back does not move the game');
  T.advanceTraining(t); assert.equal(T.trainingView(t).line.key, 'l2_run_2', 'Next walks forward through what was read');
  T.advanceTraining(t); assert.equal(T.trainingView(t).line.key, 'l2_run_3'); assert.equal(T.trainingView(t).reviewing, false); assert.equal(t.step, step);
  T.advanceTraining(t); assert.equal(T.trainingView(t).line.key, 'l2_run_5', 'and then the talk goes on');
  // Not while a play is running.
  playTraining({training: t, run: 'straight', until: t => !!t.live?.started});
  assert.equal(T.trainingView(t).canBack, false); assert.equal(T.reviewTraining(t, -1), false);
});

test('what a play gained is written in words, and their gain says it is theirs', () => {
  assert.equal(fill('gain_yards', {n: 4}), '4야드 전진'); assert.equal(fill('loss_yards', {n: 2}), '2야드 후퇴'); assert.equal(fill('gain_them', {n: 3}), '상대 3야드 전진');
  for (const key of ['gain_yards', 'gain_one', 'loss_one', 'loss_yards', 'gain_them', 'loss_them']) assert.ok(!/[+−-]\d/.test(COPY[key][1] + COPY[key][0]), `${key} has no bare +N`);
  const r = play({start: 'l2_defense', until: t => !!t.marks.gain});
  assert.equal(r.t.marks.gain.them, true);
});

test('on defense the yards on the scoreboard never read more than the down and distance', () => {
  let most = 0;
  play({start: 'l2_defense', until: t => { const v = T.trainingView(t); if (v.toGoLive !== null && v.toGoLive !== undefined) most = Math.max(most, v.toGoLive); return t.beat === 'l2_punt'; }});
  assert.ok(most > 0 && most <= G.THEIRS.toGo, `3rd & ${G.THEIRS.toGo} counted down from ${most}`);
});

test('Level 2 is five against five: a line of three a side, Bori behind Mond, Hodu beside Bori', () => {
  const t = T.createTraining({start: 'l2_offense'}), a = t.actors, spot = t.series.spotZ;
  assert.deepEqual(T.ACTORS.filter(id => !a[id].hidden).sort(), T.ACTORS.filter(id => !EXTRAS.includes(id)).sort(), 'all ten are on the field');
  assert.deepEqual([a.g64.x, a.mond.x, a.g66.x].map(x => +(x - a.mond.x).toFixed(2)), [-G.LINE.split, 0, G.LINE.split]); assert.ok(a.g64.z === a.mond.z && a.g66.z === a.mond.z, 'our line stands in a row');
  assert.deepEqual([a.r93.x, a.r91.x, a.r97.x].map(x => +(x - a.r91.x).toFixed(2)), [-G.LINE.split, 0, G.LINE.split]); assert.ok(a.r93.z === a.r91.z && a.r97.z === a.r91.z);
  assert.ok(a.mond.z > spot && a.r91.z < spot, 'the two lines face each other across the ball');
  assert.equal(a.bori.x, a.mond.x); assert.ok(a.bori.z - a.mond.z >= 1.9, 'Bori is far enough behind Mond to be seen');
  assert.ok(Math.abs(a.hodu.x - a.bori.x) >= 1.6, 'Hodu stands beside Bori, not in front of or behind anybody');
  // The snap is long enough to see, and the line opens the hole Hodu runs through.
  assert.ok(G.RUN.snap >= .3 && G.PASS.snap >= .3 && G.LINE.snap >= .3);
  playTraining({training: t, run: 'straight', until: t => t.live?.time > G.LINE.open + .1});
  const L = t.live;
  const blockers = [L.extras.mond, L.extras.g64, L.extras.g66, ...L.defenders.filter(d => d.role === 'blocked')];
  assert.ok(blockers.every(b => Math.abs(b.x - t.spotX) >= 1.6), 'nobody is left standing in the hole');
  // Rookie Training and the fourth-down drill stay three against three.
  const one = T.createTraining({start: 'offense'}); playTraining({training: one, seconds: 40, until: t => { for (const id of T.LINEMEN) assert.equal(t.actors[id].hidden, true, `${id} in ${t.beat}`); return false; }});
});
