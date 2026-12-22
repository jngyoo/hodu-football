// Level 2 in five parts, after the owner's playthrough: it starts with a coin toss, and each part teaches one or two things.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/rookie-training.mjs';
import * as G from '../dist/rookie-team.mjs';
import {COPY, ko, fill} from '../dist/rookie-copy.mjs';
import {createProgress, readProgress, resumeTarget, TRAINING_CHECKPOINTS} from '../dist/progress.mjs';
import {playTraining} from './helpers/training-driver.mjs';

// Plays on and writes down every line, every part card and every save, in order.
function play(opts = {}) {
  const keys = [], cards = [];
  const run = playTraining({start: 'l2_toss', seconds: 400, ...opts, until: t => {
    const v = T.trainingView(t);
    if (v.line && keys.at(-1) !== v.line.key) keys.push(v.line.key);
    if (v.cardPart && cards.at(-1) !== v.cardPart) cards.push(v.cardPart);
    return opts.until?.(t, v);
  }});
  return {...run, keys, cards, saves: run.events.filter(e => e.type === 'checkpoint').map(e => e.name)};
}

test('part 1: the coin is called, and whoever wins it we get the ball first, for a real reason', () => {
  for (const [toss, coin, line] of [['heads', 'heads', 'l2_toss_win_heads'], ['tails', 'tails', 'l2_toss_win_tails'], ['heads', 'tails', 'l2_toss_lose_tails'], ['tails', 'heads', 'l2_toss_lose_heads']]) {
    const seen = [], {t, keys} = play({toss, coin, until: (t, v) => { if (v.coin && seen.at(-1) !== v.coin.state) seen.push(v.coin.state); return t.beat === 'l2_open' && !!t.step?.live; }});
    assert.deepEqual(keys.slice(0, 7), ['l2_toss_1', 'l2_toss_2', 'l2_toss_3', line, 'l2_toss_4', 'l2_toss_5', 'l2_open_go']);
    assert.deepEqual(seen, ['spin', coin], 'the coin spins, then shows its side');
    assert.equal(t.live.kind, 'l2_return', 'their kickoff comes to Hodu'); assert.equal(T.trainingView(t).coin, null);
    assert.deepEqual([t.score, t.scoreThem], [0, 0]);
  }
  // The winner chooses; a team that wins may choose to defend first. Both lines say why we attack first.
  assert.match(ko('l2_toss_win_heads'), /이긴 팀이 고르니까/); assert.match(ko('l2_toss_lose_tails'), /이긴 상대가 수비를 먼저/);
  assert.deepEqual([ko('btn_coin_heads'), ko('btn_coin_tails')], ['앞면', '뒷면']);
  // Without a set coin the side comes from the clock: it is one of the two, and both calls still go on.
  const free = T.createTraining({start: 'l2_toss'}); playTraining({training: free, until: t => !!t.g?.face});
  assert.ok(['heads', 'tails'].includes(free.g.face));
});

test('the five parts come in the order of a game, each with its card and its save', () => {
  const {t, cards, saves, keys} = play({run: 'straight'});
  assert.equal(t.exit, 'home'); assert.deepEqual(cards, [1, 2, 3, 4]);
  assert.deepEqual(saves, ['L2-T', 'L2-2', 'L2-P', 'L2-K', 'L2-3']);
  assert.deepEqual(saves.map(s => TRAINING_CHECKPOINTS.indexOf(s)), [...saves.map(s => TRAINING_CHECKPOINTS.indexOf(s))].sort((a, b) => a - b), 'saves only move forward');
  for (const n of [1, 2, 3, 4]) { assert.equal(fill('l2_part_count', {n}), `첫 팀 경기 · ${n}/5`); assert.ok(COPY['l2_part_' + n] && COPY[`l2_part_${n}_sub`]); }
  assert.equal(fill('l2_part_pill', {n: 2}), '레벨 2 · 첫 팀 경기 2/5');
  // What is new comes one part at a time: the toss and kickoff, then the run, then the pass, then their turn.
  const at = k => { const i = keys.indexOf(k); assert.ok(i >= 0, k); return i; };
  const order = ['l2_toss_1', 'l2_open_go', 'l2_run_1', 'l2_down_1', 'l2_pass_1', 'l2_call_1', 'l2_xp_1', 'l2_ko_1', 'l2_def_1', 'l2_punt_1'].map(at);
  assert.deepEqual(order, [...order].sort((a, b) => a - b));
  assert.equal(keys.at(-1), 'l2_break');
});

test('part 2 is two runs and nothing else; the pass waits for part 3, on the same drive', () => {
  const kinds = []; let live = null, before = null;
  const {t} = play({start: 'l2_offense', run: 'straight', until: t => {
    if (t.live?.outcome && t.live !== live) { live = t.live; kinds.push(live.kind); }
    if (t.g?.part === 2 && t.g.toPart3) before = T.gameState(t);
    return t.beat === 'l2_play' && t.g?.part === 3 && !!t.hud;
  }});
  assert.deepEqual(kinds, ['l2_run', 'l2_run']);
  assert.equal(T.trainingView(t).part, 3); assert.deepEqual(T.gameState(t), before, 'the down and the spot carry over');
  assert.deepEqual(T.gameState(T.createTraining({start: 'l2_offense'})).ball, 100 - G.OFFENSE.from);
  // The pill on top says which part this is.
  assert.equal(T.trainingView(T.createTraining({start: 'l2_toss'})).cardPart, 1);
});

test('saves: each part comes back where it began, part 3 with its down and spot', () => {
  const store = new Map(), p = createProgress({getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: k => store.delete(k)});
  p.saveTraining({checkpoint: 'L2-1', level: 1, jersey: '23', jerseyConfirmed: true, fourth: true});
  const {events} = play({run: 'straight'});
  const labels = {'L2-T': '첫 팀 경기부터', 'L2-2': '첫 팀 경기 달리기 공격부터', 'L2-P': '첫 팀 경기 패스 공격부터', 'L2-K': '첫 팀 경기 킥오프부터', 'L2-3': '첫 팀 경기 수비부터'};
  const beats = {'L2-T': 'l2_toss', 'L2-2': 'l2_offense', 'L2-P': 'l2_pass', 'L2-K': 'l2_kickoff', 'L2-3': 'l2_defense'};
  for (const e of events.filter(e => e.type === 'checkpoint')) {
    p.saveTraining({checkpoint: e.name, ...(e.game && {game: e.game})});
    const saved = p.load().training, target = resumeTarget(p.load());
    assert.deepEqual(target, {stage: 'training', checkpoint: e.name, label: labels[e.name]});
    const start = T.startBeatFor(e.name, {fourth: true, jerseyConfirmed: true}); assert.equal(start, beats[e.name]);
    const on = playTraining({start, game: saved.game, run: 'straight', seconds: 400});
    assert.equal(on.t.exit, 'home', e.name); assert.equal(on.t.score, 7, e.name);
    if (e.name === 'L2-P') {
      assert.deepEqual(Object.keys(saved.game).sort(), ['at', 'down', 'from', 'them', 'toGo', 'us']);
      const t = T.createTraining({start, game: saved.game}); playTraining({training: t, until: t => !T.trainingView(t).transition});
      const now = T.gameState(t); assert.deepEqual([now.ball, now.down, now.goalToGo ? 0 : now.toGo], [saved.game.at, saved.game.down, saved.game.toGo]);
    }
  }
  for (const key of ['resume_team', 'resume_team_run', 'resume_team_pass', 'resume_team_kickoff', 'resume_team_defense']) assert.ok(Object.values(labels).includes(ko(key)), key);
  // A broken drive in the save still reads: part 3 then starts from its usual spot.
  for (const game of [undefined, {us: 0, them: 0, at: 12, down: 9, toGo: -3}, {us: 0, them: 0, at: 70}]) {
    const read = readProgress({schemaVersion: 1, training: {checkpoint: 'L2-P', level: 1, game}}).training;
    assert.equal(read.checkpoint, 'L2-P'); assert.equal(read.game?.at, undefined);
    assert.equal(playTraining({start: 'l2_pass', game: read.game, run: 'straight', seconds: 400}).t.exit, 'home');
  }
});

test('previous step walks back one part at a time, and "again" in the locker starts from the coin toss', () => {
  const {t} = play({run: 'straight', until: t => t.beat === 'l2_break' && t.buttons.includes('l2_again')});
  T.pressTraining(t, 'l2_again'); playTraining({training: t, until: t => t.beat === 'l2_toss' && !!t.line});
  assert.equal(t.line.key, 'l2_toss_1'); assert.deepEqual([t.score, t.scoreThem], [0, 0]);
  const open = play({until: t => t.beat === 'l2_open' && !!t.live?.started});
  assert.deepEqual(T.previousStep(open.t), {start: 'l2_toss'});
  assert.equal(play({start: 'l2_open', run: 'straight'}).t.exit, 'home');
});

test('Level 2 lines stay short: at most two sentences, and each part adds few of them', () => {
  for (const [key, [en, kr]] of Object.entries(COPY)) if (/^l2_(toss|open|part|run|pass|call|inc|down|intro)/.test(key)) {
    assert.ok(en && kr, key);
    assert.ok((kr.match(/[.!?](\s|$)/g) ?? []).length <= 2, `${key}: ${kr}`);
  }
  // Talk before the first play of each part, counted in lines.
  const talk = (opts, stop) => { const {keys} = play({run: 'straight', ...opts, until: stop}); return keys.length; };
  assert.ok(talk({}, t => t.beat === 'l2_open' && !!t.step?.live) <= 7);
  assert.ok(talk({start: 'l2_offense'}, t => t.beat === 'l2_play' && !!t.step?.live && !t.live?.needsRelease) <= 4);
});
