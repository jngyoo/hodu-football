import test from 'node:test';
import assert from 'node:assert/strict';
import {createTeamMatch,continueTeamMatch,stepTeamMatch,getActor,formation,finishTeamPlay,replayMatch,BODY_DIAMETER} from '../dist/team-match.mjs';
import {advancePositionIntro} from '../dist/position-intro.mjs';
import {advanceFirstPlay,firstPlayPaused,skipFirstPlay} from '../dist/first-play.mjs';
const step=(m,seconds,input={x:0,z:0},fps=60)=>{for(let i=0;i<Math.ceil(seconds*fps);i++)stepTeamMatch(m,input,1/fps);};
function firstPlay(){
 const m=createTeamMatch();for(let i=0;i<3;i++)continueTeamMatch(m);
 while(m.roleIntro)advancePositionIntro(m);
 const h=getActor(m,'hodu');h.x=m.ready.x;h.z=m.ready.z;step(m,.7);
 return m;
}
function run(m){advanceFirstPlay(m);step(m,1);advanceFirstPlay(m);step(m,1.3);advanceFirstPlay(m);step(m,.1);}
test('first snap and handoff wait for acknowledgement with ball, actors, rules and time frozen',()=>{
 const m=firstPlay();
 for(const [stage,owner] of [['snap_ready','line'],['handoff_ready','qb'],['run_ready','hodu']]){
  assert.equal(m.firstPlay.stage,stage);assert.equal(m.ballOwner,owner);
  const before=structuredClone(m);step(m,30,{x:1,z:-1});assert.deepEqual(m,before);
  advanceFirstPlay(m);step(m,stage==='snap_ready'?1:stage==='handoff_ready'?1.3:.1);
 }
 assert.equal(m.firstPlay.stage,'run');assert.equal(m.phase,'live');
});
for(const fps of [15,60])test(`player uses the blocked lane then resumes actual play at ${fps} FPS`,()=>{
 const m=firstPlay();run(m);
 const rival={...getActor(m,'rival')},q={...getActor(m,'qb')};
 // No time pressure while reading the on-field cue; contact remains real.
 step(m,5,undefined,fps);
 assert.deepEqual(getActor(m,'rival'),rival);assert.equal(m.blockEngaged,true);
 assert.ok(Math.hypot(getActor(m,'qb').x-q.x,getActor(m,'qb').z-q.z)>2);
 const h=getActor(m,'hodu'),lane=m.firstPlay.lane;
 for(let i=0;i<fps*6&&m.firstPlay.stage==='run';i++){
  const dx=lane.x-h.x;
  stepTeamMatch(m,{x:Math.abs(dx)>.18?Math.sign(dx):0,z:Math.abs(dx)<.3?-1:0},1/fps);
 }
 assert.equal(m.firstPlay.stage,'success');assert.equal(m.learning.seen.blocking_lane,true);
 assert.equal(m.rules.history.length,0,'learning feedback must not end the football play');
 assert.equal(m.blocks,1);assert.ok(h.z<=lane.z);
 for(const a of m.actors)for(const b of m.actors)if(a!==b)assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>=BODY_DIAMETER-.002);
 const frozen=structuredClone(m);step(m,20,{x:0,z:-1},fps);assert.deepEqual(m,frozen);
 advanceFirstPlay(m);assert.equal(m.learning.seen.first_team_play,true);
 step(m,.1);step(m,.1,{x:0,z:-1},fps);assert.notEqual(getActor(m,'rival').z,rival.z);
 finishTeamPlay(m,h.z);continueTeamMatch(m);
 if(m.phase==='formation'){
  h.x=m.ready.x;h.z=m.ready.z;
  const next=getActor(m,'hodu');next.x=m.ready.x;next.z=m.ready.z;step(m,.7);
  assert.equal(m.firstPlay,null);step(m,2.1);assert.equal(m.phase,'live');
 }
 m.phase='trial_done';replayMatch(m);assert.equal(m.learning.seen.first_team_play,true);
});
test('walking away from the protected lane earns no success and a tackle cannot leave a stuck guide',()=>{
 const m=firstPlay();run(m);step(m,1,{x:1,z:0});assert.equal(m.firstPlay.stage,'run');
 assert.equal(m.learning.seen.blocking_lane,undefined);
 finishTeamPlay(m,getActor(m,'hodu').z);assert.equal(m.firstPlay,null);assert.equal(firstPlayPaused(m),false);
});
test('skip resumes each paused stage and requires released input',()=>{
 for(const index of [0,1,2,3]){
  const m=firstPlay();
  if(index>0){advanceFirstPlay(m);step(m,1);}
  if(index>1){advanceFirstPlay(m);step(m,1.3);}
  if(index>2)advanceFirstPlay(m);
  assert.equal(skipFirstPlay(m),true);assert.equal(m.firstPlay,null);assert.equal(m.needsRelease,true);
  assert.equal(m.learning.seen.blocking_lane,undefined);assert.equal(skipFirstPlay(m),false);
  step(m,2.1);assert.equal(m.phase,'live');
 }
});
test('both quarterbacks clear the carrier path and turn to follow the runner after the handoff',()=>{
 for(const drive of [0,1]){
  const m=createTeamMatch();m.learning.seen.first_team_play=true;m.drive=drive;m.newDrive=true;formation(m);
  const h=getActor(m,'hodu');h.x=m.ready.x;h.z=drive?m.rules.playStartZ+4:m.ready.z;
  step(m,2.8);assert.equal(m.phase,'live');
  const q=getActor(m,drive?'edge':'qb'),start={...q};
  step(m,.5);assert.ok(Math.hypot(q.x-start.x,q.z-start.z)>.4);
 }
});
