// Chapter-level progress that survives a reload or a later visit. It stores
// only the whitelisted story handoff plus milestone times, in this browser.
import {readHandoff} from './story-flow.mjs';

export const PROGRESS_KEY = 'hodu-progress';
export const PROGRESS_SCHEMA = 1;
export const MILESTONES = ['first_touchdown', 'opening_done', 'evasion_done', 'growth_choice', 'first_catch', 'day_recap'];

export function readProgress(raw) {
  try {
    const data = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (!data || data.schemaVersion !== PROGRESS_SCHEMA) return null;
    const milestones = {};
    for (const k of MILESTONES) if (Number.isFinite(data.milestones?.[k])) milestones[k] = data.milestones[k];
    return {schemaVersion: PROGRESS_SCHEMA, handoff: readHandoff(data.handoff), milestones, updatedAt: Number.isFinite(data.updatedAt) ? data.updatedAt : 0};
  } catch { return null; }
}

const empty = () => ({schemaVersion: PROGRESS_SCHEMA, handoff: null, milestones: {}, updatedAt: 0});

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
  const h = progress?.handoff;
  return h ? {stage: h.stage, label: h.stage === 'team' ? '팀 연습부터' : '피하기 연습부터'} : null;
}
