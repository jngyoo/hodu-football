import test from 'node:test';
import assert from 'node:assert/strict';
import {PASS,isReceiverOpen,createReceiving,launchPass,advanceFlight,passBallPosition} from '../dist/receiving.mjs';
import {beginTeamRun,createTeamMatch,continueTeamMatch,stepTeamMatch,getActor,startReceiving,retryReceiving,finishTeamPlay,resultCopy,train} from '../dist/team-match.mjs';
const idle={x:0,z:0};
function practice(){const m=createTeamMatch();m.phase='training';train(m,'speed');startReceiving(m);return m;}
function live(m){const h=getActor(m,'hodu');h.x=m.ready.x;h.z=m.ready.z;for(let i=0;i<180&&m.phase!=='live';i++)stepTeamMatch(m,idle,1/60);assert.equal(m.phase,'live');beginTeamRun(m);}
function moveToward(m,target,fps=60){const h=getActor(m,'hodu'),dx=target.x-h.x,dz=target.z-h.z,n=Math.hypot(dx,dz);stepTeamMatch(m,n<.1?idle:{x:dx/n,z:dz/n},1/fps);}
test('only an advanced receiver with separation and a clear throwing lane is open',()=>{
 const q={x:0,z:2},h={x:5,z:-3};assert.equal(isReceiverOpen(q,h,[],0),true);
 assert.equal(isReceiverOpen(q,{x:5,z:1},[],0),false);
 assert.equal(isReceiverOpen(q,h,[{x:5,z:-4}],0),false);
 assert.equal(isReceiverOpen(q,h,[{x:2.5,z:-.5}],0),false);
});
test('pass has a fixed led target, visible arc, catch assistance and a genuine miss',()=>{
 const p=createReceiving(),q={x:0,z:2},h={x:5,z:-3,vx:1,vz:-2};
 assert.equal(launchPass(p,q,h,-20),true);const target={...p.target};assert.equal(launchPass(p,q,h,-20),false);
 assert.equal(advanceFlight(p,h,[],PASS.flight/2),null);assert.ok(passBallPosition(p).y>3);assert.deepEqual(p.target,target);
 assert.equal(advanceFlight(p,target,[],PASS.flight/2),'caught');assert.equal(p.caught,true);
 const miss=createReceiving();launchPass(miss,q,h,-20);assert.equal(advanceFlight(miss,{x:-8,z:8},[],1),'incomplete');assert.equal(miss.caught,false);
});
test('after snap QB keeps the ball; Hodu cannot earn a touchdown without receiving',()=>{
 const m=practice();live(m);assert.equal(m.ballOwner,'qb');assert.equal(m.receiving.stage,'route');assert.equal(finishTeamPlay(m,-20,'touchdown'),false);assert.equal(m.phase,'live');
});
for(const fps of [15,60])test(`first pass can be caught and run into the end zone at ${fps} FPS`,()=>{
 const m=practice();live(m);stepTeamMatch(m,idle,1/fps);let flightSeen=false;
 for(let i=0;i<fps*20&&m.phase==='live';i++){
  const p=m.receiving;flightSeen ||= p.stage==='flight';
  moveToward(m,p.stage==='flight'?p.target:p.caught?{x:getActor(m,'hodu').x,z:-21}:{x:6,z:-15},fps);
 }
 assert.equal(flightSeen,true);assert.equal(m.receiving.caught,true);assert.equal(m.rules.outcome,'touchdown');assert.equal(m.ballOwner,'hodu');
 assert.match(resultCopy(m).title,/터치다운/);continueTeamMatch(m);assert.equal(m.phase,'receiving_done');
 const stats={...m.stats},learning=m.learning;assert.equal(retryReceiving(m),true);assert.equal(m.receiving.attempt,2);assert.equal(m.receiving.caught,false);assert.deepEqual(m.stats,stats);assert.equal(m.learning,learning);
});
test('running away from a thrown pass is incomplete and retries without duplicate rewards',()=>{
 const m=practice();live(m);stepTeamMatch(m,idle,1/60);
 for(let i=0;i<600&&m.receiving.stage==='route'&&m.phase==='live';i++)moveToward(m,{x:6,z:-15});
 assert.equal(m.receiving.stage,'flight');
 for(let i=0;i<120&&m.phase==='live';i++)stepTeamMatch(m,{x:-1,z:1},1/60);
 assert.equal(m.receiving.reason,'incomplete');assert.ok(m.rules.gain===0);assert.equal(m.receiving.caught,false);assert.equal(m.learning.seen.first_reception,undefined);
 assert.match(resultCopy(m).title,/땅/);const stats={...m.stats};for(let i=0;i<65;i++)stepTeamMatch(m,idle,1/60);continueTeamMatch(m);assert.equal(m.phase,'formation');assert.equal(m.receiving.attempt,2);assert.deepEqual(m.stats,stats);assert.equal(m.ballOwner,null);
});
test('idle receiver ends with a pressure or coverage explanation instead of hanging',()=>{
 const m=practice();live(m);for(let i=0;i<900&&m.phase==='live';i++)stepTeamMatch(m,idle,1/60);
 assert.equal(m.phase,'result');assert.ok(['covered','sack'].includes(m.receiving.reason));assert.equal(m.receiving.caught,false);assert.ok(m.rules.gain<=0);assert.ok(resultCopy(m).text);for(let i=0;i<65;i++)stepTeamMatch(m,idle,1/60);continueTeamMatch(m);assert.equal(m.phase,'formation');
});
test('leaving the field before a pass is a drill reset, not a completed reception',()=>{
 const m=practice();live(m);stepTeamMatch(m,idle,1/60);
 for(let i=0;i<300&&m.phase==='live';i++)stepTeamMatch(m,{x:1,z:0},1/60);
 assert.equal(m.receiving.reason,'route_out');assert.equal(m.receiving.caught,false);assert.ok(m.rules.gain===0);
});
