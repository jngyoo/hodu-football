import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/team-match.mjs';
const idle={x:0,z:0};
function ready(m,fps=60){m.roleIntro=null;const h=T.getActor(m,'hodu');h.x=m.ready.x;h.z=m.rules.direction<0?m.ready.z:m.rules.playStartZ+4;for(let i=0;i<fps*6&&m.phase!=='live';i++)T.stepTeamMatch(m,idle,1/fps);assert.equal(m.phase,'live');T.beginTeamRun(m);T.stepTeamMatch(m,idle,1/fps);}
function toward(a,b){const x=b.x-a.x,z=b.z-a.z,n=Math.hypot(x,z);return n<.1?idle:{x:x/n,z:z/n};}
function attack(route,removeBlocker=false){const m=T.createTeamMatch();T.formation(m);ready(m);for(let i=0;i<1800&&m.phase==='live';i++){
 const h=T.getActor(m,'hodu');
 // Counterfactual: remove only #72's contribution; keep input and defenders identical.
 if(removeBlocker)Object.assign(T.getActor(m,'block'),{x:10,z:10});
 const target=h.z>-.4?{x:-1.8,z:-.5}:h.z>-4?{x:-1.8,z:-5}:{x:-4,z:h.z-6};
 T.stepTeamMatch(m,route==='straight'?{x:0,z:-1}:toward(h,target),1/60);
 }return m;}
test('choosing the actual block lane changes outcome; the same route needs the blocker',()=>{
 const straight=attack('straight'),lane=attack('lane'),unblocked=attack('lane',true);
 assert.equal(straight.endReason,'tackle');assert.ok(straight.rules.gain<10);
 assert.equal(lane.rules.outcome,'first_down');assert.ok(lane.rules.gain-straight.rules.gain>3);
 assert.equal(unblocked.endReason,'tackle');assert.ok(unblocked.rules.gain<5);
});
test('live target distance stays measured from the line even with Hodu behind it',()=>{
 const m=T.createTeamMatch();T.formation(m);assert.equal(T.teamSituation(m).remaining,10);ready(m);
 assert.ok(T.getActor(m,'hodu').z>m.rules.playStartZ);assert.equal(T.teamSituation(m).remaining,10);
 T.stepTeamMatch(m,{x:-1,z:0},.1);assert.equal(T.teamSituation(m).remaining,10);
});
test('growth retries the recorded snap setup and adds no extra match reward',()=>{
 const m=attack('straight'),setup=structuredClone(m.baseline.setup),score=[...m.score],history=structuredClone(m.history);
 m.phase='training';assert.equal(T.train(m,'speed'),true);T.continueTeamMatch(m);
 assert.deepEqual(m.actors,setup.actors);assert.deepEqual(m.ready,setup.ready);assert.equal(m.rules.playStartZ,setup.rules.spotZ);
 ready(m);for(let i=0;i<500&&m.phase==='live';i++)T.stepTeamMatch(m,{x:0,z:-1},1/60);
 assert.equal(m.phase,'result');assert.deepEqual(m.score,score);assert.deepEqual(m.history,history);
 T.continueTeamMatch(m);assert.equal(m.phase,'trial_done');assert.equal(m.receiving,null);assert.equal(m.trialResult.gain,m.rules.gain);
 T.continueTeamMatch(m);assert.equal(m.receiving.attempt,1);assert.equal(m.stats.speed,4.32);
});
function defense(offset){const m=T.createTeamMatch();m.drive=1;m.newDrive=true;T.formation(m);ready(m);const h=T.getActor(m,'hodu'),r=T.runner(m);
 Object.assign(h,{x:r.x,z:r.z+offset});T.getActor(m,'qb').x=10;T.getActor(m,'block').x=-10;
 for(let i=0;i<1200&&m.phase==='live';i++)T.stepTeamMatch(m,toward(h,r),1/60);return m;}
test('trailing Hodu can recover, while getting ahead concedes fewer yards',()=>{
 const behind=defense(-2),ahead=defense(4);assert.equal(behind.history.at(-1).tackler,'hodu');assert.ok(behind.rules.gain>ahead.rules.gain);assert.equal(ahead.history.at(-1).tackler,'hodu');assert.ok(ahead.rules.gain<5);
});
test('carrier reads Hodu and telegraphs opposite cuts instead of always running left',()=>{
 const lanes=[];for(const side of [-1,1]){const m=T.createTeamMatch();m.drive=1;m.newDrive=true;T.formation(m);ready(m);m.defenseCut=null;
 const h=T.getActor(m,'hodu'),r=T.runner(m);h.x=r.x+side*2;h.z=r.z+4;T.stepTeamMatch(m,idle,1/60);
 assert.ok(m.defenseCut.starts>m.playTime+.3);lanes.push(m.defenseCut.x);}
 assert.ok(lanes[0]>0);assert.ok(lanes[1]<0);
});
for(const fps of [15,60])for(const upgrade of [null,'speed','turn'])test(`following the right-forward pass hint succeeds at ${fps} FPS with ${upgrade??'base'} movement`,()=>{
 const m=T.createTeamMatch();if(upgrade){m.phase='training';T.train(m,upgrade);}T.startReceiving(m);ready(m,fps);let thrown=false;
 for(let i=0;i<fps*20&&m.phase==='live';i++){const p=m.receiving,h=T.getActor(m,'hodu');thrown||=p.stage==='flight';const target=p.stage==='flight'?p.target:p.caught?{x:h.x,z:-21}:T.receivingHintTarget(m);T.stepTeamMatch(m,toward(h,target),1/fps);}
 assert.equal(thrown,true);assert.equal(m.receiving.caught,true);assert.equal(m.rules.outcome,'touchdown');
});
test('failed forward route records real coverage positions and requires one second to review',()=>{
 const m=T.createTeamMatch();T.startReceiving(m);ready(m);for(let i=0;i<1000&&m.phase==='live';i++)T.stepTeamMatch(m,{x:0,z:-1},1/60);
 assert.equal(m.receiving.reason,'route_out');const review=m.receiving.review;assert.ok(review.trace.length>10);assert.ok(review.blocked);
 const defender=review.blocked.actors.find(a=>a.id===review.blocked.defenderId),h=review.blocked.actors.find(a=>a.id==='hodu');
 assert.deepEqual({x:defender.x,z:defender.z},review.blocked.defender);assert.deepEqual({x:h.x,z:h.z},review.blocked.point);
 assert.match(T.resultCopy(m).text,/54번|21번|91번/);assert.equal(T.continueTeamMatch(m),false);
 for(let i=0;i<61;i++)T.stepTeamMatch(m,idle,1/60);assert.equal(T.continueTeamMatch(m),true);assert.equal(m.receiving.attempt,2);
});
