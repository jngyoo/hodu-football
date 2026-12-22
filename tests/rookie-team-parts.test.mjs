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
  assert.equal(t.exit, 'home'); assert.deepEqual(cards, [1, 2, 3, 4, 5]);
  assert.deepEqual(saves, ['L2-T', 'L2-2', 'L2-P', 'L2-K', 'L2-3', 'L2-L', 'L2-E']);
  assert.deepEqual(saves.map(s => TRAINING_CHECKPOINTS.indexOf(s)), [...saves.map(s => TRAINING_CHECKPOINTS.indexOf(s))].sort((a, b) => a - b), 'saves only move forward');
  for (const n of [1, 2, 3, 4, 5]) { assert.equal(fill('l2_part_count', {n}), `첫 팀 경기 · ${n}/5`); assert.ok(COPY['l2_part_' + n] && COPY[`l2_part_${n}_sub`]); }
  assert.equal(fill('l2_part_pill', {n: 2}), '레벨 2 · 첫 팀 경기 2/5');
  // What is new comes one part at a time: the toss and kickoff, then the run, then the pass, then their turn.
  const at = k => { const i = keys.indexOf(k); assert.ok(i >= 0, k); return i; };
  const order = ['l2_toss_1', 'l2_open_go', 'l2_run_1', 'l2_down_1', 'l2_pass_1', 'l2_call_1', 'l2_xp_1', 'l2_ko_1', 'l2_def_1', 'l2_punt_1', 'l2_last_1', 'l2_end_win', 'l2_lock_1'].map(at);
  assert.deepEqual(order, [...order].sort((a, b) => a - b));
  assert.equal(keys.at(-1), 'l2_lock_2'); assert.equal(t.level, 2);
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
  const labels = {'L2-T': '첫 팀 경기부터', 'L2-2': '첫 팀 경기 달리기 공격부터', 'L2-P': '첫 팀 경기 패스 공격부터', 'L2-K': '첫 팀 경기 킥오프부터', 'L2-3': '첫 팀 경기 수비부터', 'L2-L': '첫 팀 경기 마지막 공격부터', 'L2-E': '첫 팀 경기 라커룸부터'};
  const beats = {'L2-T': 'l2_toss', 'L2-2': 'l2_offense', 'L2-P': 'l2_pass', 'L2-K': 'l2_kickoff', 'L2-3': 'l2_defense', 'L2-L': 'l2_last', 'L2-E': 'l2_locker'};
  for (const e of events.filter(e => e.type === 'checkpoint')) {
    p.saveTraining({checkpoint: e.name, ...(e.game && {game: e.game})});
    const saved = p.load().training, target = resumeTarget(p.load());
    assert.deepEqual(target, {stage: 'training', checkpoint: e.name, label: labels[e.name]});
    const start = T.startBeatFor(e.name, {fourth: true, jerseyConfirmed: true}); assert.equal(start, beats[e.name]);
    const on = playTraining({start, game: saved.game, run: 'straight', seconds: 400});
    assert.equal(on.t.exit, 'home', e.name); assert.ok(on.t.score >= 7, e.name); assert.equal(on.t.level, 2, e.name);
    if (e.name === 'L2-P') {
      assert.deepEqual(Object.keys(saved.game).sort(), ['at', 'down', 'from', 'them', 'toGo', 'us']);
      const t = T.createTraining({start, game: saved.game}); playTraining({training: t, until: t => !T.trainingView(t).transition});
      const now = T.gameState(t); assert.deepEqual([now.ball, now.down, now.goalToGo ? 0 : now.toGo], [saved.game.at, saved.game.down, saved.game.toGo]);
    }
  }
  for (const key of ['resume_team', 'resume_team_run', 'resume_team_pass', 'resume_team_kickoff', 'resume_team_defense', 'resume_team_last', 'resume_team_locker']) assert.ok(Object.values(labels).includes(ko(key)), key);
  // A broken drive in the save still reads: part 3 then starts from its usual spot.
  for (const game of [undefined, {us: 0, them: 0, at: 12, down: 9, toGo: -3}, {us: 0, them: 0, at: 70}]) {
    const read = readProgress({schemaVersion: 1, training: {checkpoint: 'L2-P', level: 1, game}}).training;
    assert.equal(read.checkpoint, 'L2-P'); assert.equal(read.game?.at, undefined);
    assert.equal(playTraining({start: 'l2_pass', game: read.game, run: 'straight', seconds: 400}).t.exit, 'home');
  }
});

test('previous step walks back one part at a time, and "again" in the locker starts from the coin toss', () => {
  const {t} = play({run: 'straight', until: t => t.beat === 'l2_locker' && t.buttons.includes('l2_again')});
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

// ---------- Part 5 · the last drive, the end of the game, Level 2 ----------
const lastDrive = (opts = {}) => { const keys = [], stops = []; const run = playTraining({start: 'l2_last', seconds: 300, ...opts, until: t => {
  const v = T.trainingView(t); if (v.line && keys.at(-1) !== v.line.key) keys.push(v.line.key); const b = t.buttons.join(); if (b && stops.at(-1) !== b) stops.push(b); return opts.until?.(t, v); }}); return {...run, keys, stops}; };

test('part 5: the score decides the line before the last drive, and the player calls every play', () => {
  for (const [game, key] of [[{us: 7, them: 0}, 'l2_last_lead'], [{us: 7, them: 3}, 'l2_last_lead'], [{us: 3, them: 3}, 'l2_last_tie'], [{us: 0, them: 0}, 'l2_last_tie'], [{us: 0, them: 3}, 'l2_last_behind']]) {
    const {t, keys} = lastDrive({game, until: t => t.buttons.includes('l2_run')});
    assert.deepEqual(keys.slice(0, 3), ['l2_last_1', 'l2_last_2', key]); assert.equal(T.trainingView(t).part, 5);
    assert.deepEqual([t.score, t.scoreThem], [game.us, game.them]);
    const s = T.gameState(t); assert.deepEqual([s.ball, s.down, s.toGo], [100 - G.LAST.from, 1, 10]);
    assert.deepEqual(T.trainingView(t).buttons, ['l2_run', 'l2_pass'], 'no lesson first: the call is the player\'s from the first play');
  }
  // Their score is 0 or 3, and both read with the same ending.
  assert.equal(fill('l2_last_2', {a: 7, b: 3}), '지금 7 대 3이야. 어떻게 하면 돼?');
  // On the fourth try the line gives both distances, and the kick that fits joins the choices.
  const fourth = lastDrive({game: {us: 0, them: 3}, catching: 'covered', covered: 'skip', run: 'back', calls: 'run', until: t => t.line?.key === 'l2_last_fourth'});
  assert.ok(fourth.t.line.vars.n >= 10 && fourth.t.line.vars.m > fourth.t.line.vars.n); assert.ok(fourth.t.buttons.includes('fg') || fourth.t.buttons.includes('punt'));
});

test('the game ends on a touchdown, a field goal, a miss or four tries, and Level 2 is earned whatever the score', () => {
  const win = lastDrive({game: {us: 7, them: 0}, run: 'straight'});
  assert.deepEqual([win.t.score, win.t.exit, win.t.level], [14, 'home', 2]);
  assert.deepEqual(win.keys.slice(-4), ['l2_end_win', 'l2_end_hodu', 'l2_lock_1', 'l2_lock_2']); assert.ok(!win.stops.includes('l2_last_again,l2_to_locker'));
  assert.equal(win.events.filter(e => e.type === 'save' && e.name === 'level2').length, 1);
  // A field goal from 0 : 3 ties it: the game is over, and the drive can be played again.
  const tie = lastDrive({game: {us: 0, them: 3}, catching: 'away', run: 'straight', calls: 'pass', fourth: 'kick'});
  assert.ok(!tie.keys.includes('l2_inc_1'), 'the pass is not taught again');
  assert.ok(tie.keys.includes('f2_fg_ok') && tie.keys.includes('l2_end_tie')); assert.deepEqual([tie.t.score, tie.t.scoreThem, tie.t.level], [3, 3, 2]);
  assert.ok(tie.stops.includes('l2_last_again,l2_to_locker')); assert.deepEqual([ko('btn_l2_last_again'), ko('btn_l2_to_locker')], ['마지막 공격 다시 하기', '라커룸으로']);
  // Four tries without the line, behind: the last drive is over, the game is lost, and the level is still earned.
  const loss = lastDrive({game: {us: 0, them: 3}, catching: 'covered', covered: 'skip', run: 'back', calls: 'run'});
  assert.ok(!loss.keys.includes('l2_lost'), 'the line that offers another series is not said');
  assert.equal(fill('l2_end_loss', {a: 0, b: 3}), '경기 끝, 0 대 3으로 졌어. 그래도 한 경기를 끝까지 뛰었어!'); assert.equal(fill('l2_end_tie', {a: 3, b: 3}), '경기 끝! 3 대 3으로 비겼어, 첫 경기치고 대단한데?');
  for (const key of ['l2_last_lost', 'l2_last_over', 'l2_end_loss', 'l2_end_hodu']) assert.ok(loss.keys.includes(key), key);
  assert.ok(!loss.stops.includes('retry_series,skip'), 'no second series in the last drive'); assert.deepEqual([loss.t.exit, loss.t.level], ['home', 2]);
  // "Again" starts the drive over with the score it began with; two lost drives slow the defense without a word.
  let ends = 0; const again = lastDrive({game: {us: 0, them: 3}, catching: 'covered', covered: 'skip', run: 'back', calls: 'run', lastEnd: 'again', until: t => { if (t.beat === 'l2_end' && t.buttons.length && !t.counted) { t.counted = true; ends++; } if (t.beat === 'l2_last') t.counted = false; return ends >= 2 && t.beat === 'l2_play' && !!t.step?.live; }});
  assert.deepEqual([again.t.score, again.t.scoreThem], [0, 3]); assert.equal(again.t.g.assist.run, true); assert.equal(T.gameState(again.t).ball, 100 - G.LAST.from);
});

test('the Level 2 card and locker: the score, four things to read on TV, and a way back', () => {
  const seen = []; const {t} = lastDrive({game: {us: 7, them: 3}, run: 'straight', until: (t, v) => { if (v.levelCard && !seen.length) seen.push(v); return false; }});
  assert.deepEqual([seen[0].cardKind, seen[0].score, seen[0].scoreThem, seen[0].buttons.join()], ['two', 14, 3, 'continue']);
  assert.equal(fill('l2_card_score', {a: 14, b: 3}), '첫 팀 경기 14 : 3'); assert.equal(ko('level_two'), '레벨 2 · 팀 플레이어'); assert.equal(ko('l2_know_title'), '이제 중계에서 읽을 수 있는 것');
  for (const n of [1, 2, 3, 4]) assert.ok(COPY['l2_know_' + n], 'l2_know_' + n);
  // Previous step: the end, the card and the locker go back to the last drive as it began; the last drive goes back to the defense.
  const end = lastDrive({game: {us: 7, them: 3}, run: 'straight', until: t => t.beat === 'l2_locker'});
  assert.deepEqual(T.previousStep(end.t), {start: 'l2_last', game: {us: 7, them: 3}});
  const mid = lastDrive({game: {us: 7, them: 3}, until: t => t.beat === 'l2_play'}), back = T.previousStep(mid.t);
  assert.deepEqual([back.start, back.game.us, back.game.them], ['l2_defense', 7, 3]); assert.equal(playTraining({...back, run: 'straight', seconds: 300}).t.exit, 'home');
  assert.deepEqual(T.previousStep(T.createTraining({start: 'l2_locker', level: 2})), {start: 'l2_last'});
  // The save: level 2 stays, and home comes back to the locker with the final score.
  const store = new Map(), p = createProgress({getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: k => store.delete(k)});
  p.saveTraining({checkpoint: 'L2-3', level: 1, jersey: '23', jerseyConfirmed: true, fourth: true}); p.saveTraining({checkpoint: 'L2-E', level: 2, game: {us: 14, them: 3}}); p.saveTraining({checkpoint: 'L2-T', level: 1});
  const saved = p.load().training; assert.deepEqual([saved.level, saved.checkpoint, saved.jerseyConfirmed, saved.game.us], [2, 'L2-E', true, 14]);
  const locker = T.createTraining({start: T.startBeatFor('L2-E'), level: saved.level, game: saved.game}); playTraining({training: locker, until: t => t.buttons.includes('l2_again')});
  assert.deepEqual([T.trainingView(locker).photo, locker.score, locker.scoreThem], ['team', 14, 3]);
  assert.equal(readProgress({schemaVersion: 1, training: {checkpoint: 'L2-E', level: 3}}).training.level, 0, 'an unknown level does not read as earned');
});
