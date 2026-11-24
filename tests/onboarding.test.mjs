import test from 'node:test';
import assert from 'node:assert/strict';
import {createOnboarding,beginOnboarding,advanceOnboarding,stepOnboarding,onboardingView,attemptNumber,canSkipResult,PRACTICE_BALL} from '../dist/onboarding.mjs';
const advance=(o,seconds,input={x:0,z:0})=>{for(let i=0;i<Math.ceil(seconds*60);i++)stepOnboarding(o,input,1/60);};
function practice(){const o=createOnboarding();advance(o,4);assert.equal(o.phase,'greeting');beginOnboarding(o);advance(o,2);assert.equal(o.phase,'move');return o;}
test('greeting allows immediate movement after the short tying pose without a start button',()=>{
 const o=createOnboarding();advance(o,.8);assert.equal(o.phase,'greeting');
 assert.equal(onboardingView(o).button,false);assert.equal(onboardingView(o).controllable,true);
 const z=o.hero.z;advance(o,.2,{x:0,z:-1});assert.ok(o.hero.z<z);
});
test('practice has no timer, hides the hint after sustained movement and restores it after idle',()=>{const o=practice();advance(o,.1,{x:1,z:0});assert.equal(onboardingView(o).hint,true);advance(o,1.4,{x:-1,z:-1});assert.equal(onboardingView(o).hint,false);advance(o,11);assert.equal(onboardingView(o).nudge,true);assert.equal(o.phase,'move');advance(o,.2,{x:1,z:0});assert.equal(onboardingView(o).nudge,false);});
test('ball contact automatically grants possession and keeps movement available',()=>{
 const o=practice();for(let i=0;i<600&&o.phase==='move';i++){const dx=PRACTICE_BALL.x-o.hero.x,dz=PRACTICE_BALL.z-o.hero.z,n=Math.hypot(dx,dz);stepOnboarding(o,{x:dx/n,z:dz/n},1/60);}
 assert.equal(o.phase,'ready');assert.equal(o.hasBall,true);assert.equal(onboardingView(o).canAdvance,false);
 const z=o.hero.z;advance(o,.2,{x:0,z:-1});assert.ok(o.hero.z<z);
});
test('new session restarts without the ball or prior input progress',()=>{const o=createOnboarding();assert.equal(o.phase,'tying');assert.equal(o.hasBall,false);assert.equal(o.movedFor,0);assert.equal(o.hero.vx,0);});
function withBall(){const o=practice();o.hero.x=PRACTICE_BALL.x;o.hero.z=PRACTICE_BALL.z;advance(o,4.3);advanceOnboarding(o);assert.equal(o.phase,'ready');return o;}
test('pickup flows into a single touchdown, explains six points, then offers the opponent',()=>{
 const o=withBall();assert.equal(onboardingView(o).button,false);
 advance(o,2,{x:0,z:-1});assert.equal(o.phase,'touchdown');assert.equal(o.scoreCount,1);
 advance(o,2);assert.equal(o.phase,'memory');assert.match(onboardingView(o).line,/해낸 거야/);
 advance(o,6);assert.equal(o.phase,'memory');advanceOnboarding(o);assert.equal(onboardingView(o).line,"공을 들고 끝 구역에 들어가면 '터치다운'. 6점이래!");advanceOnboarding(o);advance(o,1.5);beginOnboarding(o);advance(o,3.1);
 assert.equal(o.phase,'rules_intro');assert.equal(o.scoreCount,1);assert.equal(attemptNumber(o),1);
 advanceOnboarding(o);advanceOnboarding(o);advanceOnboarding(o);assert.equal(o.phase,'drive');assert.equal(o.hasBall,true);
});
for(const fps of [15,60]){
 test(`first opponent consumes attempt one at ${fps} FPS`,()=>{
  const o=drive(),target=o.targetZ;
  for(let i=0;i<fps*5&&o.phase==='drive';i++)stepOnboarding(o,{x:0,z:-1},1/fps);
  assert.equal(o.phase,'drive_caught');assert.equal(o.chances,3);assert.equal(attemptNumber(o),1);
  assert.equal(o.rules.history.length,1);assert.equal(o.scoreCount,0);
  assert.ok(Math.hypot(o.hero.x-o.defender.x,o.hero.z-o.defender.z)>=1.5-1e-6);
  const z=o.hero.z;advance(o,20,{x:0,z:-1});assert.equal(o.hero.z,z);assert.equal(o.phase,'drive_caught');
  assert.equal(beginOnboarding(o),true);advance(o,1.1);assert.equal(o.phase,'drive');
  assert.equal(attemptNumber(o),2);assert.equal(o.chances,3);assert.equal(o.targetZ,target);
 });
 test(`a wide route can score on the first attempt at ${fps} FPS`,()=>{
  const o=drive();
  for(let i=0;i<fps*6&&o.phase==='drive';i++)stepOnboarding(o,o.hero.x<4?{x:1,z:0}:{x:0,z:-1},1/fps);
  assert.equal(o.phase,'touchdown');assert.equal(o.scoreCount,1);assert.equal(o.rules.history.length,1);
  advance(o,2);assert.equal(o.phase,'complete');assert.equal(o.learning.seen.stopped_play,undefined);
 });
}
test('touchdown requires possession and a ball crossing, not reaching midfield',()=>{
 const o=createOnboarding();o.phase='ready';o.hero.z=-8;advance(o,.1,{x:0,z:-1});assert.equal(o.phase,'ready');
 o.hero.z=-10.3;advance(o,.1);assert.equal(o.scoreCount,0);
 o.hasBall=true;o.hero.facing=Math.PI;stepOnboarding(o,{x:0,z:0},1/60);assert.equal(o.scoreCount,1);
});
test('the first defender waits until the player starts moving',()=>{
 const o=drive(),z=o.defender.z;advance(o,15);assert.equal(o.phase,'drive');assert.equal(o.defender.z,z);assert.equal(o.hero.z,6);
 advance(o,.2,{x:1,z:0});assert.ok(o.defender.z>z);
});

test('movement starts, reverses and stops on the next frame with equal diagonal speed',()=>{
 const o=practice();stepOnboarding(o,{x:1,z:0},1/60);assert.equal(o.hero.vx,6.2);
 stepOnboarding(o,{x:-1,z:0},1/60);assert.equal(o.hero.vx,-6.2);
 stepOnboarding(o,{x:1,z:-1},1/60);assert.ok(Math.abs(Math.hypot(o.hero.vx,o.hero.vz)-6.2)<1e-9);
 const before={x:o.hero.x,z:o.hero.z};stepOnboarding(o,{x:0,z:0},1/60);assert.deepEqual({x:o.hero.x,z:o.hero.z},before);
});

function drive(){
 const o=createOnboarding();o.phase='memory';advanceOnboarding(o);advanceOnboarding(o);advance(o,1.5);beginOnboarding(o);advance(o,3.1);
 assert.equal(o.phase,'rules_intro');advanceOnboarding(o);advanceOnboarding(o);advanceOnboarding(o);return o;
}
function catchAt(o,z,x=0){
 o.hero={x,z,vx:0,vz:0,facing:Math.PI};o.defender={x,z:z-1.5,vx:0,vz:0};
 stepOnboarding(o,{x:0,z:0},1/60);
}
test('four chances consume once per play and keep the target and gained ball spot',()=>{
 const o=drive(),target=o.targetZ,start=o.playStartZ;
 catchAt(o,4);assert.equal(o.phase,'drive_caught');assert.equal(o.chances,3);assert.ok(o.gain>1.9);
 const spot=o.spotZ;advance(o,12);assert.equal(o.chances,3);assert.equal(o.targetZ,target);
 beginOnboarding(o);advance(o,1.1);assert.equal(o.phase,'drive');assert.equal(o.playStartZ,spot);
 assert.ok(Math.abs(o.hero.z-.91-spot)<1e-8);assert.ok(o.playStartZ<start);assert.equal(o.targetZ,target);
 assert.ok(Math.hypot(o.hero.x-o.defender.x,o.hero.z-o.defender.z)>2.5);
});
for(const fps of [15,60])test(`crossing continues the same play, refilling only after a valid stop at ${fps} FPS`,()=>{
 const o=drive();o.chances=2;const oldTarget=o.targetZ;
 o.hero={x:4,z:oldTarget+1.1,vx:0,vz:0,facing:Math.PI};o.defender={x:-5,z:8,vx:0,vz:0};
 for(let i=0;i<Math.ceil(fps*.15);i++)stepOnboarding(o,{x:0,z:-1},1/fps);
 assert.equal(o.phase,'drive');assert.equal(o.crossed,true);assert.equal(o.chances,2);assert.equal(o.targetZ,oldTarget);
 catchAt(o,o.hero.z,4);assert.equal(o.phase,'earned');assert.equal(o.chances,4);assert.equal(o.firstDowns,1);
 assert.equal(o.targetZ,oldTarget);const spot=o.spotZ;advance(o,2);beginOnboarding(o);assert.equal(o.phase,'measure');assert.equal(o.targetZ,oldTarget);advance(o,3.6);assert.equal(o.phase,'drive');
 assert.equal(o.targetZ,Math.max(-10.2,spot-4));assert.equal(o.playStartZ,spot);
 assert.equal(o.rules.team,'hodu');assert.equal(o.hasBall,true);assert.equal(o.chances,4);
 assert.equal(o.practiceLog.length,0);assert.equal(o.practice.kind,'offense');assert.equal(o.metrics.offenseSeconds,null);
});
test('crossing then retreating before the stop does not earn a new series',()=>{
 const o=drive();o.crossed=true;catchAt(o,o.targetZ+2);
 assert.equal(o.phase,'drive_caught');assert.equal(o.chances,3);assert.equal(o.firstDowns,0);
});
test('four unsuccessful plays transfer possession without silently refilling',()=>{
 const o=drive();
 for(let i=0;i<4;i++){
  catchAt(o,o.hero.z);assert.equal(o.chances,3-i);advance(o,2);
  if(i<3){beginOnboarding(o);advance(o,1.1);}
 }
 assert.equal(o.phase,'exhausted');assert.equal(onboardingView(o).buttonLabel,'공 넘기기');
 advance(o,30,{x:0,z:-1});assert.equal(o.chances,0);assert.equal(o.phase,'exhausted');
 const spot=o.spotZ;beginOnboarding(o);assert.equal(o.phase,'turnover');advance(o,4);assert.equal(o.phase,'defense_intro');assert.equal(o.hasBall,false);assert.equal(o.defenseStart,spot);assert.equal(o.chances,4);assert.equal(o.rules.team,'opponent');assert.equal(o.practiceLog[0].plays,4);
});
test('backwards progress is retained as a loss rather than rewarded',()=>{
 const o=drive(),target=o.targetZ;catchAt(o,8);assert.ok(o.gain<0);const spot=o.spotZ;
 advance(o,2);beginOnboarding(o);advance(o,1.1);assert.equal(o.playStartZ,spot);assert.equal(o.targetZ,target);assert.equal(o.chances,3);
});
test('touchdown wins before a later contact and does not consume an extra chance',()=>{
 const o=drive();o.chances=1;o.hero={x:4,z:-9.1,vx:0,vz:0,facing:Math.PI};o.defender={x:-5,z:6,vx:0,vz:0};
 advance(o,.3,{x:0,z:-1});assert.equal(o.phase,'touchdown');assert.equal(o.chances,1);assert.equal(o.scoreCount,1);
 advance(o,2);assert.equal(o.phase,'complete');assert.equal(onboardingView(o).buttonLabel,'수비 연습으로');advance(o,1);beginOnboarding(o);assert.equal(o.phase,'role_switch');advance(o,4);assert.equal(o.phase,'defense_intro');
});

test('four straight charges can lose possession; a lateral route remains available',()=>{
 const o=drive();
 for(let play=0;play<4;play++){
  for(let frame=0;frame<300&&o.phase==='drive';frame++)stepOnboarding(o,{x:0,z:-1},1/60);
  if(play<3){assert.equal(o.phase,'drive_caught');advance(o,.7);beginOnboarding(o);advance(o,1.1);}
 }
 assert.equal(o.phase,'exhausted');assert.equal(o.firstDowns,0);
});



function defense(){
 const o=createOnboarding();o.phase='complete';o.round=2;o.time=2;
 beginOnboarding(o);assert.equal(o.phase,'role_switch');advance(o,4);
 assert.equal(o.phase,'defense_intro');assert.equal(o.chances,4);advanceOnboarding(o);return o;
}
function catchOpponentAt(o,spot){
 o.defender={x:0,z:spot-.47,vx:0,vz:0,facing:0};
 o.hero={x:0,z:spot-.47+1.49,vx:0,vz:0,facing:Math.PI};stepOnboarding(o,{x:0,z:0},1/60);
}
for(const fps of [15,60])test(`defensive contact preserves possession and resumes at the spot at ${fps} FPS`,()=>{
 const o=defense(),target=o.targetZ,start=o.defender.z;advance(o,12);assert.equal(o.defender.z,start);
 for(let i=0;i<fps*5&&o.phase==='defend';i++)stepOnboarding(o,{x:0,z:-1},1/fps);
 assert.equal(o.phase,'defense_caught');assert.equal(o.chances,3);assert.equal(o.hasBall,false);
 assert.ok(Math.hypot(o.hero.x-o.defender.x,o.hero.z-o.defender.z)>=1.499);
 const spot=o.spotZ;advance(o,2);beginOnboarding(o);advance(o,1.1);
 assert.equal(o.phase,'defend');assert.equal(o.playStartZ,spot);assert.equal(o.targetZ,target);
 assert.ok(Math.abs(o.defender.z+.47-spot)<1e-8);assert.equal(o.hasBall,false);
});
test('four defensive stops return possession and finish without a forced replay',()=>{
 const o=defense();
 for(let play=0;play<4;play++){
  for(let i=0;i<600&&o.phase==='defend';i++)stepOnboarding(o,{x:0,z:-1},1/60);
  assert.equal(o.chances,3-play);advance(o,2);beginOnboarding(o);
  if(play<3){advance(o,1.1);assert.equal(o.phase,'defend');}
 }
 assert.equal(o.phase,'return_ball');advance(o,2);assert.equal(o.phase,'practice_done');
 assert.equal(o.hasBall,true);assert.equal(o.defenseResult,'turnover');assert.equal(o.practiceLog[0].plays,4);
 advance(o,30);assert.equal(o.phase,'practice_done');
});
test('opponent first down refreshes four, moves the target, and keeps attacking',()=>{
 const o=defense();catchOpponentAt(o,4.1);assert.equal(o.phase,'defense_earned');assert.equal(o.chances,4);
 assert.equal(o.targetZ,4);advance(o,2);beginOnboarding(o);advance(o,3.6);
 assert.equal(o.phase,'defend');assert.ok(Math.abs(o.targetZ-8.1)<1e-8);assert.ok(Math.abs(o.playStartZ-4.1)<1e-8);
 advanceOnboarding(o);assert.equal(o.phase,'defend');assert.equal(o.hasBall,false);
 catchOpponentAt(o,8.2);advance(o,2);beginOnboarding(o);advance(o,3.6);
 assert.equal(o.targetZ,10.8);assert.equal(o.phase,'defend');assert.equal(onboardingView(o).canAdvance,false);
});
test('opponent touchdown ends the practice without requiring a retry',()=>{
 const o=defense();advance(o,1,{x:1,z:0});advance(o,6);
 assert.equal(o.phase,'defense_missed');assert.ok(Math.abs(o.defender.z+.47-10.8)<1e-8);
 assert.equal(o.rules.points,6);assert.equal(o.rules.scoringTeam,'opponent');assert.equal(o.hasBall,false);
 assert.equal(onboardingView(o).buttonLabel,'연습 마치기');beginOnboarding(o);advance(o,30);
 assert.equal(o.phase,'practice_done');assert.equal(o.practiceLog[0].result,'touchdown');
 assert.equal(o.practiceLog[0].plays,1);
});
test('success and turnover both reach defense; only turnover preserves the old ball spot',()=>{
 const success=drive();success.hero={x:4,z:-9.1,vx:0,vz:0,facing:Math.PI};success.defender={x:-5,z:6,vx:0,vz:0};advance(success,.3,{x:0,z:-1});advance(success,3);
 beginOnboarding(success);assert.equal(success.phase,'role_switch');advance(success,4);
 assert.equal(success.phase,'defense_intro');assert.equal(success.turnover,false);assert.equal(success.defenseStart,0);
 const failed=drive();
 for(let i=0;i<4;i++){catchAt(failed,failed.hero.z);advance(failed,2);if(i<3){beginOnboarding(failed);advance(failed,1.1);}}
 const spot=failed.spotZ;beginOnboarding(failed);assert.equal(failed.phase,'turnover');advance(failed,4);
 assert.equal(failed.phase,'defense_intro');assert.equal(failed.turnover,true);assert.equal(failed.defenseStart,spot);
});
test('representative defensive routes finish in six plays without altering the rules',()=>{
 for(const behavior of ['charge','avoid','wait']){
  const o=defense();let plays=0;
  while(!['defense_exhausted','defense_missed'].includes(o.phase)&&plays<10){
   for(let i=0;i<1200&&o.phase==='defend';i++){
    const input=behavior==='charge'?{x:0,z:-1}:behavior==='avoid'?{x:1,z:0}:i===0?{x:.1,z:0}:{x:0,z:0};
    stepOnboarding(o,input,1/60);
   }
   plays++;if(['defense_exhausted','defense_missed'].includes(o.phase))break;
   assert.ok(['defense_caught','defense_earned'].includes(o.phase));advance(o,2);beginOnboarding(o);
   advance(o,3.6);if(o.phase==='defense_new_goal')advanceOnboarding(o);
  }
  assert.ok(plays<=6,`${behavior}: ${plays} plays`);
  assert.ok(o.practiceLog[0].seconds<120);
 }
});
test('voluntary backwards running into the home end zone is not an ordinary restart',()=>{
 const o=drive();catchAt(o,11.8);assert.equal(o.phase,'safety');assert.equal(o.rules.points,2);
 assert.equal(o.rules.scoringTeam,'opponent');advance(o,2);beginOnboarding(o);assert.equal(o.phase,'role_switch');
});
test('a goal-line defensive restart leaves space and cannot tackle before input',()=>{
 const o=defense();catchOpponentAt(o,10.4);assert.equal(o.phase,'defense_earned');
 advance(o,2);beginOnboarding(o);advance(o,3.6);advanceOnboarding(o);
 const before=o.rules.history.length;advance(o,10);
 assert.equal(o.phase,'defend');assert.equal(o.rules.history.length,before);
 assert.ok(Math.hypot(o.hero.x-o.defender.x,o.hero.z-o.defender.z)>1.5);
});

test('only the first short result waits; later results auto-continue or accept a skip',()=>{
 const o=drive();catchAt(o,o.hero.z);advance(o,30);
 assert.equal(o.phase,'drive_caught');assert.equal(canSkipResult(o),false);
 beginOnboarding(o);advance(o,1.1);catchAt(o,o.hero.z);advance(o,.7);
 assert.equal(o.phase,'drive_caught');assert.equal(canSkipResult(o),true);
 assert.equal(onboardingView(o).button,false);advance(o,.9);assert.equal(o.phase,'drive_caught');advance(o,.15);assert.equal(o.phase,'regroup'); // [B5]
 advance(o,1.1);catchAt(o,o.hero.z);assert.equal(beginOnboarding(o),true);assert.equal(o.phase,'regroup');
});
test('holding movement through a restart cannot start or consume the next attempt',()=>{
 const o=drive();catchAt(o,o.hero.z);advance(o,1);beginOnboarding(o);
 advance(o,5,{x:0,z:-1});assert.equal(o.phase,'drive');assert.equal(o.chances,3);
 assert.equal(o.challengeStarted,false);assert.equal(o.rules.history.length,1);
 advance(o,.1);advance(o,.1,{x:0,z:-1});assert.equal(o.challengeStarted,true);
});
test('timing accounts for slow frames once and marks opening-through-next-attempt',()=>{
 const o=createOnboarding();stepOnboarding(o,{x:0,z:0},.04,2);
 assert.equal(o.metrics.totalSeconds,2);assert.equal(o.metrics.presentationSeconds,2);
 advance(o,4);beginOnboarding(o);advance(o,2);advanceOnboarding(o);
 o.hero.x=PRACTICE_BALL.x;o.hero.z=PRACTICE_BALL.z;advance(o,2);advanceOnboarding(o);
 advance(o,2,{x:0,z:-1});advance(o,2);advanceOnboarding(o);advanceOnboarding(o);advance(o,1.5);beginOnboarding(o);advance(o,3.1);advanceOnboarding(o);advanceOnboarding(o);advanceOnboarding(o);
 for(let i=0;i<300&&o.phase==='drive';i++)stepOnboarding(o,{x:0,z:-1},1/60);
 advance(o,2);beginOnboarding(o);advance(o,1.1);
 assert.equal(o.phase,'drive');assert.equal(attemptNumber(o),2);
 assert.ok(o.metrics.firstLoopSeconds>0&&o.metrics.firstLoopSeconds<180);
 const m=o.metrics;assert.ok(Math.abs(m.totalSeconds-m.playSeconds-m.waitSeconds-m.presentationSeconds)<1e-8);
});

test('the first opponent arrives at Hodu before both walk to the starting line',()=>{
 const o=withBall();advance(o,2,{x:0,z:-1});advance(o,2);assert.equal(o.phase,'memory');
 const celebrationZ=o.hero.z-.65,celebrationX=o.hero.x;advanceOnboarding(o);advanceOnboarding(o);
 assert.equal(o.phase,'opponent_arrival');assert.equal(o.hero.z,celebrationZ);assert.equal(o.hero.x,celebrationX);
 const arrivalX=o.defender.x;advance(o,.5);assert.ok(o.defender.x<arrivalX);assert.equal(o.hero.z,celebrationZ);
 assert.equal(beginOnboarding(o),false);advance(o,1);assert.equal(beginOnboarding(o),true);
 assert.equal(o.phase,'lineup');assert.equal(o.hero.z,celebrationZ);
 let previous={...o.hero};
 for(let i=0;i<190&&o.phase==='lineup';i++){
  stepOnboarding(o,{x:0,z:-1},1/60);
  assert.ok(Math.hypot(o.hero.x-previous.x,o.hero.z-previous.z)<.2,'walk must remain continuous');
  assert.ok(Math.hypot(o.hero.x-o.defender.x,o.hero.z-o.defender.z)>=1.65,'[U2] lineup bodies must not cross');
  previous={...o.hero};
 }
 assert.equal(o.phase,'rules_intro');assert.equal(o.rules.history.length,0);assert.equal(o.chances,4);
 assert.equal(o.hero.z,6);assert.equal(o.defender.z,3.4);assert.ok(Math.abs(o.playStartZ-o.targetZ-4)<1e-9);
});
test('rookie movement setting still controls actual speed',()=>{
 const o=practice();o.rookie={...o.rookie,maxSpeed:4};stepOnboarding(o,{x:1,z:0},.1);
 assert.equal(o.hero.vx,4);
});

for(const fps of [15,60])test(`multiple first downs retain offense and require fresh input at ${fps} FPS`,()=>{
 const o=drive();
 for(let series=0;series<3;series++){
  catchAt(o,o.targetZ+.8);assert.equal(o.phase,'earned');const spot=o.spotZ;
  advance(o,2);beginOnboarding(o);
  for(let i=0;i<fps*5;i++)stepOnboarding(o,{x:0,z:-1},1/fps);
  assert.equal(o.phase,'drive');assert.equal(o.rules.team,'hodu');assert.equal(o.playStartZ,spot);
  assert.equal(o.chances,4);assert.equal(o.challengeStarted,false);assert.equal(o.practiceLog.length,0);
  assert.equal(o.rules.history.length,series+1);assert.equal(attemptNumber(o),1);
  advance(o,.1);advance(o,.05,{x:0,z:-1});assert.equal(o.challengeStarted,true);
 }
 assert.equal(o.firstDowns,3);
});
test('near-goal offensive restart cannot award a tackle before fresh input',()=>{
 const o=drive();catchAt(o,-9);assert.equal(o.phase,'earned');
 advance(o,2);beginOnboarding(o);advance(o,4);assert.equal(o.targetZ,-10.2);
 const plays=o.rules.history.length;advance(o,8);
 assert.equal(o.phase,'drive');assert.equal(o.rules.history.length,plays);
 assert.ok(Math.hypot(o.hero.x-o.defender.x,o.hero.z-o.defender.z)>1.5);
});
test('a continued drive records the whole practice only when possession ends',()=>{
 const o=drive();catchAt(o,o.targetZ+.8);advance(o,2);beginOnboarding(o);advance(o,3.6);
 assert.equal(o.practiceLog.length,0);
 for(let i=0;i<4;i++){
  catchAt(o,o.hero.z);advance(o,.8);
  if(i<3){beginOnboarding(o);advance(o,1.1);}
 }
 assert.equal(o.phase,'exhausted');assert.equal(o.practiceLog.length,1);
 assert.equal(o.practiceLog[0].plays,5);assert.equal(o.practiceLog[0].result,'turnover');
 const spot=o.spotZ;advance(o,1);beginOnboarding(o);advance(o,4);
 assert.equal(o.defenseStart,spot);assert.equal(o.rules.team,'opponent');
});


test('first down teaches once, waits for acknowledgement, then repeats without another click',()=>{
 const o=drive();catchAt(o,o.targetZ+.8);advance(o,30);
 assert.equal(o.phase,'earned');assert.equal(onboardingView(o).feedback.first,true);
 assert.equal(o.learning.seen.first_down,undefined);
 beginOnboarding(o);advance(o,3.6);assert.equal(o.phase,'drive');
 catchAt(o,o.targetZ+.8);assert.equal(onboardingView(o).feedback.first,false);
 advance(o,5.2);assert.equal(o.phase,'drive');assert.equal(o.firstDowns,2);
 assert.equal(o.learning.seen.stopped_play,undefined);
});
test('first short stop still teaches after an immediate first down',()=>{
 const o=drive();catchAt(o,o.targetZ+.8);advance(o,2);beginOnboarding(o);advance(o,3.6);
 catchAt(o,o.hero.z);advance(o,20);assert.equal(o.phase,'drive_caught');
 assert.equal(onboardingView(o).feedback.lessonId,'stopped_play');
 assert.equal(onboardingView(o).feedback.first,true);
});
test('learned rules survive role changes and practice replay, but a fresh session resets',()=>{
 const o=drive();catchAt(o,o.hero.z);advance(o,1);beginOnboarding(o);advance(o,1.1);
 o.chances=1;catchAt(o,o.hero.z);advance(o,2);beginOnboarding(o);advance(o,4);advanceOnboarding(o);
 catchOpponentAt(o,o.playStartZ+1);assert.equal(o.phase,'defense_caught');
 assert.equal(onboardingView(o).feedback.first,false);advance(o,2.7);assert.equal(o.phase,'defend');
 o.chances=1;catchOpponentAt(o,o.playStartZ);assert.equal(onboardingView(o).feedback.first,false);
 advance(o,3);assert.equal(o.phase,'practice_done');beginOnboarding(o);advance(o,5);advanceOnboarding(o);advanceOnboarding(o);advanceOnboarding(o);
 catchAt(o,o.hero.z);assert.equal(onboardingView(o).feedback.first,false);
 assert.deepEqual(createOnboarding().learning.seen,{});
 const continuation=createOnboarding({learning:o.learning});assert.equal(continuation.learning,o.learning);
});
test('feedback distinguishes progress, no gain, retreat, and an unsuccessful fourth attempt',()=>{
 for(const [offset,pattern] of [[-1,/전진/],[0,/전진 없음/],[1,/후퇴/]]) {
  const o=drive();catchAt(o,o.hero.z+offset);
  assert.match(onboardingView(o).feedback.detail,pattern);
  assert.match(onboardingView(o).feedback.status,/우리 공격은 계속/);
 }
 const o=drive();o.chances=1;catchAt(o,o.hero.z-1);
 assert.equal(o.phase,'exhausted');assert.match(onboardingView(o).feedback.detail,/전진.*부족/);
 assert.match(onboardingView(o).feedback.status,/이 자리에서 상대 공격/);
 advance(o,20);assert.equal(o.phase,'exhausted');
});
test('touchdown does not falsely mark the unexperienced first-down lesson as learned',()=>{
 const o=drive();o.hero={x:4,z:-9.1,vx:0,vz:0,facing:Math.PI};o.defender={x:-5,z:6,vx:0,vz:0};
 advance(o,.3,{x:0,z:-1});assert.equal(o.phase,'touchdown');assert.deepEqual(o.learning.seen,{});
});

// [B5] The fourth tackle also gets the same 1.2-second feedback window.
test('fourth tackle briefly counts zero remaining chances before explaining turnover',()=>{
 const o=drive();o.learning.seen.stopped_play=true;o.chances=1;catchAt(o,o.hero.z-1);
 o.time=.49;assert.match(onboardingView(o).feedback.status,/이 자리에서 상대 공격/);
 for(const time of [.5,1,1.69]){o.time=time;assert.equal(onboardingView(o).feedback.status,'4번째 시도 끝 · 남은 기회 0번');}
 o.time=1.7;assert.match(onboardingView(o).feedback.status,/이 자리에서 상대 공격/);
 o.defenseLesson=true;o.time=1;assert.doesNotMatch(onboardingView(o).feedback.status,/남은 기회 0번/);
});

// [B1,B4,B5] Presentation is sequential without consuming or changing a down.
test('[B1] rules introduction needs three deliberate advances',()=>{
 const o=createOnboarding();o.phase='memory';advanceOnboarding(o);advanceOnboarding(o);advance(o,1.5);beginOnboarding(o);advance(o,3.1);
 const before=structuredClone(o.rules);
 assert.equal(onboardingView(o).line,'저 노란 선까지 10야드야. 거기까지만 가도 성공이야!');assert.equal(onboardingView(o).showChances,false);
 advanceOnboarding(o);assert.equal(onboardingView(o).line,'기회는 4번. 태클로 멈추면 한 번이 끝나고, 그 자리에서 다시 시작해.');assert.equal(onboardingView(o).showChances,true);
 advanceOnboarding(o);assert.equal(onboardingView(o).buttonLabel,'첫 번째 시도 시작');assert.equal(onboardingView(o).button,true);assert.deepEqual(o.rules,before);
 advanceOnboarding(o);assert.equal(o.phase,'drive');assert.equal(o.chances,4);
});
test('[B4,B5] first tackle defines the term and later tackles show the spent attempt for 1.2 seconds',()=>{
 const o=drive();catchAt(o,o.hero.z);advance(o,.6);
 assert.equal(onboardingView(o).feedback.status,"공 든 선수를 붙잡아 멈추거나 넘어뜨리는 게 '태클'이야. 이번 시도는 끝나도 우리 공격은 계속돼.");
 beginOnboarding(o);advance(o,1.1);catchAt(o,o.hero.z);advance(o,.51);
 assert.equal(onboardingView(o).feedback.status,'2번째 시도 끝 · 남은 기회 2번');assert.equal(attemptNumber(o),2);
 advance(o,1.16);assert.equal(o.phase,'drive_caught');advance(o,.05);assert.equal(o.phase,'regroup');
});
