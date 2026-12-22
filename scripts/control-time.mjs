// How much of a level is spent playing, measured the same way for every level:
//   node scripts/control-time.mjs
// Lines stay up as long as they take to read (`lineHold`, the pace the game itself uses) and a choice takes two seconds.
// Control time is time in which a direction or a kick can change what happens, from the snap to the end of the play.
import * as T from '../dist/rookie-training.mjs';
import {ko} from '../dist/rookie-copy.mjs';
import {playTraining} from '../tests/helpers/training-driver.mjs';

const read = (t, v) => v.canAdvance && t.line ? T.lineHold(ko(t.line.key).length) : 2;
const ROUTES = {
  'Level 2, plays well': {start: 'l2_toss', run: 'dodge'},
  'Level 3, plays well': {start: 'l3_tv', run: 'lane', flip: true},
  'Level 3, fails once each, then succeeds': {start: 'l3_tv', run: 'back', once: true},
  'Level 3, fails and moves on every time': {start: 'l3_tv', run: 'back', give: 'miss', pass: 'sack', drill: 'skip'},
};
for (const [name, {once, ...opts}] of Object.entries(ROUTES)) {
  const parts = {}, fps = 60, o = {seconds: 1200, fps, read, ...opts}; let control = 0, total = 0;
  const count = t => {
    const v = T.trainingView(t), L = t.live, on = !!v.controllable && (!!v.kick || !!L?.started && !L.outcome); total += 1 / fps; if (on) control += 1 / fps;
    const p = parts[t.beat] ??= [0, 0]; p[0] += 1 / fps; if (on) p[1] += 1 / fps; return false;
  };
  let t = T.createTraining({start: o.start, coin: 'heads'});
  if (once) for (const [drill, bad] of [['give', {give: 'miss'}], ['throw', {pass: 'sack'}]]) playTraining({...o, ...bad, training: t, until: t => (count(t), t.e?.fails[drill] === 1 && t.buttons.includes('l3_retry') && T.pressTraining(t, 'l3_retry'))});
  t = playTraining({...o, training: t, until: count}).t;
  console.log(`${name}: ${total.toFixed(0)} s, control ${control.toFixed(0)} s (${(control / total * 100).toFixed(0)}%)${t.exit ? '' : ' · DID NOT FINISH'}`);
  if (o.start === 'l3_tv') console.log('  ' + Object.entries(parts).map(([b, [a, c]]) => `${b} ${a.toFixed(0)}/${c.toFixed(1)}`).join(' · '));
}
