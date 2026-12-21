import { YARD } from './rules.mjs';
// Learning history belongs to the session, not to a scene or possession.
export function createLearning() { return {seen:{}}; }
export function lessonForPhase(phase) {
  return ({drive_caught:'stopped_play',defense_caught:'stopped_play',
    earned:'first_down',defense_earned:'first_down',
    exhausted:'turnover_on_downs',defense_exhausted:'turnover_on_downs'})[phase] ?? null;
}
export function resultFeedback(o) {
  const lessonId=lessonForPhase(o.phase);
  if(!lessonId)return null;
  const first=!o.learning.seen[lessonId],defense=o.defenseLesson;
  const owner=defense?'상대':'우리',nextOwner=defense?'우리':'상대';
  const format=n=>Number(n.toFixed(1));
  const gain=format(o.gain),remaining=Math.max(0,(o.targetZ-o.spotZ)*o.rules.direction/YARD);
  const distance=remaining>0?Math.max(.1,format(remaining)):0;
  const progress=gain===0?'전진 없음':`${Math.abs(gain)}야드 ${gain<0?'후퇴':'전진'}`;
  let status,detail;
  if(lessonId==='stopped_play') {
    status=first?(defense?'이번 플레이를 막았어! 상대 공격 계속 · 공은 상대에게 있어.':"공 든 선수를 붙잡아 멈추거나 넘어뜨리는 게 '태클'이야. 이번 기회는 끝나도 우리 공격은 계속돼."):defense?`${owner} 공격 계속 · 남은 기회 ${o.chances}번`:`${5-(o.rules.history?.at(-1)?.chances??o.chances+1)}번째 기회 끝 · 남은 기회 ${o.chances}번`; // [B4,B5,L2] Describe a tackle, not mere contact.
    detail=`${defense?'상대 ':''}${progress} · ${distance}야드 남음`;
  } else if(lessonId==='first_down') {
    status=first?`목표 달성! 기회 다시 4번. 여기서 ${owner} 공격을 계속해.`:`${owner} 공격 계속 · 새로운 기회 4번`;
    detail=`${defense?'상대 ':''}${progress} · 목표 달성`;
  } else {
    status=first?`4번 안에 목표에 닿지 못했어. 이 자리에서 ${nextOwner} 공격이야.`:`공격권 변경 · 이제 ${nextOwner} 공격`;
    if(!defense&&o.learning.seen.stopped_play&&o.time>=.5&&o.time<1.7)status='4번째 기회 끝 · 남은 기회 0번'; // [B5] Keep the last consumed chance visible before the turnover explanation.
    detail=`${defense?'상대 ':''}${progress} · 목표까지 ${distance}야드 부족`;
  }
  return {lessonId,first,status,detail};
}
