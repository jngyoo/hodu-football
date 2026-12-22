import {advancePositionIntro} from '../dist/position-intro.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createTeamMatch,formation,stepTeamMatch,continueTeamMatch,choosePlayer,closeCard,train,replayMatch,finishTeamPlay,runner,getActor,FIELD,BASE,teamSituation,resultCopy} from '../dist/team-match.mjs';
import {YARD} from '../dist/rules.mjs';
const step=(m,seconds,input={x:0,z:0},fps=60)=>{for(let i=0;i<Math.ceil(seconds*fps);i++)stepTeamMatch(m,input,1/fps);};
function match(){const m=createTeamMatch({mode:'match'});for(let i=0;i<4;i++)continueTeamMatch(m);while(m.roleIntro)advancePositionIntro(m);return m;}
function prepare(m){while(m.roleIntro)advancePositionIntro(m);step(m,.1);const h=getActor(m,'hodu'),d=m.rules.direction;h.x=m.ready.x;h.z=d<0?m.ready.z:m.rules.playStartZ+d*4;step(m,.7);assert.equal(m.phase,'snap');step(m,2.1);assert.equal(m.phase,'live');step(m,.1);}
function finish(m,spot,reason){if(m.phase==='formation')prepare(m);finishTeamPlay(m,spot,reason);}
test('regulation field proportions retain the shared 10-yard unit',()=>{assert.equal(FIELD.goal*2/YARD,100);assert.equal(FIELD.end*2/YARD,120);assert.ok(Math.abs(FIELD.width/YARD-160/3)<1e-9);});
test('arrival cards and rival introduction retain the same six actors used in play',()=>{const m=createTeamMatch();assert.equal(m.phase,'story');const ids=m.actors.map(a=>a.id);for(let i=0;i<4;i++)continueTeamMatch(m);assert.equal(m.phase,'formation');assert.deepEqual(m.actors.map(a=>a.id),ids);assert.equal(new Set(ids).size,6);});
test('neither team starts automatically while inspecting the formation',()=>{for(const drive of [0,1]){const m=match();m.drive=drive;m.newDrive=true;formation(m);step(m,30);assert.equal(m.phase,'formation');assert.equal(m.rules.history.length,0);}});
test('player cards freeze readiness and movement until closed, then require fresh input',()=>{const m=match(),h=getActor(m,'hodu');h.x=m.ready.x;h.z=m.ready.z;assert.equal(choosePlayer(m,'qb'),true);step(m,20,{x:1,z:-1});assert.equal(m.phase,'formation');assert.equal(h.x,m.ready.x);closeCard(m);h.x=4;step(m,.2,{x:-1,z:0});assert.equal(h.x,4);step(m,.1);step(m,.2,{x:-1,z:0});assert.ok(h.x<4);});
test('snap precedes handoff and a held direction cannot immediately move the receiver',()=>{const m=match();step(m,.1);const h=getActor(m,'hodu');h.x=m.ready.x;h.z=m.ready.z;step(m,.7);assert.equal(m.phase,'snap');assert.equal(m.ballOwner,'line');step(m,.7);assert.equal(m.ballOwner,'qb');step(m,1.4,{x:0,z:-1});assert.equal(m.phase,'live');assert.equal(m.ballOwner,'hodu');const z=h.z;step(m,.2,{x:0,z:-1});assert.equal(h.z,z);step(m,.1);step(m,.2,{x:0,z:-1});assert.ok(h.z<z);});
test('a first down preserves possession and actual spot, then gives four fresh attempts',()=>{const m=match();finish(m,-5.2);assert.equal(m.rules.outcome,'first_down');assert.equal(m.phase,'result');step(m,20);assert.equal(m.phase,'result');continueTeamMatch(m);assert.equal(m.drive,0);assert.equal(m.rules.playStartZ,-5.2);assert.equal(m.rules.targetZ,-9.2);assert.equal(m.rules.chances,4);assert.equal(m.phase,'formation');assert.equal(m.learning.seen.first_down,true);});
test('repeat first downs auto-resume, but do not mark unexperienced short stops as taught',()=>{const m=match();finish(m,-5);continueTeamMatch(m);finish(m,-10);assert.equal(m.firstLesson,false);step(m,2);assert.equal(m.phase,'formation');assert.equal(m.learning.seen.stopped_play,undefined);});
test('positive gain on fourth down can still end a possession and only resolves once',()=>{const m=match();m.rules.chances=1;finish(m,-1);assert.equal(m.rules.outcome,'turnover');assert.equal(finishTeamPlay(m,-20),false);assert.equal(m.score[0],0);assert.equal(m.history.length,1);continueTeamMatch(m);assert.equal(m.phase,'change');assert.equal(m.drive,1);continueTeamMatch(m);assert.equal(m.rules.team,'opponent');assert.equal(m.rules.playStartZ,0);});
test('two possessions per team end with score, draw/win information and training',()=>{const m=match();for(let i=0;i<4;i++){assert.equal(m.drive,i);finish(m,m.rules.goalZ,'touchdown');assert.equal(m.rules.outcome,'touchdown');continueTeamMatch(m);if(i<3){assert.equal(m.phase,'change');continueTeamMatch(m);}}assert.equal(m.phase,'summary');assert.deepEqual(m.score,[12,12]);assert.equal(m.history.length,4);continueTeamMatch(m);assert.equal(m.phase,'training');});
test('safety awards two points to the other team and ends that possession',()=>{const m=match();finish(m,20,'tackle');assert.equal(m.rules.outcome,'safety');assert.deepEqual(m.score,[0,2]);continueTeamMatch(m);assert.equal(m.drive,1);});
test('training changes exactly one ability and cannot be stacked or selected prematurely',()=>{const m=match();assert.equal(train(m,'speed'),false);m.phase='training';assert.equal(train(m,'speed'),true);assert.equal(m.stats.speed,4.32);assert.equal(m.stats.turn,BASE.turn);assert.equal(train(m,'turn'),false);assert.equal(m.training,'speed');});
test('speed and turn training have measurable movement effects',()=>{
 const base=match(),speed=match(),turn=match();speed.stats.speed=4.32;turn.stats.turn=36;
 for(const m of [base,speed,turn]){prepare(m);m.actors.filter(a=>['rival','edge','safety'].includes(a.id)).forEach(a=>{a.x=9;a.z=-18;});}
 const zs=[base,speed].map(m=>getActor(m,'hodu').z);step(base,.5,{x:0,z:-1});step(speed,.5,{x:0,z:-1});
 assert.ok((zs[1]-getActor(speed,'hodu').z)>(zs[0]-getActor(base,'hodu').z)*1.19);
 for(const m of [base,turn]){getActor(m,'hodu').vx=3.6;step(m,.2,{x:-1,z:0});}
 assert.ok(getActor(turn,'hodu').vx<getActor(base,'hodu').vx-1.7);
});
test('growth trial reuses opening formation, retains score and does not add a second reward',()=>{const m=match();finish(m,-2);const baseline=m.baseline;const score=[...m.score];m.phase='training';train(m,'turn');continueTeamMatch(m);assert.equal(m.trial,true);assert.equal(m.rules.playStartZ,0);assert.equal(m.baseline,baseline);finish(m,-5);continueTeamMatch(m);assert.equal(m.phase,'trial_done');assert.deepEqual(m.score,score);assert.equal(Math.round(m.trialResult.gain*1e6)/1e6,13);assert.equal(replayMatch(m),true);assert.equal(m.stats.turn,36);m.phase='summary';continueTeamMatch(m);assert.equal(m.phase,'trained');});
test('directional input is normalized and invalid frame durations do not corrupt state',()=>{const m=match();prepare(m);stepTeamMatch(m,{x:NaN,z:Infinity},NaN);assert.ok(Number.isFinite(runner(m).z));});
for(const fps of [15,60])test(`actual movement and collisions complete the whole loop at ${fps} FPS`,()=>{
 const m=match();let frames=0,blocks=0;
 while(m.phase!=='summary'&&frames<fps*240){
  if(m.phase==='formation')prepare(m);
  else if(['result','change'].includes(m.phase)){continueTeamMatch(m);}
  else if(m.phase==='live'){
   const h=getActor(m,'hodu'),r=runner(m),off=m.rules.direction<0;
   const dx=off?(-4-h.x):(r.x-h.x),dz=off?-6:(r.z-h.z),n=Math.hypot(dx,dz)||1;
   stepTeamMatch(m,{x:dx/n,z:dz/n},1/fps);frames++;
  }else stepTeamMatch(m,{x:0,z:0},1/fps);
 }
 assert.equal(m.phase,'summary',`did not finish: ${m.phase}`);assert.equal(m.drive,4);assert.ok(m.plays>0);assert.ok(m.blocks>0,'blocker must interact with a defender');assert.ok(m.baseline.trace.length>0);
 continueTeamMatch(m);assert.equal(train(m,'speed'),true);continueTeamMatch(m);prepare(m);
 for(let i=0;i<fps*20&&m.phase==='live';i++)stepTeamMatch(m,{x:0,z:-1},1/fps);
 assert.equal(m.phase,'result');continueTeamMatch(m);assert.equal(m.phase,'trial_done');
});

test('pre-snap distance uses the line, and stopped-play HUD retains the completed attempt',()=>{
 const m=match();assert.equal(teamSituation(m).remaining,10);
 const h=getActor(m,'hodu');h.z+=3;assert.equal(teamSituation(m).remaining,10);
 finish(m,-1);assert.equal(m.rules.chances,3);assert.equal(teamSituation(m).attempt,1);
 assert.equal(resultCopy(m).detail,'3야드 전진 · 7야드 남음','whole yards that add up to ten');
 continueTeamMatch(m);assert.equal(teamSituation(m).attempt,2);assert.equal(teamSituation(m).remaining,7);
});
