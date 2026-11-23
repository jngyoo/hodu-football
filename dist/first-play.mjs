// The first coached play uses the real ball, actors and collision system.
// Only explicit reading stops freeze time. The lane exercise holds other
// defenders in place, announced in the UI, until the player resumes the match.
export const FIRST_PLAY_STEPS = {
 snap_ready: {step:1, title:'72번 → 7번, 공부터 보내볼까?', copy:'센터가 뒤로 공을 보내는 동작이 스냅이야. 이 순간부터 한 번의 플레이가 시작돼.', button:'시작해 보기 →'},
 handoff_ready: {step:2, title:'7번이 받았어. 다음은 호두야.', copy:'이번 작전은 달리기야. 쿼터백이 호두에게 공을 직접 건네는 동작을 핸드오프라고 해.', button:'공 받기 →'},
 run_ready: {step:3, title:'공은 호두에게. 이제 네 차례!', copy:'72번이 수비를 막는 동안, 그 옆의 초록 길로 달려봐. 7번은 공을 건넨 뒤 길을 비켜줄 거야.', button:'직접 달려 보기 →'},
 success: {step:3, title:'동료가 만든 길을 지나왔어!', copy:'72번이 수비를 막아줘서 이쪽으로 지나올 수 있었어. 이게 블로킹의 도움이야. 이제 다른 수비도 움직여!', button:'계속 경기하기 →'}
};
export const firstPlayPaused = m => !!FIRST_PLAY_STEPS[m.firstPlay?.stage];
export function startFirstPlay(m) {
 if (m.trial || m.rules.direction > 0 || m.learning.seen.first_team_play) return false;
 const edge = m.actors.find(a => a.id === 'edge');
 m.firstPlay = {stage:'snap_ready', lane:{x:edge.x+1.7, z:edge.z-.6}, startZ:m.actors.find(a=>a.id==='hodu').z};
 return true;
}
export function advanceFirstPlay(m) {
 const guide = m.firstPlay;
 if (!firstPlayPaused(m)) return false;
 const next = {snap_ready:'snap', handoff_ready:'handoff', run_ready:'run'}[guide.stage];
 m.needsRelease = true;
 if (next) {
  guide.stage = next;
  if (next !== 'run') m.clock = 0;
 } else {
  m.learning.seen.first_team_play = true;
  m.firstPlay = null;
 }
 return true;
}
export function skipFirstPlay(m) {
 if (!m.firstPlay) return false;
 m.learning.seen.first_team_play = true;
 m.firstPlay = null;
 m.needsRelease = true;
 return true;
}
export function checkFirstPlayLane(m, previousRunner) {
 const guide = m.firstPlay;
 if (guide?.stage !== 'run' || m.phase !== 'live' || !m.blockEngaged) return false;
 const h = m.actors.find(a => a.id === 'hodu'), lane = guide.lane;
 // Cross the far edge of the protected lane from behind, rather than merely
 // approaching a marker or receiving credit for an unrelated route.
 if (previousRunner.z > lane.z && h.z <= lane.z) {
  const t = (previousRunner.z-lane.z)/(previousRunner.z-h.z);
  const x = previousRunner.x+(h.x-previousRunner.x)*t;
  if (Math.abs(x-lane.x) <= .8 && guide.startZ > lane.z) {
   guide.stage = 'success';
   m.learning.seen.blocking_lane = true;
   m.needsRelease = true;
   for (const actor of m.actors) actor.vx = actor.vz = 0;
   return true;
  }
 }
 return false;
}
