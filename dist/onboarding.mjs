import { createLearning, lessonForPhase, resultFeedback } from './learning.mjs';
import { moveRunner, sweepHit } from './physics.mjs';
import { createPossession, resolvePlay, renewTarget, resumePossession, possessionAfterTurnover, YARD } from './rules.mjs';
export { YARD };
export const PRACTICE_BALL = { x:2, z:0 };
// Movement settings only; the profile describes play without invented ratings.
export const ROOKIE = Object.freeze({maxSpeed:6.2});
const GOAL=-10.2, HOME_GOAL=10.8;
// MI01 first run: Bori kicks the ball to Hodu, the way the opening showed a
// kickoff. Bori waits at `spot` and kicks only once Hodu comes within `trigger`
// of the ring, so there is no hurry before that. From there the ball takes about
// as long as Hodu does, and it bends to Hodu's hands when Hodu is in the ring.
// A ball nobody catches stays on the grass to be picked up.
export const KICKOFF=Object.freeze({spot:{x:2.6,z:-5.2},windup:.3,flight:.9,trigger:7,early:.1,grace:.5,nervous:1.3,reach:1.5,beside:3,together:2.1,sideline:6.2});
export const CELEBRATIONS=Object.freeze(['spike','dance','jump']);
export const CELEBRATION_SECONDS=2.8;
const actor=(x,z,facing=Math.PI)=>({x,z,vx:0,vz:0,facing});
const centerAt=(spot,direction)=>spot-(direction*.69-.22);
import {ko} from './rookie-copy.mjs';
export function createOnboarding({learning=createLearning(),connected=false}={}) {
  const o={connected,phase:'tying',time:0,hero:actor(0,11.2),defender:actor(0,-1),
    ...(connected?{buddy:actor(KICKOFF.spot.x,KICKOFF.spot.z,-2),kick:{clock:null},caught:null,celebration:null}:{}),
    movedFor:0,idle:0,hasBall:false,memoryStep:0,rulesStep:0,round:0,scoreCount:0,crossed:false,firstDowns:0,rookie:ROOKIE,
    startLearned:false,learning,defenseLesson:false,practiceLog:[],practice:null,
    metrics:{totalSeconds:0,playSeconds:0,waitSeconds:0,presentationSeconds:0,firstLoopSeconds:null,offenseSeconds:null},
    rules:{chances:4,targetZ:null,playStartZ:null,spotZ:null,gain:0}};
  // Rendering reads the same state the rule engine updates; no second down counter.
  for(const key of ['chances','targetZ','playStartZ','spotZ','gain'])
    Object.defineProperty(o,key,{enumerable:true,get(){return this.rules[key];},set(value){this.rules[key]=value;}});
  return o;
}
function next(o,phase){o.phase=phase;o.time=0;}
export function carriedBallZ(h){return h.z+Math.cos(h.facing??Math.PI)*.69-.22;}
function stop(o,phase){o.hero.vx=o.hero.vz=o.defender.vx=o.defender.vz=0;next(o,phase);}
function resetInput(o){o.challengeStarted=false;o.idle=0;o.movedFor=0;o.needsRelease=true;}
function firstLoopComplete(o){o.metrics.firstLoopSeconds??=o.metrics.totalSeconds;}
export function canSkipResult(o){
  const id=lessonForPhase(o.phase);
  return !!id&&!!o.learning.seen[id];
}
export function attemptNumber(o){
  const last=o.rules.history?.at(-1);
  return o.phase!=='regroup'&&o.rules.playEnded&&last?5-last.chances:5-o.chances;
}
function beginPractice(o,kind){o.practice={kind,seconds:0};}
function endPractice(o,result){
  if(!o.practice)return;
  o.practiceLog.push({...o.practice,result,plays:o.rules.history.length,history:o.rules.history.map(p=>({...p}))});
  o.practice=null;
}
function setSeries(o){
  o.rulesStep=0; // [B1] Display progress only; possession rules stay unchanged.
  o.rules=createPossession({team:'hodu',direction:-1,spotZ:o.spotZ,goalZ:GOAL,ownGoalZ:HOME_GOAL});
  o.crossed=false;beginPractice(o,'offense');
}
function defenseFormation(spot,x=0){
  const runnerZ=centerAt(spot,1),heroZ=Math.min(10.1,spot+3.8);
  // Near the goal there is no room directly ahead. Leave a lateral gap instead
  // of spawning overlapping bodies and awarding an automatic tackle.
  const heroX=heroZ-runnerZ<2.4?(x<=0?Math.min(5,x+2.8):Math.max(-5,x-2.8)):x;
  return {hero:actor(heroX,heroZ),defender:actor(x,runnerZ,0)};
}
function regroup(o,after){
  o.regroupFrom={hero:{...o.hero},defender:{...o.defender}};
  const x=o.defenseLesson?o.defender.x:o.hero.x;
  if(o.defenseLesson){
    o.regroupTo=defenseFormation(o.spotZ,x);
  }else{
    const z=centerAt(o.spotZ,-1);
    const defenderZ=Math.max(GOAL-1,z-2.6);
    const defenderX=z-defenderZ<2.4?(x<=0?Math.min(5,x+2.8):Math.max(-5,x-2.8)):Math.max(-4.8,Math.min(4.8,x));
    o.regroupTo={hero:actor(x,z),defender:actor(defenderX,defenderZ)};
  }
  o.afterRegroup=after;resetInput(o);next(o,'regroup');
}
function startLesson(o){
  o.lineupFrom={hero:{...o.hero},defender:{...o.defender}};
  o.lineupTo={hero:actor(0,6),defender:actor(0,3.4,0)};
  o.round=2;o.defenseLesson=false;o.turnover=false;o.nextTargetZ=null;
  o.hasBall=true;resetInput(o);
  o.rules={chances:4,spotZ:null,playStartZ:null,targetZ:null,gain:0};
  o.crossed=false;o.firstDowns=0;
  next(o,'lineup');
}
function meetOpponent(o){
  // Match the celebration's visual position, so neither actor teleports on cut.
  o.hero.z=o.celebrationZ??o.hero.z-.65;o.hero.facing=0;
  o.defender=actor(6.8,Math.max(-9.6,o.hero.z+2.4),-Math.PI/2);
  next(o,'opponent_arrival');
}
function roleSwitch(o){stop(o,'role_switch');}
function startDefense(o,turnover){
  const spot=turnover?o.spotZ:0;
  o.defenseLesson=true;o.turnover=turnover;o.hasBall=false;o.round=3;
  o.defenseStart=spot;o.nextTargetZ=null;o.firstDowns=0;o.crossed=false;
  o.rules=turnover?possessionAfterTurnover(o.rules):createPossession({team:'opponent',direction:1,spotZ:spot,goalZ:HOME_GOAL,ownGoalZ:GOAL});
  Object.assign(o,defenseFormation(spot));
  resetInput(o);beginPractice(o,'defense');next(o,'defense_pan');
}
function measure(o){
  o.nextTargetZ=o.rules.direction<0?Math.max(GOAL,o.spotZ-10*YARD):Math.min(HOME_GOAL,o.spotZ+10*YARD);
  next(o,'measure');
}
export function beginOnboarding(o){
  if(o.phase==='greeting'){next(o,'move');return true;}
  if(o.phase==='opponent_arrival'&&o.time>=1.4){startLesson(o);return true;}
  const lessonId=lessonForPhase(o.phase);
  const ready=o.time>=(['drive_caught','defense_caught'].includes(o.phase)?.6:1.2);
  if(lessonId&&(ready||canSkipResult(o)))o.learning.seen[lessonId]=true;
  if(o.phase==='drive_caught'&&(o.time>=.6||canSkipResult(o))){o.startLearned=true;regroup(o,'drive');return true;}
  if(['earned','defense_earned'].includes(o.phase)&&(o.time>=1.2||canSkipResult(o))){measure(o);return true;}
  if(o.phase==='team_join'){next(o,'team_departure');return true;}
  if(o.connected&&['complete','exhausted','safety'].includes(o.phase)){if(o.time<1.2)return false;stop(o,'team_join');return true;}
  if(o.phase==='complete'&&o.time>=.7){roleSwitch(o);return true;}
  if(o.phase==='exhausted'&&(o.time>=1.2||canSkipResult(o))){next(o,'turnover');return true;}
  if(o.phase==='safety'&&o.time>=1.2){roleSwitch(o);return true;}
  if(o.phase==='defense_caught'&&(o.time>=.6||canSkipResult(o))){regroup(o,'defend');return true;}
  if(o.phase==='defense_exhausted'&&(o.time>=1.2||canSkipResult(o))){next(o,'return_ball');return true;}
  if(o.phase==='defense_missed'&&o.time>=1.2){next(o,'practice_done');return true;}
  if(o.phase==='practice_done'){next(o,'practice_restart');return true;}
  return false;
}
export function advanceOnboarding(o){
  if(o.phase==='rules_intro'&&(o.rulesStep??0)<2){o.rulesStep=(o.rulesStep??0)+1;return true;} // [B1]
  const following={reveal:'ready',
    rules_intro:'drive',defense_intro:'defend',defense_new_goal:'defend'};
  if(o.phase==='celebrate')return false;
  if(o.phase==='keepsake'){if(o.time<.5)return false;next(o,'memory');return true;}
  if(o.phase==='memory'){if(!o.memoryStep){o.memoryStep=1;return true;}if(o.connected){next(o,'training');return true;}meetOpponent(o);return true;} // [F2] MI01: the connected story continues into Rookie Training.
  if(following[o.phase]){o.idle=0;next(o,following[o.phase]);return true;}
  if(o.phase==='pickup'&&o.hasBall){next(o,'reveal');return true;}
  return beginOnboarding(o);
}
function finishPlay(o,spot=carriedBallZ(o.hero)){
  const result=resolvePlay(o.rules,spot);
  if(o.defenseLesson){
    o.defenseSpot=spot;
    if(result==='turnover'||result==='touchdown'){o.defenseResult=result;endPractice(o,result);}
    if(result==='first_down')o.firstDowns++;
    stop(o,{continue:'defense_caught',first_down:'defense_earned',turnover:'defense_exhausted',touchdown:'defense_missed'}[result]);
  }else{
    if(result!=='continue')firstLoopComplete(o);
    if(['turnover','safety','touchdown'].includes(result)){endPractice(o,result);o.metrics.offenseSeconds??=o.metrics.totalSeconds;}
    if(result==='first_down'){o.firstDowns++;o.seriesCameraZ=(o.playStartZ+o.spotZ)/2+1;}
    stop(o,{continue:'drive_caught',first_down:'earned',turnover:'exhausted',safety:'safety',touchdown:'touchdown'}[result]);
  }
}
function moveHero(o,input,dt){
  const h=o.hero,old={...h};moveRunner(h,{x:input.x||0,z:input.z||0,boost:false,speed:o.rookie.maxSpeed},dt);
  if(Math.hypot(h.vx,h.vz)>.1)h.facing=Math.atan2(h.vx,h.vz);
  if(Math.hypot(h.x-old.x,h.z-old.z)>.005&&Math.hypot(input.x||0,input.z||0)>.05){
    o.movedFor+=dt;o.idle=0;o.challengeStarted=true;
  }else o.idle+=dt;
  // MI01: carrying the ball back toward our own end zone earns a pointer to the goal.
  if(o.connected&&o.hasBall&&o.round===0)o.away=h.vz>1?(o.away??0)+dt:Math.max(0,(o.away??0)-dt*2);
  return old;
}
function interpolate(a,old,t){a.x=old.x+(a.x-old.x)*t;a.z=old.z+(a.z-old.z)*t;}
const firstRun=o=>o.connected&&o.round===0&&!!o.buddy;
// Bori jogs toward a point; true once there.
function jog(b,x,z,speed,dt){
  const dx=x-b.x,dz=z-b.z,d=Math.hypot(dx,dz),step=Math.min(d,speed*dt);
  if(d<.03||!dt){b.vx=b.vz=0;return d<.03;}
  b.x+=dx/d*step;b.z+=dz/d*step;b.vx=dx/d*step/dt;b.vz=dz/d*step/dt;b.facing=Math.atan2(dx,dz);
  return d-step<.03;
}
const face=(b,to)=>{b.facing=Math.atan2(to.x-b.x,to.z-b.z);};
function stepBuddy(o,dt){
  const b=o.buddy,h=o.hero,K=KICKOFF;
  if(o.phase==='tying')face(b,h);
  else if(['greeting','move'].includes(o.phase)){
    b.vx=b.vz=0;face(b,o.kick.clock===null?h:PRACTICE_BALL);
    // The kick waits until Hodu is on the way and close enough to arrive with the ball.
    if(o.kick.clock===null){if((o.phase==='move'||o.movedFor>.1)&&Math.hypot(h.x-PRACTICE_BALL.x,h.z-PRACTICE_BALL.z)<=K.trigger)o.kick.clock=0;}else o.kick.clock+=dt;
  }else if(o.phase==='ready'){
    // Bori waits for Hodu to come level, then runs alongside a step ahead, cheering.
    // The side with more room is chosen once, so Bori stays on screen on a phone.
    o.buddySide??=h.x>1?-1:1;
    const lane=Math.max(-K.sideline,Math.min(K.sideline,h.x+o.buddySide*K.beside));
    const z=h.z-1<b.z?h.z-1:h.z-b.z>5?h.z-4:b.z;
    if(jog(b,lane,Math.max(GOAL-.4,z),8.2,dt))face(b,h);
  }else if(['touchdown','celebrate','keepsake','memory'].includes(o.phase)){
    const side=o.buddySide??1,z=o.celebrationZ??h.z,x=Math.abs(h.x+side*K.together)>K.sideline?h.x-side*K.together:h.x+side*K.together;
    if(jog(b,x,z+.05,8.2,dt))b.facing=0;
  }
}
// Where the kicked ball is: carried to the spot, on the tee, in the air or on the grass.
export function kickoffBall(o){
  if(!firstRun(o)||o.hasBall||!['tying','greeting','move'].includes(o.phase))return null;
  const K=KICKOFF,c=o.kick.clock,tee={x:K.spot.x-.1,y:.2,z:K.spot.z+.95};
  if(c===null||c<K.windup)return {...tee,state:'tee'};
  const k=(c-K.windup)/K.flight;
  if(k<1){
    let x=tee.x+(PRACTICE_BALL.x-tee.x)*k,y=.2+Math.sin(k*Math.PI)*4.6,z=tee.z+(PRACTICE_BALL.z-tee.z)*k;
    // Late in the flight the ball bends to Hodu's raised hands if Hodu is in the ring.
    const h=o.hero,reaching=Math.hypot(h.x-PRACTICE_BALL.x,h.z-PRACTICE_BALL.z)<=K.reach;
    if(reaching){const u=Math.max(0,Math.min(1,(k-.5)/.4)),pull=u*u*(3-2*u);x+=(h.x-x)*pull;z+=(h.z-z)*pull;y+=(2.3-y)*pull;}
    return {x,y,z,state:'air',k,reaching};
  }
  const since=c-K.windup-K.flight;
  return {x:PRACTICE_BALL.x,y:.2+Math.abs(Math.sin(since*6))*Math.exp(-since*3)*1.1,z:PRACTICE_BALL.z,state:'ground',since};
}
export function chooseCelebration(o,kind){
  if(o.phase!=='celebrate'||o.celebration||!CELEBRATIONS.includes(kind))return false;
  o.celebration=kind;o.time=0;return true;
}
export function stepOnboarding(o,input,dt,elapsed=dt){
  // Foreground elapsed time is split into mutually exclusive categories.
  // Physics may clamp a slow frame; the observation clock must not lose it.
  const view=onboardingView(o),seconds=Math.max(0,elapsed);
  if(o.phase!=='practice_done'){
    o.metrics.totalSeconds+=seconds;
    const waiting=view.button||view.canAdvance;
    o.metrics[view.controllable?(o.challengeStarted||Math.hypot(input.x||0,input.z||0)>.05?'playSeconds':'waitSeconds'):waiting?'waitSeconds':'presentationSeconds']+=seconds;
  }
  if(o.needsRelease){
    if(Math.hypot(input.x||0,input.z||0)<.05)o.needsRelease=false;
    input={x:0,z:0};
  }
  dt=Math.min(Math.max(dt,0),.1);o.time+=dt;if(o.practice)o.practice.seconds+=dt;
  if(firstRun(o))stepBuddy(o,dt);
  if(o.phase==='tying'&&o.time>=.7)next(o,'greeting');
  else if(o.phase==='establish'&&o.time>=2.4)next(o,'greeting');
  else if(o.phase==='opponent_arrival'){
    const before=o.defender.x,t=Math.min(1,o.time/1.4);
    o.defender.x=6.8-4.4*(t*t*(3-2*t));
    o.defender.vx=dt?(o.defender.x-before)/dt:0;
  }else if(o.phase==='lineup'){
    const t=Math.min(1,o.time/3),e=t*t*(3-2*t);
    for(const key of ['hero','defender']){
      const from=o.lineupFrom[key],to=o.lineupTo[key],a=o[key],old={...a};
      a.x=from.x+(to.x-from.x)*e;a.z=from.z+(to.z-from.z)*e;
      // [U2] Walk around the opponent while swapping places; keep the same endpoints and duration.
      if(key==='hero')a.x+=(o.lineupFrom.hero.x<=o.lineupFrom.defender.x?-1:1)*2.6*Math.sin(Math.PI*e);
      a.vx=dt?(a.x-old.x)/dt:0;a.vz=dt?(a.z-old.z)/dt:0;
      if(Math.hypot(a.vx,a.vz)>.01)a.facing=Math.atan2(a.vx,a.vz);
    }
    if(t===1){
      o.hero={...o.lineupTo.hero};o.defender={...o.lineupTo.defender};
      o.spotZ=carriedBallZ(o.hero);setSeries(o);next(o,'rules_intro');
    }
  }
  else if(canSkipResult(o)&&o.time>=(o.phase==='drive_caught'?1.7:.8))beginOnboarding(o); // [B5] .5s contact + 1.2s attempt toast.
  else if(o.phase==='enter'){
    const t=Math.min(1,Math.max(0,(o.time-.25)/.85));o.hero.z=11.2-3.2*t;
    if(o.time>=1.2){o.hero.z=8;resetInput(o);next(o,'move');}
  }else if(['greeting','move','ready','drive'].includes(o.phase)){
    const h=o.hero,d=o.defender,old=moveHero(o,input,dt),oldD={...d};
    if(['greeting','move'].includes(o.phase)&&o.connected){
      // The ball can be taken once it has come down: caught on arrival, or picked up later.
      const ball=kickoffBall(o);
      // Hodu reaches up for a ball that is nearly down, so running through the ring still catches it.
      const near=Math.hypot(h.x-PRACTICE_BALL.x,h.z-PRACTICE_BALL.z)<=KICKOFF.reach,dropping=ball?.state==='air'&&(1-ball.k)*KICKOFF.flight<=KICKOFF.early;
      if(near&&(dropping||ball?.state==='ground')){o.hasBall=true;o.caught=dropping||ball.since<KICKOFF.grace?'caught':'picked';next(o,'ready');}
      else if(o.phase==='greeting'&&o.movedFor>.1)next(o,'move');
      return;
    }
    if(['greeting','move'].includes(o.phase)){
      if(sweepHit(old,h,PRACTICE_BALL,PRACTICE_BALL,.95)!==null){o.hasBall=true;next(o,'ready');}
      else if(o.phase==='greeting'&&(o.connected?o.movedFor>.1:o.time>=3&&o.movedFor>.1))next(o,'move');
      return;
    }
    let contact=null;
    if(o.phase==='drive'){
      const dx=h.x-d.x,dz=h.z-d.z,n=Math.hypot(dx,dz)||1;
      const speed=o.challengeStarted?o.rookie.maxSpeed*.75:0,blend=Math.min(1,dt*4);
      d.vx+=(dx/n*speed-d.vx)*blend;d.vz+=(dz/n*speed-d.vz)*blend;d.x+=d.vx*dt;d.z+=d.vz*dt;
      contact=sweepHit(old,h,oldD,d,1.5);
    }
    const before=carriedBallZ(old),after=carriedBallZ(h);
    const goal=o.hasBall&&after<=GOAL?(before<=GOAL?0:(GOAL-before)/(after-before)):null;
    if(goal!==null&&(contact===null||goal<=contact)){
      interpolate(h,old,goal);o.scoreCount++;o.finishZ=h.z;
      o.celebrationZ=o.connected&&o.round===0?Math.min(h.z-.65,GOAL-.6):h.z-.65;
      if(o.round>=2)finishPlay(o,GOAL);else stop(o,'touchdown');
    }else if(contact!==null){interpolate(h,old,contact);interpolate(d,oldD,contact);finishPlay(o);}
    else if(o.phase==='drive')o.crossed=carriedBallZ(h)<=o.targetZ;
  }else if(o.phase==='defend'){
    const h=o.hero,d=o.defender,old=moveHero(o,input,dt),oldD={...d};
    // A readable straight run: stopping one play never gives Hodu the ball.
    d.vx=0;d.vz=o.challengeStarted?2.8:0;d.z+=d.vz*dt;d.facing=0;
    const hit=sweepHit(old,h,oldD,d,1.5),before=carriedBallZ(oldD),after=carriedBallZ(d);
    const goal=after>=HOME_GOAL?(before>=HOME_GOAL?0:(HOME_GOAL-before)/(after-before)):null;
    if(goal!==null&&(hit===null||goal<=hit)){
      interpolate(d,oldD,goal);finishPlay(o,HOME_GOAL);
    }else if(hit!==null){interpolate(h,old,hit);interpolate(d,oldD,hit);finishPlay(o,carriedBallZ(d));}
    else o.crossed=carriedBallZ(d)>=o.targetZ;
  }else if(o.phase==='turnover'&&o.time>=1.1)startDefense(o,true);
  else if(o.phase==='role_switch'&&o.time>=1.6)startDefense(o,false);
  else if(o.phase==='practice_restart'&&o.time>=1.6)startLesson(o);
  else if(o.phase==='return_ball'&&o.time>=1.1){o.hasBall=true;next(o,'practice_done');}
  else if(o.phase==='defense_pan'&&o.time>=2.3)next(o,'defense_intro');
  else if(o.phase==='pickup'){if(o.time>=.35)o.hasBall=true;if(o.time>=1.3)next(o,'reveal');}
  else if(o.phase==='touchdown'&&o.time>=1.6)next(o,o.round?'complete':o.connected?'celebrate':'memory');
  else if(o.phase==='celebrate'&&o.celebration&&o.time>=CELEBRATION_SECONDS)next(o,'keepsake');
  else if(o.phase==='reset'&&o.time>=1.1)next(o,o.afterReset||'rules_intro');
  else if(o.phase==='measure'&&o.time>=2.4){
    renewTarget(o.rules);
    regroup(o,o.defenseLesson?'defend':'drive');
  }else if(o.phase==='regroup'){
    const t=Math.min(1,o.time),e=t*t*(3-2*t);
    for(const key of ['hero','defender']){
      const from=o.regroupFrom[key],to=o.regroupTo[key],a=o[key];
      a.x=from.x+(to.x-from.x)*e;a.z=from.z+(to.z-from.z)*e;a.facing=to.facing;
    }
    if(t===1){
      if(o.afterRegroup==='rules_intro')setSeries(o);else resumePossession(o.rules);
      o.crossed=false;next(o,o.afterRegroup);
      if(!o.defenseLesson&&o.afterRegroup==='drive')firstLoopComplete(o);
    }
  }
}
export function onboardingView(o){
  const feedback=resultFeedback(o);
  let line='',button=false,buttonLabel='함께 뛰기';
  if(o.phase==='establish'||o.phase==='greeting')line=o.connected?'':'난 호두야! 방향키로 반짝이는 공까지 가서 주워봐.';
  if(o.phase==='ready'&&o.time<2.5)line=o.connected?'':'잡았다! 공을 들고 끝 구역까지 달려봐.';
  const pointBack=o.connected&&o.phase==='ready'&&(o.away??0)>.45;
  if(pointBack)line=ko('point_back');
  if(o.phase==='pickup'&&o.hasBall)line='잡았다!';
  if(o.phase==='reveal')line='이걸 들고 저 끝까지 가면 돼.';
  if(o.phase==='memory')line=o.memoryStep?"공을 들고 끝 구역에 들어가면 '터치다운'. 6점이래!":'……나 해낸 거야?';
  if(o.phase==='opponent_arrival'){line='저 54번은 상대 팀 수비야. 공 든 나를 잡으러 올 거야. 다시 해볼까?';button=o.time>=1.4;buttonLabel='상대와 연습하기';}
  // [B1] One idea per Enter: distance, attempts, then start.
  if(o.phase==='rules_intro'){line=['저 노란 선까지 10야드야. 거기까지만 가도 성공이야!','기회는 4번. 태클로 멈추면 한 번이 끝나고, 그 자리에서 다시 시작해.',''][o.rulesStep??0];button=(o.rulesStep??0)===2;buttonLabel='첫 번째 시도 시작';}
  if(o.phase==='drive_caught'&&o.time>=.6){line=o.gain>0?'조금 더 가까워졌어!':o.gain<0?'뒤로 밀렸네. 다시 앞으로!':'이번엔 빈 곳으로 가보자.';button=!o.learning.seen.stopped_play;buttonLabel='다음 시도';}
  if(o.phase==='earned'&&o.time>=1.2){line='해냈다! 더 갈 수 있겠어.';button=true;buttonLabel='다음 목표 보기';}
  if(o.phase==='exhausted'&&o.time>=1.2){line='아쉽다. 이번엔 내가 막아볼게.';button=true;buttonLabel='공 넘기기';}
  if(o.phase==='safety'&&o.time>=1.2){line='우리 끝 구역에서 잡히면 상대가 2점을 얻는구나.';button=true;buttonLabel='수비 연습으로';}
  if(o.phase==='complete'){line='터치다운! 이제 수비도 연습해보자.';button=o.time>=.7;buttonLabel='수비 연습으로';}
  if(o.phase==='defense_intro')line='이번엔 내가 수비! 상대도 네 번 안에 노란 선까지 가야 해.';
  if(o.phase==='defense_caught'&&o.time>=.6){line=o.learning.seen.stopped_play?'한 번 더 막자!':'잡았다! 다시 막아볼까?';button=!o.learning.seen.stopped_play;buttonLabel='다음 시도';}
  if(o.phase==='defense_earned'&&o.time>=1.2){line='아쉽지만, 다음엔 더 일찍 막아볼게.';button=true;buttonLabel='상대의 다음 목표 보기';}
  if(o.phase==='defense_new_goal')line=o.targetZ===HOME_GOAL?'이제 우리 끝 구역을 지켜야 해!':'상대 목표가 앞으로 갔어. 다시 막아보자!';
  if(o.phase==='defense_exhausted'&&o.time>=1.2){line='막아냈다! 공을 되찾았어.';button=true;buttonLabel='공 돌려받기';}
  if(o.phase==='defense_missed'&&o.time>=1.2){line='앗, 들어갔다… 끝 구역을 지키는 건 쉽지 않네.';button=true;buttonLabel='연습 마치기';}
  if(o.phase==='practice_done'){line=o.defenseResult==='turnover'?'공을 되찾았다! 나도 수비할 수 있네.':'이번엔 놓쳤지만, 어디를 지켜야 하는지 알겠어.';button=true;buttonLabel='공격·수비 다시 연습';}
  if(feedback&&!feedback.first){button=false;line='';}
  // MI01 first run: Hodu and Bori carry on the opening's conversation.
  let who=null,choices=null,nervous=false;
  if(firstRun(o)){
    const K=KICKOFF,c=o.kick.clock;
    // Hodu's nerves never hold the player back: moving ends the line early.
    nervous=o.phase==='tying'||o.phase==='greeting'&&o.time<K.nervous&&o.movedFor<=0;
    if(nervous){line=ko('run_nervous');who='hodu';}
    else if(o.phase==='greeting'||o.phase==='move'){line=ko(c!==null&&c>=K.windup+K.flight+.35?'run_missed':c!==null&&c>=K.windup?'run_spot':'run_offer');who='bori';}
    if(o.phase==='ready'){line=pointBack?ko('point_back'):o.time<2.6?ko(o.caught==='caught'?'run_caught':'run_picked'):'';who='bori';}
    if(o.phase==='celebrate'){line=o.celebration?'':ko('cele_pick');who='bori';if(!o.celebration&&o.time>=.4)choices=CELEBRATIONS;}
    if(o.phase==='keepsake'){line='';button=o.time>=.5;buttonLabel=ko('keep_save');}
    if(o.phase==='memory'){line=ko(o.memoryStep?'bridge_real':'bridge_easy');who=o.memoryStep?'bori':'hodu';}
  }
  if(o.connected&&o.phase==='opponent_arrival')buttonLabel='수비를 피해 득점해 보기';
  if(o.connected&&['complete','exhausted','safety'].includes(o.phase)){line=o.phase==='complete'?'해냈다! 저쪽에서 누가 부르는데?':'혼자서는 쉽지 않네. 저쪽에서 누가 부르는데?';button=o.time>=1.2;buttonLabel='돌아보기';}
  if(o.phase==='team_join'){line='호두! 난 보리야. 우리 팀 쿼터백이야. 진짜 경기에선 상대 수비가 여러 명 달려들어. 피하는 법부터 연습하고, 그다음 우리 팀이랑 같이 뛰자!';button=true;buttonLabel='회피 연습하러 가기';}
  const controllable=['greeting','move','ready','drive','defend'].includes(o.phase);
  const stopped=['drive_caught','earned','exhausted','safety'].includes(o.phase);
  const defenseStopped=['defense_caught','defense_earned','defense_exhausted'].includes(o.phase);
  const contactFocus=(stopped||defenseStopped)&&o.time<.5;
  return {feedback,pointBack,line:contactFocus?'':line,controllable,button:contactFocus?false:button,buttonLabel,stopped,defenseStopped,contactFocus,speaker:who?ko('l0_who_'+who):o.phase==='team_join'?'보리 · 우리 팀 쿼터백 #7':'HODU 13',voice:who,choices,nervous,keepsake:o.phase==='keepsake',
    canAdvance:o.phase==='rules_intro'&&(o.rulesStep??0)<2||['reveal','memory','defense_intro','defense_new_goal'].includes(o.phase)||(o.phase==='pickup'&&o.hasBall),
    celebrating:['touchdown','celebrate','keepsake','memory','complete'].includes(o.phase),
    showChances:!contactFocus&&!(o.phase==='rules_intro'&&(o.rulesStep??0)===0)&&o.round>=2&&!['team_join','team_departure','touchdown','complete','lineup','reset','turnover','return_ball','role_switch','practice_restart','practice_done','defense_pan','defense_missed','safety'].includes(o.phase)&&!(o.phase==='regroup'&&o.afterRegroup==='rules_intro'),
    showGain:(stopped||defenseStopped)&&o.time>=.5,
    hint:controllable&&(o.movedFor<1.25||o.idle>=10),nudge:controllable&&o.idle>=10};
}
