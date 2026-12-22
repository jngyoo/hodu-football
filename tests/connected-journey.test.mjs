import test from 'node:test';
import assert from 'node:assert/strict';
import * as O from '../dist/onboarding.mjs';
import * as S from '../dist/story-flow.mjs';
import * as J from '../dist/juke-model.mjs';
import * as T from '../dist/team-match.mjs';
import {advancePositionIntro} from '../dist/position-intro.mjs';
import {playTraining} from './helpers/training-driver.mjs';
const idle={x:0,z:0};
const toward=(a,b)=>{const x=b.x-a.x,z=b.z-a.z,n=Math.hypot(x,z);return n>.15?{x:x/n,z:z/n}:idle;};
const transfer=data=>{const url=S.handoffURL(data);return S.loadHandoff(()=>{throw Error('storage blocked');},url.slice(url.indexOf('#')));};
for(const fps of [15,60])for(const route of ['judge','play'])test(`complete opening → Rookie Training (${route}) → team → growth → receiving at ${fps} FPS`,()=>{
 const o=O.createOnboarding({connected:true});
 for(let i=0;i<fps*100&&o.phase!=='training';i++){
  const v=O.onboardingView(o);if(v.choices)O.chooseCelebration(o,v.choices[i%3]);if(v.button||v.canAdvance)O.advanceOnboarding(o);
  const input=!o.needsRelease&&v.controllable?['greeting','move'].includes(o.phase)?toward(o.hero,O.PRACTICE_BALL):{x:0,z:-1}:idle;
  O.stepOnboarding(o,input,1/fps);
 }
 assert.equal(o.phase,'training');
 // The team page is a lab now. Rookie Training still leaves it the lessons and the jersey.
 const {t,result}=playTraining({fps,judge:route==='judge',jersey:fps===15?'28':'23'});assert.equal(t.exit,'home');
 const after=transfer(S.trainingHandoff(result,o.metrics.totalSeconds));assert.equal(after.stage,'team');assert.equal(after.jersey,result.jersey);assert.equal(after.juke,undefined);
 assert.deepEqual(after.learning.seen,{stopped_play:true,first_down:true,turnover_on_downs:true});
 const m=T.createTeamMatch({learning:S.readStory(after)});for(let i=0;i<4;i++)T.continueTeamMatch(m);
 let released=false,lastPhase=m.phase;const visited=new Set();
 for(let i=0;i<fps*300&&m.phase!=='receiving_done';i++){
  visited.add(m.phase);if(m.roleIntro){advancePositionIntro(m);continue;}
  if(m.phase==='training'){T.train(m,fps===15?'speed':'turn');continue;}
  if(['result','change','trained','trial_done'].includes(m.phase)){if(m.receiving&&!m.receiving.caught&&m.phase==='result')T.stepTeamMatch(m,idle,1/fps);T.continueTeamMatch(m);continue;}
  if(lastPhase!==m.phase){released=false;lastPhase=m.phase;}
  let input=idle;
  if(released){const h=T.getActor(m,'hodu'),off=m.rules.direction<0,target=m.phase==='formation'?{x:m.ready.x,z:off?m.ready.z:m.rules.playStartZ+4}:m.receiving?(m.receiving.stage==='flight'?m.receiving.target:m.receiving.caught?{x:h.x,z:-21}:T.receivingHintTarget(m)):off?{x:-4,z:h.z-6}:T.runner(m);input=toward(h,target);}
  T.stepTeamMatch(m,input,1/fps);released=true;
 }
 assert.equal(m.phase,'receiving_done');assert.ok(visited.has('change'));assert.ok(visited.has('training'));assert.ok(visited.has('trial_done'));assert.ok(m.history.length>2);assert.equal(new Set(m.history.map(p=>p.drive)).size,2);assert.equal(m.receiving.caught,true);assert.equal(m.learning.seen.first_reception,true);
});
test('transfer validates stage, limits metadata and favors the current URL over stale storage',()=>{
 assert.equal(S.handoffURL({stage:'https://example.com'}),'./');assert.equal(S.readHandoff('bad'),null);
 const current={version:18,stage:'team',introSeconds:-1,learning:{seen:{stopped_play:true,unknown:true}},juke:{outcome:'tackle',jukes:99,bestCombo:99,attempts:2,seconds:11}};
 const data=transfer(current);assert.deepEqual(data.learning.seen,{stopped_play:true});assert.equal(data.juke.jukes,3);assert.equal(data.introSeconds,0);
 assert.deepEqual(S.loadHandoff(()=>JSON.stringify({...current,learning:{seen:{first_down:true}}}),S.handoffURL(current).slice(S.handoffURL(current).indexOf('#'))).learning.seen,{stopped_play:true});
 assert.equal(S.loadHandoff(()=>null,'#story=%E0%A4%A'),null);
});

for(const jukeOutcome of ['tackle','finish'])test(`the optional dodge lab still hands its result to the team chapter (${jukeOutcome})`,()=>{
 const fps=60,before=transfer(S.trainingHandoff({jersey:'23',jerseyConfirmed:true,learning:{stopped_play:true}},30,'juke'));assert.equal(before.stage,'juke');
 const j=J.createJuke();J.startJuke(j);
 for(let i=0;i<fps*30&&j.phase==='running';i++){
  const d=j.defenders[j.active],commit=d?.encounter?.commit;
  const x=jukeOutcome==='tackle'?0:commit&&j.time-commit.sim>=.15?(j.active%2===0?1:-1):!d?.encounter&&Math.abs(j.hero.x)>.15?-Math.sign(j.hero.x):0;
  J.stepJuke(j,{x,z:-1},1/fps);
 }
 assert.equal(j.outcome,jukeOutcome);assert.equal(S.jukeHandoff(before,j),null);
 for(let i=0;i<fps;i++)J.stepJuke(j,idle,1/fps);
 const after=transfer(S.jukeHandoff(before,j,1));assert.equal(after.stage,'team');assert.deepEqual(after.learning,before.learning);assert.equal(after.juke.outcome,jukeOutcome);
});
