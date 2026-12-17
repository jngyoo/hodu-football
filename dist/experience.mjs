import {createSpectatorDialog} from './spectator-ui.mjs';
import {lang} from './i18n.mjs';
import {storyStartURL} from './story-flow.mjs';

// One vocabulary for the full journey. Progress describes experienced chapters,
// never dialogue pages, local retry counts or software versions.
export const CHAPTERS=['첫 터치다운','상대와 첫 대결','피하는 순간','동료와 함께','공격과 수비','첫 성장','첫 패스'];
export const SIGNALS=Object.freeze({player:'#73ded0',ball:'#ffcf68',warning:'#ef946c'});
export const EVASION=Object.freeze({windup:.38,slowDuration:.3,slowScale:.35,nearMargin:.45});
// [I3-A1] Readiness copy observes held controls; it never supplies movement input.
export function awaitingRunCue({offense,receiving,held}){
 if(held)return '손을 뗐다가 방향키를 다시 눌러 출발!';
 if(receiving)return '방향키를 누르면 빈 곳으로 출발';
 return offense?'공을 받았어! 방향키를 누르면 출발':'피칸이 공을 받았어! 방향키를 누르면 막으러 출발';
}
// [I3-B2] Presentation assignments, in the same order as CAST.
export function waitAssignments({offense,receiving}){
 if(receiving)return {hodu:'빈 곳으로 달리기',qb:'패스 던지기',block:'쿼터백 보호',rival:'호두 따라가기',edge:'보리에게 달려가기',safety:'뒤쪽 지키기'};
 if(offense)return {hodu:'공 들고 달리기',qb:'길 비켜주기',block:'콩 막기',rival:'공 든 호두 쫓기',edge:'몬드와 맞붙기',safety:'뒤쪽 지키기'};
 return {hodu:'공 든 피칸 막기',qb:'뒤쪽 지키기',block:'앞쪽 길 막기',rival:'공 들고 달리기',edge:'피칸에게 건네기',safety:'몬드 막기'};
}
export function awaitingRunScale(seconds,reduced=false){return reduced?1.15:1+.125*(1-Math.cos(seconds*Math.PI*2/.8));}
// [I3-A3] Choose once per encounter; near alignment favors the wider sideline space.
export function sidestepDirection(heroX,defenderX,left,right){
 const dx=heroX-defenderX;
 return Math.abs(dx)>=.3?Math.sign(dx):right-heroX>=heroX-left?1:-1;
}
export function sidestepCue(previous,{chapter,connected=true,attempt=1,offense=true,trial=false,receiving=false,plays=0,active=true,hero,defenders,left,right}){
 const cue=previous??{seen:false,id:null,direction:1,visible:false};
 const eligible=chapter==='juke'?connected&&attempt===1:chapter==='team'&&offense&&!trial&&!receiving&&plays===0;
 if(!eligible||!active)return {...cue,id:null,visible:false};
 const d=cue.id?defenders.find(d=>d.id===cue.id):!cue.seen?defenders.find(d=>d.phase==='windup'&&(chapter!=='juke'||d.id==='91')):null;
 if(!d||!['windup','lunge'].includes(d.phase))return {...cue,id:null,visible:false};
 return {seen:true,id:d.id,direction:cue.id?cue.direction:sidestepDirection(hero.x,d.x,left,right),visible:true};
}
export function createSidestepArrow(THREE,scene,{outline=false}={}){
 const arrow=new THREE.Group(),material=new THREE.MeshBasicMaterial({color:SIGNALS.player});
 const body=new THREE.Mesh(new THREE.BoxGeometry(.18,.04,1.1),material);body.position.z=.25;arrow.add(body);
 const tip=new THREE.Mesh(new THREE.ConeGeometry(.3,.5,3),material);tip.rotation.x=-Math.PI/2;tip.scale.z=.08;tip.position.z=-.55;arrow.add(tip);
 if(outline){
  const border=new THREE.MeshBasicMaterial({color:'#1f3b33'});
  const bodyBorder=new THREE.Mesh(new THREE.BoxGeometry(.34,.04,1.1),border);bodyBorder.position.set(0,-.01,.25);arrow.add(bodyBorder);
  const tipBorder=new THREE.Mesh(new THREE.ConeGeometry(.42,.5,3),border);tipBorder.rotation.x=-Math.PI/2;tipBorder.scale.z=.08;tipBorder.position.set(0,-.01,-.55);arrow.add(tipBorder);
 }
 arrow.visible=false;scene.add(arrow);return arrow;
}
export function renderSidestepArrow(arrow,cue,hero,visible=true,scale=1){
 arrow.scale.setScalar(scale);
 arrow.visible=!!cue?.visible&&visible;
 if(arrow.visible){arrow.position.set(hero.x+cue.direction*scale,.16,hero.z);arrow.rotation.y=-cue.direction*Math.PI/2;}
}
// [I3-A6] Debug geometry only. Callers supply the radii used by their actual contact model.
export function createContactDebug(THREE,scene,search){
 if(new URLSearchParams(search).get('debug')!=='contact')return null;
 const group=new THREE.Group(),circles=new Map();group.name='contact-debug';scene.add(group);
 return {group,update(actors){
  for(const circle of circles.values())circle.visible=false;
  for(const actor of actors){
   let circle=circles.get(actor.id);
   if(!circle){circle=new THREE.Mesh(new THREE.CircleGeometry(1,48),new THREE.MeshBasicMaterial({color:actor.id==='hodu'?SIGNALS.player:SIGNALS.warning,transparent:true,opacity:.3,side:THREE.DoubleSide,depthWrite:false}));circle.rotation.x=-Math.PI/2;circle.name=actor.id;group.add(circle);circles.set(actor.id,circle);}
   circle.visible=true;circle.position.set(actor.x,.18,actor.z);circle.scale.setScalar(actor.radius);
  }
 }};
}
export function experienceView(chapter,goal,{ball='공 · 호두',control='호두 · 방향키로 이동',state='play',hidden=false,role=''}={}){
 return {chapter,heading:`${chapter+1} / ${CHAPTERS.length} · ${CHAPTERS[chapter]}`,goal,ball,control,state,hidden,role};
}
export function openingExperience(o,v){
 const chapter=o.round>=1?1:0;
 const goal=o.phase==='opponent_arrival'?'피칸을 피해 끝 구역으로':o.phase==='team_join'?'동료와 피하기 연습으로':v.stopped||v.defenseStopped?'잡힌 자리와 다음 공격을 확인해봐':['touchdown','memory','complete','exhausted','safety'].includes(o.phase)?'이번 플레이의 결과를 확인해봐':o.defenseLesson?'공 든 상대를 막아봐':o.phase==='drive'?`노란 선까지 · 4번 중 ${5-o.chances}번째`:o.hasBall?'공을 들고 ↑ 끝 구역으로':'필드의 공을 향해 움직여봐';
 return experienceView(chapter,goal,{role:o.defenseLesson?'수비':'공격',ball:o.hasBall?'공 · 호두':o.defenseLesson?'공 · 상대':'공 · 필드',control:v.controllable?'호두 · 방향키로 이동':v.canAdvance||v.button?'Enter · 이야기 계속':'장면을 보고 있어요',state:v.controllable?'play':'review',hidden:o.phase==='rules_intro'||v.stopped||v.defenseStopped||['touchdown','complete','safety','defense_missed'].includes(o.phase)||o.phase==='memory'&&o.time<1.5}); // [A1-A3]
}
export function evasionExperience(m,paused=false){
 return experienceView(2,m.phase==='result'?'이번 달리기를 돌아봐':'수비의 발을 보고, 달려들 때 옆으로!',{role:m.context==='lab'?'':'공격',control:paused?'잠시 멈춤':m.phase==='running'?(m.config.autoForward?'호두 · ← →로 피하기':'호두 · 방향키로 이동'):m.phase==='ready'?'Enter · 연습 시작':m.context==='lab'?'Enter · 한 번 더':'Enter · 동료 만나기',state:m.phase==='running'&&!paused?'play':'review',hidden:m.phase!=='running'||paused||['windup','lunge','recover'].includes(m.defenders[m.active]?.phase)||m.context!=='lab'&&m.active>0}); // [A1,A4]
}
export function teamExperience(m){
 const off=m.rules.direction<0,phase=m.phase;
 const chapter=m.receiving?6:m.trial||['training','trained','trial_done'].includes(phase)?5:phase==='story'?3:4;
 const reviewGoal={training:'방금 연습에서 키울 강점을 골라봐',trained:'같은 배치에서 달라진 호두를 확인해봐',trial_done:'처음 달리기와 이번 결과를 비교해봐',result:'방금 플레이의 결과를 확인해봐',receiving_done:'동료와 첫 패스를 돌아봐',summary:'이번 경기를 돌아봐'}[phase];
 const goal=reviewGoal??(m.roleIntro?'선수의 역할과 동작을 함께 봐':phase==='story'?(m.story===3?'상대 팀을 만나봐':'함께 뛸 선수들을 만나봐'):phase==='change'?'공수 교대 · 이번엔 호두가 막을 차례':m.receiving&&!m.receiving.caught?'오른쪽 앞 빈 곳에서 패스를 받아봐':m.receiving?.caught?'공을 받았어 · ↑ 끝 구역까지!':off?(m.mode==='practice'&&!m.trial?'몬드가 연 길로 · 노란 목표선까지':'동료가 연 길로, ↑ 끝 구역까지'):'공 든 상대를 막아봐');
 const owner=phase==='change'?'공 · 상대 팀':m.roleIntro?'공 · 동작 시범':phase==='handoff'?(off?'공 · 쿼터백 → 호두':'공 · 쿼터백 → 피칸'):m.receiving?.stage==='flight'?'공 · 날아오는 중':m.ballOwner==='hodu'?'공 · 호두':m.ballOwner==='rival'?'공 · 피칸':m.ballOwner==='qb'||m.ballOwner==='edge'?'공 · 쿼터백':['formation','snap'].includes(phase)||m.ballOwner==='line'?'공 · 센터':'공 · 전달 준비';
 const control=phase==='story'&&m.story===3?'Enter · 공격 준비':m.roleIntro?'Enter · 다음 선수':phase==='formation'?'방향키 · 준비 원으로':m.awaitingRun?'연습 잠깐 멈춤 · 방향키로 이어서':phase==='live'?'호두 · 방향키로 이동':['snap','handoff'].includes(phase)?'공 전달 중 · 잠시 기다려봐':['training'].includes(phase)?'키울 능력을 골라봐':'결과를 보고 계속';
 return experienceView(chapter,goal,{role:phase==='story'||m.roleIntro?'':m.receiving?'공격 · 패스 받기':off?'공격 · 러닝백':'수비 · 라인배커',ball:owner,control,state:phase==='live'&&!m.awaitingRun?'play':'review',hidden:!!m.roleIntro||!!m.selected||['result','change','snap','handoff','summary','training','trained','trial_done','receiving_done'].includes(phase)}); // [A1,A5]
}
// [I3-B3] Read viewport and language at render time, including after resize.
export function experienceRole(role,width,language='ko'){
 const labels={
  '공격':['공격','Offense','공격','OFF'],
  '수비':['수비','Defense','수비','DEF'],
  '공격 · 러닝백':['공격 · 러닝백','Offense · RB','공격 RB','OFF RB'],
  '수비 · 라인배커':['수비 · 라인배커','Defense · LB','수비 LB','DEF LB'],
  '공격 · 패스 받기':['공격 · 패스 받기','Offense · Receiver','공격 패스','OFF REC']
 };
 return labels[role]?.[(width<=650?2:0)+(language==='en'?1:0)]??role;
}
export function renderExperience(doc,view){
 const width=doc.defaultView?.innerWidth??globalThis.innerWidth??Infinity;
 const role=experienceRole(view.role??'',width,doc.documentElement?.lang??'ko');
 const badge=doc.querySelector('#experience-role');badge.textContent=role;badge.hidden=!role||view.state==='review';
 badge.setAttribute('data-side',view.role?.startsWith('수비')?'defense':'offense');
 const heading=view.heading+(view.state==='review'&&role?` · ${role}`:'');
 for(const [id,value] of Object.entries({'experience-stage':heading,'experience-goal':view.goal,'experience-ball':view.ball,'experience-control':view.control})){
  const el=doc.querySelector('#'+id);if(el.textContent!==value)el.textContent=value;
 }
 doc.querySelector('#experience').setAttribute('data-state',view.state);
 doc.querySelector('#experience').hidden=!!view.hidden; // [A1] Keep results and modal content clear.
}
export function wireExperience(doc,{isPaused,setPaused,setSpectating,tracker,release}){
 const pause=doc.querySelector('#experience-pause'),resume=doc.querySelector('#experience-resume'),info=doc.querySelector('#experience-info'),panel=doc.querySelector('#experience-details'),close=doc.querySelector('#experience-close'),overlay=doc.querySelector('#experience-paused');
 for(const link of doc.querySelectorAll?.('[data-story-home]')??[]){
  // A packaged single-file scene can only restart its own document.
  const entry=doc.location.protocol==='file:'?'':link.getAttribute('href');
  link.href=storyStartURL(lang, doc.location.search, entry);
  // Enter on a link must navigate even when the field uses Enter to advance a play.
  link.addEventListener('keydown', e=>{if(e.key==='Enter')e.stopPropagation();});
 }
 let wasPaused=false,previousFocus=null;
 const sync=()=>{const p=isPaused();overlay.hidden=!p||!panel.hidden;pause.setAttribute('aria-label',p?'계속하기':'일시정지');pause.textContent=p?'▶':'Ⅱ';};
 pause.onclick=()=>{previousFocus=doc.activeElement;setPaused(!isPaused());sync();if(isPaused())resume.focus?.();};
 resume.onclick=()=>{setPaused(false);sync();previousFocus?.focus?.();};
 info.onclick=()=>{const opening=panel.hidden;
  if(opening){previousFocus=doc.activeElement;wasPaused=isPaused();setPaused(true);}else setPaused(wasPaused);
  panel.hidden=!opening;sync();if(opening)close.focus?.();else previousFocus?.focus?.();
 };
 close.onclick=()=>{if(!panel.hidden)info.onclick();};
 for(const [surface,button] of [[panel,close],[overlay,resume]])surface.addEventListener('keydown',e=>{
  e.stopPropagation();
  if(e.code==='Escape'){e.preventDefault();button.onclick();return;}
  if(e.code==='Tab'){
   const items=[...surface.querySelectorAll('button:not(:disabled),select,a[href]')];
   const boundary=e.shiftKey?items[0]:items.at(-1);
   if(doc.activeElement===boundary){e.preventDefault();(e.shiftKey?items.at(-1):items[0])?.focus();}
  }
 });
 let openPractice,entry,pausedAtEntry;
 for(const button of doc.querySelectorAll?.('[data-spectator-entry]')??[]){
  button.onclick=()=>{
   entry=button;pausedAtEntry=isPaused();
   openPractice??=createSpectatorDialog(doc,tracker.track,()=>{
    if(isPaused()!==pausedAtEntry)setPaused(pausedAtEntry);
    setSpectating(false);sync();entry.focus({preventScroll:true});
   });
   setSpectating(true);openPractice(button.dataset.spectatorEntry);
  };
 }
 doc.querySelector('#experience-build').textContent=release;
 return sync;
}
