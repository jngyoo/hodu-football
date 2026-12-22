// Plays Rookie Training (the first practice game) through the pure module with a chosen policy.
import * as T from '../../dist/rookie-training.mjs';
import {autoRun} from '../../dist/rookie-team.mjs';
const toward = (a, b) => { const x = b.x - a.x, z = b.z - a.z, n = Math.hypot(x, z); return n > .1 ? {x: x / n, z: z / n} : {x: 0, z: 0}; };
// A defender who is crouching or diving right now.
const rushing = L => L.defenders.find(d => d.phase === 'windup' || d.phase === 'lunge');
// run: 'dodge' (changes direction when a defender crouches) | 'straight' (never reacts) | 'back' (loses ground every play) | 'lane' (follows the open lane).
// read(t): seconds to stay on a line or a choice before moving on, for measuring real playing time.
// picks: what to choose in each fourth-try scene ('go' or 'kick': a punt in scene 1, a field goal after). kicks: 'good' presses the kick marker in the green, 'miss' at the far edge, 'wait' never presses.
// exit: what to press in the locker after the fourth-try chapter ('home' saves and leaves, 'l2' starts Level 2). early: leave at the invitation, before the fourth-try chapter.
// Level 2: calls: what to call each play ('run' | 'pass' | 'mix'), fourth: on fourth down ('go' | 'kick').
// catching: 'route' (gets open and runs to the ring) | 'covered' (stands still, never open) | 'away' (gets open, then runs from the ring).
// Scenes 2 and 3: xpMiss: after a missed extra point ('again' | 'skip'). stand: after a lost stand ('again' | 'skip'); `tackle` says how Hodu defends.
// cover: Hodu on our kickoff ('chase' | 'idle'). receive: under their kick ('catch' | 'drop': late, then picks it up | 'never').
// failed: after a fourth-try result that did not go well, 'again' (choose again) or 'skip' (move on). standLost: 'retry' | 'skip_stand'.
// lastEnd: after a tied or lost game, 'again' plays the last drive again, 'locker' goes on.
// The coin toss: `toss` is what Hodu calls, `coin` the side that comes up ('heads' | 'tails').
// Level 3: give: 'ok' | 'miss' (never presses) | 'wrong' (presses away from Bori). pass: 'ok' | 'covered' | 'sack' (never presses). drill: after a failure, 'retry' | 'skip'.
// flip: turn each card over once. l3: at the end of what is built, 'stop' saves and leaves, 'again' starts over. From the Level 2 locker, exit 'l3' goes on to Level 3.
// tackle: 'chase' | 'late'. lost: what to press after four tries without yellow. answers apply to the sideline-judging route.
export function playTraining({fps = 60, judge = false, start = 'offense', answers = 'right', run = 'dodge', tackle = 'chase', lost = 'retry_series', jersey = '23', exit = 'home', picks = ['kick', 'kick', 'go'], kicks = 'good', early = false, failed = 'again', standLost = 'retry', calls = 'mix', fourth = 'go', catching = 'route', covered = 'retry', xpMiss = 'again', stand = 'again', cover = 'chase', receive = 'catch', toss = 'heads', coin = 'heads', lastEnd = 'locker', parts = 5, give = 'ok', pass = 'ok', drill = 'retry', flip = false, l3 = 'stop', cards = null, read = null, seconds = 600, game = null, training, until} = {}) {
  const t = training ?? T.createTraining({start, judge, game, coin, cards});
  const events = [], beats = new Set(); let held = {key: null, at: 0};
  // parts: 4 stops where part 5 (the last drive, or the end after a return for six) begins.
  const before5 = t => parts === 4 && ['l2_last', 'l2_end'].includes(t.beat);
  for (let i = 0; i < fps * seconds && !t.exit && !until?.(t) && !before5(t); i++) {
    const v = T.trainingView(t);
    beats.add(t.beat);
    if (read && (v.canAdvance || v.buttons.length && !v.controllable)) { const key = [t.line?.key, v.buttons, t.card?.flipped, t.cuts].join(); if (held.key !== key) held = {key, at: i}; if ((i - held.at) / fps < read(t, v)) { T.stepTraining(t, {x: 0, z: 0}, 1 / fps); events.push(...T.drainTraining(t)); continue; } }
    if (v.canAdvance) { if (t.time > .5) T.advanceTraining(t); }
    else if (v.judge) { const j = t.judge; if (j.checked === true) T.judgeTraining(t, 'next'); else if (j.checked === false) T.judgeTraining(t, 'retry'); else if (!j.team) T.judgeTraining(t, 'team', answers === 'wrong' && j.tries === 0 ? (j.answerTeam === 'our' ? 'their' : 'our') : j.answerTeam); else if (!j.reason) T.judgeTraining(t, 'reason', j.answerReason); else T.judgeTraining(t, 'check'); }
    else if (v.jerseyOpen) { T.chooseJersey(t, jersey); T.turnJersey(t); T.keepJersey(t); }
    else if (v.buttons.length && !v.controllable) {
      const scene = t.f?.n ?? 1, pick = picks[scene - 1] === 'go' ? 'go' : scene === 1 ? 'punt' : 'fg';
      const call = calls === 'mix' ? (t.hud?.toGo > 5 ? 'l2_pass' : 'l2_run') : `l2_${calls}`;
      const pref = v.buttons.includes('l2_start') ? [exit === 'l2' ? 'l2_start' : 'save_exit']
        : v.buttons.includes('l3_start') ? [exit === 'l3' ? 'l3_start' : 'save_exit']
        : v.buttons.includes('l3_retry') ? ['l3_' + drill]
        : v.buttons.includes('l3_again') ? [l3 === 'again' ? 'l3_again' : 'save_exit']
        : v.buttons.includes('card_flip') ? [flip && !t.card.flipped ? 'card_flip' : 'card_next']
        : v.buttons.includes('tv_skip') ? []
        : v.buttons.includes('coin_heads') ? ['coin_' + toss]
        : v.buttons.includes('l2_last_again') ? [lastEnd === 'again' ? 'l2_last_again' : 'l2_to_locker']
        : v.buttons.includes('l2_run') ? [v.buttons.length > 2 && fourth === 'kick' ? v.buttons[2] : call]
        : t.live?.outcome === 'covered' ? [covered]
        : v.buttons.includes('l2_kick_again') ? [xpMiss === 'skip' ? 'skip' : 'l2_kick_again']
        : v.buttons.includes('l2_stop_again') ? [stand === 'skip' ? 'skip' : 'l2_stop_again']
        : v.buttons.includes('fourth') ? [early ? 'save_exit' : 'fourth']
        : v.buttons.includes('go') ? [pick]
        : v.buttons.includes('again') ? [failed]
        : v.buttons.includes('skip_stand') ? [standLost]
        : ['watch', 'continue', lost, 'retry'];
      if (pref.length) T.pressTraining(t, pref.find(b => v.buttons.includes(b)) ?? v.buttons.at(-1));
    }
    let input = {x: 0, z: 0};
    if (v.controllable) {
      const L = t.live, h = L?.hero;
      if (v.kick) { const K = t.kick; input = kicks !== 'wait' && !K.needsRelease && (kicks === 'miss' ? K.pos < .04 + .001 && K.time > .05 : Math.abs(K.pos - .5) < K.zone * .6) ? {x: 1, z: 0} : {x: 0, z: 0}; }
      else if (L.needsRelease) input = {x: 0, z: 0};
      else if (L.kind === 'l3_give') input = {x: !v.cues?.now ? 0 : give === 'ok' ? L.side : give === 'wrong' ? -L.side : 0, z: 0};
      else if (L.kind === 'l3_throw') input = {x: !v.cues?.open || pass === 'sack' ? 0 : pass === 'ok' ? L.side : -L.side, z: 0};
      else if (L.kind === 'l2_cover') input = !L.started ? {x: 0, z: -1} : cover === 'idle' ? {x: 0, z: 0} : autoRun(L);
      else if (L.kick && L.kick.stage !== 'run') input = !L.started ? {x: 0, z: -1} : receive === 'catch' || receive === 'drop' && L.kick.stage === 'loose' ? autoRun(L) : {x: 0, z: 0};
      else if (L.kind === 'control') input = tackle === 'late' ? (L.started ? {x: 0, z: 0} : {x: 1, z: 0}) : toward(h, {x: L.runner.x + .3 * L.lean, z: L.runner.z + 1.2});
      else if (L.pass && L.pass.stage !== 'caught') input = !L.started ? {x: 0, z: -1} : catching === 'covered' ? {x: 0, z: 1} : catching === 'away' && L.pass.stage === 'flight' ? {x: h.x > 0 ? -1 : 1, z: .6} : autoRun(L);
      else if (run === 'back') input = {x: 0, z: 1};
      else if (run === 'lane') input = !L.started ? {x: 0, z: -1} : autoRun(L);
      else if (run === 'straight') input = {x: 0, z: -1};
      else {
        // Like a person: a quarter second after a crouch starts, step sideways for half a second, then run on.
        const d = rushing(L), cuts = L.cuts ??= {};
        if (d && !cuts[d.id]) cuts[d.id] = {at: L.time + .25, side: Math.abs(h.x) > 3 ? -Math.sign(h.x) : d.aimX > 0 ? -1 : 1};
        const cut = Object.values(cuts).find(c => L.time >= c.at && L.time < c.at + .5);
        input = cut ? {x: cut.side, z: -.25} : {x: 0, z: -1};
      }
    }
    T.stepTraining(t, input, 1 / fps);
    events.push(...T.drainTraining(t));
  }
  return {t, events, beats, result: T.trainingResult(t)};
}
