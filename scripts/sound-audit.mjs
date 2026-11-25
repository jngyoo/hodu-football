// Deterministic model/event audit. Fake audio clock is explicit, not a listening test.
import assert from 'node:assert/strict';
import {sound} from '../dist/audio.mjs';
import {FakeAudioContext} from '../tests/helpers/fake-audio.mjs';
import * as J from '../dist/juke-model.mjs';
import * as T from '../dist/team-match.mjs';
import {advancePositionIntro} from '../dist/position-intro.mjs';
const c=new FakeAudioContext();sound.contextFactory=()=>c;sound.storage={getItem:()=>null,setItem(){}};sound.debug=true;
const reset=on=>{sound.stopVoices();sound.lastPlayed.clear();sound.setScene({playing:true});sound.setEnabled(on);sound.resetDiagnostics();};
const checks=[],runs=[];
for(const fps of [15,60])for(const route of ['straight','dodge','near']){
 const pair=[];
 for(const enabled of [false,true]){
  reset(enabled);const m=J.createJuke();m.context='story';J.startJuke(m);sound.play('snap');
  for(let frame=0;frame<fps*45&&m.phase==='running';frame++){
   c.advance(1/fps);sound.setFrame(frame);const d=m.defenders[m.active],commit=d?.encounter?.commit;
   const x=route==='straight'?0:commit&&m.time-commit.sim>=(route==='near'?.2:.15)?(m.active%2===0?1:-1):!d?.encounter&&Math.abs(m.hero.x)>.15?-Math.sign(m.hero.x):0;
   const start=m.events.length;J.stepJuke(m,{x,z:-1},1/fps);
   for(const e of m.events.slice(start)){
    if(['juke','safe','tackle','finish'].includes(e.type))sound.play(e.type,{...e,slowDuration:m.config.slowDuration,slowScale:m.config.slowScale});
    if(e.type==='commit'){
     const log=sound.logs.find(l=>l.event==='commit'&&l.sequence===e.id);
     assert.equal(log.frame,frame);assert.equal(log.sim,e.sim);assert.equal(log.wall,e.wall);
     if(enabled)checks.push({fps,route,defender:e.defender,modelFrame:frame,soundFrame:log.frame,frameDelta:log.frame-frame,simulationDelta:log.sim-e.sim,scheduledDelta:log.scheduledAt-c.currentTime});
    }
   }
  }
  c.advance(.6);sound.setScene({playing:false});sound.play('result');
  pair.push(J.runRecord(m));runs.push({fps,route,enabled,outcome:m.outcome,jukes:m.jukes,safe:m.safe,counts:sound.getDiagnostics().counts});
 }
 assert.deepEqual(pair[0],pair[1]);
}
reset(true);
const idle={x:0,z:0},toward=(a,b)=>{const x=b.x-a.x,z=b.z-a.z,n=Math.hypot(x,z);return n>.15?{x:x/n,z:z/n}:idle;};
const m=T.createTeamMatch();for(let i=0;i<4;i++)T.continueTeamMatch(m);
let lastPhase='',released=false,evasion=null,cursor=0;
const phases=new Set();
for(let frame=0;frame<60*300&&m.phase!=='receiving_done';frame++){
 c.advance(1/60);sound.setFrame(frame);sound.setScene({playing:['snap','handoff','live'].includes(m.phase)});phases.add(m.phase);
 if(m.roleIntro){advancePositionIntro(m);continue;}
 if(m.phase==='training'){T.train(m,'speed');continue;}
 if(['result','change','trained','trial_done'].includes(m.phase)){
  // Wait for result presentation, as the page does, before continuing.
  if(m.phase==='result'&&m.clock<1.1){T.stepTeamMatch(m,idle,1/60);continue;}
  T.continueTeamMatch(m);continue;
 }
 if(m.phase!==lastPhase){lastPhase=m.phase;released=false;}
 const h=T.getActor(m,'hodu'),off=m.rules.direction<0;
 const target=m.phase==='formation'?{x:m.ready.x,z:off?m.ready.z:m.rules.playStartZ+4}:m.receiving?(m.receiving.stage==='flight'?m.receiving.target:m.receiving.caught?{x:h.x,z:-21}:T.receivingHintTarget(m)):off?{x:-4,z:h.z-6}:T.runner(m);
 T.stepTeamMatch(m,released?toward(h,target):idle,1/60);released=true;
 if(evasion!==m.evasion){evasion=m.evasion;cursor=0;}
 for(const e of m.evasion.events.slice(cursor))sound.play(e.type,{defender:e.defender});cursor=m.evasion.events.length;
}
assert.equal(m.phase,'receiving_done');assert.ok(m.receiving.caught);
const team=sound.getDiagnostics();assert.equal(team.counts.recover.calls,team.counts.safe.calls+team.counts.juke.calls,'one recovery cue per missed tackle');assert.equal(Object.values(team.counts).reduce((n,c)=>n+(c.failed??0),0),0);
assert.equal(team.counts.pass_throw.calls,team.counts.pass_catch.calls-team.counts.snap.calls*2+1,'receiving snap catches once; running snaps and handoffs catch twice');
const teamRecord={phases:[...phases,'receiving_done'],history:structuredClone(m.history),receiving:m.receiving.reason,counts:team.counts,events:team.events};
// Exercise the missing-pass branch with movement inputs, without changing rules.
reset(true);T.retryReceiving(m);lastPhase='';released=false;
for(let frame=0;frame<60*30&&m.phase!=='result';frame++){
 c.advance(1/60);sound.setFrame(frame);sound.setScene({playing:['snap','live'].includes(m.phase)});
 if(m.phase!==lastPhase){lastPhase=m.phase;released=false;}
 const h=T.getActor(m,'hodu');
 const movement=m.phase==='formation'?toward(h,m.ready):m.receiving.stage==='flight'?{x:-1,z:1}:toward(h,{x:6,z:-15});
 T.stepTeamMatch(m,released?movement:idle,1/60);released=true;
}
assert.equal(m.receiving.reason,'incomplete');
const missed=sound.getDiagnostics();
for(const name of ['snap','pass_catch','pass_throw','pass_drop','down_end'])assert.deepEqual(missed.counts[name],{calls:1,played:1},name);
console.log(JSON.stringify({method:'Deterministic actual model inputs, fake Web Audio scheduling; not real-browser playback. Controller result/music/dialogue events are covered separately by runtime tests.',commitTiming:checks,jukeRuns:runs,team:teamRecord,receivingMiss:{reason:m.receiving.reason,counts:missed.counts,events:missed.events}},null,2));
