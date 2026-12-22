// Level 2 · First team game, scenes 0 and 1: the locker talk and our offense.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from '../dist/rookie-training.mjs';
import * as G from '../dist/rookie-team.mjs';
import {COPY, ko, fill, englishPatterns, englishEntries} from '../dist/rookie-copy.mjs';
import {createProgress, resumeTarget} from '../dist/progress.mjs';
import en from '../dist/locales/en.mjs';
import {translate} from '../dist/i18n.mjs';
import {playTraining} from './helpers/training-driver.mjs';

const tracked = (events, name) => events.filter(e => e.type === 'track' && e.name === name);
// Plays Level 2 and writes down every line said, in order, and every play.
// These tests end where part 5 begins: `reached` is true there, or at home.
const reached = t => t.exit === 'home' || ['l2_last', 'l2_end'].includes(t.beat);
function play(opts = {}) {
  const said = [], plays = [], goals = new Set(); let live = null;
  const run = playTraining({start: 'l2_offense', seconds: 300, parts: 4, ...opts, until: t => {
    const v = T.trainingView(t);
    if (v.line && said.at(-1)?.key !== v.line.key) said.push({...v.line, tv: G.downLabel(v.hud)});
    if (v.goal) goals.add(v.goal);
    if (t.live?.outcome && t.live !== live) { live = t.live; plays.push({kind: live.kind, outcome: live.incomplete ? 'incomplete' : live.outcome, gain: live.gain, seconds: live.time, over: !!live.pass?.over}); }
    return opts.until?.(t);
  }});
  return {...run, said, keys: said.map(l => l.key), plays, goals: [...goals]};
}
// Shortened after the owner's playthrough: one or two new ideas a part, three or four lines each.
const RUN_TALK = ['l2_run_1', 'l2_run_2', 'l2_run_3', 'l2_run_5'];
const DOWN_TALK = ['l2_down_1', 'l2_down_2', 'l2_down_4_first'];
const PASS_TALK = ['l2_pass_1', 'l2_pass_4', 'l2_pass_5'];
const INC_TALK = ['l2_inc_1', 'l2_inc_2', 'l2_inc_3', 'l2_inc_5', 'l2_pass_retry'];
const CALL_TALK = ['l2_call_1', 'l2_call_3'];
const TOSS_TALK = ['l2_toss_1', 'l2_toss_2', 'l2_toss_3'];
const inOrder = (keys, want) => { const from = keys.indexOf(want[0]); assert.ok(from >= 0, want[0] + ' in ' + keys); assert.deepEqual(keys.slice(from, from + want.length), want); return from; };

test('scene 0: the locker opens the first team game, the talk comes first, then the Level 2 card', () => {
  const said = [], who = [], cards = [];
  const {t} = playTraining({start: 'f_locker', exit: 'l2', until: t => { const v = T.trainingView(t); if (v.line && said.at(-1) !== v.line.key) { said.push(v.line.key); who.push(v.line.who); } if (v.transition && !cards.some(c => c[1] === v.cardPart)) cards.push([v.transition, v.cardPart]); return t.line?.key === 'l2_toss_1'; }});
  assert.deepEqual(said, ['f_done', 'l2_intro_1', 'l2_intro_2', 'l2_intro_3', 'l2_intro_4', 'l2_toss_1']);
  assert.deepEqual(who.slice(1, 5), ['bori', 'hodu', 'bori', 'mond']);
  assert.deepEqual(cards, [[6, 1]], 'the card of part 1');
  assert.deepEqual([fill('l2_part_count', {n: 1}), ko('l2_part_1'), ko('l2_part_1_sub')], ['첫 팀 경기 · 1/5', '코인 토스와 킥오프', '경기는 이렇게 시작해']);
  assert.match(ko('l2_intro_1'), /다섯 대 상대 다섯/, 'the talk matches the ten players on the field');
  assert.equal(t.checkpoint, 'L2-T');
  assert.deepEqual(T.gameState(T.createTraining({start: 'l2_offense'})), {us: 0, them: 0, side: 'us', down: 1, toGo: 10, goalToGo: false, ball: 60}, 'part 2: 40 yards from their end zone, 1st & 10, 0 : 0');
});

for (const fps of [30, 60]) test(`scene 1 teaches one thing at a time, in order, at ${fps} FPS`, () => {
  const {t, keys, plays, goals} = play({fps, run: 'straight', until: t => t.beat === 'l2_xp'});
  const order = [RUN_TALK, DOWN_TALK, PASS_TALK, INC_TALK, CALL_TALK].map(talk => inOrder(keys, talk));
  assert.deepEqual([...order].sort((a, b) => a - b), order);
  assert.deepEqual([plays[0].kind, plays[1].kind], ['l2_run', 'l2_run'], 'part 2 is two runs'); assert.deepEqual([plays[2].kind, plays[2].outcome, plays[2].over], ['l2_pass', 'incomplete', true]);
  assert.ok(plays[0].gain > 0 && plays[0].gain < 10, 'the first run ends short of yellow, so "2nd & 4" is there to ask about');
  assert.deepEqual(goals, ['goal_l2_run', 'goal_l2_pass']);
  // Each explanation is given once, however many plays follow.
  for (const key of [...RUN_TALK, ...DOWN_TALK, ...PASS_TALK, ...INC_TALK, ...CALL_TALK, 'l2_goal']) assert.ok(keys.filter(k => k === key).length <= 1, key);
  assert.equal(t.score, 6); assert.deepEqual(keys.slice(-2), ['l2_td', 'l2_td_mond']);
});

test('TV notation: "2nd & 4" on top with the plain words under it, and "& Goal" explained once when it first shows', () => {
  assert.equal(G.downLabel({down: 2, toGo: 4}), '2nd & 4'); assert.equal(G.downLabel({down: 1, toGo: 10}), '1st & 10');
  assert.equal(G.downLabel({down: 3, toGo: 6, goalToGo: true}), '3rd & Goal'); assert.equal(G.downLabel({down: 4, toGo: 1}), '4th & 1');
  assert.equal(fill('tv_down', {d: 'ord_2', n: 4}), '두 번째 기회 · 4야드');
  assert.equal(fill('l2_down_2', {d: 'ord_2', n: 4}), 'TV 중계에 나오는 표시야. 두 번째 기회, 노란 선까지 4야드 남았다는 뜻이야.');
  const {said, keys} = play({run: 'straight'});
  const ask = said.find(l => l.key === 'l2_down_1'), answer = said.find(l => l.key === 'l2_down_2'), used = said.find(l => l.key === 'l2_inc_5');
  assert.equal(ask.vars.s, ask.tv, 'Hodu asks about exactly what the HUD shows');
  assert.equal(answer.vars.d, 'ord_2'); assert.equal(`2nd & ${answer.vars.n}`, ask.tv);
  assert.equal(used.vars.s, used.tv); assert.match(used.tv, /^(2nd|3rd|4th)/, 'the incomplete pass used up a try');
  assert.equal(keys.filter(k => k === 'l2_goal').length, 1);
  assert.match(said.find(l => l.key === 'l2_goal').tv, /& Goal$/);
  // After a first down the very first question is about "1st & 10" itself, so the guess about it is skipped.
  const first = T.createTraining({start: 'l2_offense'});
  Object.assign(first.g, {stage: 'pass', plays: 1}); first.queue = [{beat: 'l2_play'}]; first.step = {wait: 0}; T.stepTraining(first, {}, .01);
  const lines = []; playTraining({training: first, until: t => { if (t.line && lines.at(-1) !== t.line.key) lines.push(t.line.key); return t.line?.key === 'l2_pass_1'; }});
  assert.deepEqual(lines, ['l2_down_1', 'l2_down_2', 'l2_down_4_first', 'l2_pass_1']);
});

test('the pass: open, caught, too far away and never open are four different results', () => {
  const bori = {x: 0, z: 2}, far = [{id: 'r54', x: -5, z: -2}, {id: 'r21', x: -5, z: -6}];
  assert.equal(G.readOpen(bori, {x: 3, z: -4}, far, 0, G.PASS.gap).open, true);
  assert.equal(G.readOpen(bori, {x: 3, z: -4}, [{id: 'r54', x: 3, z: -5.8}], 0, G.PASS.gap).reason, 'close');
  assert.equal(G.readOpen(bori, {x: 3, z: -4}, [{id: 'r54', x: 3, z: -5.8}], 0, G.PASS.wideGap).open, true, 'the wide reading after two misses');
  assert.equal(G.readOpen(bori, {x: 3, z: .5}, far, 0, G.PASS.gap).reason, 'depth', 'behind the line is not a route');
  assert.ok(G.catches({x: 0, z: 0}, {x: 1.5, z: 0}, G.PASS.radius)); assert.ok(!G.catches({x: 0, z: 0}, {x: 2, z: 0}, G.PASS.radius)); assert.ok(G.catches({x: 0, z: 0}, {x: 2, z: 0}, G.PASS.wideRadius));
  const over = G.overthrowSpot(bori, {x: 3, z: -4}, {side: 6.4, back: -13.2});
  assert.ok(Math.hypot(over.x - 3, over.z + 4) > G.PASS.wideRadius, 'the first throw lands out of reach');
  // Whatever Hodu does while it is in the air (keeps running, or runs right at the ball), the first throw is out of reach.
  for (const chase of [false, true]) for (const turn of [.6, .8, 1.1, 1.5]) for (const cut of [[-1, 0], [-1, -1], [-.6, -1]]) {
    const t = T.createTraining({start: 'l2_offense'});
    playTraining({training: t, run: 'straight', until: t => t.live?.kind === 'l2_pass' && !!t.step?.live && !t.live.needsRelease});
    const L = t.live; let gap = null;
    for (let i = 0; i < 60 * 6 && !L.outcome; i++) {
      const h = L.hero, to = L.pass.target, n = to ? Math.hypot(to.x - h.x, to.z - h.z) || 1 : 1, side = L.pass.side;
      T.stepTraining(t, chase && to ? {x: (to.x - h.x) / n, z: (to.z - h.z) / n} : L.time < turn ? {x: 0, z: -1} : {x: cut[0] * side, z: cut[1]}, 1 / 60);
      if (to) gap = Math.hypot(to.x - L.hero.x, to.z - L.hero.z);
    }
    if (L.outcome === 'covered') continue;
    assert.equal(L.incomplete, true); assert.ok(gap > (chase ? 1.3 : 1.9), `turn ${turn} cut ${cut} chase ${chase}: ${gap.toFixed(2)}`);
  }
  // Too far from the ring: a real incomplete pass. The ball stays, one try is gone.
  const away = play({catching: 'away', run: 'straight', until: t => t.g?.misses === 1 && !!t.step?.live});
  assert.ok(away.keys.includes('l2_inc_again')); assert.match(away.said.at(-1).tv, /^(2nd|3rd|4th)/);
  assert.equal(away.plays[2].outcome, 'incomplete'); assert.equal(away.plays[2].gain, 0);
  // Never open: not a play in the rules. The same try is played again.
  const t = T.createTraining({start: 'l2_offense'});
  playTraining({training: t, run: 'straight', catching: 'covered', until: t => t.live?.outcome === 'covered' && t.buttons.length > 0});
  const before = T.gameState(t);
  assert.deepEqual(T.trainingView(t).buttons, ['retry', 'skip']); assert.ok(['l2_pass_covered', 'l2_pass_behind'].includes(t.line.key));
  T.pressTraining(t, 'retry');
  playTraining({training: t, catching: 'covered', until: t => !!t.step?.live});
  assert.deepEqual(T.gameState(t), before, 'no try used');
  assert.equal(t.live.kind, 'l2_pass');
});

test('two passes that did not work widen the reading and the catch, without a word', () => {
  const {t, events, keys} = play({catching: 'covered', run: 'straight', until: t => t.g?.assist.pass && !!t.step?.live});
  assert.equal(t.live.pass.gap, G.PASS.wideGap); assert.equal(t.live.pass.radius, G.PASS.wideRadius);
  assert.equal(tracked(events, 'hint').filter(e => e.kind === 'wide_pass').length, 1);
  assert.ok(keys.every(k => COPY[k]));
});

test('after the first catch the player calls the plays; on fourth down the kick that fits the distance joins', () => {
  assert.deepEqual(G.callsFor({down: 2, toEndZone: 20}), ['l2_run', 'l2_pass']);
  assert.deepEqual(G.callsFor({down: 4, toEndZone: 30}), ['l2_run', 'l2_pass', 'fg']);
  assert.deepEqual(G.callsFor({down: 4, toEndZone: 31}), ['l2_run', 'l2_pass', 'punt']);
  const {t} = play({run: 'straight', until: t => t.buttons.includes('l2_run')});
  assert.ok(t.g.caught); assert.equal(t.line.key, 'l2_call_ask'); assert.equal(t.line.vars.s, G.downLabel(T.trainingView(t).hud));
  assert.deepEqual([ko('btn_l2_run'), ko('btn_l2_pass')], ['달리기 · 건네받아 달린다', '패스 · 빈 곳에서 받는다']);
  const calls = tracked(play({run: 'straight', calls: 'run'}).events, 'l2_call');
  assert.ok(calls.length >= 1 && calls.every(c => c.choice === 'l2_run'));
  // Fourth down with the lesson unfinished: the choice is offered at once.
  const fourth = play({catching: 'away', run: 'straight', until: t => t.buttons.length === 3});
  assert.equal(fourth.t.line.key, 'l2_fourth'); assert.deepEqual(fourth.t.buttons, ['l2_run', 'l2_pass', 'fg']);
});

test('a field goal in the game uses the kick bar: 3 points when good, their ball when not', () => {
  const good = play({catching: 'away', run: 'straight', fourth: 'kick'});
  assert.equal(good.t.score, 3); assert.ok(good.keys.includes('f2_fg_ok'));
  const miss = play({catching: 'away', run: 'straight', fourth: 'kick', kicks: 'miss', until: t => t.buttons.includes('retry_series')});
  assert.deepEqual([miss.t.line.key, miss.t.buttons.join(), T.trainingView(miss.t).hud.side], ['f_fg_miss', 'retry_series,skip', 'them']);
  // From midfield the same choice is a punt. Whoever has the ball, the near edge of the picture is midfield, not an end zone.
  const punt = play({catching: 'covered', covered: 'skip', run: 'back', calls: 'run', fourth: 'kick', until: t => { if (t.hud) assert.ok(t.marks.mid, t.beat + ' ' + t.line?.key); return t.kick?.type === 'punt' && t.buttons.includes('retry_series'); }});
  assert.deepEqual([punt.t.line.key, T.trainingView(punt.t).hud.side, punt.t.marks.mid], ['l2_punt_out', 'them', true]);
  // A punt that reaches the end zone comes out to their 20.
  assert.deepEqual(G.puntResult(65, 45), {land: 100, start: 80}); assert.deepEqual(G.puntResult(40, 45), {land: 85, start: 85});
});

test('every way to fail offers "again" and "move on", and moving on always reaches the end', () => {
  for (const opts of [{catching: 'away', run: 'back', calls: 'pass'}, {catching: 'away', run: 'back', calls: 'run'}, {catching: 'covered', run: 'back', covered: 'skip', calls: 'run'}, {catching: 'away', run: 'straight', fourth: 'kick', kicks: 'miss'}]) {
    const stops = [];
    const run = play({...opts, lost: 'skip', until: t => { const b = t.buttons.join(); if (b && stops.at(-1) !== b) stops.push(b); return false; }});
    assert.equal(reached(run.t), true, JSON.stringify(opts));
    assert.ok(stops.includes('retry_series,skip'), JSON.stringify([opts, stops]));
    if (opts.catching === 'covered') assert.ok(stops.includes('retry,skip'));
  }
  assert.deepEqual([ko('retry_series'), ko('btn_f_skip')], ['다시 공격하기', '다음으로 넘어가기']);
  // Attack again: the same spot and four new tries. After two lost series the defense eases off without a word.
  const again = play({catching: 'away', run: 'back', calls: 'run', until: t => t.g?.lost === 2 && t.g.assist.run && !!t.step?.live});
  assert.equal(T.gameState(again.t).down, 1); assert.equal(T.gameState(again.t).ball, 100 - G.OFFENSE.from); assert.equal(T.gameState(again.t).toGo, 10);
  assert.ok(again.t.live.speed < 1); assert.equal(tracked(again.events, 'hint').some(e => e.kind === 'slow_defenders'), true);
});

test('running backward on every play is an ordinary loss: four tries, whole yards, never a safety at midfield', () => {
  const downs = [], {t, keys} = play({catching: 'covered', covered: 'skip', run: 'back', calls: 'run', until: t => {
    if (t.live?.outcome && t.live.outcome !== 'covered' && downs.at(-1)?.live !== t.live) downs.push({live: t.live, down: t.live.pre.down ?? null, outcome: t.live.outcome, gain: t.live.gain});
    if (t.hud) assert.ok(Number.isInteger(t.hud.toGo), 'whole yards: ' + t.hud.toGo);
    return t.buttons.includes('retry_series');
  }});
  assert.deepEqual(downs.map(d => d.outcome), ['continue', 'continue', 'continue', 'turnover']);
  assert.ok(downs.every(d => d.gain <= 0)); assert.equal(keys.at(-1), 'l2_lost'); assert.equal(T.trainingView(t).hud.side, 'them');
});

test('previous step works from every part of scene 1, and playing on from there works', () => {
  const at = start => T.previousStep(T.createTraining({start}));
  assert.deepEqual(at('l2_intro'), {start: 'f_locker'}); assert.deepEqual(at('l2_toss'), {start: 'l2_intro'}); assert.deepEqual(at('l2_open'), {start: 'l2_toss'});
  assert.deepEqual(at('l2_offense'), {start: 'l2_toss'}); assert.deepEqual(at('l2_pass'), {start: 'l2_offense'});
  // Part 2 (the two runs) goes back to the coin toss; part 3 (pass, play call, kick) goes back to the runs.
  const {t: running} = play({run: 'straight', until: t => t.beat === 'l2_play' && !!t.live?.started});
  assert.deepEqual(T.previousStep(running), {start: 'l2_toss'});
  for (const when of [t => t.live?.kind === 'l2_pass' && !!t.live?.started, t => t.buttons.includes('l2_run'), t => t.beat === 'l2_kick', t => t.buttons.includes('retry_series')]) {
    const {t} = play({catching: 'away', run: 'straight', fourth: 'kick', kicks: 'miss', until: when});
    const target = T.previousStep(t);
    assert.deepEqual(target, {start: 'l2_offense'});
    const on = play({...target, run: 'straight'});
    assert.equal(reached(on.t), true); assert.equal(on.t.score, 7);
  }
  for (const key of ['back_l2_intro', 'back_l2_toss', 'back_l2_offense', 'back_l2_pass', 'back_locker']) assert.ok(COPY[key], key);
});

test('saves: Level 2 resumes at its first scene, and older saves still read', () => {
  const store = new Map(), p = createProgress({getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: k => store.delete(k)});
  p.saveTraining({checkpoint: 'L2-1', level: 1, jersey: '28', jerseyConfirmed: true}); p.saveTraining({fourth: true});
  assert.deepEqual(resumeTarget(p.load()), {stage: 'training', checkpoint: 'L2-1', label: '첫 팀 경기부터'});
  p.saveTraining({checkpoint: 'L2-2'}); p.saveTraining({checkpoint: 'L2-1'});
  assert.deepEqual(resumeTarget(p.load()), {stage: 'training', checkpoint: 'L2-2', label: '첫 팀 경기 달리기 공격부터'});
  assert.equal(ko('resume_team_run'), '첫 팀 경기 달리기 공격부터');
  assert.equal(T.startBeatFor('L2-2', {fourth: true, jerseyConfirmed: true}), 'l2_offense');
  // The owner's kind of save: the old team chapter had been reached. The training save wins.
  p.saveChapter({schemaVersion: 1, stage: 'team', learning: {seen: {}}, introSeconds: 1});
  assert.equal(resumeTarget(p.load()).stage, 'training');
});

test('a play without talk is ready for the next snap within three seconds of its result line', () => {
  for (const opts of [{run: 'straight', calls: 'run'}, {calls: 'mix'}, {catching: 'away', run: 'straight', calls: 'pass'}]) {
    let from = null; const gaps = [];
    play({...opts, seconds: 120, lost: 'skip', until: t => {
      if (t.live?.outcome && !t.live.pass?.over && from === null && t.g?.told.call) from = {at: t.clock, live: t.live};
      if (from && (t.buttons.length || t.step?.live) && t.live !== from.live) { gaps.push(t.clock - from.at); from = null; }
      if (from && (T.trainingView(t).canAdvance || ['l2_last', 'l2_end'].includes(t.beat))) from = null;
      return false;
    }});
    for (const gap of gaps) assert.ok(gap <= 3, `${JSON.stringify(opts)}: ${gap.toFixed(2)} s`);
  }
});

test('nobody is drawn through anybody in the team game, in play or walking to the next one', () => {
  const routes = [{}, {run: 'straight'}, {run: 'back', lost: 'skip'}, {catching: 'away', lost: 'skip'}, {catching: 'covered', covered: 'skip', calls: 'run'}, {calls: 'pass'}, {catching: 'away', fourth: 'kick', kicks: 'miss', lost: 'skip'}, {judge: true}];
  for (const route of routes) for (const fps of [20, 60]) play({...route, fps, seconds: 120, until: t => {
    if (t.scene !== 'field') return false;
    const ids = T.ACTORS.filter(id => !t.actors[id].hidden);
    for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
      const a = t.actors[ids[i]], b = t.actors[ids[j]], gap = Math.hypot(a.x - b.x, a.z - b.z);
      assert.ok(gap > T.BODY - .15, `${JSON.stringify(route)} ${fps} ${t.beat}: ${ids[i]} and ${ids[j]} are ${gap.toFixed(2)} apart`);
    }
    return false;
  }});
});

test('the ball is snapped, handed over and thrown: it never jumps between players', () => {
  const where = t => t.ball.holder ? t.actors[t.ball.holder] : t.ball;
  for (const opts of [{run: 'straight'}, {}]) {
    let last = null, cuts = 0;
    play({...opts, until: t => {
      if (!t.step?.live || !t.live.started || t.cuts !== cuts) { last = null; cuts = t.cuts; return false; } // the picture may cut to another part of the field
      const at = where(t);
      if (last) assert.ok(Math.hypot(at.x - last.x, at.z - last.z) < 1.4, `${t.live.kind} ${t.live.time.toFixed(2)} s: ${Math.hypot(at.x - last.x, at.z - last.z).toFixed(2)}`);
      last = {x: at.x, z: at.z}; return false;
    }});
  }
});

test('Mond holds the lineman for three seconds and the lane beside the block is marked', () => {
  const t = T.createTraining({start: 'l2_offense'});
  playTraining({training: t, until: t => !!t.step?.live && !t.live.started && !t.live.needsRelease});
  const v = T.trainingView(t);
  assert.equal(v.goal, 'goal_l2_run'); assert.equal(v.line.key, 'l2_run_5'); assert.equal(v.line.who, 'mond'); assert.equal(v.cues.block, true);
  assert.ok(Math.abs(v.cues.lane.x - v.actors.mond.x) < 2, 'the lane is beside Mond');
  assert.equal(G.RUN.hold, 3);
  T.stepTraining(t, {x: -.8, z: -.6}, 1 / 60); assert.equal(T.trainingView(t).toGoLive, 10, 'the yards do not grow behind the line');
  // Running to Mond's side is never punished by the blocked lineman.
  for (let i = 0; i < 60 * 3 && t.step?.live; i++) T.stepTraining(t, {x: -.8, z: -.6}, 1 / 60);
  assert.notEqual(t.live.contactId, 'r91'); assert.ok(t.live.gain >= 3, `gain ${t.live.gain}`);
});

test('judging from the sideline: the player still calls the plays, and the plays run by themselves', () => {
  const {t, events, keys} = play({judge: true});
  assert.equal(reached(t), true); assert.equal(t.score, 7);
  assert.ok(tracked(events, 'l2_call').length >= 1); assert.ok(keys.includes('l2_inc_3'));
  const shown = T.createTraining({start: 'l2_offense', judge: true});
  playTraining({training: shown, until: t => !!t.step?.live});
  assert.equal(T.trainingView(shown).controllable, false); assert.equal(T.trainingView(shown).goal, 'goal_watch');
});

test('Level 2 copy: at most two sentences a line, English for every line, no English titles in Korean', () => {
  const patterns = englishPatterns(), fixed = englishEntries();
  for (const [key, [english, korean]] of Object.entries(COPY)) {
    if (!/^(l2_|goal_l2|btn_l2|chapter_6|back_l2|tv_down|xp_good|map_ko|resume_team|label_(block|lane|catch))/.test(key)) continue;
    assert.ok(english && korean, key);
    assert.ok((korean.match(/[.!?](?=\s|$)/g) ?? []).length <= 2, `${key}: ${korean}`);
    const vars = {s: '2nd & 4', d: 'ord_3', n: 1, m: 2, a: 7, b: 0}, shown = fill(key, vars), out = translate(shown, en);
    assert.doesNotMatch(out, /[가-힣]/, `${key}: ${out}`); assert.doesNotMatch(out, /\b1 yards\b/, out);
    assert.doesNotMatch(korean.replace(/TV|& Goal|1st & 10|2nd & 6|\{\w+\}/g, ''), /[A-Za-z]{2,}/, `${key}: ${korean}`);
    if (!/\{/.test(korean)) assert.equal(fixed[korean] !== undefined, true, key); else assert.ok(patterns.some(([re]) => re.test(shown)), key);
  }
});

test('the old team page and the dodging page open only as labs', () => {
  for (const page of ['team.html', 'juke.html']) {
    const html = readFileSync(new URL('../dist/' + page, import.meta.url), 'utf8'), gate = html.match(/<script>(\/\* \[MI01\].*?)<\/script>/)[1];
    const go = search => { let to = null; new Function('location', gate)({search, replace: u => { to = u; }}); return to; };
    assert.equal(go('?lab=1'), null, page); assert.equal(go('?lang=ko&lab=1'), null);
    assert.equal(go(''), './?step=training'); assert.equal(go('?lang=ko'), './?lang=ko&step=training');
  }
});
