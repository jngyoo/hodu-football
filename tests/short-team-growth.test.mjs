import test from 'node:test';
import assert from 'node:assert/strict';
import {beginTeamRun,createTeamMatch,continueTeamMatch,stepTeamMatch,getActor,runner,finishTeamPlay,train,replayMatch,BASE,resultCopy} from '../dist/team-match.mjs';
import {advancePositionIntro} from '../dist/position-intro.mjs';
const idle={x:0,z:0};
function start(){const m=createTeamMatch();for(let i=0;i<4;i++)continueTeamMatch(m);while(m.roleIntro)advancePositionIntro(m);return m;}
function prepare(m){while(m.roleIntro)advancePositionIntro(m);const h=getActor(m,'hodu');h.x=m.ready.x;h.z=m.rules.direction<0?m.ready.z:m.rules.playStartZ+4;for(let i=0;i<180&&m.phase!=='live';i++)stepTeamMatch(m,idle,1/60);assert.equal(m.phase,'live');beginTeamRun(m);}
for(const [spot,result] of [[-1.2,'continue'],[-5.2,'first_down'],[-20,'touchdown'],[20,'safety']])test(`[U8-U9] practice respects ${result} before changing possession`,()=>{
 const m=start();prepare(m);finishTeamPlay(m,spot);assert.equal(m.rules.outcome,result);
 const history=structuredClone(m.rules.history);assert.doesNotMatch(resultCopy(m).detail,/실제 경기라면/);
 for(let i=0;i<300;i++)stepTeamMatch(m,idle,1/60);
 assert.equal(m.phase,'result','result waits for the player');assert.deepEqual(m.rules.history,history);
 continueTeamMatch(m);
 if(['continue','first_down'].includes(result)){
  assert.equal(m.phase,'formation');assert.equal(m.drive,0);assert.equal(m.rules.playStartZ,spot);
  assert.equal(m.rules.chances,result==='continue'?3:4);assert.equal(m.rules.targetZ,result==='continue'?-4:spot-4);
  prepare(m);finishTeamPlay(m,-20,'touchdown');continueTeamMatch(m);
 }
 assert.equal(m.phase,'change');continueTeamMatch(m);
 for(let n=1;n<=4;n++){
  prepare(m);finishTeamPlay(m,0,'tackle','hodu');
  assert.equal(m.rules.chances,4-n);assert.doesNotMatch(resultCopy(m).detail,/실제 경기라면/);
  if(n<4)assert.match(resultCopy(m).text,/공은 아직 상대 팀에게 있어/);
  continueTeamMatch(m);assert.equal(m.phase,n<4?'formation':'training');
 }
 assert.equal(m.history.length,['continue','first_down'].includes(result)?6:5);assert.equal(m.tackles,4);
 const count=m.history.length;
 assert.equal(train(m,'speed'),true);assert.equal(train(m,'turn'),false);
 continueTeamMatch(m);assert.equal(m.phase,'formation');assert.equal(m.receiving,null);assert.equal(m.trial,true);
 assert.equal(m.history.length,count);assert.equal(m.baseline.gain,spot/-0.4);assert.equal(m.stats.speed,4.32);

});
test('first live play has moving QB and defenders, without a frozen lane exercise',()=>{
 const m=start();prepare(m);const before=structuredClone(m.actors);
 for(let i=0;i<48;i++)stepTeamMatch(m,idle,1/60);
 for(const id of ['qb','rival','safety']){const a=getActor(m,id),b=before.find(x=>x.id===id);assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>.25,`${id} must move`);}
 assert.ok(m.blocks>0,'center has engaged the actual defender');assert.equal(m.phase,'live');
});
test('[U9] four unsuccessful attack attempts rotate once; scoring ends defense before growth',()=>{
 const m=start();
 for(let n=1;n<=4;n++){
  prepare(m);finishTeamPlay(m,0);assert.equal(m.rules.chances,4-n);
  continueTeamMatch(m);assert.equal(m.phase,n<4?'formation':'change');assert.equal(m.drive,n<4?0:1);
 }
 continueTeamMatch(m);prepare(m);finishTeamPlay(m,20,'touchdown');continueTeamMatch(m);
 assert.equal(m.phase,'training');assert.equal(m.history.length,5);assert.deepEqual(m.score,[0,6]);
});
test('[U9] advancing near the end zone keeps the next formation on the existing field',()=>{
 const m=start();prepare(m);finishTeamPlay(m,-18);continueTeamMatch(m);
 assert.equal(m.rules.targetZ,-20);assert.equal(m.rules.chances,4);
 for(const a of m.actors)assert.ok(a.z>=-22.8&&a.z<=22.8);
});
test('a teammate tackle is not counted as Hodu making a tackle',()=>{
 const m=start();prepare(m);finishTeamPlay(m,-20);continueTeamMatch(m);continueTeamMatch(m);prepare(m);finishTeamPlay(m,1,'tackle','qb');assert.equal(m.tackles,0);assert.equal(m.history.at(-1).tackler,'qb');
});
for(const fps of [15,60])for(const choice of ['speed','turn'])test(`actual movement completes practice, ${choice} training and first pass at ${fps} FPS`,()=>{
 const m=start();let released=false,lastPhase=m.phase;
 for(let i=0;i<fps*300&&m.phase!=='receiving_done';i++){
  if(m.roleIntro){advancePositionIntro(m);continue;}
  if(m.phase==='training'){assert.ok(m.history.length>2);assert.equal(new Set(m.history.map(p=>p.drive)).size,2);assert.equal(train(m,choice),true);continue;}
  if(['result','change','trained','trial_done'].includes(m.phase)){if(m.receiving&&!m.receiving.caught&&m.phase==='result')stepTeamMatch(m,idle,1/fps);continueTeamMatch(m);continue;}
  if(m.phase!==lastPhase){released=false;lastPhase=m.phase;}
  let input=idle;
  if(released){
   const h=getActor(m,'hodu'),r=runner(m),off=m.rules.direction<0;
   const target=m.phase==='formation'?{x:m.ready.x,z:off?m.ready.z:m.rules.playStartZ+4}:m.receiving?(m.receiving.stage==='flight'?m.receiving.target:m.receiving.caught?{x:h.x,z:-21}:{x:6,z:-15}):off?{x:-4,z:h.z-6}:r;
   const dx=target.x-h.x,dz=target.z-h.z,n=Math.hypot(dx,dz);
   if(n>.15)input={x:dx/n,z:dz/n};
  }
  stepTeamMatch(m,input,1/fps);released=true;
 }
 assert.equal(m.phase,'receiving_done');assert.ok(m.history.length>2);assert.ok(m.baseline.trace.length>0);
 assert.equal(m.stats.speed,choice==='speed'?4.32:BASE.speed);assert.equal(m.stats.turn,choice==='turn'?36:BASE.turn);
 assert.equal(m.receiving.caught,true);assert.equal(m.learning.seen.first_reception,true);assert.ok(Number.isFinite(m.rules.gain));
 const stats={...m.stats};assert.equal(replayMatch(m),true);assert.deepEqual(m.stats,stats);assert.equal(m.receiving,null);
});
