import * as T from '../dist/team-match.mjs';
const idle={x:0,z:0},round=n=>Math.round(n*100)/100;
export function ready(m){m.roleIntro=null;const h=T.getActor(m,'hodu');h.x=m.ready.x;h.z=m.rules.direction<0?m.ready.z:4;for(let i=0;i<300&&m.phase!=='live';i++)T.stepTeamMatch(m,idle,1/60);T.beginTeamRun(m);T.stepTeamMatch(m,idle,1/60);}
const toward=(a,b)=>{const x=b.x-a.x,z=b.z-a.z,n=Math.hypot(x,z);return n>.12?{x:x/n,z:z/n}:idle;};
export function attack(route,{upgrade=null,fps=60,noBlock=false}={}){const m=T.createTeamMatch();T.formation(m);if(upgrade)m.stats[T.TRAINING[upgrade].key]=T.TRAINING[upgrade].value;ready(m);let side=null,readCompleted=false;
 for(let i=0;i<fps*30&&m.phase==='live';i++){const h=T.runner(m),s=T.getActor(m,'safety');if(noBlock)Object.assign(T.getActor(m,'block'),{x:10,z:10});let input;
 if(route==='straight')input={x:0,z:-1};else if(route==='left')input=toward(h,{x:-5,z:h.z-5});else if(route==='right')input=toward(h,{x:5,z:h.z-5});else{
  if(route==='read'&&!readCompleted&&s.mode==='lunge'&&side===null)side=h.x<s.x?-1:1;
  if(side!==null&&h.z<s.z-1.5){side=null;readCompleted=true;}
  const target=side!==null?{x:side*6,z:h.z-4}:h.z>-.4?{x:-1.8,z:-.5}:h.z>-4?{x:-1.8,z:-5}:{x:-4,z:h.z-6};input=side!==null?{x:side,z:-1}:toward(h,target);
 }T.stepTeamMatch(m,input,1/fps);}
 return m;}
export function defense(route,{delay=0,fps=60}={}){const m=T.createTeamMatch();m.drive=1;m.newDrive=true;T.formation(m);ready(m);
 for(let i=0;i<fps*30&&m.phase==='live';i++){const h=T.getActor(m,'hodu'),r=T.runner(m);const target=route==='ahead'?{x:r.x+(r.vx||0)*.4,z:r.z+1.2}:r;T.stepTeamMatch(m,route==='idle'||m.playTime<delay?idle:toward(h,target),1/fps);}return m;}
const info=m=>({gain:round(m.rules.gain),seconds:round(m.playTime),outcome:m.rules.outcome,tackler:m.history.at(-1)?.tackler});
if(process.argv[1]?.endsWith('team-choice-benchmark.mjs'))console.log(JSON.stringify({attack:Object.fromEntries(['straight','left','right','lane','read'].map(r=>[r,info(attack(r))])),growth:Object.fromEntries(['speed','turn'].map(u=>[u,info(attack('lane',{upgrade:u}))])),defense:{chase:info(defense('chase')),intercept:info(defense('ahead')),late:info(defense('chase',{delay:1.2})),idle:info(defense('idle'))}},null,2));
