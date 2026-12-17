import './i18n.mjs';
import {startFoundation} from './foundation.mjs';
import {renderExperience,evasionExperience,wireExperience,SIGNALS,sidestepCue,createSidestepArrow,renderSidestepArrow,createContactDebug} from './experience.mjs';
import {releaseLabel} from './release.mjs';
// [L3] Use the same yard scale as the football chapters.
import {YARD} from './rules.mjs';
import {groundPose,missedTacklePose} from './grounded-poses.mjs';
import {STORY_KEY,loadHandoff,jukeHandoff,handoffURL} from './story-flow.mjs';
import * as THREE from './vendor/three.module.js';
import {createCharacter,animateCharacter} from './characters.mjs';
import {BUILD,COURSE,settings,createJuke,startJuke,stepJuke,canRestart,failureCopy,runRecord,createSession,recordRun,recordRestart,compareLastRuns} from './juke-model.mjs';
import {sound} from './audio.mjs';
// [I3-B1] Display names only; the lab and telemetry retain their numbered labels.
const OPPONENT_NAMES={54:'피칸',91:'콩',21:'밤'};
const $=s=>document.querySelector(s),show=(s,yes)=>$(s).hidden=!yes,reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const params=new URLSearchParams(location.search),keys=new Set(),touch=new Map();
const connected=params.get('lab')!=='1',inheritedHandoff=loadHandoff(key=>sessionStorage.getItem(key),location.hash);
// [P0] Funnel events and saved chapter for the connected story only.
const foundation=startFoundation(connected?'evasion':'evasion_lab');
let chapterAttempts=0,leaving=false;
// [I3-A4] Record exposure, while retaining this page's visible hint until dismissed.
let soundHintAvailable=true,soundHintVisible=false;
try{soundHintAvailable=localStorage.getItem('hodu-sound-hint-seen')!=='1';}catch{}
const STORAGE='hodu-juke-lab-1';let session=createSession(),storageOK=true;
try{const saved=JSON.parse(localStorage.getItem(STORAGE)||'null');if(saved?.build===BUILD&&Array.isArray(saved.runs)&&Array.isArray(saved.restarts)&&Array.isArray(saved.pauses)&&Number.isFinite(saved.totalAttempts))session=saved;}catch{storageOK=false;}
let spectating=false,spectatorStartedAt=0;
let config=settings({autoForward:params.get('auto')==='1',feedback:params.get('feedback')!=='0'}),m=createJuke(config),paused=false,tuning=false,logged=false,readyAt=null,eventCursor=0,notice=null,shake=0,crowd=0,absolute=0,last=performance.now();
m.context=connected?'story':'lab';
const scene=new THREE.Scene();scene.background=new THREE.Color('#eeecdf');scene.fog=new THREE.Fog('#eeecdf',46,100);
let renderer;
try{renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});}catch(e){show('#loading',false);show('#error',true);throw e;}
renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;$('#pitch').appendChild(renderer.domElement);
const camera=new THREE.OrthographicCamera(-10,10,10,-10,.1,140),look=new THREE.Vector3(0,0,10);
scene.add(new THREE.HemisphereLight('#fff3d2','#4b7557',2));const sun=new THREE.DirectionalLight('#ffe7b6',2.8);sun.position.set(-14,24,18);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-30,right:30,top:36,bottom:-48,far:100});sun.shadow.normalBias=.04;scene.add(sun);
const materials=new Map();function mat(color){if(!materials.has(color))materials.set(color,new THREE.MeshStandardMaterial({color,roughness:.9}));return materials.get(color);}
function box(color,x,y,z,w,h,d,parent=scene){const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(color));mesh.position.set(x,y,z);mesh.receiveShadow=true;parent.add(mesh);return mesh;}
box('#233f30',0,-.3,-12,27,.5,68);box('#91ab7e',0,-.05,-12,15,.2,64);
for(let z=-44;z<20;z+=4)box((z/4)%2?'#99b486':'#91ad7e',0,.06,z+2,15,.02,4);
box('#a95636',0,.08,-43,15,.02,4);for(const x of [-7.5,7.5])box('#e3d9a9',x,.1,-12,.08,.02,64);
for(let z=-40;z<=16;z+=4){for(const x of [-6.7,6.7])box('#d8d3a2',x,.1,z,.7,.02,.06);box('#d8d3a2',0,.1,z,.4,.02,.04);}
box('#edcd7c',0,.105,COURSE.goal,15,.02,.12);
function textOnField(text,x,z,size,color='#efe2ba'){const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;const ctx=canvas.getContext('2d');ctx.fillStyle=color;ctx.font='900 84px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,256,64);const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;const mesh=new THREE.Mesh(new THREE.PlaneGeometry(size,size/4),new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}));mesh.rotation.x=-Math.PI/2;mesh.position.set(x,.13,z);scene.add(mesh);}
textOnField('HODU',0,-43,10);textOnField('ONE MORE RUN',0,17,10);
const fans=[];for(const side of [-1,1])for(let z=-43;z<20;z+=2.3){box('#30533d',side*10.3,.1,z,4,.4,2.2);for(let row=0;row<2;row++){const mesh=new THREE.Mesh(new THREE.SphereGeometry(.22,6,5),mat(['#e3b571','#d9d7b0','#a87951'][Math.abs(Math.round(z+row))%3]));mesh.position.set(side*(9+row*.8),.6,z);scene.add(mesh);fans.push({mesh,base:.6,seed:z+row});}}
const hero=createCharacter(scene,{size:.88,number:'13',jersey:'#ece2c2',pants:'#725238',helmet:'#805638',skin:'#efbc93'});hero.football.visible=true;
const defenders=m.defenders.map(d=>createCharacter(scene,{size:.88,number:d.id,jersey:d.id==='54'?'#91452f':'#456e74',helmet:d.id==='54'?'#b7804a':'#a6b7a1',pants:'#ddd4b8'}));defenders.forEach(c=>c.football.visible=false);
function ring(radius,color,opacity){const r=new THREE.Mesh(new THREE.RingGeometry(radius-.045,radius,48),new THREE.MeshBasicMaterial({color,transparent:true,opacity,side:THREE.DoubleSide,depthWrite:false}));r.rotation.x=-Math.PI/2;r.position.y=.16;scene.add(r);return r;}
const carrierDiamond=new THREE.Mesh(new THREE.OctahedronGeometry(.22),new THREE.MeshBasicMaterial({color:SIGNALS.ball}));scene.add(carrierDiamond);
const playerRing=ring(.66,SIGNALS.player,.95),commitRing=ring(.63,'#faf0c9',.6),warningRings=m.defenders.map(()=>ring(.85,SIGNALS.warning,.85));
const reviewLine=box('#e7b95f',0,.15,0,.10,.02,2.8);reviewLine.material=new THREE.MeshBasicMaterial({color:'#e7b95f',transparent:true,opacity:.65});
const marks=m.defenders.map(()=>{const group=new THREE.Group();for(const x of [-.27,.27]){const mark=box('#d6bc81',x,.15,0,.18,.02,.5,group);mark.material=new THREE.MeshBasicMaterial({color:'#d6bc81',transparent:true,opacity:.7});}scene.add(group);group.visible=false;return group;});
const sidestepArrow=createSidestepArrow(THREE,scene),contactDebug=createContactDebug(THREE,scene,location.search);let sidestepState=null;
function clearInput(){keys.clear();touch.clear();for(const b of document.querySelectorAll('[data-dir]'))b.classList.remove('pressed');}
function input(){const values=[...touch.values()],has=(code,dir)=>keys.has(code)||values.includes(dir);return {x:Number(has('ArrowRight','right')||keys.has('KeyD'))-Number(has('ArrowLeft','left')||keys.has('KeyA')),z:Number(has('ArrowDown','down')||keys.has('KeyS'))-Number(has('ArrowUp','up')||keys.has('KeyW'))};}
function save(){try{localStorage.setItem(STORAGE,JSON.stringify(session));storageOK=true;}catch{storageOK=false;}$('#storage-note').textContent=storageOK?'기록은 이 브라우저에만 저장돼. 서버로 보내지 않아.':'브라우저 저장이 불가능해. 페이지를 닫기 전에 기록을 내려받아줘.';}
function begin(restart=false){if(restart&&!canRestart(m))return;if(restart&&readyAt!==null)recordRestart(session,readyAt,performance.now());m=createJuke(config);m.context=connected?'story':'lab';startJuke(m);paused=false;logged=false;readyAt=null;eventCursor=0;notice=null;shake=0;crowd=0;look.set(0,0,10);for(const c of [hero,...defenders]){c.body.rotation.set(0,0,0);c.body.position.y=0;c.phase=0;}hero.root.rotation.y=Math.PI;defenders.forEach(c=>c.root.rotation.y=0);clearInput();sound.unlock();sound.play('snap');save();updateUI();}
$('#start').onclick=()=>begin();$('#restart').onclick=()=>begin(true);
$('#continue-story').onclick=()=>{if(!connected||leaving)return;const handoff=jukeHandoff(inheritedHandoff,m,chapterAttempts);if(!handoff)return;leaving=true;clearInput();save();try{sessionStorage.setItem(STORY_KEY,JSON.stringify(handoff));}catch{}foundation.progress.saveChapter(handoff);foundation.milestone('evasion_done',{outcome:m.outcome,attempts:chapterAttempts});location.assign(handoffURL(handoff));};
addEventListener('pageshow',event=>{if(event.persisted){leaving=false;clearInput();}});
function pause(value){if(m.phase!=='running'||paused===value)return;paused=value;syncExperiencePause();clearInput();session.pauses.push({attempt:session.totalAttempts+1,sim:m.time,wall:m.wall,paused:value,at:new Date().toISOString()});if(session.pauses.length>200)session.pauses.shift();save();updateUI();}
$('#pause').onclick=()=>pause(true);$('#resume').onclick=()=>pause(false);
sound.bind({document,project:point=>new THREE.Vector3(point.x,1,point.z).project(camera).x});
$('#sound-hint-enable').onclick=()=>{if(!sound.isEnabled())$('#sound').onclick();soundHintVisible=false;updateUI();};
for(const button of document.querySelectorAll('[data-dir]')){button.addEventListener('pointerdown',e=>{if(m.phase!=='running'||paused||tuning)return;e.preventDefault();button.setPointerCapture(e.pointerId);touch.set(e.pointerId,button.dataset.dir);button.classList.add('pressed');});for(const type of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(type,e=>{touch.delete(e.pointerId);button.classList.toggle('pressed',[...touch.values()].includes(button.dataset.dir));});}
function fillSettings(){for(const element of $('#tune-form').elements)if(element.name&&config[element.name]!==undefined)element.value=String(config[element.name]);}
function toggleTuning(open){if(tuning!==open&&m.phase==='running'){session.pauses.push({attempt:session.totalAttempts+1,sim:m.time,wall:m.wall,paused:open,reason:'tuning',at:new Date().toISOString()});if(session.pauses.length>200)session.pauses.shift();save();}tuning=open;show('#tuning',open);show('#tune-toggle',true);clearInput();if(open){fillSettings();$('#tune-close').focus();}else $('#tune-toggle').focus();updateUI();}
$('#tune-toggle').onclick=()=>toggleTuning(!tuning);$('#tune-close').onclick=()=>toggleTuning(false);show('#tune-toggle',params.get('tune')==='1');
$('#tune-form').onsubmit=e=>{e.preventDefault();const values={...config};for(const element of e.currentTarget.elements)if(element.name)values[element.name]=['autoForward','feedback'].includes(element.name)?element.value==='true':Number(element.value);if(m.started&&!logged){recordRun(session,{...m,outcome:'aborted_for_tuning'});logged=true;}config=settings(values);toggleTuning(false);begin();};
$('#defaults').onclick=()=>{config=settings();fillSettings();};
$('#export').onclick=()=>{save();const data={...session,inProgress:m.phase==='running'?runRecord(m):null,comparison:compareLastRuns(session)};const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='hodu-juke-test.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);};
addEventListener('keydown',e=>{const editing=/INPUT|SELECT|TEXTAREA/.test(e.target?.tagName);if(editing)return;
 if(e.code==='KeyT'&&!e.repeat){e.preventDefault();toggleTuning(!tuning);return;}if(e.code==='Escape'&&!e.repeat){if(tuning)toggleTuning(false);else pause(!paused);return;}
 if(tuning)return;if(e.code==='Enter'&&!e.repeat&&e.target?.tagName!=='BUTTON'){e.preventDefault();if(m.phase==='ready')begin();else if(paused)pause(false);else if(canRestart(m)){if(connected&&!retryFirst())$('#continue-story').onclick();else begin(true);}return;}
 if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyW','KeyA','KeyS','KeyD'].includes(e.code)){e.preventDefault();if(m.phase==='running'&&!paused&&(!e.repeat||keys.has(e.code)))keys.add(e.code);}
});addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>{if(spectating)return;clearInput();pause(true);});document.addEventListener('visibilitychange',()=>{if(document.hidden&&!spectating){clearInput();pause(true);save();}});
// [D4] Zero evasions invites another try; passing a defender keeps the existing next step.
function retryFirst(){return connected&&m.jukes+m.safe===0&&m.outcome!=='finish';}
function updateUI(){renderExperience(document,evasionExperience(m,paused));
 const hintEligible=m.phase==='ready'&&!tuning&&!sound.isEnabled();
 if(hintEligible&&soundHintAvailable){soundHintVisible=true;soundHintAvailable=false;try{localStorage.setItem('hodu-sound-hint-seen','1');}catch{}}
 if(!hintEligible)soundHintVisible=false;
 show('#sound-hint',hintEligible&&soundHintVisible);
 $('#app').classList.toggle('between-defenders',connected&&m.phase==='running'&&m.active>0&&m.defenders[m.active]?.phase==='waiting'); // [U4]
 $('#app').classList.toggle('encounter',m.phase==='running'&&(['windup','lunge','recover'].includes(m.defenders[m.active]?.phase)||connected&&m.active>0)); // [A4]
 const running=m.phase==='running',result=m.phase==='result',active=running&&!paused&&!tuning;
 $('#welcome-kicker').textContent=connected?'보리가 준비한 피하기 연습':"HODU'S JUKE LAB";$('#welcome-lead').innerHTML=connected?'먼저 피하고,<br>그다음 함께 뛰자.':'세 번의 태클.<br>네가 고르는 한순간.';$('#welcome-scope').textContent=connected?'보리: “한 번 부딪혀봐. 끝나면 우리 팀을 소개해줄게.”':'다운·성장 없이, 피하는 순간만 시험하는 짧은 연습.';show('#welcome',m.phase==='ready'&&!tuning);show('#hud',running&&!tuning);show('#controls',active);show('#pause',active);show('#paused',paused&&!tuning);show('#result',result&&canRestart(m)&&!tuning);show('#footer',!result&&!tuning);
 $('#welcome').classList.toggle('story',connected);
 // [D6] Preserve the isolated lab's original welcome.
 $('#welcome-title').textContent=connected?'달려드는 순간, 옆으로!':'한 끗 차이.';
 $('#welcome-instruction').innerHTML=(connected?'수비가 몸을 낮추면 곧 달려든다는 신호야.':'몸을 낮추면 준비하고,')+'<br><strong>발을 딛고 달려들 때 옆으로 빠져봐.</strong>';
 // [L3] Net forward distance: sidesteps add no yards and retreat reduces the gain.
 const gain=(COURSE.start-m.hero.z)/YARD,progressText=`${Number(Math.abs(gain).toFixed(1))}야드 ${gain<0?'후퇴':'전진'}`;
 const guide=m.config.autoForward?'자동 전진 <kbd>←</kbd><kbd>→</kbd> 피하기':'<kbd>↑</kbd> 달리기 <kbd>←</kbd><kbd>→</kbd> 피하기';if($('#key-guide').innerHTML!==guide)$('#key-guide').innerHTML=guide;$('#controls').classList.toggle('auto',m.config.autoForward);$('#controls-tip').textContent=m.config.autoForward?'자동 전진 · ← →':'방향키 / WASD';$('#attempt').textContent=connected?progressText:`도전 ${session.totalAttempts+(logged?0:1)}회`;$('#opponents').textContent=`수비 ${m.active} / 3`;
 $('#progress').style.width=`${Math.min(100,(COURSE.start-m.hero.z)/(COURSE.start-COURSE.goal)*100)}%`;
 const d=m.defenders[m.active];$('#cue').textContent=d?.phase==='windup'?(d.id==='54'?(connected?'아까 그 피칸이야! 한 박자 늦게 와. 발을 봐!':'54번은 한 박자 더 기다려. 발을 봐!'):'계속 너를 보고 있어. 발을 딛는 순간을 봐!'):d?.phase==='lunge'?'달려든다! 옆으로 빠져!':m.active===3?'좋아, 끝 구역까지 달려!':m.active>0?(connected?`↑ 앞으로 계속 · 다음 수비는 ${OPPONENT_NAMES[d?.id]}(${d?.id}번)이야.`:'숨 고르고, 다음 수비의 발을 봐.'):'수비가 몸을 낮추면 곧 달려와. 달려드는 순간 옆으로 피해!';
 show('#combo',m.combo>0);$('#combo').textContent=`${m.combo} COMBO`;
 if(result){const copy=failureCopy(m);$('#result-kicker').textContent=m.outcome==='finish'?'THROUGH THE GAP':'ONE MORE TRY';$('#result-title').textContent=m.config.feedback||m.outcome!=='tackle'?copy.title:'태클. 다시 해볼까?';$('#result-copy').textContent=m.config.feedback?copy.detail:'같은 배치로 한 번 더 달릴 수 있어.';$('#result-stats').textContent=connected?`${progressText} · 수비 ${m.active}/3명 통과`:`JUKE ${m.jukes} · 최고 ${m.bestCombo}콤보 · 게임 ${m.time.toFixed(1)}초`;show('#review-legend',!!m.review?.commit&&m.config.feedback);$('#run-summary').textContent=`${session.totalAttempts}번째 달리기 · 재시작 ${session.restarts.length}회`;$('#restart').disabled=!canRestart(m);show('#continue-story',connected&&canRestart(m));$('#continue-story').disabled=leaving;show('#team-invitation',connected);$('#team-invitation').textContent=m.outcome==='finish'?'보리: “좋아! 이제 공을 건네줄 나와 수비를 막아줄 동료를 만나자.”':'보리: “괜찮아. 이번엔 수비를 막아줄 동료가 있어. 같이 뛰자.”';$('#result').classList.toggle('connected',connected);$('#result').classList.toggle('retry-first',retryFirst());}
 if(tuning){const compare=compareLastRuns(session);$('#telemetry').textContent=`${BUILD} · ${session.totalAttempts} runs / ${session.restarts.length} restarts\n현재: ${m.time.toFixed(2)}s game / ${m.wall.toFixed(2)}s active real\n`+m.defenders.filter(d=>d.encounter).map(d=>{const e=d.encounter;return `#${d.id} ${e.result??d.phase} · 거리 ${e.minDistance?.toFixed(2)??'—'} · 입력 ${e.timing?(e.timing.sim>=0?'+':'')+e.timing.sim.toFixed(3)+'s':'—'}`;}).join('\n')+'\n최근 두 판 (동일 설정만):\n'+compare.map(e=>`#${e.defender}: ${e.before.toFixed(3)} → ${e.after.toFixed(3)}s / ${e.beforeResult} → ${e.afterResult}`).join('\n');}
}
function processEvents(){while(eventCursor<m.events.length){const e=m.events[eventCursor++];if(e.type==='juke'){notice={text:'JUKE!',until:absolute+.7,safe:false};sound.play('juke',{point:m.defenders.find(d=>d.id===e.defender),defender:e.defender,slowDuration:m.config.slowDuration,slowScale:m.config.slowScale,sim:e.sim,wall:e.wall,id:e.id});shake=.12;crowd=1;}else if(e.type==='safe'){notice={text:'잘 피했어',until:absolute+.35,safe:true};sound.play('safe',{point:m.defenders.find(d=>d.id===e.defender),defender:e.defender,sim:e.sim,wall:e.wall,id:e.id});crowd=.35;}else if(e.type==='tackle'){sound.play('oops_short');sound.play('tackle',{point:m.hero,intensity:Math.hypot(...['vx','vz'].map(k=>m.defenders.find(d=>d.id===e.defender)?.[k]??0))/m.config.chargeSpeed,sim:e.sim,wall:e.wall,id:e.id});shake=.18;}else if(e.type==='finish'){sound.play('finish',{sim:e.sim,wall:e.wall,id:e.id});crowd=1;}}
 if(m.phase==='result'&&!logged){recordRun(session,m);chapterAttempts++;logged=true;clearInput();save();}if(canRestart(m)&&readyAt===null){readyAt=performance.now();sound.play('result');sound.play('dialogue',{speaker:'bori'});show('#result',!tuning);show('#continue-story',connected);$('#restart').disabled=false;$(connected&&!retryFirst()?'#continue-story':'#restart').focus();}
}
function poseCharacter(c,a,dt,heroActor=false){c.root.position.set(a.x,.1,a.z);c.face=heroActor?a.facing:Math.atan2(a.aimX,a.aimZ);c.body.rotation.z=0;const speed=m.phase==='running'&&!paused&&!tuning?Math.hypot(a.vx,a.vz):0;animateCharacter(c,dt,speed,absolute,heroActor&&m.outcome==='finish',reduced);
 if(heroActor){if(m.outcome==='tackle'){c.body.rotation.x=.55;c.body.position.y=-.45;c.arms[0].rotation.x=-1.0;}else if(speed>.1){c.body.rotation.z=-m.hero.vx/m.config.lateralSpeed*.2;c.body.position.y-=Math.abs(m.hero.vx)/m.config.lateralSpeed*.14;}return;}
 if(a.phase==='windup'){c.body.position.y=-.45;c.body.rotation.x=.48;c.legs.forEach(leg=>{leg.rotation.x=-.35;leg.userData.knee.rotation.x=.8;});c.arms.forEach(arm=>arm.rotation.x=-.65);if(a.id==='54'&&!reduced){c.body.rotation.z=Math.sin(absolute*14)*.09;c.arms[0].rotation.z=Math.sin(absolute*14)*.12;}}
 if(a.phase==='lunge'){c.body.rotation.x=1.05;c.body.position.y=-.2;c.arms.forEach(arm=>{arm.rotation.x=-1.7;arm.userData.elbow.rotation.x=0;});}
 if(a.phase==='recover')missedTacklePose(c,a.clock,m.config.recovery);
 if(a.phase==='done'){c.body.rotation.x=0;c.body.position.y=0;}
 if(m.outcome==='tackle'&&m.review?.defender===a.id){c.body.rotation.x=.75;c.body.position.y=-.4;c.arms.forEach(arm=>arm.rotation.x=-1.3);}
 groundPose(c);
}
function render(dt){
 const h=m.hero,d=m.defenders[m.active],mobile=innerWidth<650;
 // [U4] Look toward the next waiting defender while the runner crosses the gap.
 const nextDefender=connected&&m.phase==='running'&&m.active>0&&d?.phase==='waiting';
 const target=new THREE.Vector3(h.x*.65,0,m.phase==='result'?h.z+3.5:nextDefender?(h.z+d.z)/2-5:h.z-3.3);look.lerp(target,reduced?1:1-Math.exp(-dt*7));
 const size=nextDefender?32:mobile?20:17,aspect=innerWidth/innerHeight;camera.left=-size*aspect/2;camera.right=size*aspect/2;camera.top=size/2;camera.bottom=-size/2;camera.updateProjectionMatrix();
 const jitter=reduced?0:shake*Math.sin(absolute*115);camera.position.copy(look).add(new THREE.Vector3(jitter+(connected?4.6:0),connected?20:18,15));camera.lookAt(look.x,look.y+jitter*.3,look.z);camera.updateMatrixWorld();
 const simDt=paused||tuning||m.phase==='result'?0:dt*(m.slow>0?m.config.slowScale:1);poseCharacter(hero,h,simDt,true);m.defenders.forEach((a,i)=>poseCharacter(defenders[i],a,simDt));
 carrierDiamond.position.set(h.x,4.4,h.z);carrierDiamond.visible=m.phase!=='ready';playerRing.position.set(h.x,.15,h.z);playerRing.visible=m.phase!=='ready';
 for(let i=0;i<m.defenders.length;i++){const a=m.defenders[i],r=warningRings[i];r.visible=a.phase==='windup'&&m.phase==='running';r.position.set(a.x,.16,a.z);r.scale.setScalar(1+(reduced?0:Math.sin(absolute*12)*.06));const c=a.encounter?.commit;marks[i].visible=!!c&&m.time-c.sim<1;if(c){marks[i].position.set(c.defender.x,0,c.defender.z);marks[i].rotation.y=Math.atan2(c.direction.x,c.direction.z);}}
 const review=m.phase==='result'&&m.config.feedback?m.review?.commit:null;commitRing.visible=reviewLine.visible=!!review;if(review){commitRing.position.set(review.hero.x,.17,review.hero.z);reviewLine.position.set(review.defender.x+review.direction.x*1.4,.16,review.defender.z+review.direction.z*1.4);reviewLine.rotation.y=Math.atan2(review.direction.x,review.direction.z);}
 const cueVisible=m.phase==='running'&&!paused&&!tuning&&d&&['windup','lunge'].includes(d.phase);show('#defender-cue',!!cueVisible);if(cueVisible){const p=new THREE.Vector3(d.x,3.2,d.z).project(camera);$('#defender-cue').style.left=(p.x*.5+.5)*innerWidth+'px';$('#defender-cue').style.top=(-p.y*.5+.5)*innerHeight+'px';$('#defender-cue').textContent=d.phase==='windup'?`${connected?OPPONENT_NAMES[d.id]+' ':''}#${d.id} · ${connected?(d.clock<=.15?'곧 달려든다!':'달려들 준비'):d.id==='54'?'아직…':'달려들 준비'}`:'지금 옆으로!';$('#defender-cue').classList.toggle('committed',d.phase==='lunge');}
 show('#burst',!!notice&&absolute<notice.until&&!paused&&!tuning);if(notice){$('#burst').textContent=notice.text;$('#burst').classList.toggle('safe',notice.safe);}$('#impact-flash').style.opacity=reduced?0:m.impact*.9;
 for(const fan of fans)fan.mesh.position.y=fan.base+(reduced?0:Math.max(0,Math.sin(absolute*13+fan.seed))*.32*crowd);
 sidestepState=sidestepCue(sidestepState,{chapter:'juke',connected,attempt:chapterAttempts+1,active:m.phase==='running',hero:h,defenders:m.defenders,left:COURSE.left,right:COURSE.right});
 renderSidestepArrow(sidestepArrow,sidestepState,h,!paused&&!tuning);
 // collisionRadius is the combined center-distance threshold, so each disk is half.
 contactDebug?.update([{...h,id:'hodu'},...m.defenders].map(a=>({...a,radius:m.config.collisionRadius/2})));
 renderer.render(scene,camera);
}
function resize(){renderer.setSize(innerWidth,innerHeight);}addEventListener('resize',resize);resize();
function frame(now){
 if(spectating){last=now;requestAnimationFrame(frame);return;}
 if(connected&&foundation.tracker.phase(m.phase)&&m.phase==='result')foundation.tracker.track('evasion_result',{outcome:m.outcome,jukes:m.jukes});sound.setFrame(now);sound.setScene({playing:m.phase==='running',paused:paused||tuning,activity:m.phase==='running'?1:0,progress:(COURSE.start-m.hero.z)/(COURSE.start-COURSE.goal),speed:Math.hypot(m.hero.vx,m.hero.vz),time:m.wall,point:m.hero});const dt=Math.max(0,Math.min((now-last)/1000,.1));last=now;const active=!document.hidden&&!paused&&!tuning;if(active){absolute+=dt;stepJuke(m,input(),dt);shake=Math.max(0,shake-dt);crowd=Math.max(0,crowd-dt*1.6);processEvents();}updateUI();render(dt);show('#loading',false);requestAnimationFrame(frame);}updateUI();requestAnimationFrame(frame);

const syncExperiencePause=wireExperience(document,{isPaused:()=>paused,setPaused:v=>{if(m.phase==='running')pause(v);else paused=v;clearInput();},
 setSpectating:active=>{
  spectating=active;last=performance.now();clearInput();
  if(active){spectatorStartedAt=last;sound.setScene({paused:true});}
  else if(readyAt!==null)readyAt+=last-spectatorStartedAt;
 },tracker:foundation.tracker,release:releaseLabel()});
