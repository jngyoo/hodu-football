// Plays Rookie Training (the first practice game) through the pure module with a chosen policy.
import * as T from '../../dist/rookie-training.mjs';
const toward = (a, b) => { const x = b.x - a.x, z = b.z - a.z, n = Math.hypot(x, z); return n > .1 ? {x: x / n, z: z / n} : {x: 0, z: 0}; };
// The side the linebacker left open when the play lined up.
export const openSide = L => L.frames[0].defenders.find(d => d.role === 'lb').x < 0 ? 1 : -1;
// run: 'gap' (swing around the open side) | 'straight'. tackle: 'chase' | 'late'. answers apply to the sideline-judging route.
export function playTraining({fps = 60, judge = false, start = 'offense', answers = 'right', run = 'gap', tackle = 'chase', slow = false, jersey = '23', exit = 'dodge', seconds = 600, training, until} = {}) {
  const t = training ?? T.createTraining({start, judge});
  const events = [], beats = new Set();
  for (let i = 0; i < fps * seconds && !t.exit && !until?.(t); i++) {
    const v = T.trainingView(t);
    beats.add(t.beat);
    if (v.canAdvance) { if (t.time > .5) T.advanceTraining(t); }
    else if (v.judge) { const j = t.judge; if (j.checked === true) T.judgeTraining(t, 'next'); else if (j.checked === false) T.judgeTraining(t, 'retry'); else if (!j.team) T.judgeTraining(t, 'team', answers === 'wrong' && j.tries === 0 ? (j.answerTeam === 'our' ? 'their' : 'our') : j.answerTeam); else if (!j.reason) T.judgeTraining(t, 'reason', j.answerReason); else T.judgeTraining(t, 'check'); }
    else if (v.jerseyOpen) { T.chooseJersey(t, jersey); T.turnJersey(t); T.keepJersey(t); }
    else if (v.buttons.length && !v.controllable) {
      const pref = v.buttons.includes('dodge') ? [exit] : slow ? ['watch', 'continue', 'slow', 'slower', 'retry_series', 'retry'] : ['watch', 'continue', 'retry_series', 'retry'];
      T.pressTraining(t, pref.find(b => v.buttons.includes(b)) ?? v.buttons.at(-1));
    }
    let input = {x: 0, z: 0};
    if (v.controllable) {
      const L = t.live, h = L.hero;
      if (L.needsRelease) input = {x: 0, z: 0};
      else if (L.kind === 'control') input = tackle === 'late' ? (L.started ? {x: 0, z: 0} : {x: 1, z: 0}) : toward(h, {x: L.runner.x + .3 * L.lean, z: L.runner.z + 1.2});
      else input = run === 'straight' ? {x: 0, z: -1} : Math.abs(h.x) < 4.6 && L.time < .9 ? {x: openSide(L), z: -.35} : {x: 0, z: -1};
    }
    T.stepTraining(t, input, 1 / fps);
    events.push(...T.drainTraining(t));
  }
  return {t, events, beats, result: T.trainingResult(t)};
}
