// Level 3 · Eleven on offense, first part of the build: the TV, Hodu's own place, and Bori's place for two plays.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from '../dist/rookie-training.mjs';
import * as E from '../dist/rookie-eleven.mjs';
import {YARD} from '../dist/rules.mjs';
import {COPY, ko} from '../dist/rookie-copy.mjs';
import {createProgress, readProgress, resumeTarget, PROGRESS_KEY} from '../dist/progress.mjs';
import {playTraining} from './helpers/training-driver.mjs';

// Plays Level 3 and writes down the lines, the choices and the results, in order.
function play(opts = {}) {
  const keys = [], stops = [], goals = [];
  const run = playTraining({start: 'l3_tv', seconds: 240, run: 'lane', ...opts, until: t => {
    const v = T.trainingView(t), b = v.buttons.join();
    if (v.line && keys.at(-1) !== v.line.key) keys.push(v.line.key);
    if (b && stops.at(-1) !== b) stops.push(b);
    if (v.goal && goals.at(-1) !== v.goal) goals.push(v.goal);
    return opts.until?.(t, v);
  }});
  const track = name => run.events.filter(e => e.type === 'track' && e.name === name);
  return {...run, keys, stops, goals, track, saves: run.events.filter(e => e.type === 'checkpoint').map(e => e.name)};
}
const drills = (run, drill) => run.track('drill_result').filter(e => e.drill === drill);
const still = {x: 0, z: 0};
// Steps a training forward with a held input until something is true.
const hold = (t, input, done, seconds = 12, fps = 60) => { for (let i = 0; i < seconds * fps && !done(t); i++) { T.stepTraining(t, input, 1 / fps); T.drainTraining(t); } assert.ok(done(t), 'got there in time'); };
const atDrill = (kind, opts = {}) => playTraining({start: 'l3_qb', seconds: 60, ...opts, until: t => t.live?.kind === kind && !!t.step?.live}).t;

// ---------- The story ----------
test('the good route: the TV, my place, Bori’s place, two cards, and the locker', () => {
  const r = play();
  assert.deepEqual(r.keys, ['l3_tv_1', 'l3_tv_2', 'l3_tv_3', 'l3_rb_1', 'l3_rb_2', 'l3_rb_3', 'l3_rb_gain', 'l3_rb_ask', 'l3_qb_1', 'l3_qb_2', 'l3_qb_give_ok', 'l3_qb_throw_1', 'l3_qb_throw_ok', 'l3_qb_ask', 'l3_qb_answer', 'l3_soon_1', 'l3_soon_2']);
  assert.deepEqual(r.saves, ['L3-T', 'L3-1', 'L3-2', 'L3-3']);
  assert.equal(r.t.exit, 'home'); assert.equal(r.track('l3_start').length, 1);
  assert.deepEqual(r.events.filter(e => e.type === 'card').map(e => e.name), ['rb', 'qb']);
  assert.ok(r.t.cards.rb.best > 0); assert.equal(r.t.cards.rb.gold, false);
  assert.ok(r.t.cards.qb.gold && r.t.cards.qb.best > 0 && r.t.cards.qb.best < E.THROW.pocket, 'a completed throw stamps gold and keeps its time');
});

test('no more than four lines before anybody plays, and never more than two sentences', () => {
  const talk = (start, kind) => { const keys = []; playTraining({start, seconds: 60, until: t => { const k = t.line?.key; if (k && keys.at(-1) !== k) keys.push(k); return t.live?.kind === kind && !!t.step?.live; }}); return keys; };
  assert.ok(talk('l3_rb', 'l2_run').length <= 4); assert.ok(talk('l3_qb', 'l3_give').length <= 4);
  const throwing = play().keys; assert.equal(throwing.indexOf('l3_qb_throw_1') - throwing.indexOf('l3_qb_give_ok'), 1, 'one line sets up the throw');
  for (const [key, [e, k]] of Object.entries(COPY)) if (/^l3_/.test(key)) for (const text of [e, k])
    assert.ok((text.replace(/["'“”]/g, '').match(/[.!?](\s|$)/g) ?? []).length <= 2, `${key}: ${text}`);
});

test('the TV part takes under thirty seconds by paging and can be skipped at any moment', () => {
  const paging = playTraining({start: 'l3_tv', seconds: 60, read: () => 3, until: t => t.beat === 'l3_rb'});
  const spent = paging.t.clock; assert.ok(spent <= 30, `${spent} s`);
  for (const wait of [0, 1.5, 5]) {
    const t = T.createTraining({start: 'l3_tv'}); let n = 0;
    hold(t, still, () => n++ > wait * 60 && T.trainingView(t).buttons.includes('tv_skip'));
    assert.ok(T.pressTraining(t, 'tv_skip')); hold(t, still, t => t.beat === 'l3_rb', 4); // it once stopped here for good
  }
  // Paging still works when the TV never moves.
  const calm = T.createTraining({start: 'l3_tv', reduced: true});
  assert.equal(playTraining({training: calm, seconds: 30, until: t => t.beat === 'l3_rb'}).t.beat, 'l3_rb');
  assert.equal(E.tvClock(3, true), 0); assert.equal(E.lookAround(1, true), 0);
});

test('the run in part 1 is one play from forty yards out, and any result earns the card', () => {
  for (const run of ['lane', 'straight', 'back', 'dodge']) {
    let first = null, plays = 0, live = null;
    const {t, keys, stops} = play({start: 'l3_rb', run, until: t => {
      if (t.step?.live && !first) first = {...T.trainingView(t).hud, yards: Math.round((t.series.spotZ - T.GOAL) / YARD)};
      if (t.live?.outcome && t.live !== live) { live = t.live; plays++; }
      return t.beat === 'l3_qb';
    }});
    assert.deepEqual([first.down, first.toGo, first.yards], [1, 10, 40], run); assert.equal(plays, 1, run);
    assert.ok(t.cards.rb.earned, run); assert.ok(!stops.some(s => /retry/.test(s)), 'nothing to do again');
    assert.ok(keys.includes(t.cards.rb.best > 0 ? 'l3_rb_gain' : 'l3_rb_none'), run);
  }
});

// ---------- Failing, moving on, going back ----------
test('every failure offers the same two ways on, and moving on still earns both cards', () => {
  for (const [give, pass] of [['miss', 'sack'], ['wrong', 'covered']]) for (const drill of ['skip', 'retry']) {
    const r = play({give, pass, drill, until: t => drill === 'retry' && t.e?.fails.throw >= 3 || (t.e?.fails.give >= 3 && t.buttons.includes('l3_retry') && T.pressTraining(t, 'l3_skip'), false)});
    const failed = r.stops.filter(s => /l3_/.test(s) && !/again/.test(s)); assert.ok(failed.length); assert.ok(failed.every(s => s === 'l3_retry,l3_skip'), failed.join(' '));
    if (drill === 'skip') { assert.equal(r.t.exit, 'home'); assert.ok(r.t.cards.rb.earned && r.t.cards.qb.earned); assert.equal(r.t.cards.qb.gold, false); assert.equal(r.t.cards.qb.best, null); assert.equal(r.track('l3_skip').length, 2); }
  }
});

test('what a sack is comes up once; a covered throw is an incomplete pass and costs no yards', () => {
  const sacks = play({start: 'l3_qb', pass: 'sack', until: t => t.e.fails.throw >= 3 && !!t.buttons.length});
  assert.equal(sacks.keys.filter(k => k === 'l3_sack_1').length, 1); assert.equal(sacks.keys.at(-1), 'l3_sack_again');
  const once = play({start: 'l3_qb', pass: 'sack', until: t => t.buttons.includes('l3_retry')});
  assert.deepEqual([once.t.hud.down, once.t.hud.toGo], [2, 15], 'the ground is lost on the scoreboard too');
  const covered = play({start: 'l3_qb', pass: 'covered', until: t => t.buttons.includes('l3_retry')});
  assert.deepEqual([covered.t.hud.down, covered.t.hud.toGo], [2, 10]); assert.equal(covered.keys.at(-1), 'l3_qb_covered');
  // A handoff nobody took is not a play: no try is spent.
  const miss = play({start: 'l3_qb', give: 'miss', until: t => t.buttons.includes('l3_retry')});
  assert.deepEqual([miss.t.hud.down, miss.t.hud.toGo], [1, 10]);
});

test('two failures make a drill easier without a word, and only that drill', () => {
  const r = play({start: 'l3_qb', give: 'miss', pass: 'sack', until: t => (t.e.fails.give >= 4 && t.buttons.includes('l3_retry') && t.live.kind === 'l3_give' && T.pressTraining(t, 'l3_skip'), t.e.fails.throw >= 3 && !!t.buttons.length)});
  assert.deepEqual(drills(r, 'give').map(e => e.assisted), [false, false, true, true]);
  assert.deepEqual(drills(r, 'throw').map(e => e.assisted), [false, false, true]);
  assert.ok(E.GIVE.easy.window > E.GIVE.window && E.THROW.easy.pocket > E.THROW.pocket && E.THROW.easy.openAt < E.THROW.openAt);
  // Reduced motion gives the easier timing from the first try.
  const t = T.createTraining({start: 'l3_qb', reduced: true});
  const calm = playTraining({training: t, seconds: 60, until: t => t.live?.kind === 'l3_give' && !!t.step?.live}).t;
  assert.equal(calm.live.T.window, E.GIVE.easy.window);
});

test('previous step walks back one part at a time, playing on works, and cards stay', () => {
  const back = t => T.previousStep(t), at = start => T.createTraining({start, game: {us: 14, them: 7}, cards: {rb: {earned: true, gold: false, best: 11}}});
  assert.deepEqual(['l3_soon', 'l3_qb', 'l3_rb', 'l3_tv'].map(s => back(at(s)).start), ['l3_qb', 'l3_rb', 'l3_tv', 'l2_locker']);
  assert.deepEqual(back(at('l3_tv')).game, {us: 14, them: 7}, 'the score of the team game is still on that locker');
  for (const start of ['l3_tv', 'l3_rb', 'l3_qb', 'l3_soon']) {
    const t = T.createTraining({...back(at(start)), jerseyConfirmed: true, level: 2, cards: {rb: {earned: true, gold: false, best: 30}}});
    const r = playTraining({training: t, seconds: 240, run: 'straight', exit: 'l3', until: t => t.beat === 'l3_soon' && !!t.buttons.length});
    assert.equal(r.t.beat, 'l3_soon', 'from before ' + start); assert.equal(r.t.cards.rb.best, 30, 'a smaller run never replaces the record');
  }
});

test('dialogue goes back one line without changing the play', () => {
  const t = playTraining({start: 'l3_rb', seconds: 30, until: t => t.line?.key === 'l3_rb_2'}).t;
  assert.ok(T.trainingView(t).canBack); T.reviewTraining(t, -1); assert.equal(T.trainingView(t).line.key, 'l3_rb_1');
});

// ---------- The two drills ----------
test('the handoff: open for the whole window at both ends, only toward Bori, and a miss after it', () => {
  const {at, window} = E.GIVE, end = at + window, side = E.GIVE_SIDE;
  assert.equal(window, 1.5);
  for (const [time, dir, want] of [[at - .01, side, null], [at, side, 'ok'], [end, side, 'ok'], [end + .01, side, 'miss'], [end + .01, 0, 'miss'], [at + .5, -side, null], [at + .5, 0, null]]) assert.equal(E.judgeGive(time, dir), want, `${time} ${dir}`);
});

test('the throw: early, open, covered and sacked, at the exact moments', () => {
  const {openAt, pocket} = E.THROW; assert.deepEqual([openAt, pocket], [1.2, 3]);
  for (const side of [1, -1]) for (const [time, dir, want] of [[openAt - .01, side, 'early'], [openAt, side, 'ok'], [pocket - .01, side, 'ok'], [pocket - .01, -side, 'covered'], [pocket, side, 'sack'], [pocket, 0, 'sack'], [openAt + 1, 0, null]]) assert.equal(E.judgeThrow(time, dir, side), want, `${time} ${dir} ${side}`);
  assert.deepEqual([0, 1, 2, 3].map(E.openSide), [1, -1, 1, -1], 'right first, then left, never by chance');
  assert.ok(!/Math\.random/.test(readFileSync(new URL('../dist/rookie-eleven.mjs', import.meta.url), 'utf8')));
  const run = () => JSON.stringify(play({start: 'l3_qb', pass: 'covered', drill: 'skip'}).t.actors); assert.equal(run(), run(), 'the same presses give the same play');
});

test('a direction held since an earlier screen does not hand off or throw', () => {
  for (const kind of ['l3_give', 'l3_throw']) {
    const t = atDrill(kind); t.live.needsRelease = true;
    hold(t, {x: 1, z: 0}, t => !!t.live.outcome);
    assert.equal(t.live.outcome, kind === 'l3_give' ? 'miss' : 'sack', kind);
  }
  // Pressed too soon and kept down: it says "not yet", and only a new press throws.
  const t = atDrill('l3_throw'); hold(t, still, t => t.live.started && t.live.time > .6);
  hold(t, {x: 1, z: 0}, t => t.live.time > .7); assert.equal(t.status, 'l3_early'); assert.equal(t.live.result ?? null, null);
  hold(t, {x: 1, z: 0}, t => t.live.time > E.THROW.openAt + .3); assert.equal(t.live.result ?? null, null);
  hold(t, still, t => t.live.time > E.THROW.openAt + .4); hold(t, {x: 1, z: 0}, t => !!t.live.outcome); assert.equal(t.live.outcome, 'ok');
});

test('judging from the sideline shows the same plays and finishes by itself', () => {
  const r = play({judge: true}); assert.equal(r.t.exit, 'home'); assert.ok(r.t.cards.rb.best >= 4, 'the run on show goes through the open lane'); assert.ok(r.t.cards.rb.earned && r.t.cards.qb.earned);
});

// ---------- Twenty-two players ----------
test('the formation is a real one: eleven a side, seven of ours on the line, five linemen in the middle', () => {
  const ours = E.seats('run'), line = ours.filter(s => s.z <= E.SLOTS.find(s => s.slot === 'c').z + .11);
  assert.equal(ours.length, 11); assert.equal(E.DEFENSE.length, 11); assert.equal(new Set([...E.US, ...E.DEFENSE.map(d => d.id)]).size, 22);
  assert.equal(line.length, 7); assert.equal(ours.filter(s => s.group === 'ol').length, 5);
  for (const kind of ['run', 'qb']) { const all = Object.values(E.lineup11(kind)); assert.equal(all.length, 22); for (const [i, a] of all.entries()) for (const b of all.slice(i + 1)) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) >= T.BODY - 1e-6, kind); }
});

test('all 22 keep a body apart on every frame, and nobody jumps', () => {
  for (const fps of [60, 20]) for (const o of [{}, {give: 'miss', pass: 'covered', drill: 'skip'}, {run: 'straight', pass: 'sack', drill: 'skip'}, {run: 'back', give: 'wrong', drill: 'skip'}, {judge: true}]) {
    let last = null, cuts = -1, frames = 0;
    playTraining({start: 'l3_tv', seconds: 200, run: 'lane', fps, ...o, until: t => {
      if (t.scene !== 'field' || t.cuts !== cuts) { last = null; cuts = t.cuts; if (t.scene !== 'field') return false; }
      const ids = T.ACTORS.filter(id => !t.actors[id].hidden); assert.equal(ids.length, 22); frames++;
      for (let i = 0; i < 22; i++) for (let j = i + 1; j < 22; j++) {
        const a = t.actors[ids[i]], b = t.actors[ids[j]], gap = Math.hypot(a.x - b.x, a.z - b.z);
        assert.ok(gap >= T.BODY - .05, `${ids[i]} and ${ids[j]} ${gap.toFixed(2)} at ${t.beat} ${t.live?.kind} ${t.live?.time?.toFixed(2)} (${JSON.stringify(o)}, ${fps} fps)`);
      }
      if (last) for (const id of ids) assert.ok(Math.hypot(t.actors[id].x - last[id].x, t.actors[id].z - last[id].z) * fps < 20, `${id} jumps at ${t.beat}`);
      last = Object.fromEntries(ids.map(id => [id, {x: t.actors[id].x, z: t.actors[id].z}])); return false;
    }});
    assert.ok(frames > 100);
  }
});

test('the team diagram is the formation on the field, before both plays', () => {
  for (const [start, kind, live] of [['l3_rb', 'run', 'l2_run'], ['l3_qb', 'qb', 'l3_give']]) {
    const t = playTraining({start, seconds: 60, until: t => t.live?.kind === live && !!t.step?.live}).t, v = T.trainingView(t);
    assert.equal(v.team.lineup, kind); const seats = E.diagram(kind), c = seats.find(s => s.slot === 'c'), a = t.actors, scale = {x: null, z: null};
    for (const s of seats) {
      const dx = a[s.id].x - a[c.id].x, dz = a[s.id].z - a[c.id].z;
      if (Math.abs(dx) > .5) { scale.x ??= (s.left - c.left) / dx; assert.ok(Math.abs((s.left - c.left) / dx - scale.x) < .4, `${kind} ${s.slot} x`); }
      if (Math.abs(dz) > .5) { scale.z ??= (s.top - c.top) / dz; assert.ok(Math.abs((s.top - c.top) / dz - scale.z) < 1.5, `${kind} ${s.slot} z`); }
      assert.ok(s.left > 2 && s.left < 98 && s.top > 2 && s.top < 98, 'every seat is inside the box');
    }
    assert.equal(seats.find(s => s.id === 'hodu').group, kind === 'run' ? 'rb' : 'qb');
  }
});

test('the diagram is large only while talking, small before the snap and gone during play', () => {
  playTraining({start: 'l3_rb', seconds: 120, run: 'lane', until: t => {
    const v = T.trainingView(t); if (t.step?.live && t.live.started && !t.live.outcome) assert.equal(v.team, null, 'nothing covers the players');
    if (v.card) assert.ok(!t.step?.live); if (v.team?.mode === 'big') assert.ok(!t.step?.live); return t.beat === 'l3_soon';
  }});
});

// ---------- Cards and saves ----------
test('a card keeps what was earned: gold stays and only a better record replaces the old one', () => {
  assert.deepEqual(E.mergeCard('rb', {earned: true, gold: false, best: 11}, {earned: true, best: 4}), {earned: true, gold: false, best: 11});
  assert.deepEqual(E.mergeCard('qb', {earned: true, gold: true, best: 1.4}, {earned: true}), {earned: true, gold: true, best: 1.4});
  assert.equal(E.mergeCard('qb', {earned: true, gold: true, best: 1.8}, {earned: true, gold: true, best: 1.32}).best, 1.3);
  assert.deepEqual(E.readCards({rb: {earned: 'yes'}, qb: {earned: true, gold: 1, best: 'x'}, k: {earned: true}}), {qb: {earned: true, gold: false, best: null}});
  // A card can be turned over and back before going on.
  const r = play({flip: true}); assert.equal(r.track('card_flip').length, 2);
});

const memory = raw => { const m = new Map(raw ? [[PROGRESS_KEY, raw]] : []); return {getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: k => m.delete(k)}; };
test('a Level 2 save goes on into Level 3, and Level 3 saves come back where they began', () => {
  const old = JSON.stringify({schemaVersion: 1, handoff: null, training: {checkpoint: 'L2-E', level: 2, jersey: '28', jerseyConfirmed: true, paths: {}, fourth: true, game: {us: 14, them: 7}}, milestones: {}, updatedAt: 1});
  const store = memory(old), P = createProgress(store, () => 5), first = P.load();
  assert.equal(first.training.checkpoint, 'L2-E'); assert.deepEqual(first.cards, {}, 'an older save has no cards yet');
  assert.equal(T.startBeatFor('L2-E', {jerseyConfirmed: true, fourth: true}), 'l2_locker');
  const locker = T.createTraining({start: 'l2_locker', jerseyConfirmed: true, jersey: '28', level: 2, game: first.training.game});
  playTraining({training: locker, exit: 'l3', seconds: 30, until: t => t.beat === 'l3_tv'}); assert.equal(locker.beat, 'l3_tv');
  for (const [point, beat] of [['L3-T', 'l3_tv'], ['L3-1', 'l3_rb'], ['L3-2', 'l3_qb'], ['L3-3', 'l3_soon']]) {
    assert.ok(P.saveTraining({...first.training, checkpoint: point}).ok); const saved = P.load();
    assert.equal(saved.training.checkpoint, point); assert.deepEqual([saved.training.game.us, saved.training.game.them], [14, 7]); assert.equal(saved.training.jersey, '28');
    assert.equal(T.startBeatFor(point, {jerseyConfirmed: true, fourth: true}), beat); assert.ok(resumeTarget(saved).label.startsWith('열한 명'));
  }
  P.saveCard('rb', {best: 11}); P.saveCard('rb', {best: 3}); P.saveCard('qb', {gold: true, best: 1.4}); P.saveCard('nobody', {});
  assert.deepEqual(P.load().cards, {rb: {earned: true, gold: false, best: 11}, qb: {earned: true, gold: true, best: 1.4}});
  P.saveTraining({...first.training, checkpoint: 'L2-E'}); assert.equal(P.load().training.checkpoint, 'L3-3', 'a save never moves backwards');
  assert.deepEqual(readProgress(store.getItem(PROGRESS_KEY)).cards.rb.best, 11);
});

// ---------- Words ----------
test('every Korean line has English, and the Korean screen has no English title', () => {
  const keys = Object.keys(COPY).filter(k => /^(l3_|chip_|team_|card_|resume_l3|back_l3|goal_l3|label_l3|btn_(l3|card|tv)|chapter_7)/.test(k)); assert.ok(keys.length > 60);
  for (const key of keys) {
    const [e, k] = COPY[key]; assert.ok(e && k, key); assert.equal(ko(key), k);
    assert.ok(!/[가-힣]/.test(e), `${key}: ${e}`); assert.ok(!/[A-Za-z]{2,}/.test(k.replace(/\{\w+\}|TV/g, '')), `${key}: ${k}`);
    assert.deepEqual([...e.matchAll(/\{\w+\}/g)].map(String).sort(), [...k.matchAll(/\{\w+\}/g)].map(String).sort(), key);
  }
  // Their places are not named in this level, and neither are the words that come later.
  for (const key of keys) assert.ok(!/라인배커|코너백|세이프티|펌블|벌칙|linebacker|cornerback|fumble|penalty/i.test(COPY[key].join()), key);
});

test('the touch pad shows whenever a direction can be pressed in training', () => {
  const game = readFileSync(new URL('../dist/game.js', import.meta.url), 'utf8');
  assert.match(game, /show\('#controls',v\.controllable&&!v\.kick&&!training\.settings\.judge\)/);
});
