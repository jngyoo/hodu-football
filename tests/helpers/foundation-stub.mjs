// Page-script sandboxes strip imports; this stands in for dist/foundation.mjs
// and records what the page reports, so tests can assert funnel wiring.
export function foundationStub(log = []) {
  const tracker = {last: null, phase(p) { if (p === this.last) return null; this.last = p; return log.push({name: 'phase', phase: p}); },
    track(name, props) { log.push({name, ...props}); }, milestone(name, props) { log.push({name: 'milestone', milestone: name, ...props}); }, exit() {}, resume() {}};
  const progress = {saved: [], training: [], saveChapter(h) { this.saved.push(h); }, saveTraining(t) { this.training.push(t); return {ok: true}; }, mark() {}, load: () => ({handoff: null, training: null, milestones: {}, updatedAt: 0}), clear() {}};
  const foundation = {tracker, progress, milestone: (name, props) => tracker.milestone(name, props)};
  return {foundationLog: log, startFoundation: () => foundation, resumeButton: () => null};
}
