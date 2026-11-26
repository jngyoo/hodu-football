import {sound} from './audio.mjs';
import {EVASION} from './experience.mjs';
import {sweptDistance} from './evasion.mjs';
import {PASS,createReceiving,isReceiverOpen,receiverRead,launchPass,advanceFlight} from './receiving.mjs';
import {openPositionIntro,advancePositionIntro} from './position-intro.mjs';
import {createPossession,resolvePlay,resumePossession,YARD} from './rules.mjs';
import {createLearning} from './learning.mjs';
import {sweepHit} from './physics.mjs';
export const FIELD={width:160/3*YARD,goal:20,end:24};
export const BASE={speed:3.6,turn:18};
export const TRAINING={speed:{name:'빈 공간 질주',key:'speed',value:4.32},turn:{name:'한 번 더 꺾기',key:'turn',value:36}};
export const CAST=[
 {id:'hodu',name:'호두',number:'13',role:'RB · 러닝백',team:'home',copy:'공을 받아 달리는 우리 팀 신인. 블로커가 연 공간을 찾아봐.',core:'주력 · 방향 전환'},
 {id:'qb',name:'보리',number:'7',role:'QB · 쿼터백',team:'home',copy:'스냅으로 공을 받아 호두에게 건네줘. 오늘은 러닝 작전으로 함께 뛰어.',core:'공 전달 · 판단'},
 {id:'block',name:'몬드',number:'72',role:'OL · 공격 라인',team:'home',copy:'왼쪽 수비를 잠시 막아줄게. 내가 연 공간을 지나가 봐!',core:'블로킹 · 힘'},
 {id:'rival',name:'54번',number:'54',role:'LB · 라인배커',team:'away',copy:'호두가 고르는 길을 따라오는 수비수. 54번이 몸을 낮추고 발을 딛는 순간을 봐.',core:'판단 · 태클'},
 {id:'edge',name:'상대 라인',number:'91',role:'DL · 수비 라인',team:'away',copy:'왼쪽 길을 지켜. 우리 블로커와 맞붙는 선수야.',core:'힘 · 태클'},
 {id:'safety',name:'마지막 수비',number:'21',role:'S · 세이프티',team:'away',copy:'뒤에서 넓은 공간을 지켜. 첫 수비를 피한 뒤에도 살펴봐.',core:'주력 · 판단'}
];
// Teach the action first; position names are secondary vocabulary.
export const ROLE_LESSONS={
 hodu:{title:'공을 들고 달리는 선수',name:'러닝백 · RB',label:'공 들고 달리기',copy:'동료에게 공을 받아 빈 공간으로 달려. 공을 가진 선수가 상대 끝 구역에 들어가면 터치다운이야.',action:'길을 열어주는 동료 뒤로 달리고, 다가오는 수비를 피해 봐.'},
 qb:{title:'공을 받아 작전을 시작하는 선수',name:'쿼터백 · QB',label:'공 건네기',copy:'플레이 시작 때 공을 받아 동료에게 건네거나 던져. 이번 연습에서는 호두에게 건네 달리는 작전을 써. 지금은 공을 직접 건네는 작전이야.',action:'노란 준비 원으로 이동해. 공을 건네받은 뒤 방향키를 다시 눌러 달려 봐.'},
 block:{title:'몸으로 막아 길을 열어주는 선수',name:'공격 라인 · OL',label:'센터 · 길 열기',copy:'공격 라인은 수비를 몸으로 막아 동료가 달릴 공간을 만들어. 이렇게 상대를 막는 행동이 블로킹이야.',action:'왼쪽에서 수비를 막는 동료를 찾아봐. 그 옆 빈 공간으로 달릴 수 있어.'},
 rival:{title:'공을 가진 선수를 쫓아 막는 수비',name:'라인배커 · LB',label:'달리는 선수 막기',copy:'앞줄 뒤에서 플레이를 읽고 달리는 선수를 막아. 공 든 선수를 붙잡아 멈추거나 넘어뜨리는 행동을 태클이라고 해.',action:'54번이 다가오다 발을 딛고 달려들면 옆으로 방향을 바꿔 피해 봐.'},
 edge:{title:'앞줄에서 길을 막는 수비',name:'수비 라인 · DL',label:'앞쪽 길 막기',copy:'공격 라인과 앞에서 맞서 달릴 길을 막고, 공을 가진 선수에게 접근해. 패스할 때는 쿼터백을 압박하기도 해.',action:'왼쪽에서 우리 동료와 맞붙는 선수를 찾아봐. 막힌 곳을 뚫기보다 빈 쪽을 골라 봐.'},
 safety:{title:'뒤쪽의 넓은 공간을 지키는 수비',name:'세이프티 · S',label:'뒤쪽 지키기',copy:'앞의 수비를 지나온 선수를 막는 마지막 방어선이야. 실제 경기에서는 멀리 던지는 패스도 경계해.',action:'첫 수비를 피했어도 앞을 살펴봐. 뒤에서 기다리는 수비까지 피해 달려야 해.'}
};
export function roleLesson(m,id){
 if(m.receiving&&['hodu','qb','block'].includes(id)){
  const lesson={hodu:{title:'빈 곳에서 공을 받고 달려!',name:'러닝백 · RB',label:'패스 받기',copy:'러닝백도 패스를 받을 수 있어. 이번에는 공 없이 먼저 뛰어가 보리가 던지는 공을 받아.',action:'수비와 거리를 만들고, 공이 날아오면 착지 표시 근처로 가봐.'},qb:{title:'빈 공간의 동료에게 던져줘',name:'쿼터백 · QB',label:'패스 던지기',copy:'센터에게 공을 받은 뒤 호두가 수비와 떨어지면 앞으로 던져줘.',action:'공을 달라는 버튼은 없어. 호두가 빈 공간으로 움직이면 돼.'},block:{title:'공을 던질 시간을 벌어줘',name:'센터 · C / 공격 라인',label:'쿼터백 보호',copy:'스냅 뒤에는 수비를 막아 보리가 패스할 시간을 벌어줘.',action:'몬드가 막아주는 동안 앞으로, 옆으로 움직여 빈 곳을 찾아봐.'}}[id];
  return {...lesson,context:'이번에는 같은 3대3으로 패스 받기를 연습해. 캐치는 가까이 가면 자동이야.'};
 }
 const homeRole=ROLE_LESSONS[id];
 if(m.rules.direction<0)return {...homeRole,context:'정식 경기는 한 팀 11명. 여기서는 공 전달·달리기·막기를 익히는 3대3 연습이야.'};
 const practiceRole=({hodu:'rival',qb:'safety',block:'edge',rival:'hodu',edge:'qb',safety:'block'})[id];
 const lesson=ROLE_LESSONS[practiceRole];
 return {...lesson,context:`원래 소개한 포지션: ${homeRole.name}. 지금은 같은 6명이 공수를 바꾸는 3대3 연습이야.`,action:id==='hodu'?'54번(공 든 상대)의 앞길로 이동해. 이 연습에서는 몸으로 부딪쳐 멈추면 태클이야.':'지금 맡은 역할의 움직임을 보고, 54번(공 든 상대)을 막으러 가 봐.'};
}
export const BODY_DIAMETER=1;
// Substeps are at most 1/120 s. Resolve bodies after movement; never bounce or
// push a stationary teammate around just because the controlled player walks in.
export function separateBodies(m,old=[]){
 const previous=new Map(old.map(a=>[a.id,a]));
 for(let pass=0;pass<12;pass++){
  let overlap=false;
  for(let i=0;i<m.actors.length;i++)for(let j=i+1;j<m.actors.length;j++){
   const a=m.actors[i],b=m.actors[j];let dx=b.x-a.x,dz=b.z-a.z,n=Math.hypot(dx,dz);
   if(n>=BODY_DIAMETER-1e-7)continue;
   overlap=true;
   if(n<1e-8){const pa=previous.get(a.id),pb=previous.get(b.id);dx=pa&&pb?pb.x-pa.x:1;dz=pa&&pb?pb.z-pa.z:0;n=Math.hypot(dx,dz);if(n<1e-8){dx=1;dz=0;n=1;}}
   const nx=dx/n,nz=dz/n,depth=BODY_DIAMETER-Math.hypot(b.x-a.x,b.z-a.z);
   const pa=previous.get(a.id),pb=previous.get(b.id);
   const ma=pa?Math.hypot(a.x-pa.x,a.z-pa.z):1,mb=pb?Math.hypot(b.x-pb.x,b.z-pb.z):1;
   const weight=ma+mb>1e-9?ma/(ma+mb):.5;
   a.x-=nx*depth*weight;a.z-=nz*depth*weight;b.x+=nx*depth*(1-weight);b.z+=nz*depth*(1-weight);
   for(const c of [a,b]){c.x=clamp(c.x,-FIELD.width/2+.4,FIELD.width/2-.4);c.z=clamp(c.z,-23.4,23.4);}
   // Remove only the velocity into contact; tangent movement still slides.
   const av=a.vx*nx+a.vz*nz,bv=b.vx*nx+b.vz*nz;
   if(av>0){a.vx-=av*nx;a.vz-=av*nz;}if(bv<0){b.vx-=bv*nx;b.vz-=bv*nz;}
  }
  if(!overlap)break;
 }
}
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const actor=(id,x,z)=>({id,x,z,vx:0,vz:0,facing:Math.PI,clock:0,mode:'track'});
export function createTeamMatch({learning=createLearning(),mode='practice'}={}){const m={mode,phase:'story',story:0,clock:0,elapsed:0,matchSeconds:0,score:[0,0],drive:0,stats:{...BASE},training:null,learning,selected:null,needsRelease:true,history:[],plays:0,firstDowns:0,yards:0,blocks:0,tackles:0,baseline:null,trial:false,trialResult:null,receiving:null};formation(m);m.phase='story';openPositionIntro(m,{arrival:true});return m;}
export function formation(m){
 const dir=m.drive%2===0?-1:1;
 if(!m.rules||m.newDrive){m.rules=createPossession({team:dir<0?'hodu':'opponent',direction:dir,spotZ:0,goalZ:dir*20,ownGoalZ:-dir*20});m.newDrive=false;}
 const z=m.rules.playStartZ,d=m.rules.direction,off=d<0;
 m.actors=off?[actor('hodu',2.6,z-d*3.2),actor('qb',0,z-d*1.8),actor('block',0,z),actor('rival',1,z+d*4),actor('edge',-3,z+d*2),actor('safety',4,z+d*9)]
 :[actor('hodu',1,z+d*4),actor('qb',4,z+d*9),actor('block',-3,z+d*2),actor('rival',2.6,z-d*3.2),actor('edge',0,z-d*1.8),actor('safety',0,z)];
 for(const a of m.actors){a.z=clamp(a.z,-22.8,22.8);a.facing=(off===(CAST.find(c=>c.id===a.id).team==='home'))?Math.PI:0;}
 // [U9] Continued possessions use the existing field bounds near an end zone.
 if(m.mode==='practice'&&off){getActor(m,'rival').z=clamp(z-7,-22.8,22.8);getActor(m,'safety').x=2.8;getActor(m,'safety').z=clamp(z-10,-22.8,22.8);}
 m.ready={x:off?1.4:2.6,z:z-d*2.7};m.phase='formation';m.clock=0;m.prepared=0;m.needsRelease=true;m.selected=null;m.roleIntro=null;m.ballOwner=null;m.playTime=0;m.defenseCut=null;m.blocked=false;m.blockEngaged=false;m.trace=[];m.awaitingRun=false;m.evasion={events:[],combo:0,bestCombo:0,slow:0};m.snapshot=m.actors.map(a=>({...a}));
}
export const getActor=(m,id)=>m.actors.find(a=>a.id===id);
export const runner=(m)=>getActor(m,m.rules.direction<0?'hodu':'rival');
export function defenseHintTarget(m){const r=runner(m);return {x:clamp(r.x+r.vx*.25,-9,9),z:Math.min(19,r.z+1.2)};}
export function choosePlayer(m,id){if(m.phase!=='formation'||m.roleIntro||!CAST.some(c=>c.id===id))return false;m.selected=id;m.prepared=0;m.needsRelease=true;return true;}
export function closeCard(m){m.selected=null;m.needsRelease=true;}
export function continueTeamMatch(m){
 if(m.phase==='story'){if(m.roleIntro)advancePositionIntro(m);else formation(m);return true;}
 if(m.phase==='result'){
  if(m.receiving){if(!m.receiving.caught&&m.clock<1)return false;if(m.receiving.caught){m.learning.seen.first_reception=true;m.phase='receiving_done';}else startReceiving(m,m.receiving.attempt+1);return true;}
  if(m.lesson)m.learning.seen[m.lesson]=true;
  if(m.trial){m.trialResult={gain:m.rules.gain,outcome:m.rules.outcome};m.phase='trial_done';return true;}
  // [U8-U9] Practice keeps the existing downs and first downs until possession ends.
  if(m.mode==='practice'&&['touchdown','turnover','safety'].includes(m.rules.outcome)){m.drive++;m.phase=m.drive===2?(m.training?'trained':'training'):'change';m.clock=0;return true;}
  if(['touchdown','turnover','safety'].includes(m.rules.outcome)){m.drive++;if(m.drive===4){m.phase='summary';return true;}m.phase='change';m.clock=0;return true;}
  resumePossession(m.rules);formation(m);return true;
 }
 if(m.phase==='change'){m.newDrive=true;formation(m);const side=m.rules.direction<0?'offense':'defense';if(!m.learning.seen[`${side}_positions`])openPositionIntro(m);return true;}
 if(m.phase==='summary'){m.phase=m.training?'trained':'training';return true;}
 if(m.phase==='trained'){startGrowthTrial(m);return true;}
 if(m.phase==='trial_done'&&m.mode==='practice'){startReceiving(m);return true;}
 return false;
}
export function train(m,key){if(m.phase!=='training'||m.training||!TRAINING[key])return false;const t=TRAINING[key];m.stats[t.key]=t.value;m.training=key;m.phase='trained';return true;}
export function replayMatch(m){if(!['trial_done','receiving_done'].includes(m.phase))return false;const stats=m.stats,training=m.training,learning=m.learning;Object.assign(m,createTeamMatch({mode:m.mode}));Object.assign(m,{stats,training,learning});formation(m);return true;}
// Repeat the actual first snap formation, including the player's ready position.
export function startGrowthTrial(m){
 m.trial=true;m.receiving=null;m.drive=0;m.rules=createPossession(m.baseline?.setup?.rules??{direction:-1,spotZ:0,goalZ:-20,ownGoalZ:20});
 formation(m);
 if(m.baseline?.setup){m.actors=structuredClone(m.baseline.setup.actors);m.snapshot=structuredClone(m.actors);m.ready={...m.baseline.setup.ready};}
}
export function receivingHintTarget(m){return {x:6,z:m.rules.playStartZ-3};}
export function startReceiving(m,attempt=1){
 m.trial=true;m.drive=0;m.rules=createPossession({team:'hodu',direction:-1,spotZ:-10,goalZ:-20,ownGoalZ:20});
 formation(m);m.receiving=createReceiving(attempt);
 const places={hodu:[3,-7.8],qb:[0,-7.8],block:[0,-10],rival:[1,-13],edge:[-3,-12],safety:[-2,-18]};
 for(const a of m.actors){[a.x,a.z]=places[a.id];}
 m.ready={x:4,z:-8.5};m.snapshot=m.actors.map(a=>({...a}));
}
export function retryReceiving(m){if(m.phase!=='receiving_done')return false;startReceiving(m,m.receiving.attempt+1);return true;}
function endReceiving(m,reason){
 sound.play(reason==='incomplete'?'pass_drop':reason==='sack'?'tackle':'down_end',{point:getActor(m,'qb'),sim:m.playTime});
 if(reason==='incomplete'||reason==='sack')sound.play('down_end',{point:getActor(m,'qb'),sim:m.playTime});
 const p=m.receiving;p.reason=reason;p.review={trace:p.trace.map(a=>({...a})),actors:m.actors.map(a=>({id:a.id,x:a.x,z:a.z})),blocked:['covered','route_out'].includes(reason)?p.lastBlocked:null};
 // An incomplete pass earns no yardage. Timeout/out-of-route are drill resets.
 resolvePlay(m.rules,reason==='sack'?getActor(m,'qb').z-.32:m.rules.playStartZ);m.phase='result';m.clock=0;m.needsRelease=true;m.lesson=null;
 for(const a of m.actors)a.vx=a.vz=0;
}
function tickReceiving(m,i,dt){
 const p=m.receiving,h=getActor(m,'hodu'),q=getActor(m,'qb'),old=m.actors.map(a=>({...a}));
 m.elapsed+=dt;m.playTime+=dt;move(h,i.x,i.z,m.stats.speed,m.stats.turn,dt);
 if(!p.trace.length||m.playTime-p.trace.at(-1).t>=.08)p.trace.push({x:h.x,z:h.z,t:m.playTime});
 const engaged=updateBlocking(m,dt);
 // QB stays behind the line and follows Hodu with his throwing stance.
 q.facing=Math.atan2(h.x-q.x,h.z-q.z);q.vx=q.vz=0;
 const defenders=['rival','edge','safety'].map(id=>getActor(m,id));
 for(const a of defenders){
  if(a.id==='edge'&&engaged)continue;
  if(p.stage==='caught')pursue(a,h,a.id==='safety'?2.7:2.4,dt);
  else if(a.id==='edge')pursue(a,q,1.55,dt);
  else pursue(a,{x:h.x,z:a.id==='safety'?Math.min(h.z-3,-16):h.z-1},a.id==='safety'?1:1.35,dt);
 }
 if(p.stage==='route'){
  if(defenders.some(a=>Math.hypot(a.x-q.x,a.z-q.z)<=BODY_DIAMETER)){endReceiving(m,'sack');}
  else if(Math.abs(h.x)>=FIELD.width/2-.41||h.z<=m.rules.goalZ){endReceiving(m,'route_out');}
  else{
   const read=receiverRead(q,h,defenders,m.rules.playStartZ),open=read.open;
   if(read.defenderId){const a=defenders.find(a=>a.id===read.defenderId);p.lastBlocked={...read,point:{x:h.x,z:h.z},defender:{x:a.x,z:a.z},actors:m.actors.map(a=>({id:a.id,x:a.x,z:a.z}))};}
   p.openFor=open?p.openFor+dt:0;
   if(p.openFor>=PASS.settle){launchPass(p,q,h,m.rules.goalZ);m.ballOwner=null;sound.play('pass_throw',{point:q,sim:m.playTime});}
   else if(m.playTime>=PASS.readTime)endReceiving(m,'covered');
  }
 }else if(p.stage==='flight'){
  const result=advanceFlight(p,h,defenders,dt);
  if(result==='caught'){m.ballOwner='hodu';m.learning.seen.pass_caught=true;sound.play('pass_catch',{point:h,sim:m.playTime});sound.play('dialogue',{speaker:'bori'});}
  else if(result==='incomplete'){m.ballOwner=null;endReceiving(m,'incomplete');}
 }else if(p.stage==='caught'){
  p.catchTime+=dt;
  const h0=old.find(a=>a.id==='hodu');let hit=null,tackler=null;
  for(const a of defenders){const t=sweepHit(h0,h,old.find(b=>b.id===a.id),a,BODY_DIAMETER);if(t!==null&&(hit===null||t<hit)){hit=t;tackler=a.id;}}
  const before=h0.z-.32,after=h.z-.32,goal=after<=m.rules.goalZ?(before<=m.rules.goalZ?0:(m.rules.goalZ-before)/(after-before)):null;
  if(goal!==null&&(hit===null||goal<=hit)){h.z=h0.z+(h.z-h0.z)*goal;finishTeamPlay(m,m.rules.goalZ,'touchdown');p.reason='touchdown';}
  else if(hit!==null){h.x=h0.x+(h.x-h0.x)*hit;h.z=h0.z+(h.z-h0.z)*hit;finishTeamPlay(m,h.z-.32,'tackle',tackler);p.reason='tackle';}
  else if(Math.abs(h.x)>=FIELD.width/2-.41){finishTeamPlay(m,h.z-.32,'out');p.reason='out';}
 }
 separateBodies(m,old);
}
function move(a,x,z,speed,turn,dt){const n=Math.max(1,Math.hypot(x,z)),vx=x/n*speed;const change=clamp(vx-a.vx,-turn*dt,turn*dt);a.vx=x===0?0:a.vx+change;a.vz=z/n*speed;a.x=clamp(a.x+a.vx*dt,-FIELD.width/2+.4,FIELD.width/2-.4);a.z=clamp(a.z+a.vz*dt,-23.4,23.4);if(Math.hypot(a.vx,a.vz)>.1)a.facing=Math.atan2(a.vx,a.vz);}
export function pursue(a,b,speed,dt){const dx=b.x-a.x,dz=b.z-a.z,n=Math.hypot(dx,dz);if(n<.06){a.vx=a.vz=0;return;}const capped=Math.min(speed,n/dt);move(a,dx/n,dz/n,capped,40,dt);}
function updateBlocking(m, dt) {
 const offense = m.rules.direction < 0;
 const blocker = getActor(m, offense ? 'block' : 'safety');
 const defender = getActor(m, offense ? 'edge' : 'block');
 pursue(blocker, {x:defender.x, z:defender.z-m.rules.direction*BODY_DIAMETER}, 3.4, dt);
 m.blockEngaged = Math.hypot(blocker.x-defender.x, blocker.z-defender.z) < 1.3 && m.playTime < 3;
 if (m.blockEngaged) {
  defender.vx = defender.vz = 0;
  blocker.facing = Math.atan2(defender.x-blocker.x, defender.z-blocker.z);
  if (!m.blocked) {
   m.blocked = true;
   if (offense && !m.trial) m.blocks++;
  }
 }
 return m.blockEngaged;
}
function updateDefensiveRunner(m,h,r,dt){
 if(m.mode!=='practice'){pursue(r,{x:-2.8,z:r.z+5},3.1,dt);return;}
 // Read the controlled defender before committing to a cut. No random lane.
 const threat=h.z>r.z-.5&&h.z-r.z<7;
 if(threat&&(!m.defenseCut||m.defenseCut.until<m.playTime)){
  m.defenseCut={x:h.x>=r.x?-3.6:3.6,until:m.playTime+1.8,starts:m.playTime+.35};
 }
 const lane=m.defenseCut?.x??r.x;
 const x=m.defenseCut&&m.playTime<m.defenseCut.starts?0:clamp((lane-r.x)*.7,-1,1);
 const cutting=m.defenseCut&&m.playTime>=m.defenseCut.starts&&m.playTime<m.defenseCut.starts+.5;
 move(r,x,1,cutting?2.7:3.35,6,dt);
}

export const PRACTICE_DEFENSE={rival:3.65,edge:3.35,safety:3.95,trigger:6,windup:EVASION.windup,charge:5.2,recovery:.65};
function practiceDefender(m,a,r,dt){
 const tune=PRACTICE_DEFENSE;
 const aim=()=>{const dx=r.x-a.x,dz=r.z-a.z,n=Math.hypot(dx,dz)||1;a.aimX=dx/n;a.aimZ=dz/n;};
 if(a.mode==='recover'){a.vx=a.vz=0;a.clock-=dt;if(a.clock<=0)a.mode='track';return;}
 if(a.mode==='windup'){aim();a.vx=a.vz=0;a.clock-=dt;if(a.clock<=0){a.mode='lunge';a.clock=.55;a.evasion={minDistance:Infinity,resolved:false};sound.play('commit',{point:a,defender:CAST.find(c=>c.id===a.id)?.number,sim:m.playTime,eventAt:globalThis.performance?.now()});}return;}
 if(a.mode==='lunge'){move(a,a.aimX,a.aimZ,tune.charge,60,dt);a.clock-=dt;if(a.clock<=0){a.mode='recover';a.clock=tune.recovery;sound.play('recover',{point:a,sim:m.playTime});}return;}
 // The deep defender cuts off the projected route instead of chasing a
 // permanently faster runner from behind. Numbers do not scale with training.
 const target=a.id==='safety'?{x:clamp(r.x+r.vx*.65,-9,9),z:r.z-1.8}:r;
 pursue(a,target,tune[a.id],dt);
 if(a.z<r.z&&Math.hypot(a.x-r.x,a.z-r.z)<(a.id==='safety'?4.3:tune.trigger)){a.mode='windup';a.clock=tune.windup;aim();sound.play('windup',{point:a,defender:CAST.find(c=>c.id===a.id)?.number,sim:m.playTime});}
}

function updateQuarterback(m, dt) {
 const id = m.rules.direction < 0 ? 'qb' : 'edge';
 const q = getActor(m, id), start = m.snapshot.find(a => a.id === id);
 // This running play has the QB clear the runner's lane, then watch the ball.
 pursue(q, {x:start.x-2.3, z:start.z-m.rules.direction*1.3}, 2.7, dt);
 if (Math.hypot(q.vx,q.vz) < .1) {
  const r = runner(m);
  q.facing = Math.atan2(r.x-q.x,r.z-q.z);
 }
}
export function finishTeamPlay(m,spot,reason='tackle',tackler=null){
 if(m.phase!=='live'||(m.receiving&&!m.receiving.caught))return false;
 const result=resolvePlay(m.rules,spot),off=m.rules.direction<0;
 m.endReason=reason;m.phase='result';m.clock=0;m.needsRelease=true;
 if(reason==='tackle')sound.play('tackle',{point:runner(m),intensity:Math.hypot(runner(m).vx,runner(m).vz)/m.stats.speed,sim:m.playTime});
 sound.play('down_end',{point:runner(m),sim:m.playTime});
 sound.play(({first_down:'first_down',turnover:'turnover'})[result],{sim:m.playTime});
 m.lesson=({continue:'stopped_play',first_down:'first_down',turnover:'turnover_on_downs'})[result]??null;
 m.firstLesson=!!m.lesson&&!m.learning.seen[m.lesson];
 if(!m.trial){
  if(result==='touchdown')m.score[off?0:1]+=6;
  if(result==='safety')m.score[off?1:0]+=2;
  if(off){m.plays++;m.yards+=m.rules.gain;if(result==='first_down')m.firstDowns++;if(!m.baseline)m.baseline={trace:m.trace.map(p=>({...p})),gain:m.rules.gain,outcome:result,seconds:m.playTime,setup:structuredClone(m.openingSetup)};}
  else if(reason==='tackle'&&tackler==='hodu')m.tackles++;
  m.history.push({drive:m.drive,team:m.rules.team,result,gain:m.rules.gain,spot:m.rules.spotZ,reason,tackler});
 }
 for(const a of m.actors)a.vx=a.vz=0;
 return true;
}
export function beginTeamRun(m){if(m.phase!=='live'||!m.awaitingRun)return false;m.awaitingRun=false;return true;}
export function stepTeamMatch(m,input,dt){
 if(!Number.isFinite(dt)||dt<=0)return;
 if(m.roleIntro){m.roleIntro.elapsed=Math.min(5,m.roleIntro.elapsed+Math.min(dt,.1));return;}
 if(!m.trial&&['formation','snap','handoff','live','result','change'].includes(m.phase))m.matchSeconds+=dt;
 let left=Math.min(dt,.1);while(left>1e-8){const s=Math.min(left,1/120);const scale=m.phase==='live'&&m.evasion?.slow>0?EVASION.slowScale:1;if(m.evasion)m.evasion.slow=Math.max(0,m.evasion.slow-s);tick(m,input,s*scale);left-=s;}
}
function tick(m,input,dt){
 if(m.selected||['story','summary','training','trained','trial_done','receiving_done','change'].includes(m.phase))return;
 m.clock+=dt;
 const x=Number.isFinite(input.x)?clamp(input.x,-1,1):0,z=Number.isFinite(input.z)?clamp(input.z,-1,1):0;
 let i={x,z};if(m.needsRelease){if(Math.hypot(x,z)<.05)m.needsRelease=false;i={x:0,z:0};}
 const h=getActor(m,'hodu'),d=m.rules.direction,off=d<0,r=runner(m);
 if(m.phase==='formation'){
  const old=m.actors.map(a=>({...a}));
  move(h,i.x,i.z,2.8,40,dt);separateBodies(m,old);
  const ready=off?m.ready:{x:m.ready.x,z:m.rules.playStartZ+d*4};
  m.prepared=Math.hypot(h.x-ready.x,h.z-ready.z)<.9?m.prepared+dt:0;
  if(m.prepared>=.65){sound.play('snap',{point:getActor(m,off?'block':'safety')});m.phase='snap';m.clock=0;m.needsRelease=true;m.ballOwner='line';m.snapshot=m.actors.map(a=>({...a}));if(off&&!m.trial)m.openingSetup={actors:structuredClone(m.actors),ready:{...m.ready},rules:{team:'hodu',direction:-1,spotZ:m.rules.playStartZ,goalZ:m.rules.goalZ,ownGoalZ:m.rules.ownGoalZ}};}
  return;
 }
 if(m.phase==='snap'){
  if(m.clock-dt<.55&&m.clock>=.55)sound.play('pass_catch',{point:getActor(m,off?'qb':'edge')});
  if(m.clock>=.55){const old=m.actors.map(a=>({...a}));updateBlocking(m,dt);separateBodies(m,old);}
  m.ballOwner=m.clock<.55?'line':off?'qb':'edge';
  if(m.clock>=.8){m.phase=m.receiving?'live':'handoff';m.awaitingRun=!!m.receiving&&m.mode==='practice';m.clock=0;if(m.receiving){m.ballOwner='qb';m.needsRelease=true;}}
  return;
 }
 if(m.phase==='handoff'){
  const old=m.actors.map(a=>({...a}));
  const q=getActor(m,off?'qb':'edge'),start=m.snapshot.find(a=>a.id===r.id),t=clamp(m.clock/1,0,1);
  r.x=start.x+(q.x+1-start.x)*t;r.z=start.z+(q.z-start.z)*t;r.facing=d<0?Math.PI:0;updateBlocking(m,dt);separateBodies(m,old);
  if(m.clock>=1.2){sound.play('pass_catch',{point:r});m.phase='live';m.awaitingRun=m.mode==='practice';m.clock=0;m.ballOwner=r.id;m.needsRelease=true;}
  return;
 }
 if(m.phase==='result'){
  if(m.mode!=='practice'&&!m.trial&&!m.firstLesson&&m.lesson&&m.clock>=1.8)continueTeamMatch(m);
  return;
 }
 if(m.phase!=='live')return;
 if(m.awaitingRun){if(m.needsRelease||Math.hypot(i.x,i.z)<.05)return;beginTeamRun(m);}
 if(m.receiving){tickReceiving(m,i,dt);return;}
 m.elapsed+=dt;m.playTime+=dt;
 const old=m.actors.map(a=>({...a}));
 move(h,i.x,i.z,m.stats.speed,m.stats.turn,dt);
 updateQuarterback(m,dt);
 if(!off){
  // The carrier reads the defender, but slows through a committed cut.
  updateDefensiveRunner(m,h,r,dt);
 }
 const edge=getActor(m,off?'edge':'block');
 const engaged=updateBlocking(m,dt);
 const defenders=off?['rival','edge','safety']:['hodu','block','qb'];
 for(const id of defenders){
  const a=getActor(m,id);if(id==='hodu'||(a===edge&&engaged))continue;
  if(m.mode==='practice'&&off){practiceDefender(m,a,r,dt);continue;}
  if(a.mode==='recover'){a.vx=a.vz=0;a.clock-=dt;if(a.clock<=0)a.mode='track';continue;}
  const dist=Math.hypot(a.x-r.x,a.z-r.z);
  if(a.mode==='windup'){
   a.vx=a.vz=0;a.clock-=dt;if(a.clock<=0){a.mode='lunge';a.clock=.3;sound.play('commit',{point:a,defender:CAST.find(c=>c.id===a.id)?.number,sim:m.playTime,eventAt:globalThis.performance?.now()});}continue;
  }
  if(a.mode==='lunge'){move(a,a.aimX,a.aimZ,5,40,dt);a.clock-=dt;if(a.clock<=0){a.mode='recover';a.clock=.8;sound.play('recover',{point:a,sim:m.playTime});}continue;}
  if(m.playTime>.35){const target=m.mode==='practice'&&off&&id==='safety'?{x:r.x,z:r.z-1.3}:r;
   const speed=m.mode==='practice'?(off?(id==='safety'?3.15:2.9):2.45):(id==='safety'||id==='qb'?2.65:2.45);pursue(a,target,speed,dt);if(dist<2.2){a.mode='windup';a.clock=.38;a.aimX=(r.x-a.x)/(dist||1);a.aimZ=(r.z-a.z)/(dist||1);sound.play('windup',{point:a,defender:CAST.find(c=>c.id===a.id)?.number,sim:m.playTime});}}
 }
 const r0=old.find(a=>a.id===r.id),before=r0.z+d*.32,after=r.z+d*.32;
 let hit=null,tackler=null;
 for(const id of defenders){const a=getActor(m,id),a0=old.find(b=>b.id===id);const t=sweepHit(r0,r,a0,a,BODY_DIAMETER);if(t!==null&&(hit===null||t<hit)){hit=t;tackler=id;}}
 const goal=d*(after-m.rules.goalZ)>=0?(d*(before-m.rules.goalZ)>=0?0:(m.rules.goalZ-before)/(after-before)):null;
 if(off&&!m.trial)m.trace.push({t:m.playTime,x:r.x,z:r.z});
 if(goal!==null&&(hit===null||goal<=hit)){r.z=r0.z+(r.z-r0.z)*goal;finishTeamPlay(m,m.rules.goalZ,'touchdown');}
 else if(hit!==null){for(const a of m.actors){const before=old.find(b=>b.id===a.id);a.x=before.x+(a.x-before.x)*hit;a.z=before.z+(a.z-before.z)*hit;}finishTeamPlay(m,r.z+d*.32,'tackle',tackler);}
 else if(Math.abs(r.x)>=FIELD.width/2-.41)finishTeamPlay(m,after,'out');
 if(m.phase==='live'&&off&&m.mode==='practice'){
  for(const id of defenders){const a=getActor(m,id),attempt=a.evasion;if(!attempt||attempt.resolved)continue;
   attempt.minDistance=Math.min(attempt.minDistance,sweptDistance(r0,r,old.find(b=>b.id===id),a));
   const separating=(r.x-a.x)*(r.vx-a.vx)+(r.z-a.z)*(r.vz-a.vz)>0;
   if(a.mode==='recover'||(separating&&r.z<a.z&&Math.hypot(r.x-a.x,r.z-a.z)>BODY_DIAMETER+.08)){
    if(a.mode!=='recover')sound.play('recover',{point:a,sim:m.playTime});
    attempt.resolved=true;a.mode='recover';a.clock=PRACTICE_DEFENSE.recovery;a.vx=a.vz=0;const type=attempt.minDistance<=BODY_DIAMETER+EVASION.nearMargin?'juke':'safe';
    m.evasion.combo=type==='juke'?m.evasion.combo+1:0;m.evasion.bestCombo=Math.max(m.evasion.bestCombo,m.evasion.combo);
    if(type==='juke')m.evasion.slow=EVASION.slowDuration;
    m.evasion.events.push({type,defender:id,combo:m.evasion.combo,time:m.playTime,minDistance:attempt.minDistance});
   }
  }
 }
 separateBodies(m,old);
}
export function resultCopy(m){
 const r=m.rules,off=r.direction<0,owner=off?'우리':'상대',next=off?'상대':'우리',gain=Math.round(r.gain*10)/10;
 const progress=gain===0?'전진 없음':`${Math.abs(gain)}야드 ${gain<0?'후퇴':'전진'}`;
 const remaining=Math.max(.1,Math.round(Math.max(0,(r.targetZ-r.spotZ)*r.direction/YARD)*10)/10);
 if(m.receiving){
  const p=m.receiving;
  if(p.caught)return {title:r.outcome==='touchdown'?'패스 받고 터치다운!':'보리와 첫 패스 성공!',text:'직접 건네는 핸드오프와 달리, 떨어진 동료에게 던져준 공을 받았어.',detail:`${progress} · ${m.endReason==='tackle'?'수비에게 잡혀 이번 플레이가 끝났어.':m.endReason==='out'?'밖으로 나가 이번 플레이가 끝났어.':'끝 구역 도착 · 터치다운은 6점!'}`};
  const copy={incomplete:['공이 땅에 떨어졌어','패스가 날아오면 표시된 곳 가까이에 있어봐.'],sack:['보리가 공을 든 채 잡혔어','몬드가 시간을 벌어줄 때, 더 일찍 빈 공간으로 뛰어봐.'],covered:['이번엔 던질 틈을 못 찾았어','앞으로만 달리기보다 옆으로 벌려 수비와 거리를 만들어봐.'],route_out:['공을 받기 전에 너무 멀리 갔어','오른쪽으로 먼저 벌린 뒤, 출발선 앞의 빈 곳에서 공을 받아봐.']}[p.reason];
  const blocked=p.lastBlocked,number=CAST.find(a=>a.id===blocked?.defenderId)?.number;
  const why=number&&['covered','route_out'].includes(p.reason)?`${number}번이 ${blocked.reason==='lane'?'공이 지나갈 길을 막고 있었어':'호두에게 너무 가까웠어'}. 오른쪽으로 벌려 거리를 만들어봐.`:copy[1];
  return {title:copy[0],text:why,detail:p.reason==='incomplete'?'패스 실패 · 전진한 야드 없음. 같은 배치에서 다시 연습하자.':'짧은 연습을 같은 배치에서 다시 시작해.'};
 }
 if(m.trial)return {title:r.outcome==='touchdown'?'재도전 터치다운!':m.endReason==='out'?'밖으로 나가 재도전 끝':'이번 재도전이 끝났어',text:'처음 달렸을 때와 이번 결과를 비교해보자.',detail:progress};
 if(m.mode==='practice'){
  // [U8-U9] Explain who still has the ball and what the player actually does next.
  const after=off?'이제 공이 상대 팀으로 넘어가. 이번엔 우리가 막아보자!':'공격과 수비를 모두 해봤어. 이제 호두의 강점을 키워보자!';
  if(r.outcome==='touchdown')return {title:`${owner} 터치다운 · 6점!`,text:`공을 들고 끝 구역에 도착했어. ${after}`,detail:progress};
  if(r.outcome==='safety')return {title:`세이프티 · ${next} 2점`,text:`공을 가진 채 자기 끝 구역에서 잡혔어. ${after}`,detail:progress};
  if(r.outcome==='turnover')return {title:off?'네 번의 기회를 모두 썼어':'상대의 네 번을 모두 막았어!',text:`${owner} 팀이 네 번 안에 노란 목표선에 닿지 못했어. ${after}`,detail:`${progress} · 목표까지 ${remaining}야드 부족`};
  if(r.outcome==='first_down')return {title:off?'노란 선 통과! 기회가 다시 4번이야':'상대가 노란 선을 넘었어',text:off?'전진한 자리로 파란 출발선을 옮겼어. 호두는 그 뒤에서 다시 공을 받아. 우리 공격은 계속이야!':'상대에게 기회가 다시 4번 생겼어. 우린 계속 수비야. 다음 달리기를 막아보자.',detail:`${progress} · 다음 목표까지 시도 4번`}; // [U10]
  return {title:m.endReason==='out'?'밖으로 나가 이번 시도 끝':off?'잡혔지만, 우리 공격은 계속돼':'공 든 상대를 멈췄어!',text:off?`공은 아직 우리 팀에게 있어. ${m.endReason==='out'?'나간':'잡힌'} 자리로 파란 출발선을 옮겼어. 호두는 그 뒤에서 다시 공을 받아. 전진한 거리는 그대로야.`:`이번 달리기는 끝났지만, 공은 아직 상대 팀에게 있어. 남은 기회는 ${r.chances}번. 우린 같은 자리에서 다시 막아보자.`,detail:`${progress} · 노란 목표선까지 ${remaining}야드 · 남은 기회 ${r.chances}번`}; // [U10]
 }
 if(r.outcome==='touchdown')return {title:`${owner} 터치다운!`,text:'끝 구역에 공이 들어갔어. 6점!',detail:progress};
 if(r.outcome==='safety')return {title:`세이프티 · ${next} 2점`,text:'공을 가진 채 자기 끝 구역에서 잡혔어.',detail:progress};
 if(r.outcome==='first_down')return {title:'공격 기회, 다시 4번!',text:`목표를 넘었어. 같은 자리에서 ${owner} 공격을 계속해.`,detail:progress};
 if(r.outcome==='turnover')return {title:`이제 ${next} 공격!`,text:`네 번 안에 목표에 닿지 못했어.`,detail:`${progress} · ${remaining}야드 부족`};
 return {title:m.endReason==='out'?'밖으로 나가 이번 시도 끝':off?'잡혔지만, 여기서 계속!':'한 시도를 막았어!',text:`${owner} 공격 계속 · 남은 시도 ${r.chances}번`,detail:`${progress} · ${remaining}야드 남음`};
}

// Pre-snap distance starts at the line of scrimmage, not the RB's backfield position.
export function teamSituation(m){
 const r=m.rules,last=r.history.at(-1);
 const spot=m.phase==='result'?r.spotZ:r.playStartZ;
 return {attempt:m.phase==='result'&&last?5-last.chances:5-r.chances,
  spotZ:spot,toGoal:Math.round(Math.max(0,(r.goalZ-spot)*r.direction/YARD)*10)/10, // [U10] Field reference survives the backfield reset.
  remaining:Math.max(0,Math.ceil((r.targetZ-spot)*r.direction/YARD))};
}
