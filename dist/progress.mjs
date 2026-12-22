// Chapter-level progress that survives a reload or a later visit. It stores
// only the whitelisted story handoff plus milestone times, in this browser.
import {readHandoff} from './story-flow.mjs';
import {CARD_IDS, readCards, mergeCard} from './rookie-eleven.mjs';

export const PROGRESS_KEY = 'hodu-progress';
export const PROGRESS_SCHEMA = 1;
export const MILESTONES = ['first_touchdown', 'level_earned', 'jersey_confirmed', 'opening_done', 'evasion_done', 'growth_choice', 'first_catch', 'day_recap'];
// MI01 Rookie Training and Level 2 (L2-T coin toss, L2-2 the run, L2-P the pass, L2-K our kickoff, L2-3 defense, L2-L the last drive, L2-E the locker after it; level 2 once the game is finished) and Level 3 (L3-T the TV, L3-1 to L3-3 the places on the team, L3-D the drive, L3-E its locker): furthest stable checkpoint, Level 1 and the confirmed jersey.
export const TRAINING_CHECKPOINTS = ['L1-2', 'L1-3', 'L1-4', 'jersey', 'L2-1', 'L2-T', 'L2-2', 'L2-P', 'L2-K', 'L2-3', 'L2-L', 'L2-E', 'L3-T', 'L3-1', 'L3-2', 'L3-3', 'L3-D', 'L3-E'];
// Level 3 keeps the score of the first team game: "previous step" goes back to that locker.
const WITH_GAME = ['L2-P', 'L2-K', 'L2-3', 'L2-L', 'L2-E', 'L3-T', 'L3-1', 'L3-2', 'L3-3', 'L3-D', 'L3-E'];
const PATHS = ['play', 'assisted', 'judge'];
// The team game: the score; at L2-3 the real yard line their drive began on (null when we never kicked off);
// at L2-P where our drive stands (real yard, down, yards to go: 0 means goal to go).
function readGame(raw) {
  const points = n => Number.isInteger(n) && n >= 0 && n <= 99, yard = n => Number.isInteger(n) && n > 60 && n < 100;
  if (!raw || !points(raw.us) || !points(raw.them)) return null;
  const drive = Number.isInteger(raw.at) && raw.at >= 48 && raw.at < 100 && [1, 2, 3, 4].includes(raw.down) && Number.isInteger(raw.toGo) && raw.toGo >= 0 && raw.toGo < 100;
  return {us: raw.us, them: raw.them, from: yard(raw.from) ? raw.from : null, ...(drive && {at: raw.at, down: raw.down, toGo: raw.toGo})};
}
export function readTraining(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const checkpoint = TRAINING_CHECKPOINTS.includes(raw.checkpoint) ? raw.checkpoint : null;
  const level = raw.level === 2 ? 2 : raw.level === 1 ? 1 : 0;
  const jerseyConfirmed = level >= 1 && raw.jerseyConfirmed === true && ['13', '23', '28'].includes(raw.jersey);
  if (!checkpoint && !level) return null;
  const paths = Object.fromEntries(['m1', 'm2'].filter(k => PATHS.includes(raw.paths?.[k])).map(k => [k, raw.paths[k]]));
  return {checkpoint: level && !checkpoint ? 'jersey' : checkpoint, level, jersey: jerseyConfirmed ? raw.jersey : '13', jerseyConfirmed, paths, fourth: raw.fourth === true, ...(WITH_GAME.includes(checkpoint) && readGame(raw.game) && {game: readGame(raw.game)})};
}

export function readProgress(raw) {
  try {
    const data = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (!data || data.schemaVersion !== PROGRESS_SCHEMA) return null;
    const milestones = {};
    for (const k of MILESTONES) if (Number.isFinite(data.milestones?.[k])) milestones[k] = data.milestones[k];
    return {schemaVersion: PROGRESS_SCHEMA, handoff: readHandoff(data.handoff), training: readTraining(data.training), milestones, cards: readCards(data.cards), updatedAt: Number.isFinite(data.updatedAt) ? data.updatedAt : 0};
  } catch { return null; }
}

const empty = () => ({schemaVersion: PROGRESS_SCHEMA, handoff: null, training: null, milestones: {}, cards: {}, updatedAt: 0});

export function createProgress(storage = globalThis.localStorage, now = () => Date.now()) {
  const load = () => { try { return readProgress(storage?.getItem(PROGRESS_KEY)) ?? empty(); } catch { return empty(); } };
  const save = data => { data.updatedAt = now(); try { storage?.setItem(PROGRESS_KEY, JSON.stringify(data)); } catch {} return data; };
  return {
    load,
    // Remember the furthest chapter reached; an earlier chapter never overwrites a later one.
    saveChapter(handoff) {
      const clean = readHandoff(handoff); if (!clean) return load();
      const data = load(), rank = {juke: 1, team: 2};
      if (!data.handoff || rank[clean.stage] >= rank[data.handoff.stage]) data.handoff = clean;
      return save(data);
    },
    // Merge training progress; never move back a checkpoint, level or confirmed jersey.
    // Returns whether the browser actually stored it, so the game never claims a save it lost.
    saveTraining(update) {
      const data = load(), prev = data.training ?? {checkpoint: null, level: 0, jersey: '13', jerseyConfirmed: false, paths: {}, fourth: false};
      const rank = id => TRAINING_CHECKPOINTS.indexOf(id);
      const next = readTraining({
        checkpoint: rank(update.checkpoint) > rank(prev.checkpoint) ? update.checkpoint : prev.checkpoint,
        level: Math.max(prev.level, [1, 2].includes(update.level) ? update.level : 0),
        jerseyConfirmed: prev.jerseyConfirmed || update.jerseyConfirmed === true,
        jersey: prev.jerseyConfirmed ? prev.jersey : update.jersey ?? prev.jersey,
        paths: {...prev.paths, ...update.paths},
        fourth: prev.fourth || update.fourth === true,
        game: update.game ?? prev.game,
      });
      if (!next) return {ok: false, data};
      data.training = next; data.updatedAt = now();
      try { storage.setItem(PROGRESS_KEY, JSON.stringify(data)); return {ok: true, data}; } catch { return {ok: false, data}; }
    },
    // Position cards of Level 3. An earned card, a gold stamp and the better record are never lost.
    saveCard(id, card) {
      const data = load(); if (!CARD_IDS.includes(id)) return {ok: false, data};
      data.cards[id] = mergeCard(id, data.cards[id], {...card, earned: true}); data.updatedAt = now();
      try { storage.setItem(PROGRESS_KEY, JSON.stringify(data)); return {ok: true, data}; } catch { return {ok: false, data}; }
    },
    mark(name) {
      if (!MILESTONES.includes(name)) return load();
      const data = load(); if (!data.milestones[name]) data.milestones[name] = now();
      return save(data);
    },
    clear() { try { storage?.removeItem(PROGRESS_KEY); } catch {} },
  };
}

// The resume target for the opening page, or null for a first visit.
export function resumeTarget(progress) {
  const t = progress?.training;
  // The dodging and team pages left the story. A save that only knows those pages starts Rookie Training.
  if (!t) return progress?.handoff ? {stage: 'training', checkpoint: 'L1-2', label: '루키 훈련부터'} : null;
  const three = {'L3-T': '열한 명부터', 'L3-1': '열한 명 · 내 자리부터', 'L3-2': '열한 명 · 보리 자리부터', 'L3-3': '열한 명 라커룸부터', 'L3-D': '열한 명 라커룸부터', 'L3-E': '열한 명 라커룸부터'}[t.checkpoint];
  if (three) return {stage: 'training', checkpoint: t.checkpoint, label: three};
  if (t.checkpoint === 'L2-E') return {stage: 'training', checkpoint: 'L2-E', label: '첫 팀 경기 라커룸부터'};
  if (t.checkpoint === 'L2-L') return {stage: 'training', checkpoint: 'L2-L', label: '첫 팀 경기 마지막 공격부터'};
  if (t.checkpoint === 'L2-3') return {stage: 'training', checkpoint: 'L2-3', label: '첫 팀 경기 수비부터'};
  // Level 2 resumes at its first scene; a finished fourth-try chapter resumes in the locker, one button before it.
  if (t.checkpoint === 'L2-K') return {stage: 'training', checkpoint: 'L2-K', label: '첫 팀 경기 킥오프부터'};
  if (t.checkpoint === 'L2-P') return {stage: 'training', checkpoint: 'L2-P', label: '첫 팀 경기 패스 공격부터'};
  if (t.checkpoint === 'L2-2') return {stage: 'training', checkpoint: 'L2-2', label: '첫 팀 경기 달리기 공격부터'};
  if (t.checkpoint === 'L2-T') return {stage: 'training', checkpoint: 'L2-T', label: '첫 팀 경기부터'};
  if (t.fourth) return {stage: 'training', checkpoint: 'L2-1', label: '첫 팀 경기부터'};
  // MI01: resume Rookie Training at an unclaimed jersey or the next unfinished practice.
  const jersey = t.checkpoint === 'jersey' && !t.jerseyConfirmed;
  return {stage: 'training', checkpoint: t.checkpoint === 'L2-1' ? 'L2-1' : t.jerseyConfirmed ? 'jersey' : t.checkpoint, label: jersey ? '등번호 고르기부터' : '루키 훈련부터'};
}
