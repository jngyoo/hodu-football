import {createPossession, resolvePlay, resumePossession, possessionAfterTurnover, YARD} from './rules.mjs';

// Only the preceding gains and the path of the example are scripted.
const EXAMPLES = [
  {id: 'A', previousGains: [], gain: 4},
  {id: 'B', previousGains: [4, 4], gain: 3},
  {id: 'C', previousGains: [4, 3, 1], gain: 1},
];
export const SCENE_COUNT = EXAMPLES.length;
export const CHOICES = ['continue', 'first_down', 'turnover'];
export const PLAY_SECONDS = 2.2;

function situation(s) {
  return {
    team: s.team, direction: s.direction, spotZ: s.spotZ, targetZ: s.targetZ,
    down: 5 - s.chances, toGo: Math.round(Math.abs(s.targetZ - s.spotZ) / YARD),
  };
}

export function spectatorPlay(index) {
  const {id, previousGains, gain} = EXAMPLES[index];
  const series = createPossession({team: 'hodu', direction: -1, spotZ: 0, goalZ: -20, ownGoalZ: 20});
  const advance = yards => series.spotZ + series.direction * yards * YARD;
  for (const yards of previousGains) {
    resolvePlay(series, advance(yards));
    resumePossession(series);
  }
  const before = situation(series);
  const outcome = resolvePlay(series, advance(gain));
  const stoppedZ = series.spotZ;
  const next = resumePossession(series) ? series : possessionAfterTurnover(series);
  return {id, before, stoppedZ, outcome, after: situation(next)};
}

// Project the same spots used by the rules onto a fixed sideline view.
export function fieldYards(play, z) {
  return (z - play.before.spotZ) * play.before.direction / YARD;
}
export function spectatorFrame(play, elapsed) {
  const time = Math.min(1, Math.max(0, elapsed / PLAY_SECONDS));
  const stride = Math.min(1, time / .85);
  const ease = stride * stride * (3 - 2 * stride);
  const ballZ = play.before.spotZ + (play.stoppedZ - play.before.spotZ) * ease;
  const end = fieldYards(play, play.stoppedZ);
  return {
    ball: fieldYards(play, ballZ), defender: end + .65 + 3.5 * (1 - ease),
    contact: Math.min(1, Math.max(0, (time - .75) / .25)), time,
  };
}

// The host supplies only an event writer and the entry point, never game state.
export function spectatorSession(source, track) {
  const run = globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2);
  let index = 0, phase = 'setup', play = spectatorPlay(0), elapsed = 0, selection = null;
  const attempts = Array(SCENE_COUNT).fill(0);
  const log = (name, props = {}) => track('spectator_' + name, {run, source, scene: play.id, ...props});
  log('start');
  const session = {
    get index() { return index; }, get phase() { return phase; }, get play() { return play; },
    get elapsed() { return elapsed; }, get selection() { return selection; },
    start() {
      if (phase !== 'setup') return;
      phase = 'playing';
    },
    step(seconds) {
      if (phase !== 'playing') return;
      elapsed = Math.min(PLAY_SECONDS, elapsed + Math.max(0, seconds));
      if (elapsed === PLAY_SECONDS) phase = 'question';
    },
    answer(choice) {
      if (phase !== 'question' || !CHOICES.includes(choice)) return;
      selection = choice;
      phase = 'feedback';
      const attempt = ++attempts[index];
      log(attempt === 1 ? 'first_answer' : 'retry_answer', {attempt, choice, outcome: play.outcome, correct: choice === play.outcome});
    },
    replay() {
      if (phase !== 'question' && phase !== 'feedback') return;
      log('replay', {answers: attempts[index]});
      elapsed = 0; selection = null; phase = 'playing';
    },
    next() {
      if (phase !== 'feedback') return;
      const last = index + 1 === SCENE_COUNT;
      log('next', {destination: last ? 'exit' : EXAMPLES[index + 1].id});
      if (last) { session.exit('finish'); return; }
      play = spectatorPlay(++index);
      elapsed = 0; selection = null; phase = 'setup';
    },
    exit(reason = 'exit') {
      if (phase === 'closed') return;
      const answered = attempts.filter(Boolean).length;
      log('exit', {reason, phase, answered, completed: answered === SCENE_COUNT});
      phase = 'closed';
    },
  };
  return session;
}
