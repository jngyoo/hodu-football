import {sound} from './audio.mjs';
import {sweptDistance} from './evasion.mjs';
export {sweptDistance} from './evasion.mjs';
import {EVASION} from './experience.mjs';
// Isolated feel experiment. No possession, learning gates, rewards or career state.
import {sweepHit} from './physics.mjs';
export const BUILD='juke-1';
export const DEFAULTS=Object.freeze({forwardSpeed:5,lateralSpeed:7,lateralAccel:60,triggerDistance:8.8,chargeSpeed:8,windup:EVASION.windup,rivalDelay:.22,lungeDuration:.75,recovery:.85,collisionRadius:1,nearMargin:EVASION.nearMargin,slowDuration:EVASION.slowDuration,slowScale:EVASION.slowScale,autoForward:false,feedback:true});
export const LIMITS=Object.freeze({forwardSpeed:[3,7],lateralSpeed:[5,10],lateralAccel:[30,100],triggerDistance:[5.5,10],chargeSpeed:[6,12],windup:[.25,.6],rivalDelay:[.1,.4],lungeDuration:[.5,1],recovery:[.6,1.2],collisionRadius:[.8,1.2],nearMargin:[.15,.8],slowDuration:[.1,.4],slowScale:[.2,.7]});
export const COURSE=Object.freeze({left:-6.5,right:6.5,start:14,goal:-41,back:18});
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const point=a=>({x:a.x,z:a.z});
const approach=(v,to,amount)=>v+clamp(to-v,-amount,amount);
export function settings(input={}){const out={...DEFAULTS};for(const [key,[lo,hi]] of Object.entries(LIMITS)){const n=Number(input[key]);if(input[key]!==undefined&&Number.isFinite(n))out[key]=clamp(n,lo,hi);}for(const key of ['autoForward','feedback'])if(typeof input[key]==='boolean')out[key]=input[key];return out;}
export function createJuke(config={}){
 return {build:BUILD,config:settings(config),phase:'ready',time:0,wall:0,started:false,hero:{x:0,z:14,vx:0,vz:0,facing:Math.PI},defenders:[[-.9,4,'91'],[.9,-12,'21'],[0,-28,'54']].map(([x,z,id])=>({id,x,z,spawnZ:z,vx:0,vz:0,phase:'waiting',clock:0,aimX:0,aimZ:1,encounter:null})),active:0,combo:0,bestCombo:0,jukes:0,safe:0,inputs:[],lastX:0,events:[],sequence:0,slow:0,impact:0,outcome:null,resultAt:null,review:null};
}
export function startJuke(m){if(m.phase!=='ready')return false;m.phase='running';m.started=true;emit(m,'start');return true;}
function emit(m,type,extra={}){const e={id:++m.sequence,type,sim:m.time,wall:m.wall,...extra};m.events.push(e);return e;}
function aim(d,h){const x=h.x-d.x,z=h.z-d.z,n=Math.hypot(x,z)||1;d.aimX=x/n;d.aimZ=z/n;}

function encounter(m,d){d.encounter={defender:d.id,startSim:m.time,startWall:m.wall,commit:null,minDistance:null,result:null,inputs:m.lastX!==0&&m.inputs.length?[{...m.inputs.at(-1)}]:[],resolved:false};d.phase='windup';d.clock=(m.context==='story'&&d.id==='91'?.6:m.config.windup)+(d.id==='54'?m.config.rivalDelay:0);aim(d,m.hero);emit(m,'windup',{defender:d.id});sound.play('windup',{defender:d.id,point:d,sim:m.time,wall:m.wall,id:m.sequence});}
function commit(m,d){if(m.context==='story'&&d.id==='91')m.slow=m.config.slowDuration; // [D2] First defender only.
 aim(d,m.hero);d.phase='lunge';d.clock=m.config.lungeDuration;d.encounter.commit={sim:m.time,wall:m.wall,hero:point(m.hero),defender:point(d),direction:{x:d.aimX,z:d.aimZ},heroVelocity:{x:m.hero.vx,z:m.hero.vz}};emit(m,'commit',{defender:d.id,point:point(d)});sound.play('commit',{defender:d.id,point:d,sim:m.time,wall:m.wall,id:m.sequence,eventAt:globalThis.performance?.now()});}
function timing(e){if(!e?.commit)return null;const changes=e.inputs.filter(i=>i.x!==0),after=changes.find(i=>i.sim>=e.commit.sim),input=after??changes.at(-1);return input?{sim:input.sim-e.commit.sim,wall:input.wall-e.commit.wall,direction:input.x}:null;}
function resolveMiss(m,d){const e=d.encounter;if(!e||e.resolved)return;
 e.resolved=true;e.timing=timing(e);e.result=e.minDistance!==null&&e.minDistance<=m.config.collisionRadius+m.config.nearMargin?'juke':'safe';e.endSim=m.time;e.endWall=m.wall;
 if(e.result==='juke'){m.jukes++;m.combo++;m.bestCombo=Math.max(m.bestCombo,m.combo);m.slow=m.config.slowDuration;emit(m,'juke',{defender:d.id,combo:m.combo,minDistance:e.minDistance});}
 else{m.safe++;m.combo=0;emit(m,'safe',{defender:d.id,minDistance:e.minDistance});}
 m.active++;d.phase='recover';d.clock=m.config.recovery;d.vx=d.vz=0;
 sound.play('recover',{defender:d.id,point:d,sim:m.time,wall:m.wall});
}
function end(m,outcome,d=null){m.phase='result';m.outcome=outcome;m.resultAt=m.wall;m.slow=0;m.impact=outcome==='tackle'?.5:0;m.hero.vx=m.hero.vz=0;
 if(d){const e=d.encounter;if(e){e.resolved=true;e.result='tackle';e.timing=timing(e);e.endSim=m.time;e.endWall=m.wall;}m.review={defender:d.id,commit:e?.commit??null,timing:e?.timing??null,contact:{hero:point(m.hero),defender:point(d)},nearEdge:Math.abs(m.hero.x)>6.2};}
 emit(m,outcome,{defender:d?.id??null});
}
export function canRestart(m){return m.phase==='result'&&m.wall-m.resultAt>=.5;}
export function stepJuke(m,input={},realDt=0){
 if(!Number.isFinite(realDt)||realDt<=0||m.phase==='ready')return;
 const x=clamp(Number(input.x)||0,-1,1),z=m.config.autoForward?-1:clamp(Number(input.z)||0,-1,1);
 if(m.phase==='running'&&x!==m.lastX){const e={sim:m.time,wall:m.wall,x,z,velocity:{x:m.hero.vx,z:m.hero.vz}};m.lastX=x;if(m.inputs.length<6000)m.inputs.push(e);const d=m.defenders[m.active];if(d?.encounter&&!d.encounter.resolved)d.encounter.inputs.push({...e});emit(m,'steer',{x});}
 // Both movement and swept contact use <= 1/240-second substeps. Slow motion
 // scales simulation only; recovery gate and telemetry retain active real time.
 let remaining=Math.min(realDt,.1);
 while(remaining>1e-9){const real=Math.min(remaining,1/240);remaining-=real;m.wall+=real;
  const dt=real*(m.slow>0?m.config.slowScale:1);m.slow=Math.max(0,m.slow-real);m.impact=Math.max(0,m.impact-real);
  if(m.phase==='running')tick(m,{x,z},dt);
 }
}
function tick(m,input,dt){
 m.time+=dt;const h=m.hero,c=m.config,h0=point(h);h.vx=approach(h.vx,input.x*c.lateralSpeed,c.lateralAccel*dt);h.vz=input.z*c.forwardSpeed;
 h.x=clamp(h.x+h.vx*dt,COURSE.left,COURSE.right);h.z=clamp(h.z+h.vz*dt,COURSE.goal-1,COURSE.back);if(Math.abs(h.x)>=6.5)h.vx=0;if(Math.hypot(h.vx,h.vz)>.05)h.facing=Math.atan2(h.vx,h.vz);
 for(const d of m.defenders){if(d.phase==='recover'){d.clock-=dt;if(d.clock<=0)d.phase='done';}}
 const d=m.defenders[m.active];
 if(d){const d0=point(d);
  if(d.phase==='waiting'){
   // Only the next opponent engages. The others stay spaced along the course.
   if(h.z<d.z-1){d.encounter={defender:d.id,startSim:m.time,startWall:m.wall,commit:null,minDistance:null,result:'safe',inputs:[],resolved:true,endSim:m.time,endWall:m.wall,timing:null};m.safe++;m.combo=0;m.active++;d.phase='done';emit(m,'safe',{defender:d.id,minDistance:null});}
   else if(Math.hypot(h.x-d.x,h.z-d.z)<=c.triggerDistance+(d.id==='54'?c.forwardSpeed*c.rivalDelay:0))encounter(m,d);
   else if(h.z-d.z<c.triggerDistance+2){d.x=approach(d.x,h.x,2*dt);aim(d,h);}
  }else if(d.phase==='windup'){
   aim(d,h);d.clock-=dt;if(d.clock<=0)commit(m,d);
  }else if(d.phase==='lunge'){
   d.vx=d.aimX*c.chargeSpeed;d.vz=d.aimZ*c.chargeSpeed;d.x+=d.vx*dt;d.z+=d.vz*dt;d.clock-=dt;
  }
  if(d.phase!=='done'){
   const distance=sweptDistance(h0,h,d0,d);if(d.encounter?.commit)d.encounter.minDistance=Math.min(d.encounter.minDistance??Infinity,distance);
   const hit=sweepHit(h0,h,d0,d,c.collisionRadius);
   const goal=h.z<=COURSE.goal?(COURSE.goal-h0.z)/(h.z-h0.z||-1):null;
   if(hit!==null&&(goal===null||hit<=goal)){h.x=h0.x+(h.x-h0.x)*hit;h.z=h0.z+(h.z-h0.z)*hit;d.x=d0.x+(d.x-d0.x)*hit;d.z=d0.z+(d.z-d0.z)*hit;end(m,'tackle',d);return;}
   if(d.phase==='lunge'){
    // Count a miss only after the runner has passed and the separation grows,
    // or the full committed charge has ended. Never reward a near-hit first.
    const separating=(h.x-d.x)*(h.vx-d.vx)+(h.z-d.z)*(h.vz-d.vz)>0;
    if(d.clock<=0||(separating&&h.z<d.z&&Math.hypot(h.x-d.x,h.z-d.z)>c.collisionRadius+.08))resolveMiss(m,d);
   }
  }
 }
 if(h.z<=COURSE.goal)end(m,'finish');else if(m.time>=45)end(m,'timeout');
}
export function failureCopy(m){
 if(m.outcome==='finish')return {title:'끝까지 빠져나왔어!',detail:m.context==='story'?'':`JUKE ${m.jukes}회 · 최고 ${m.bestCombo}콤보`}; // [D5] Stats appear once in the story result.
 if(m.outcome==='timeout')return {title:'다시 리듬을 잡아보자',detail:'앞으로 달리며 수비의 발을 봐. 발을 딛고 달려들 때 옆으로!'};
 const r=m.review,t=r?.timing;
 // [U5] Explain the visible event in everyday language; lab diagnostics stay intact.
 if(m.context==='story'){
  if(!r?.commit)return {title:'수비에게 너무 가까이 갔어',detail:'수비가 몸을 낮추면 잠깐 거리를 둬. “지금 옆으로!”가 보일 때 옆으로 빠져봐.'};
  if(r.nearEdge)return {title:'옆으로 피할 공간이 부족했어',detail:'가장자리까지 가지 말고, 옆으로 움직일 공간을 남겨봐.'};
  if(!t)return {title:'달려오는 길에서 잡혔어',detail:'수비는 한 번 달려들면 방향을 바꾸지 못해. “지금 옆으로!”가 보이면 옆으로 피하자.'};
  if(t.sim<0)return {title:'조금 일찍 옆으로 움직였어',detail:'수비가 아직 너를 보고 있었어. “지금 옆으로!”가 보이면 옆으로 빠져봐.'};
  return {title:'피하는 도중에 잡혔어',detail:'옆으로 더 빠져야 했어. “곧 달려든다!”가 보이면 빈 쪽을 보고 움직여봐.'};
 }
 if(!r?.commit)return {title:'돌진하기 전에 닿았어',detail:'몸을 낮추는 동안 거리를 두고, 발을 딛는 순간을 봐.'};
 if(r.nearEdge)return {title:'옆으로 빠질 공간이 부족했어',detail:'가장자리에 몰리기 전에 안쪽 공간을 남겨봐.'};
 if(!t)return {title:'돌진 경로에 그대로 있었어',detail:'수비가 발을 딛고 달려들면 옆으로 빠져봐.'};
 if(t.sim<0)return {title:'수비가 바뀐 위치를 조준했어',detail:'예고 중에는 계속 너를 보고 있어. 발을 딛는 순간을 기다려봐.'};
 return {title:'빠져나가기 전에 닿았어',detail:'돌진 경로를 벗어날 거리가 부족했어. 다음엔 조금 먼저, 빈 쪽으로 꺾어봐.'};
}
export function runRecord(m){return {build:m.build,context:m.context??'lab',config:{...m.config},outcome:m.outcome,simSeconds:m.time,activeWallSeconds:m.wall,combo:m.bestCombo,jukes:m.jukes,safe:m.safe,events:structuredClone(m.events.filter(e=>e.type!=='steer')),inputs:structuredClone(m.inputs),encounters:m.defenders.filter(d=>d.encounter).map(d=>structuredClone(d.encounter))};}
export function createSession(){return {schema:1,build:BUILD,startedAt:new Date().toISOString(),totalAttempts:0,runs:[],restarts:[],pauses:[]};}
export function recordRun(session,m){session.runs.push({attempt:++session.totalAttempts,...runRecord(m)});if(session.runs.length>100)session.runs.shift();}
export function recordRestart(session,readyAtMs,nowMs){session.restarts.push({afterAttempt:session.runs.at(-1)?.attempt??0,seconds:Math.max(0,(nowMs-readyAtMs)/1000)});if(session.restarts.length>100)session.restarts.shift();}
export function compareLastRuns(session){const runs=session.runs;if(runs.length<2)return [];const a=runs.at(-2),b=runs.at(-1);if(a.context!==b.context||JSON.stringify(a.config)!==JSON.stringify(b.config))return [];return b.encounters.flatMap(e=>{const before=a.encounters.find(p=>p.defender===e.defender);return before?.timing&&e.timing?[{defender:e.defender,before:before.timing.sim,after:e.timing.sim,beforeResult:before.result,afterResult:e.result}]:[];});}
