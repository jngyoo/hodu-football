import './i18n.mjs';
import {startFoundation} from './foundation.mjs';
import {renderExperience,teamExperience,wireExperience,waitAssignments,SIGNALS,EVASION,awaitingRunCue,awaitingRunScale,sidestepCue,createSidestepArrow,renderSidestepArrow,createContactDebug} from './experience.mjs';
import {releaseLabel} from './release.mjs';
import {sound} from './audio.mjs';
import {groundPose,missedTacklePose} from './grounded-poses.mjs';
import {passBallPosition} from './receiving.mjs';
import {POSITION_INTROS,currentPositionIntro,openPositionIntro,advancePositionIntro,replayPositionDemo} from './position-intro.mjs';
import {renderPositionDemo} from './position-demo.mjs';
import * as THREE from './vendor/three.module.js';
import {createCharacter,animateCharacter} from './characters.mjs';
import {createTeamMatch,stepTeamMatch,continueTeamMatch,choosePlayer,closeCard,train,replayMatch,retryReceiving,receivingHintTarget,defenseHintTarget,beginTeamRun,BODY_DIAMETER,CAST,roleLesson,FIELD,getActor,runner,resultCopy,teamSituation} from './team-match.mjs';
import {readStory,STORY_KEY,loadHandoff} from './story-flow.mjs';
import {YARD} from './rules.mjs';
const $=s=>document.querySelector(s),show=(s,yes)=>$(s).classList.toggle('hidden',!yes);
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const inheritedHandoff=loadHandoff(key=>sessionStorage.getItem(key),location.hash),inheritedLearning=readStory(inheritedHandoff);
// [P0] Funnel events; arriving here also saves the team chapter for resume.
const foundation=startFoundation('team');if(inheritedHandoff?.stage==='team')foundation.progress.saveChapter(inheritedHandoff);let firstCatchLogged=false;
let spectating=false,spectatorStartedAt=0;
let teamPaused=false,dayRecap=false; // [E7] Presentation-only closing card.
let soundedResult=false,lastStoryVoice=-1;
const m=createTeamMatch({learning:inheritedLearning}),keys=new Set(),touch=new Map(),held=new Set();let lastPhase='',lastSelected=null,absolute=0,last=performance.now(),cardId=null;
const scene=new THREE.Scene();scene.background=new THREE.Color('#eeecdf');scene.fog=new THREE.Fog('#eeecdf',65,130);
let renderer;
try{renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});}catch(e){show('#loading',false);show('#error',true);throw e;}
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;
$('#pitch').appendChild(renderer.domElement);
const camera=new THREE.OrthographicCamera(-12,12,12,-12,.1,180),look=new THREE.Vector3(0,0,1);
scene.add(new THREE.HemisphereLight(0xfff8e7,0x87967c,2.1));
const sun=new THREE.DirectionalLight(0xffedcf,2.5);sun.position.set(-12,30,15);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-32,right:32,top:32,bottom:-32,far:90});sun.shadow.normalBias=.04;scene.add(sun);
const cache=new Map();function mat(c){if(!cache.has(c))cache.set(c,new THREE.MeshStandardMaterial({color:c,roughness:.9}));return cache.get(c);}
function box(c,x,y,z,w,h,d,parent=scene){const a=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(c));a.position.set(x,y,z);a.receiveShadow=true;parent.add(a);return a;}
function groundText(text,x,z,size=.9,color='#f9f1cf'){
 const c=document.createElement('canvas');c.width=256;c.height=128;const g=c.getContext('2d');g.fillStyle=color;g.textAlign='center';g.textBaseline='middle';g.font='bold 76px Arial';g.fillText(text,128,64);
 const tx=new THREE.CanvasTexture(c);tx.colorSpace=THREE.SRGBColorSpace;
 const a=new THREE.Mesh(new THREE.PlaneGeometry(size*2,size),new THREE.MeshBasicMaterial({map:tx,transparent:true,depthWrite:false}));a.rotation.x=-Math.PI/2;a.position.set(x,.09,z);scene.add(a);return a;
}
box('#e5dfcd',0,-.55,0,29,.8,54);box('#91ab7e',0,-.1,0,FIELD.width,.2,48);
for(let z=-20;z<20;z+=2)box((z+20)%4===0?'#99b486':'#91ad7e',0,.015,z+1,FIELD.width,.025,2);
box('#c98470',0,.035,-22,FIELD.width,.04,4);box('#789fa2',0,.035,22,FIELD.width,.04,4);
groundText('HODU',0,22,1.5);groundText('RIVALS',0,-22,1.5);
for(const x of [-FIELD.width/2,FIELD.width/2])box('#f8f0d2',x,.06,0,.08,.035,48);
for(let z=-20;z<=20;z+=2){box('#e7e9c6',0,.055,z,FIELD.width,.03,.04);for(const x of [-2.5,2.5])box('#e7e9c6',x,.06,z+1,.25,.03,.04);}
for(let z=-16;z<=16;z+=4)for(const x of [-8.8,8.8])groundText(String(50-Math.abs(z)/YARD),x,z,.65);
for(const side of [-1,1]){
 for(let z=-23;z<=23;z+=3){box('#d6cbb6',side*12.5,.2,z,1.6,.4,2.8);for(let row=0;row<2;row++){const fan=new THREE.Mesh(new THREE.SphereGeometry(.18,8,6),mat(['#c58369','#dfbb7a','#77968a'][Math.abs(Math.floor(z))%3]));fan.position.set(side*(12.2+row*.5),.55,z);scene.add(fan);}}
 for(const z of [-24,24]){box('#b9a27a',side*11.5,1.4,z,.1,2.8,.1);box('#cf775c',side*11.5+.35,2.5,z,.65,.4,.03);}
}
const centerLine=box('#5095b5',0,.105,0,FIELD.width,.04,.09),targetLine=box('#f1c34d',0,.12,-4,FIELD.width,.04,.13);
// The existing center/blocker supplies the snap, then joins the live blocking play.
const readyRing=new THREE.Mesh(new THREE.RingGeometry(.65,.82,40),new THREE.MeshBasicMaterial({color:'#f7d469',side:THREE.DoubleSide}));readyRing.rotation.x=-Math.PI/2;readyRing.position.y=.13;scene.add(readyRing);
const ballRing=new THREE.Mesh(new THREE.RingGeometry(.62,.72,32),new THREE.MeshBasicMaterial({color:'#ffdfa0',side:THREE.DoubleSide}));ballRing.rotation.x=-Math.PI/2;scene.add(ballRing);
const controlRing=new THREE.Mesh(new THREE.RingGeometry(.67,.77,40),new THREE.MeshBasicMaterial({color:SIGNALS.player,side:THREE.DoubleSide}));controlRing.rotation.x=-Math.PI/2;scene.add(controlRing);
const carrierDiamond=new THREE.Mesh(new THREE.OctahedronGeometry(.18),new THREE.MeshBasicMaterial({color:SIGNALS.ball}));scene.add(carrierDiamond);
const openRing=new THREE.Mesh(new THREE.RingGeometry(1.3,1.5,40),new THREE.MeshBasicMaterial({color:'#bce4b3',transparent:true,opacity:.5,side:THREE.DoubleSide}));openRing.rotation.x=-Math.PI/2;scene.add(openRing);
const laneGlow=box('#e6df91',0,.14,0,1.5,.02,4);laneGlow.material=new THREE.MeshBasicMaterial({color:'#e6df91',transparent:true,opacity:.24,depthWrite:false});
const catchRing=new THREE.Mesh(new THREE.RingGeometry(1.45,1.65,40),new THREE.MeshBasicMaterial({color:'#ffdf70',side:THREE.DoubleSide}));catchRing.rotation.x=-Math.PI/2;scene.add(catchRing);
const interceptRing=new THREE.Mesh(new THREE.RingGeometry(.65,.86,3),new THREE.MeshBasicMaterial({color:'#7bb1e4',side:THREE.DoubleSide,transparent:true,opacity:.8}));interceptRing.rotation.x=-Math.PI/2;scene.add(interceptRing);
const threatRings=['rival','edge','safety'].map(id=>{const mesh=new THREE.Mesh(new THREE.RingGeometry(.62,.76,32),new THREE.MeshBasicMaterial({color:SIGNALS.warning,side:THREE.DoubleSide}));mesh.rotation.x=-Math.PI/2;scene.add(mesh);return {id,mesh};});
const models={};for(const c of CAST){models[c.id]=createCharacter(scene,{number:c.number,size:.58,jersey:c.team==='home'?'#b34f3d':'#537f82',helmet:c.team==='home'?'#e4c795':'#a5beb1',skin:c.id==='block'?'#bf8864':'#efbc93'});models[c.id].football.visible=false;}
const attackArrow = new THREE.Group();
box('#f6ca60',0,0,-1.1,.2,.04,2.2,attackArrow);
const arrowTip = new THREE.Mesh(new THREE.ConeGeometry(.42,.75,3),mat('#f6ca60'));
arrowTip.rotation.x=-Math.PI/2;arrowTip.position.z=-2.45;attackArrow.add(arrowTip);
scene.add(attackArrow);
// [I3-A3,I3-A6] Presentation only; contact and movement models remain unchanged.
const sidestepArrow=createSidestepArrow(THREE,scene,{outline:true}),contactDebug=createContactDebug(THREE,scene,location.search);let sidestepState=null;
const looseBall=models.hodu.football.clone();looseBall.scale.setScalar(.65);scene.add(looseBall);
const tags=new Map();for(const c of CAST){const el=document.createElement('button');el.className='player-tag '+(c.team==='away'?'away':'');el.setAttribute('aria-label',`${c.name} ${c.role} 보기`);el.innerHTML=`<b>${c.number}</b>${c.name}`;$('#player-tags').appendChild(el);tags.set(c.id,el);el.onclick=()=>{if(choosePlayer(m,c.id))clearInput();};}
const stories=[
 {speaker:'몬드 · 수비를 막아줄 동료',title:'달릴 길은 내가 열어줄게.',copy:'난 몬드야. 오늘 센터를 맡았어. 네가 달릴 수 있도록 수비를 막아줄게.',focus:'block'},
 {speaker:'보리 · 공을 건네줄 동료',title:'내가 공을 건네줄게.',copy:'아까 너를 불렀던 보리야! 나는 쿼터백. 몬드가 보낸 공을 너한테 건네줄게.',focus:'qb'},
 {speaker:'호두 · 함께 달릴 러닝백',title:'이번엔 우리 셋이 함께!',copy:'호두: “몬드가 길을 열고, 보리가 공을 주면… 내가 달리는 거구나!”',focus:'hodu'},
 {speaker:'공을 가진 선수를 막는 상대',title:'이번엔 내가 길을 막을 거야.',copy:'또 만났네, 호두! 나 피칸이야. 오늘 너희 셋 상대는 우리 셋 — 나 피칸, 콩(91번), 밤(21번)이야.\n네 번 안에 노란 선까지 가봐. 잡혀도 기회가 남으면 계속이야. 득점하거나 기회를 다 쓰면 공수를 바꿔보자!',button:'공격 준비하기 →',focus:'rival'}
];
if(inheritedHandoff?.juke){const j=inheritedHandoff.juke;stories[0].copy=(j.jukes>0?`방금 ${j.jukes}번 아슬아슬하게 피했네!\n`:'혼자 수비를 상대해봤지?\n')+stories[0].copy;}
// [I3-A1] Physical holds survive transition clearing, for copy only.
const directionCodes=new Set(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyA','KeyS','KeyD']);
let runWait=null;
function observeRunWait(via='key'){
 if(m.awaitingRun){
  if(!runWait)runWait={since:performance.now(),heldDuringWait:false};
  runWait.heldDuringWait=runWait.heldDuringWait||held.size>0;
 }else if(runWait){
  if(m.phase==='live')foundation.tracker.track('run_start',{waitSeconds:Number(((performance.now()-runWait.since)/1000).toFixed(1)),heldDuringWait:runWait.heldDuringWait,via});
  runWait=null;
 }
}
function rememberHeld(token){held.add(token);if(m.awaitingRun)observeRunWait();}
function clearInput(){keys.clear();touch.clear();}
function startRun(via){observeRunWait();clearInput();sound.unlock();beginTeamRun(m);observeRunWait(via);}

function act(){clearInput();sound.unlock();continueTeamMatch(m);}
const syncExperiencePause=wireExperience(document,{isPaused:()=>teamPaused,setPaused:v=>{teamPaused=v;clearInput();},
 setSpectating:active=>{
  spectating=active;held.clear();clearInput();last=performance.now();
  if(active){spectatorStartedAt=last;sound.setScene({paused:true});}
  else if(runWait)runWait.since+=last-spectatorStartedAt;
 },tracker:foundation.tracker,release:releaseLabel()});
$('#run-start').onclick=()=>startRun('button');
sound.bind({document,project:point=>new THREE.Vector3(point.x,1,point.z).project(camera).x});
$('#trial-next').onclick=act;
$('#day-recap-open').onclick=()=>{foundation.milestone('day_recap');sound.play('dialogue',{speaker:'hodu'});dayRecap=true;clearInput();ui();$('#recap-home').focus({preventScroll:true});};
$('#pass-again').onclick=()=>{clearInput();retryReceiving(m);};$('#pass-replay').onclick=()=>{clearInput();replayMatch(m);};
$('#story-next').onclick=act;$('#note-next').onclick=act;$('#summary-next').onclick=act;$('#try-growth').onclick=act;
$('#close-card').onclick=()=>{closeCard(m);clearInput();};
$('#train-speed').onclick=()=>{train(m,'speed');clearInput();};$('#train-turn').onclick=()=>{train(m,'turn');clearInput();};$('#replay').onclick=()=>{replayMatch(m);clearInput();};
addEventListener('keydown',e=>{if(directionCodes.has(e.code))rememberHeld(e.code);if(e.code==='Escape'&&!m.roleIntro&&!m.selected){teamPaused=!teamPaused;clearInput();syncExperiencePause();return;}if(teamPaused)return;if(e.target instanceof HTMLButtonElement&&e.code==='Space')return;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();if(e.code==='Escape'&&m.selected){closeCard(m);clearInput();return;}if(e.repeat&&!keys.has(e.code))return;if(['formation','live'].includes(m.phase)&&!m.selected&&!m.roleIntro)keys.add(e.code);});
addEventListener('keyup',e=>{keys.delete(e.code);held.delete(e.code);});addEventListener('blur',()=>{if(spectating)return;held.clear();teamPaused=true;clearInput();syncExperiencePause();});document.addEventListener('visibilitychange',()=>{if(document.hidden&&!spectating){held.clear();teamPaused=true;clearInput();syncExperiencePause();}});
for(const el of document.querySelectorAll('[data-dir]')){el.addEventListener('pointerdown',e=>{e.preventDefault();rememberHeld('pointer:'+e.pointerId);el.setPointerCapture(e.pointerId);if(teamPaused)return;touch.set(e.pointerId,el.dataset.dir);});for(const event of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(event,e=>{touch.delete(e.pointerId);held.delete('pointer:'+e.pointerId);});}
const has=(...a)=>a.some(k=>keys.has(k));function input(){if(teamPaused)return {x:0,z:0};const dirs=[...touch.values()];return {x:Number(has('ArrowRight','KeyD')||dirs.includes('right'))-Number(has('ArrowLeft','KeyA')||dirs.includes('left')),z:Number(has('ArrowDown','KeyS')||dirs.includes('down'))-Number(has('ArrowUp','KeyW')||dirs.includes('up'))};}
const ray=new THREE.Raycaster();renderer.domElement.addEventListener('click',e=>{if(m.phase!=='formation'||m.roleIntro)return;const rect=renderer.domElement.getBoundingClientRect();ray.setFromCamera(new THREE.Vector2((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1),camera);const hit=ray.intersectObjects(Object.values(models).map(c=>c.root),true)[0];if(hit){let object=hit.object;while(object&&!Object.values(models).some(c=>c.root===object))object=object.parent;const id=Object.keys(models).find(id=>models[id].root===object);if(id){choosePlayer(m,id);clearInput();}}});
function card(){
 if(!m.selected){show('#player-card',false);cardId=null;return;}
 const c=CAST.find(c=>c.id===m.selected),lesson=roleLesson(m,c.id);
 show('#player-card',true);if(cardId===m.selected)return;cardId=m.selected;
 $('#card-team').textContent=c.team==='home'?'OUR TEAM':'RIVALS';$('#card-name').textContent=c.name;$('#card-role').textContent=lesson.name;$('#card-title').textContent=lesson.title;
 $('#card-copy').textContent=lesson.copy;$('#card-action').textContent=lesson.action;$('#card-context').textContent=lesson.context;$('#card-core').textContent=m.rules.direction<0?c.core:({hodu:'판단 · 태클',qb:'주력 · 판단',block:'힘 · 태클',rival:'주력 · 방향 전환',edge:'공 전달 · 판단',safety:'블로킹 · 힘'})[c.id];
 $('#card-stat').textContent=c.id==='hodu'?`지금 주력 ${(m.stats.speed/YARD).toFixed(1)}야드/초 · 좌우 전환 약 ${(2*m.stats.speed/m.stats.turn).toFixed(1)}초`:c.id==='block'?'블로킹은 플레이 시작 후 최대 3초 동안 공간을 만들어.':'정렬 중 선수 카드를 열면 경기는 기다려줘.';
}
let introKey = null;
let introReturnFocus = null;
function positionIntroduction() {
 const lesson = currentPositionIntro(m);
 show('#position-intro', !!lesson);
 show('#intro-cue', !!lesson);
 document.body.classList.toggle('introducing', !!lesson);
 // Keep keyboard focus inside the lesson while its field demonstration plays.
 for (const element of document.querySelector('#journey').children) {
  element.inert = lesson ? !['position-intro','intro-cue','pitch','experience','experience-actions','experience-paused','experience-details'].includes(element.id)
   : false;
 }
 if (!lesson) {
  if (introKey !== null) {
   for (const model of Object.values(models)) model.root.visible = true;
   if (introReturnFocus?.isConnected && !introReturnFocus.closest('.hidden')) introReturnFocus.focus();
   else $('#review-positions').focus();
  }
  introKey = null;
  return;
 }
 const intro = m.roleIntro;
 const key = `${intro.side}-${intro.index}`;
 if (key === introKey) return;
 if (introKey === null) introReturnFocus = document.activeElement;
 introKey = key;
 sound.play('dialogue',{speaker:lesson.actor});
 clearInput();
 $('#intro-greeting').textContent=intro.arrival?stories[intro.index].copy:'';
 $('#intro-team').textContent = intro.side === 'offense' ? '공격 동료를 만나자' : '이번엔 수비 역할을 배우자';
 $('#intro-progress').textContent = `선수 ${intro.index + 1} / ${POSITION_INTROS[intro.side].length}`;
 $('#intro-role').textContent = lesson.role;
 $('#intro-title').textContent = lesson.title;
 $('#intro-copy').textContent = lesson.copy;
 $('#intro-detail').textContent = lesson.detail;
 $('#intro-detail').hidden = !lesson.detail;
 $('#intro-cue').textContent = `${CAST.find(c=>c.id===lesson.actor).name} · ${lesson.cue}`;
 $('#intro-context').textContent = intro.side === 'offense'
  ? '정식 경기는 한 팀 11명. 여기서는 3대3으로 공 전달·달리기·막기를 연습해.'
  : '정식 경기에서는 주로 공격·수비 선수진이 교체돼. 여기서는 같은 멤버가 역할을 바꿔 연습해.';
 $('#intro-back').disabled = intro.index === 0;
 $('#intro-next').textContent = intro.index === POSITION_INTROS[intro.side].length - 1 ? (intro.arrival?'상대 만나기 →':'이제 함께 뛰기 →') : '다음 선수 →';
 $('#intro-next').focus({preventScroll:true});
}
$('#intro-next').onclick = () => { sound.unlock();clearInput(); advancePositionIntro(m); };
$('#intro-back').onclick = () => { clearInput(); advancePositionIntro(m, -1); };
$('#intro-replay').onclick = () => replayPositionDemo(m);
$('#review-positions').onclick = () => { clearInput(); openPositionIntro(m); };
addEventListener('keydown', event => {
 if(teamPaused)return;
 if(m.awaitingRun&&event.code==='Enter'&&!event.repeat){event.preventDefault();startRun('enter');return;}
 if (m.roleIntro) {
  if (event.code === 'Tab') {
   const controls = [...$('#position-intro').querySelectorAll('button:not(:disabled),a[href]')];
   const index = controls.indexOf(document.activeElement);
   event.preventDefault();
   controls[(index + (event.shiftKey ? -1 : 1) + controls.length) % controls.length].focus();
  } else if (event.code === 'Enter') {
   event.preventDefault();
   if (!event.repeat) document.activeElement?.closest('#position-intro button')?.click();
  }
  return;
 }
 if (event.code === 'Enter' && !event.repeat && !(event.target instanceof HTMLButtonElement)) {
  if (m.selected) { closeCard(m); clearInput(); }
  else if (['story','result','change','summary','trained','trial_done'].includes(m.phase)) act();
 }
});
function ui(){

 document.body.classList.toggle('formation-view',m.phase==='formation'&&!m.roleIntro); // [A5]
 document.body.classList.toggle('awaiting-run',!!m.awaitingRun); // [A5]
 if(m.phase!=='receiving_done')dayRecap=false;
 document.body.classList.toggle('receiving-formation',m.phase==='formation'&&!!m.receiving); // [E6,A5]
 const p=m.phase,off=p==='change'?m.drive%2===0:m.rules.direction<0,isStory=p==='story',modal=['summary','training','trained','trial_done','receiving_done'].includes(p),playing=!isStory&&!modal&&!m.roleIntro;
 if(p!==lastPhase||m.selected!==lastSelected){
  if(p!==lastPhase){soundedResult=false;sound.play(['story','training','trained','trial_done','receiving_done'].includes(p)?'chapter':null);if(p==='trained'||p==='trial_done'||p==='receiving_done'||p==='formation'&&m.receiving)sound.play('dialogue',{speaker:'bori'});if(p==='receiving_done'&&m.rules.outcome==='touchdown')sound.play('touchdown');}
  if(p!==lastPhase){foundation.tracker.phase(p);if(p==='trained')foundation.milestone('growth_choice',{training:m.training});if(p==='receiving_done'&&m.receiving?.caught&&!firstCatchLogged){firstCatchLogged=true;foundation.milestone('first_catch',{touchdown:m.rules.outcome==='touchdown'});}}
  clearInput();lastPhase=p;lastSelected=m.selected;try{sessionStorage.setItem('hodu-team-v21',JSON.stringify({phase:p,score:m.score,drive:m.drive,stats:m.stats,training:m.training,learning:m.learning,history:m.history,matchSeconds:m.matchSeconds,liveSeconds:m.elapsed}));}catch{}}
 if(isStory&&!m.roleIntro&&m.story!==lastStoryVoice){lastStoryVoice=m.story;sound.play('dialogue',{speaker:stories[m.story].speaker});}
 show('#story',isStory&&!m.roleIntro);renderExperience(document,teamExperience(m));show('#run-start',!!m.awaitingRun&&!teamPaused);show('#scoreboard',playing&&!m.receiving);show('#pass-heading',playing&&!!m.receiving);show('#situation',playing);show('#mini',playing);show('#summary',p==='summary');show('#training',p==='training');show('#growth',p==='trained');show('#trial-result',p==='trial_done');show('#pass-result',p==='receiving_done'&&!dayRecap);show('#day-recap',p==='receiving_done'&&dayRecap);
 if(isStory){const s=stories[m.story];$('#story-speaker').textContent=s.speaker;$('#story-title').textContent=s.title;$('#story-copy').textContent=s.copy;$('#story-next').textContent=s.button;document.querySelectorAll('.comic-beats span').forEach((el,i)=>el.classList.toggle('active',i===0));}
 $('#home-score').textContent=m.score[0];$('#away-score').textContent=m.score[1];$('#possession-count').textContent=m.trial?'훈련 후 · 같은 배치로 재도전':m.mode==='practice'?`3대3 연습 · ${m.drive===0?'1/2 공격':'2/2 수비'}`:`공격권 ${Math.floor(m.drive/2)+1}/2 · 양 팀 두 차례씩`;
 const situation=teamSituation(m);
 // [U10] Keep the earned field position readable while Hodu lines up behind the ball.
 const retainedPosition=playing&&!m.trial&&!m.receiving&&p!=='change';
 show('#mini-position',retainedPosition);show('#mini-line-key',retainedPosition);show('#mini-title',!retainedPosition);
 $('#mini-position').textContent=`끝 구역까지\n${situation.toGoal}야드`;
 $('#ownership').textContent=off?'↑ 우리 공격':'↓ 상대 공격 · 호두는 수비 연습';$('#down-distance').textContent=`${situation.attempt}번째 시도 · 목표까지 ${situation.remaining}야드`;
 if(p==='change')$('#down-distance').textContent=m.mode==='practice'?'상대 공으로 시작 · 우리는 수비':'50야드에서 새 공격권 · 시도 4번';
 if(p==='result'&&m.rules.outcome==='first_down')$('#down-distance').textContent='노란 선 통과 · 기회 다시 4번';
 if(p==='result'&&m.rules.outcome==='turnover')$('#down-distance').textContent='네 번의 기회를 모두 썼어';
 if(p==='result'&&['touchdown','safety'].includes(m.rules.outcome))$('#down-distance').textContent='득점으로 이번 공격권 끝'; // [U9]
 if(m.trial&&!m.receiving)$('#down-distance').textContent='첫 공격과 같은 배치 · 성장 확인';
 // [U8-U9] Chips reflect the actual series; reaching the target refills them.
 show('#team-chances',playing&&m.mode==='practice'&&!m.receiving&&!m.trial);
 const used=p==='result'&&['touchdown','safety'].includes(m.rules.outcome)?situation.attempt:4-m.rules.chances;
 $('#team-chances').innerHTML=[1,2,3,4].map(n=>`<i class="${n<=used?'used':''}">${n}</i>`).join('');
 $('#team-chances').setAttribute('aria-label',p==='result'&&['touchdown','turnover','safety'].includes(m.rules.outcome)?'이번 공격권 끝':`남은 기회 ${4-used}번`);
 const control=['formation','live'].includes(p)&&!m.selected&&!m.roleIntro;show('#movement',control);show('#live-cue',control);
 const cue=p==='formation'?(off?'선수를 눌러 역할 확인 · 호두를 노란 원으로 옮겨봐':'호두를 노란 원으로 옮겨 수비 준비'):off?(m.trial?(m.training==='speed'?'빨라진 호두로 빈 공간을 찾아봐!':'수비가 다가오면 좌우로 꺾어봐!'):m.blockEngaged?'몬드가 왼쪽을 막았어 · 그 옆 밝은 길로 꺾어봐!':'정면 수비를 봐 · 몬드가 여는 길을 찾아봐!'):'피칸(공 든 상대)의 앞길을 막아봐!';
 $('#live-cue').textContent=m.prepared>0&&p==='formation'?`준비 중… 스냅까지 ${Math.max(.1,.65-m.prepared).toFixed(1)}초`:cue;
 if(p==='formation'&&!m.trial&&m.rules.history.length&&m.prepared===0)$('#live-cue').textContent=off?'공은 파란 선에 · 호두는 뒤쪽 노란 원에서 준비':'공은 새 파란 선에 · 노란 원에서 다음 수비 준비'; // [U10]
 if(p==='live'&&!m.awaitingRun&&!m.receiving){const h=getActor(m,'hodu');const threat=m.actors.filter(a=>['rival','edge','safety'].includes(a.id)&&['windup','lunge'].includes(a.mode)).sort((a,b)=>Math.hypot(a.x-h.x,a.z-h.z)-Math.hypot(b.x-h.x,b.z-h.z))[0];if(off&&threat)$('#live-cue').textContent=threat.mode==='windup'?`${CAST.find(c=>c.id===threat.id).name}이 몸을 낮췄어 · 곧 달려와! 옆 빈 곳을 봐`:'달려든다! 바깥쪽으로 꺾어!';if(!off)$('#live-cue').textContent='공 든 상대를 막아! 피칸이 달려가는 방향 앞, 파란 삼각형으로 먼저 가서 몸을 부딪쳐봐.';}
 if(m.receiving){
  $('#pass-heading').textContent=`보리와 첫 패스 · ${m.receiving.attempt}번째 연습${p==='formation'?'\n보리: “끝 구역 가까이 왔어. 이번엔 패스로 끝내자!”':''}`;
  $('#down-distance').textContent=p==='result'?'이번 플레이 종료':m.receiving.stage==='flight'?'공이 날아오는 중 · 노란 표시로!':m.receiving.caught?'공을 받았어 · 이제 끝 구역으로!':'공은 보리에게 · 호두는 빈 공간으로';
  if(p==='formation')$('#live-cue').textContent='노란 원에서 준비 · 시작하면 오른쪽 앞 빈 곳으로!';
  else if(m.receiving.stage==='flight')$('#live-cue').textContent='패스가 온다! 노란 착지 표시 가까이!';
  else if(m.receiving.caught)$('#live-cue').textContent=m.receiving.catchTime<1.4?'보리: “거기로 갈 줄 알았어!” · 계속 달려!':'캐치 성공! ↑ 끝 구역까지 달려!';
  else $('#live-cue').textContent='오른쪽 앞 빈 곳으로 벌려! 수비와 떨어지면 보리가 던져줘.';
 }

 if(p==='result'&&(m.receiving||m.clock>=.5)&&!soundedResult){soundedResult=true;sound.play(m.rules.outcome==='touchdown'&&!m.receiving?'touchdown':'result');}
 const note=['snap','handoff','result','change'].includes(p);show('#play-note',note&&!m.selected&&!(p==='result'&&m.clock<.5&&!m.receiving));show('#note-next',false);$('#note-detail').textContent='';
 if(p==='snap'||p==='handoff'){$('#note-kicker').textContent=p==='snap'?'지금, 플레이 시작!':'플레이 진행 중';$('#note-title').textContent=p==='snap'?'스냅 · 센터 → 쿼터백':'핸드오프 · 쿼터백 → 러닝백';$('#note-copy').textContent=p==='snap'?(off?'센터가 쿼터백에게 공을 보냈어. 공이 호두에게 오면 출발할 수 있어.':'센터가 뒤로 공을 보내고 수비를 막으러 가.'):off?'공을 직접 건네는 중… 받은 다음 방향키로 출발!':'콩이 피칸에게 건네는 중 · 받자마자 막으러 출발!';}
 if(p==='result'){const f=resultCopy(m);$('#note-kicker').textContent=m.receiving?'FIRST PASS':m.trial?'TRAINING RUN':m.mode==='practice'?'3대3 연습 결과':m.firstLesson?'처음 만난 경기 규칙':'PLAY RESULT';$('#note-title').textContent=f.title;$('#note-copy').textContent=f.text+(!off&&m.mode==='practice'&&m.rules.outcome==='touchdown'?'\n피칸 옆으로 가면 늦어. 진행 방향 앞을 먼저 막아야 해.':'');$('#note-detail').textContent=f.detail;show('#note-next',(!m.receiving||m.receiving.caught||m.clock>=1)&&(m.mode==='practice'||m.firstLesson||!m.lesson||m.trial));$('#note-next').textContent=m.receiving?(m.receiving.caught?'보리와 이야기하기 →':'다시 패스 받아보기 →'):m.trial?'성장 결과 보기 →':m.mode==='practice'?(['continue','first_down'].includes(m.rules.outcome)?(off?`${5-m.rules.chances}번째 시도 준비 →`:'계속 수비하기 →'):(off?'수비로 교대하기 →':'호두 성장시키기 →')):'계속 →';}
 if(m.awaitingRun){$('#live-cue').textContent=awaitingRunCue({offense:off,receiving:!!m.receiving,held:held.size>0});$('#run-start').textContent=m.receiving?'빈 곳으로 뛰기 →':off?'공 받았어 · 달리기 →':'공 든 상대 막기 →';}
 if(p==='change'){$('#note-kicker').textContent='MINI MATCH';$('#note-title').textContent=m.drive%2===0?'다시, 우리 공격!':'이번엔 호두가 막을 차례';$('#note-copy').textContent=m.mode==='practice'?'막는 쪽을 알아야 잘 피하거든. 이번엔 피칸(공 든 상대)의 앞길을 막아봐!':'미니경기 규칙: 새 공격권은 양 팀 모두 50야드에서 시작해.';$('#note-detail').textContent='같은 선수들이 공수를 바꿔 연습해요';show('#note-next',true);$('#note-next').textContent=m.mode==='practice'?'수비 준비 →':'다음 공격권으로 →';}
 if(p==='summary'){$('#summary-title').textContent=m.score[0]>m.score[1]?'우리 팀의 첫 승리!':m.score[0]===m.score[1]?'팽팽했던 첫 경기.':'다음엔, 한 발 더.';$('#summary-copy').textContent=`우리 ${m.score[0]} : ${m.score[1]} 상대 · 양 팀 공격권 두 차례 종료 · ${Math.floor(m.matchSeconds/60)}분 ${Math.round(m.matchSeconds%60)}초`;$('#stat-yards').textContent=Math.round(m.yards);$('#stat-firsts').textContent=m.firstDowns;$('#stat-blocks').textContent=m.blocks;$('#team-response').textContent=m.blocks?'쿼터백: “내가 건넨 공을 네가 옮겼어. 다음에도 함께 뛰자.”':'호두: “어디로 달려야 할지, 조금은 알 것 같아.”';$('#summary-next').textContent=m.training?'훈련 효과 다시 확인 →':'다음 경기를 위한 훈련 →';}
 if(p==='training')$('#training-context').textContent=m.mode==='practice'?`공격 · ${Math.round(m.yards*10)/10}야드 이동. ${m.blocks?'몬드가 수비를 막아줬어.':''}\n수비 · ${m.tackles?'호두가 직접 피칸(공 든 상대)을 멈췄어!':m.history.at(-1)?.result==='touchdown'?'피칸(공 든 상대)이 끝 구역에 도착했어. 다음엔 앞길을 막아보자.':'팀과 함께 상대의 공격을 막아봤어.'}\n어떤 강점을 키워 다시 달릴까?`:`${Math.floor(m.elapsed/60)}분 ${Math.round(m.elapsed%60)}초의 실제 달리기에서 ${m.plays}번 달려 ${Math.round(m.yards)}야드 전진했어. ${m.firstDowns}번 공격 기회를 이어갔고. 다음에는 어떤 강점을 키울까?`;
 if(p==='trained'){show('#coach-invitation',true);$('#try-growth').textContent='같은 공격에서 성장 확인하기 →';const speed=m.training==='speed';$('#growth-title').textContent=speed?'호두의 발걸음이 빨라졌어.':'호두의 발끝이 가벼워졌어.';$('#growth-copy').textContent=speed?'주력 훈련 완료 · 빈 공간에서 속도를 내봐.':'방향 전환 훈련 완료 · 수비 앞에서 좌우로 꺾어봐.';$('#growth-value').textContent=speed?'9 → 10.8 야드/초':'좌우 전환 0.4 → 0.2초';}
 show('#trial-next',p==='trial_done'&&m.mode==='practice');show('#replay',p==='trial_done'&&m.mode!=='practice');
 if(p==='trial_done'){$('#trial-copy').textContent=(m.training==='speed'?'주력 +20%를 적용한 호두로 뛰었어.':'좌우 전환 반응이 빨라진 호두로 뛰었어.')+` 실제 달린 시간 ${(m.baseline?.seconds??0).toFixed(1)}초 → ${m.playTime.toFixed(1)}초. 경로에 따라 달라져.`;$('#before-gain').textContent=`${Math.round((m.baseline?.gain??0)*10)/10}야드`;$('#after-gain').textContent=`${Math.round(m.trialResult.gain*10)/10}야드`;}
 if(p==='receiving_done'){$('#pass-result-title').textContent=m.rules.outcome==='touchdown'?'우리 둘이 만든 터치다운!':'처음으로, 패스가 이어졌어.';$('#pass-result-copy').textContent=`보리: “네가 빈 곳으로 뛰어줘서 던질 수 있었어.”\n공을 받은 뒤 ${Math.max(0,Math.round((m.receiving.catchZ-m.rules.spotZ)/YARD*10)/10)}야드 전진했어. 다음엔 다른 길로도 뛰어보자.`;}
 show('#review-positions', !m.receiving&&p==='formation'&&!m.selected&&!m.roleIntro);
 renderPassReview();
 card();
 positionIntroduction();
 // [I3-B1,B2] Waiting explains all six jobs; live play keeps the existing focus.
 const assignments=m.awaitingRun?waitAssignments({offense:off,receiving:!!m.receiving}):null;
 for(const c of CAST){
  const el=tags.get(c.id),lesson=roleLesson(m,c.id);el.disabled=p!=='formation'||!!m.roleIntro;
  el.setAttribute('aria-label',`${c.id==='rival'&&!off?'피칸(공 든 상대)':c.name} ${lesson.name} 보기`);
  el.classList.toggle('selected',m.selected===c.id);
  const blockingId=off?'block':'safety';
  const role=m.blockEngaged&&c.id===blockingId?'블로킹 중':p==='live'&&c.id===(off?'qb':'edge')?(m.receiving?(m.receiving.stage==='route'?'호두에게 패스 준비':'패스 전달'):'전달 완료 · 길 비켜주기'):lesson.label;
  const name=c.team==='home'?c.name:`${c.name} ${c.number}`;
  const detail=assignments?assignments[c.id]:c.id==='rival'&&p!=='formation'?(off?'':'공 든 상대'):p==='formation'?role:c.id==='hodu'?'':role;
  const content=`<b>${name}</b>${detail}`;
  // Do not replace localized text every frame; bounds must measure its displayed language.
  if(el.dataset.content!==content){el.innerHTML=content;el.dataset.content=content;}
 }
}
function renderPassReview(){
 const review=m.receiving?.review,visible=m.phase==='result'&&review&&!m.receiving.caught;
 show('#pass-review',!!visible);if(!visible)return;
 $('#pass-review figcaption').textContent=review.blocked?'지나온 길 · 수비는 패스가 막힌 순간의 위치':'지나온 길 · 플레이가 끝난 순간의 선수 위치';
 const x=v=>60+v*5,z=v=>12+(v+20)*6;
 const path=review.trace.map((a,i)=>`${i?'L':'M'}${x(a.x).toFixed(1)},${z(a.z).toFixed(1)}`).join(' ');
 $('#review-route').setAttribute('d',path);
 const actors=review.blocked?.actors??review.actors;
 $('#review-players').innerHTML=actors.map(a=>`<circle cx="${x(a.x)}" cy="${z(a.z)}" r="${a.id==='hodu'?4:3}" fill="${['hodu','qb','block'].includes(a.id)?'#cf7459':'#557f88'}"/><text x="${x(a.x)+4}" y="${z(a.z)-4}" font-size="7" fill="#284d3e">${CAST.find(c=>c.id===a.id).number}</text>`).join('');
 const blocked=review.blocked?.point;$('#review-blocked').setAttribute('visibility',blocked?'visible':'hidden');
 if(blocked){$('#review-blocked').setAttribute('cx',x(blocked.x));$('#review-blocked').setAttribute('cy',z(blocked.z));}
}
function position(el,x,y,z,visible,keepOnscreen=false){const p=new THREE.Vector3(x,y,z).project(camera),px=(p.x*.5+.5)*innerWidth,py=(-p.y*.5+.5)*innerHeight;el.style.left=px+'px';el.style.top=py+'px';el.classList.toggle('hidden',!visible||py<90||py>innerHeight-135||px<30||px>innerWidth-30);
 // [I3-A5] Keep the full ready-circle sentence readable near a phone's sideline.
 if(keepOnscreen&&!el.classList.contains('hidden')){const half=(el.offsetWidth||0)/2;el.style.left=Math.max(12+half,Math.min(innerWidth-12-half,px))+'px';}}
// [I3-B2] Move only visible DOM tags, downward, for at most three passes.
function separateWaitTags(){
 const visible=[...tags.values()].filter(el=>!el.classList.contains('hidden'));
 for(let pass=0;pass<3;pass++){
  visible.sort((a,b)=>a.getBoundingClientRect().top-b.getBoundingClientRect().top);
  let moved=false;
  for(let i=1;i<visible.length;i++)for(let j=0;j<i;j++){
   const above=visible[j].getBoundingClientRect(),current=visible[i].getBoundingClientRect();
   if(current.left<above.right&&current.right>above.left&&current.top<above.bottom&&current.bottom>above.top){
    visible[i].style.top=`${parseFloat(visible[i].style.top)+above.bottom-current.top+4}px`;moved=true;
   }
  }
  if(!moved)break;
 }
}
function render(dt){
 const off=m.rules.direction<0,p=m.phase,r=runner(m),hero=getActor(m,'hodu'),story=p==='story',modal=['summary','training','trained','trial_done','receiving_done'].includes(p),mobile=innerWidth<650;
 let target;
 if(story){const a=getActor(m,stories[m.story].focus);target=new THREE.Vector3(a.x,.9,a.z);}
 else if(p==='result'&&m.clock<.5&&!m.receiving){const contact=getActor(m,m.history.at(-1)?.tackler)||r;target=new THREE.Vector3((contact.x+r.x)/2,.5,(contact.z+r.z)/2+1);}
 else target=new THREE.Vector3(['formation','live','snap','handoff'].includes(p)?hero.x*.8:0,.4,off?r.z-2:(r.z+hero.z)/2+1);
 look.lerp(target,reduced?1:1-Math.exp(-dt*5));
 const size=story?8:mobile?20:18;
 const aspect=innerWidth/innerHeight;camera.left=-size*aspect/2;camera.right=size*aspect/2;camera.top=size/2;camera.bottom=-size/2;camera.updateProjectionMatrix();
 camera.position.copy(look).add(story?new THREE.Vector3(3,3,8):new THREE.Vector3(0,22,22));camera.lookAt(look);camera.updateMatrixWorld();
 // [A5] Fit the complete formation below its guidance, without moving any actor.
 if(p==='formation'&&!m.roleIntro){
  const points=m.actors.flatMap(a=>[0,3.5].map(y=>new THREE.Vector3(a.x,y,a.z).project(camera)));
  const minX=Math.min(...points.map(v=>v.x)),maxX=Math.max(...points.map(v=>v.x)),minY=Math.min(...points.map(v=>v.y)),maxY=Math.max(...points.map(v=>v.y));
  const top=mobile?(m.receiving?305:260):220,bottom=innerHeight-145,left=55,right=innerWidth-(mobile?85:120); // [A5] Leave room for the full mobile tag above its anchor.
  const scale=Math.min(1,2*(right-left)/innerWidth/(maxX-minX),2*(bottom-top)/innerHeight/(maxY-minY));
  camera.projectionMatrix.elements[0]*=scale;camera.projectionMatrix.elements[5]*=scale;
  camera.projectionMatrix.elements[12]=(left+right)/innerWidth-1-(minX+maxX)*scale/2;
  camera.projectionMatrix.elements[13]=1-(top+bottom)/innerHeight-(minY+maxY)*scale/2;
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
 }
 for(const a of m.actors){const c=models[a.id];c.root.visible=!story||a.id===stories[m.story].focus;c.root.position.set(a.x,.12,a.z);c.face=story?0:a.facing;c.football.visible=m.ballOwner===a.id;const moved=c.lastPosition&&dt>0?Math.hypot(a.x-c.lastPosition.x,a.z-c.lastPosition.z)/dt:0;c.lastPosition={x:a.x,z:a.z};const actualSpeed=['live','formation','snap','handoff'].includes(p)?Math.min(moved,6):0;animateCharacter(c,dt,actualSpeed,absolute,p==='result'&&m.rules.outcome==='touchdown'&&a.id===r.id,reduced);if(a.mode==='windup'&&p==='live'){c.body.rotation.x=.5;c.body.position.y=-.3;c.arms.forEach(arm=>arm.rotation.x=-.8);groundPose(c);}
  if(a.mode==='lunge'&&p==='live'){c.body.rotation.x=.85;c.arms.forEach(arm=>arm.rotation.x=-1.5);groundPose(c);}
  if(a.mode==='recover'&&p==='live')missedTacklePose(c,a.clock,(m.mode==='practice' && off) ? .65 : .8);
  if(m.blockEngaged&&['snap','handoff','live'].includes(p)&&[off?'block':'safety',off?'edge':'block'].includes(a.id)){c.body.rotation.x=-.18;c.arms.forEach(arm=>{arm.rotation.x=-1.05;arm.userData.elbow.rotation.x=-.15;});}
  if(!off&&p==='live'&&a.id===r.id&&m.defenseCut&&m.playTime<m.defenseCut.starts){c.body.rotation.z=-Math.sign(m.defenseCut.x-a.x)*.22;c.body.rotation.x=.16;}
  if(p==='snap'&&a.id===(off?'block':'safety')&&m.clock<.55){c.body.rotation.x=-.45;c.arms.forEach(arm=>{arm.rotation.x=-.7;});}
  if(p==='handoff'&&[off?'qb':'edge',r.id].includes(a.id)){
   const other=a.id===r.id?getActor(m,off?'qb':'edge'):r;
   c.face=Math.atan2(other.x-a.x,other.z-a.z);c.root.rotation.y=c.face;
   c.arms.forEach(arm=>{arm.rotation.x=-1;arm.userData.elbow.rotation.x=-.2;});
  }
  if(['snap','handoff'].includes(p))c.football.visible=false;
  position(tags.get(a.id),a.x,2.8,a.z,!story&&!modal&&(p==='formation'||['snap','handoff'].includes(p)||p==='live'&&(m.awaitingRun||(off?['hodu',m.blockEngaged?'block':'rival']:['hodu','rival']).includes(a.id))));}
 if(m.awaitingRun)separateWaitTags();
 // [U10] The review and next formation use the same blue line at the stopped ball.
 const reviewSpot=p==='result'&&!m.trial&&!m.receiving&&['continue','first_down'].includes(m.rules.outcome)&&m.clock>=.5;
 centerLine.position.z=reviewSpot?m.rules.spotZ:m.rules.playStartZ;targetLine.position.z=m.rules.targetZ;centerLine.visible=!story&&!modal&&p!=='change'&&(p!=='result'||reviewSpot);targetLine.visible=centerLine.visible&&!m.receiving&&p!=='result';
 // Keep the introduced player in the open area above the dialogue, including
 // narrow screens. Adjust the orthographic framing, not the player's position.
 if(story){
  const a=getActor(m,stories[m.story].focus),panel=$('#story').getBoundingClientRect();
  const top=165,bottom=Math.max(top+100,panel.top-16),height=bottom-top;
  const portraitSize=Math.max(8,2.9*innerHeight/height);
  camera.left=-portraitSize*aspect/2;camera.right=portraitSize*aspect/2;camera.top=portraitSize/2;camera.bottom=-portraitSize/2;camera.updateProjectionMatrix();
  const portrait=new THREE.Vector3(a.x,1.3,a.z).project(camera);
  camera.projectionMatrix.elements[12]-=portrait.x;
  camera.projectionMatrix.elements[13]+=1-(top+bottom)/innerHeight-portrait.y;
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
 }
 readyRing.visible=p==='formation'&&!m.selected;const rz=off?m.ready.z:m.rules.playStartZ+m.rules.direction*4;readyRing.position.set(m.ready.x,.14,rz);readyRing.scale.setScalar(1+.08*Math.sin(absolute*3));
 position($('#ready-tag'),m.ready.x,.7,rz,readyRing.visible,true);position($('#target-tag'),4.8,.4,m.rules.targetZ,!story&&!modal&&!m.receiving&&p!=='result'&&p!=='change');
 interceptRing.visible=!off&&p==='live'&&!m.roleIntro&&!m.selected;const interception=defenseHintTarget(m);interceptRing.position.set(interception.x,.16,interception.z);
 for(const {id,mesh} of threatRings){const a=getActor(m,id);mesh.visible=off&&!m.receiving&&p==='live'&&a.mode==='windup';mesh.position.set(a.x,.16,a.z);}
 const center=getActor(m,off?'block':'safety');
 const ballPos=new THREE.Vector3(center.x,.45,center.z);
 if(p==='snap'){const q=getActor(m,off?'qb':'edge'),t=Math.min(1,m.clock/.55);ballPos.lerp(new THREE.Vector3(q.x,1.2,q.z),t);}
 else if(m.ballOwner&&m.ballOwner!=='line'){const a=getActor(m,m.ballOwner);ballPos.set(a.x,1.1,a.z);}
 looseBall.visible=['formation','snap','handoff'].includes(p);looseBall.position.copy(ballPos);looseBall.rotation.z=absolute*5;
 if(p==='handoff'){models[off?'qb':'edge'].football.visible=false;const q=getActor(m,off?'qb':'edge');looseBall.position.set(q.x+(r.x-q.x)*Math.min(1,m.clock/1.2),1.1,q.z+(r.z-q.z)*Math.min(1,m.clock/1.2));}
 if(m.receiving){
  const pass=m.receiving;
  if(pass.stage==='flight'){
   const ball=passBallPosition(pass);looseBall.visible=true;looseBall.position.set(ball.x,ball.y,ball.z);
   models.qb.arms[0].rotation.x=-2.2;
  }else if(pass.reason==='incomplete'&&p==='result'){
   looseBall.visible=true;looseBall.position.set(pass.target.x,.18,pass.target.z);
  }
  if(pass.caught&&pass.catchTime<.35&&p==='live')models.hodu.arms.forEach(arm=>{arm.rotation.x=-1.4;});
 }
 const carrier=m.ballOwner&&m.ballOwner!=='line'?getActor(m,m.ballOwner):null;
 ballRing.visible=['live','result'].includes(p)&&!!carrier;ballRing.position.set(carrier?.x??r.x,.13,carrier?.z??r.z);
 catchRing.visible=!!m.receiving&&m.receiving.stage==='flight'&&p==='live';
 if(catchRing.visible)catchRing.position.set(m.receiving.target.x,.16,m.receiving.target.z);

 openRing.visible=!!m.receiving&&m.receiving.attempt>=2&&m.receiving.stage==='route'&&['formation','live'].includes(p)&&!m.selected;
 if(openRing.visible){const hint=receivingHintTarget(m);openRing.position.set(hint.x,.17,hint.z);}
 laneGlow.visible=off&&!m.receiving&&m.blockEngaged&&p==='live';
 const block=getActor(m,'block');laneGlow.position.set(block.x+1.25,.14,block.z-1);
 position($('#lane-tag'),block.x+1.25,.35,block.z-2,laneGlow.visible);
 // [A5] Separate the lane caption from the blocker's projected player tag.
 if(laneGlow.visible){const lane=$('#lane-tag'),tag=tags.get('block'),a=lane.getBoundingClientRect(),b=tag.getBoundingClientRect();if(a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top)lane.style.top=`${b.bottom+a.height+8}px`;}
 attackArrow.visible=off&&!m.receiving&&['formation','live'].includes(p)&&!m.selected&&!m.roleIntro;
 attackArrow.position.set(r.x+1.5,.2,r.z-.5);
 $('#mini-dots').innerHTML=m.actors.map(a=>`<circle cx="${40+a.x/FIELD.width*80}" cy="${90+a.z/48*180}" r="${a.id==='hodu'?3:2}" fill="${CAST.find(c=>c.id===a.id).team==='home'?'#f8c1a5':'#c8e0df'}"/>`).join('');$('#mini-target').setAttribute('visibility',m.receiving?'hidden':'visible');$('#mini-target').setAttribute('d',`M0 ${90+m.rules.targetZ/48*180}H80`);const tracked=m.receiving?.stage==='flight'?passBallPosition(m.receiving):carrier??center;$('#mini-ball').setAttribute('cx',40+tracked.x/FIELD.width*80);$('#mini-ball').setAttribute('cy',90+tracked.z/48*180);
 controlRing.visible=!story&&!modal;controlRing.position.set(hero.x,.17,hero.z);
 controlRing.scale.setScalar(m.awaitingRun?awaitingRunScale((performance.now()-(runWait?.since??performance.now()))/1000,reduced):1);
 sidestepState=sidestepCue(sidestepState,{chapter:'team',offense:off,trial:!!m.trial,receiving:!!m.receiving,plays:m.plays,active:p==='live'&&!m.awaitingRun,hero,defenders:m.actors.filter(a=>['rival','edge','safety'].includes(a.id)).map(a=>({...a,phase:a.mode})),left:-FIELD.width/2,right:FIELD.width/2});
 renderSidestepArrow(sidestepArrow,sidestepState,hero,!teamPaused&&!m.roleIntro&&!m.selected,1.4);
 contactDebug?.update(m.actors.map(a=>({...a,radius:BODY_DIAMETER/2})));

 const spot=teamSituation(m).spotZ; // [U10] Unlike the camera, this full-field reference never recenters.
 $('#mini-spot').setAttribute('visibility',!m.trial&&!m.receiving&&p!=='change'?'visible':'hidden');$('#mini-spot').setAttribute('d',`M0 ${90+spot/48*180}H80`);
 const owner=getActor(m,m.ballOwner);carrierDiamond.visible=!story&&!modal&&!!owner;
 if(owner)carrierDiamond.position.set(owner.x,2.85,owner.z);
 if(looseBall.visible&&!story&&!modal){carrierDiamond.visible=true;carrierDiamond.position.copy(looseBall.position).add(new THREE.Vector3(0,.7,0));}
 if(!m.roleIntro)ballRing.visible=false;
 if(m.roleIntro) {
  controlRing.visible=carrierDiamond.visible=false;
  centerLine.visible=targetLine.visible=readyRing.visible=false;
  for(const element of tags.values())element.classList.add('hidden');
  show('#ready-tag',false);show('#target-tag',false);
  renderPositionDemo({match:m,models,camera,renderer,scene,ring:ballRing,ball:looseBall,attackArrow,dt,reduced});
 } else {
  renderer.setViewport(0,0,innerWidth,innerHeight);
  renderer.render(scene,camera);
 }
 recordFrame();
}
function resize(){renderer.setSize(innerWidth,innerHeight);}addEventListener('resize',resize);resize();
let recorder=null,recording=false,chunks=[],recordCanvas=null,recordContext=null,recordUrl=null;
if(new URLSearchParams(location.search).has('record'))show('#record-controls',true);
$('#record').onclick=()=>{if(recording){stopRecording();return;}try{recordCanvas=document.createElement('canvas');recordCanvas.width=960;recordCanvas.height=720;recordContext=recordCanvas.getContext('2d');chunks=[];const type=MediaRecorder.isTypeSupported('video/webm;codecs=vp9')?'video/webm;codecs=vp9':'video/webm';recorder=new MediaRecorder(recordCanvas.captureStream(24),{mimeType:type,videoBitsPerSecond:2500000});recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};recorder.onstop=()=>{if(recordUrl)URL.revokeObjectURL(recordUrl);recordUrl=URL.createObjectURL(new Blob(chunks,{type:'video/webm'}));$('#record-download').href=recordUrl;show('#record-download',true);recorder.stream.getTracks().forEach(t=>t.stop());};recorder.start(500);recording=true;$('#record').textContent='녹화 끝내기';}catch{$('#record').textContent='이 브라우저는 녹화를 지원하지 않아요';}};
function stopRecording(){if(!recording)return;recording=false;recorder.stop();$('#record').textContent='플레이 녹화 시작';}
function recordFrame(){if(!recording)return;const g=recordContext;g.fillStyle='#efecdf';g.fillRect(0,0,960,720);const canvas=renderer.domElement;g.drawImage(canvas,0,0,960,720);g.fillStyle='#fff9eeef';g.fillRect(0,0,960,65);g.fillRect(0,590,960,130);g.fillStyle='#30483e';g.font='bold 22px Arial';g.fillText(`HODU · 우리 ${m.score[0]} : ${m.score[1]} 상대`,25,40);g.font='18px Arial';const texts=m.phase==='story'?[stories[m.story].title,stories[m.story].copy]:m.phase==='result'?[resultCopy(m).title,resultCopy(m).text,resultCopy(m).detail]:m.phase==='training'?['훈련 선택', $('#training-context').textContent]:m.phase==='trained'?[$('#growth-title').textContent,$('#growth-value').textContent]:m.phase==='summary'?[$('#summary-title').textContent,$('#summary-copy').textContent]:m.selected?[$('#card-name').textContent,$('#card-role').textContent,$('#card-copy').textContent]:[$('#ownership').textContent,$('#down-distance').textContent,$('#live-cue').textContent];texts.flatMap(t=>t.split('\n')).slice(0,4).forEach((t,i)=>g.fillText(t,25,620+i*25,910));}
let seenEvasionEvents=0,lastEvasion=null,burstUntil=0;
function frame(now){
 if(spectating){last=now;requestAnimationFrame(frame);return;}
 sound.setFrame(now);sound.setScene({playing:['snap','handoff','live'].includes(m.phase)&&!m.roleIntro,paused:teamPaused,activity:m.phase==='live'&&!m.awaitingRun?1:0,progress:1-Math.abs(runner(m).z-m.rules.goalZ)/40,speed:m.phase==='live'&&!m.awaitingRun?Math.hypot(getActor(m,'hodu').vx,getActor(m,'hodu').vz):0,time:m.playTime,point:getActor(m,'hodu')});const dt=document.hidden||teamPaused?0:Math.min((now-last)/1000,.1);last=now;absolute+=dt;observeRunWait();stepTeamMatch(m,input(),dt);observeRunWait();
 if(m.evasion!==lastEvasion){lastEvasion=m.evasion;seenEvasionEvents=0;}
 for(const event of m.evasion.events.slice(seenEvasionEvents)){sound.play(event.type,{defender:event.defender,point:getActor(m,event.defender),slowDuration:EVASION.slowDuration,slowScale:EVASION.slowScale,sim:event.time});$('#team-burst').textContent=event.type==='juke'?'JUKE!':'잘 피했어';burstUntil=absolute+(event.type==='juke'?.7:.35);}
 seenEvasionEvents=m.evasion.events.length;show('#team-burst',absolute<burstUntil&&!teamPaused);
 ui();render(dt);show('#loading',false);requestAnimationFrame(frame);}requestAnimationFrame(frame);
