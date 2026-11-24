import test from 'node:test';
import assert from 'node:assert/strict';
import {DEFAULTS,settings,createJuke,startJuke,stepJuke,canRestart,sweptDistance,failureCopy,createSession,recordRun,recordRestart,compareLastRuns,runRecord} from '../dist/juke-model.mjs';
const idle={x:0,z:0};
function until(m,predicate,input=idle,fps=120,seconds=20){for(let i=0;i<fps*seconds&&!predicate(m);i++)stepJuke(m,typeof input==='function'?input(m):input,1/fps);assert.ok(predicate(m),'state reached before timeout');}
function running(config={}){const m=createJuke({autoForward:true,...config});startJuke(m);return m;}
function steering(delay){return m=>{const d=m.defenders[m.active],commit=d?.encounter?.commit;return {x:commit&&m.time-commit.sim>=delay?(m.active%2===0?1:-1):!d?.encounter&&Math.abs(m.hero.x)>.15?-Math.sign(m.hero.x):0,z:-1};};}
test('ready state waits for deliberate start and manual/automatic running are separate',()=>{
 const m=createJuke();stepJuke(m,{z:-1},1);assert.equal(m.hero.z,14);assert.equal(m.wall,0);assert.equal(startJuke(m),true);assert.equal(startJuke(m),false);
 stepJuke(m,idle,.1);assert.equal(m.hero.z,14);stepJuke(m,{z:-1},.1);assert.ok(m.hero.z<14);
 const auto=running();stepJuke(auto,idle,.1);assert.ok(auto.hero.z<14);
});
test('windup continuously aims at Hodu; commitment freezes direction throughout lunge',()=>{
 const m=running();until(m,m=>m.defenders[0].phase==='windup');const d=m.defenders[0],start=d.aimX;
 for(let i=0;i<12;i++)stepJuke(m,{x:1},1/120);assert.equal(d.phase,'windup');assert.notEqual(d.aimX,start);
 until(m,()=>d.phase==='lunge',{x:1});const locked=[d.aimX,d.aimZ],commit=structuredClone(d.encounter.commit);
 for(let i=0;i<12;i++)stepJuke(m,{x:-1},1/120);assert.deepEqual([d.aimX,d.aimZ],locked);assert.deepEqual(d.encounter.commit,commit);
});
test('54 signals longer without silently shrinking the post-commit approach distance',()=>{
 const commits=[];for(const index of [0,2]){const m=running();m.active=index;const d=m.defenders[index];m.hero.z=d.z+12;m.hero.x=d.x;
 until(m,()=>!!d.encounter?.commit);commits.push({duration:d.encounter.commit.sim-d.encounter.startSim,gap:Math.hypot(d.x-m.hero.x,d.z-m.hero.z)});}
 assert.ok(commits[1].duration-commits[0].duration>.21);assert.ok(Math.abs(commits[1].gap-commits[0].gap)<.08);
});
test('holding forward is a real tackle, never a free JUKE',()=>{
 const m=running();until(m,m=>m.phase==='result');assert.equal(m.outcome,'tackle');assert.equal(m.jukes,0);assert.equal(m.defenders[0].encounter.result,'tackle');assert.ok(m.review.commit);assert.match(failureCopy(m).title,/그대로/);
});
for(const fps of [15,30,60,120])test(`safe route completes all three defenders at ${fps} FPS`,()=>{
 const m=running();until(m,m=>m.phase==='result',steering(.15),fps);assert.equal(m.outcome,'finish');assert.equal(m.active,3);assert.equal(m.jukes+m.safe,3);assert.equal(m.defenders.filter(d=>d.encounter.resolved).length,3);
});
for(const fps of [30,60,120])test(`near misses produce three real JUKEs without speed buffs at ${fps} FPS`,()=>{
 const m=running();until(m,m=>m.phase==='result',steering(.27),fps);assert.equal(m.outcome,'finish');assert.equal(m.jukes,3);assert.equal(m.bestCombo,3);assert.equal(m.events.filter(e=>e.type==='juke').length,3);
 for(const d of m.defenders){assert.ok(d.encounter.minDistance>m.config.collisionRadius);assert.ok(d.encounter.minDistance<=m.config.collisionRadius+m.config.nearMargin);}
 assert.equal(m.config.forwardSpeed,DEFAULTS.forwardSpeed);assert.ok(m.wall>m.time+.3);
});
test('slomo lasts active real time and the next turn records both clocks',()=>{
 const m=running();until(m,m=>m.jukes===1,steering(.27));const start=m.time,wall=m.wall;for(let i=0;i<30;i++)stepJuke(m,{x:-1},.01);
 assert.ok(Math.abs(m.wall-wall-.3)<.001);assert.ok(m.time-start<.14);assert.equal(m.slow,0);
 stepJuke(m,{x:1},.001);const input=m.inputs.at(-1);assert.ok(input.wall>input.sim);assert.equal(input.x,1);
});
test('too-late contact never increments a combo and preserves committed position for review',()=>{
 const m=running();until(m,m=>m.phase==='result',steering(.4));assert.equal(m.outcome,'tackle');assert.equal(m.combo,0);const review=structuredClone(m.review);
 assert.equal(canRestart(m),false);for(let i=0;i<61;i++)stepJuke(m,{x:1,z:-1},1/120);assert.equal(canRestart(m),true);assert.deepEqual(m.review,review);
 assert.equal(m.hero.x,review.contact.hero.x);assert.equal(m.hero.z,review.contact.hero.z);
});
test('nearest distance uses the whole swept segment, including a crossing between frames',()=>{
 assert.equal(sweptDistance({x:-2,z:0},{x:2,z:0},{x:0,z:-2},{x:0,z:2}),0);
 assert.equal(sweptDistance({x:0,z:0},{x:0,z:0},{x:2,z:0},{x:2,z:0}),2);
});
test('one active encounter at a time and gaps provide recovery between opponents',()=>{
 const m=running();until(m,m=>m.phase==='result',steering(.27));const e=m.defenders.map(d=>d.encounter);
 assert.ok(e[1].startSim-e[0].endSim>1);assert.ok(e[2].startSim-e[1].endSim>1);
});
test('manual input initiated before windup remains visible in encounter telemetry',()=>{
 const m=running();stepJuke(m,{x:1},1/120);until(m,m=>!!m.defenders[0].encounter,{x:1});const e=m.defenders[0].encounter;
 assert.equal(e.inputs[0].sim,0);assert.equal(e.inputs[0].x,1);
});
test('input release and opposite direction are separate recorded actions',()=>{
 const m=running();until(m,m=>m.defenders[0].phase==='windup');stepJuke(m,{x:1},.02);stepJuke(m,{x:0},.02);stepJuke(m,{x:-1},.02);
 assert.deepEqual(m.defenders[0].encounter.inputs.map(i=>i.x),[1,0,-1]);
});
test('timing is observational: successful early avoidance is safe, not a forced failure',()=>{
 const m=running();const fn=m=>{const d=m.defenders[m.active];return {x:d?.phase==='windup'||d?.phase==='lunge'?1:0};};until(m,m=>m.defenders[0].encounter?.resolved,fn);
 assert.equal(m.defenders[0].encounter.result,'safe');assert.ok(m.defenders[0].encounter.timing.sim<0);assert.equal(m.jukes,0);
});
test('bounded validated settings and invalid frame time do not corrupt motion',()=>{
 const config=settings({chargeSpeed:100,windup:-2,nearMargin:NaN,autoForward:'yes'});assert.equal(config.chargeSpeed,12);assert.equal(config.windup,.25);assert.equal(config.nearMargin,DEFAULTS.nearMargin);assert.equal(config.autoForward,false);
 const m=running();for(const dt of [NaN,Infinity,-1])stepJuke(m,{x:1},dt);assert.equal(m.time,0);stepJuke(m,{x:1},5);assert.ok(m.wall<=.10001);
});
test('records capture settings, timings and actual outcomes; unlike settings are not compared',()=>{
 const session=createSession();for(const delay of [.15,.27]){const m=running();until(m,m=>m.phase==='result',steering(delay));recordRun(session,m);}
 assert.equal(session.totalAttempts,2);const comparisons=compareLastRuns(session);assert.equal(comparisons.length,3);assert.equal(comparisons[0].beforeResult,'safe');assert.equal(comparisons[0].afterResult,'juke');
 assert.ok(session.runs[1].encounters[0].timing.wall>=session.runs[1].encounters[0].timing.sim-1e-8);
 recordRestart(session,1000,2450);assert.equal(session.restarts[0].seconds,1.45);assert.equal(session.restarts[0].afterAttempt,2);
 session.runs[1].config.feedback=false;assert.deepEqual(compareLastRuns(session),[]);
 const snapshot=runRecord(running());assert.equal(snapshot.config.autoForward,true);assert.ok(JSON.stringify(snapshot));
});
test('bounded session history retains monotonic attempt numbers',()=>{
 const s=createSession(),m=running();for(let i=0;i<103;i++)recordRun(s,m);assert.equal(s.runs.length,100);assert.equal(s.runs.at(-1).attempt,103);assert.equal(s.totalAttempts,103);
});

test('replay timing does not compare a story chapter with an isolated lab run',()=>{const s=createSession();for(const context of ['story','lab']){const m=running();m.context=context;until(m,m=>m.phase==='result',steering(.27));recordRun(s,m);}assert.deepEqual(compareLastRuns(s),[]);});

// [D2,V4] Five frame cadences use a 0.2-second active-real-time reaction.
test('[D2,V4] first story defender allows a 0.2-second response in at least three of five trials',()=>{
 let successes=0;
 for(const fps of [30,45,60,90,120]){
  const m=createJuke();m.context='story';startJuke(m);const d=m.defenders[0];
  until(m,()=>d.encounter?.resolved,()=>({z:-1,x:d.encounter?.commit&&m.wall-d.encounter.commit.wall>=.2?1:0}),fps);
  assert.ok(Math.abs(d.encounter.commit.sim-d.encounter.startSim-.6)<.006);
  if(['safe','juke'].includes(d.encounter.result))successes++;
 }
 assert.ok(successes>=3,`${successes}/5 successful evasions`);
});
test('[D2] second and third defenders retain exact lab timing and collision outcomes',()=>{
 for(const index of [1,2]){
  const runs=['lab','story'].map(context=>{const m=createJuke();m.context=context;m.active=index;const d=m.defenders[index];m.hero.x=d.x;m.hero.z=d.z+12;startJuke(m);until(m,()=>d.encounter?.resolved,()=>({z:-1,x:d.encounter?.commit&&m.wall-d.encounter.commit.wall>=.2?1:0}));return d.encounter;});
  assert.deepEqual(runs[1],runs[0]);
 }
});
