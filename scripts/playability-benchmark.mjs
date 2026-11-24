import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
const root=resolve(process.argv[2]||'.'),base=pathToFileURL(root+'/dist/');
const O=await import(new URL('onboarding.mjs',base)),T=await import(new URL('team-match.mjs',base)),P=await import(new URL('position-intro.mjs',base));
const idle={x:0,z:0},round=n=>Math.round(n*100)/100;
function toward(a,b){const x=b.x-a.x,z=b.z-a.z,n=Math.hypot(x,z);return n<.12?idle:{x:x/n,z:z/n};}
function opening(){const o=O.createOnboarding({connected:true});let firstControl=null,beforeDrive=null;
 for(let i=0;i<36000&&o.phase!=='team_join';i++){
  const v=O.onboardingView(o);if(v.controllable)firstControl??=o.metrics.totalSeconds;
  if(o.phase==='drive')beforeDrive??={...o.metrics};
  if(v.button||v.canAdvance){O.advanceOnboarding(o);}
  const input=!o.needsRelease&&v.controllable?o.phase==='move'||o.phase==='greeting'?toward(o.hero,O.PRACTICE_BALL):{x:0,z:-1}:idle;
  O.stepOnboarding(o,input,1/60);
 }
 return {firstControl:round(firstControl),beforeDrive,atTeam:{...o.metrics},outcome:o.rules.outcome,plays:o.rules.history?.length};}
function solo(route){const o=O.createOnboarding({connected:true});o.phase='memory';O.advanceOnboarding(o);for(let i=0;i<90;i++)O.stepOnboarding(o,idle,1/60);O.beginOnboarding(o);while(o.phase==='lineup')O.stepOnboarding(o,idle,1/60);O.advanceOnboarding(o);
 for(let i=0;i<1200&&o.phase==='drive';i++)O.stepOnboarding(o,route==='straight'?{x:0,z:-1}:o.hero.x<4?{x:1,z:0}:{x:0,z:-1},1/60);
 return {gain:round(o.gain),outcome:o.rules.outcome,seconds:round(o.practice?.seconds??o.practiceLog.at(-1)?.seconds??0)};}
function ready(m){while(m.roleIntro)P.advancePositionIntro(m);const h=T.getActor(m,'hodu');h.x=m.ready.x;h.z=m.rules.direction<0?m.ready.z:m.rules.playStartZ+4;for(let i=0;i<500&&m.phase!=='live';i++)T.stepTeamMatch(m,idle,1/60);T.stepTeamMatch(m,idle,1/60);}
function run(route,training){const m=T.createTeamMatch();for(let i=0;i<3;i++)T.continueTeamMatch(m);if(training)m.stats={...m.stats,...(training==='speed'?{speed:4.32}:{turn:T.TRAINING.turn.value})};ready(m);
 for(let i=0;i<1800&&m.phase==='live';i++){const h=T.getActor(m,'hodu');const input=route==='straight'?{x:0,z:-1}:toward(h,h.z>-.4?{x:-1.8,z:-.5}:h.z>-4?{x:-1.8,z:-5}:{x:-4,z:h.z-6});T.stepTeamMatch(m,input,1/60);}
 return {gain:round(m.rules.gain),seconds:round(m.playTime),outcome:m.rules.outcome};}
function defense(route){const m=T.createTeamMatch();m.drive=1;m.newDrive=true;T.formation(m);ready(m);
 if(route==='trailing'||route==='ahead'){const h=T.getActor(m,'hodu'),r=T.runner(m);h.x=r.x;h.z=r.z+(route==='trailing'?-2:4);T.getActor(m,'qb').x=10;T.getActor(m,'block').x=-10;}
 for(let i=0;i<1800&&m.phase==='live';i++){const h=T.getActor(m,'hodu'),r=T.runner(m);T.stepTeamMatch(m,route==='wait'?idle:toward(h,route!=='intercept'?r:{x:r.x+(r.vx||0)*.6,z:r.z+2.5}),1/60);}
 return {gain:round(m.rules.gain),outcome:m.rules.outcome,tackler:m.history.at(-1)?.tackler,seconds:round(m.playTime)};}
function pass(route){const m=T.createTeamMatch();T.startReceiving(m);ready(m);let thrown=false;
 for(let i=0;i<1800&&m.phase==='live';i++){const p=m.receiving,h=T.getActor(m,'hodu');thrown ||=p.stage==='flight';const target=p.stage==='flight'?p.target:p.caught?{x:h.x,z:-21}:T.receivingHintTarget?T.receivingHintTarget(m):{x:6,z:-13};T.stepTeamMatch(m,route==='straight'?{x:0,z:-1}:toward(h,target),1/60);}
 return {thrown,caught:m.receiving.caught,reason:m.receiving.reason,gain:round(m.rules.gain)};}
console.log(JSON.stringify({method:'60 FPS deterministic model inputs; immediate acknowledgement; no human reading or rendering time. Team routes begin at the ready marker. Trailing/ahead isolate Hodu by moving allied tacklers aside.',opening:opening(),solo:{straight:solo('straight'),wide:solo('wide')},attack:{straight:run('straight'),speedStraight:run('straight','speed'),blockLane:run('lane'),speedLane:run('lane','speed'),turnLane:run('lane','turn')},defense:{chase:defense('chase'),trailing:defense('trailing'),ahead:defense('ahead'),idle:defense('wait')},pass:{straight:pass('straight'),guided:pass('guided')}},null,2));
