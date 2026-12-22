// Per-page wiring for Phase 0: funnel tracking, saved progress and the
// optional facilitator panel. Game rules do not depend on this module.
import {lang} from './i18n.mjs';
import {BUILD} from './build-info.mjs';
import {createTracker, eventsPanel} from './analytics.mjs';
import {createProgress, resumeTarget} from './progress.mjs';
import {handoffURL} from './story-flow.mjs';

export function startFoundation(page) {
  const progress = createProgress();
  const saved = progress.load();
  const tracker = createTracker({page, lang, build: BUILD.commit?.slice(0, 7) || 'local'});
  tracker.track('page_open', {returning: !!saved.updatedAt, savedStage: saved.handoff?.stage ?? null, device: matchMedia('(pointer: coarse)').matches ? 'touch' : 'pointer'});
  addEventListener('pagehide', () => tracker.exit());
  addEventListener('pageshow', e => { if (e.persisted) { tracker.resume(); tracker.track('page_open', {restored: true}); } });
  // ?events=1 turns the facilitator panel on for this tab (all chapters); ?events=0 turns it off.
  const asked = new URLSearchParams(location.search).get('events');
  try { if (asked === '1') sessionStorage.setItem('hodu-events-panel', '1'); if (asked === '0') sessionStorage.removeItem('hodu-events-panel'); } catch {}
  let panelOn = asked === '1'; try { panelOn ||= sessionStorage.getItem('hodu-events-panel') === '1'; } catch {}
  if (panelOn) document.body.appendChild(eventsPanel());
  const milestone = (name, props) => { progress.mark(name); tracker.milestone(name, props); };
  return {tracker, progress, milestone};
}

// Opening page only: offer to continue from the furthest saved chapter.
export function resumeButton(foundation, doc = document, {onTraining} = {}) {
  const target = resumeTarget(foundation.progress.load());
  if (!target) return null;
  const button = doc.createElement('button');
  button.id = 'resume-story'; button.type = 'button'; button.className = 'resume-story';
  button.textContent = `${target.label} 이어하기 →`;
  button.onclick = () => {
    foundation.tracker.track('resume', {stage: target.stage});
    if (target.stage === 'training') { onTraining?.(target); button.hidden = true; return; }
    location.assign(handoffURL({...foundation.progress.load().handoff, stage: 'team'}, location.search));
  };
  doc.querySelector('#app')?.appendChild(button) ?? doc.body.appendChild(button);
  return button;
}
