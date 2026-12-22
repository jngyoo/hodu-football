// Both demonstration and user play use this simulation, including all contacts.
export const FIELD={left:-5.65,right:5.65,back:11.2,goal:-10.3};
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const actor=(id,x,z,radius)=>({id,x,z,radius,vx:0,vz:0,phase:'chase',clock:0});
export function createMatch(){return {hero:actor('hodu',0,8,1.1),blocker:actor('blocker',-1.8,4.2,1.0),defenders:[actor('04',-1.8,2.4,1.02),actor('21',2.5,-4,1.03)],time:0,boost:1,burst:false,outcome:null,contact:null,blocks:0,dodges:0};}
export function sweepHit(a0,a1,b0,b1,radius){
 const x=a0.x-b0.x,z=a0.z-b0.z,dx=a1.x-b1.x-x,dz=a1.z-b1.z-z,c=x*x+z*z-radius*radius;
 if(c<=0)return 0;
 const aa=dx*dx+dz*dz,bb=2*(x*dx+z*dz),disc=bb*bb-4*aa*c;
 if(aa<1e-12||disc<0)return null;
 const t=(-bb-Math.sqrt(disc))/(2*aa);return t>=0&&t<=1?t:null;
}
export function separate(a,b,weight=.5){
 let dx=b.x-a.x,dz=b.z-a.z,dist=Math.hypot(dx,dz),gap=a.radius+b.radius;
 if(dist>=gap)return false;
 if(dist<1e-8){dx=1;dz=0;dist=1;gap+=1;}
 const overlap=gap-dist+.001,nx=dx/dist,nz=dz/dist;
 a.x-=nx*overlap*weight;a.z-=nz*overlap*weight;b.x+=nx*overlap*(1-weight);b.z+=nz*overlap*(1-weight);
 const closing=(a.vx-b.vx)*nx+(a.vz-b.vz)*nz;
 if(closing>0){a.vx-=closing*nx*weight;a.vz-=closing*nz*weight;b.vx+=closing*nx*(1-weight);b.vz+=closing*nz*(1-weight);}
 return true;
}
function velocity(a,x,z,speed,accel,dt){const len=Math.hypot(x,z),scale=len>1?1/len:1,dx=x*scale*speed-a.vx,dz=z*scale*speed-a.vz,delta=Math.hypot(dx,dz),m=Math.min(1,accel*dt/(delta||1));a.vx+=dx*m;a.vz+=dz*m;}
function toward(a,b,speed,accel,dt){const dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz)||1;velocity(a,dx/l,dz/l,speed,accel,dt);}
// Shared movement keeps the approved pace identical in practice and matches.
export function moveRunner(h,input,dt){
 const x=input.x||0,z=input.z||0,n=Math.max(1,Math.hypot(x,z)),speed=input.boost?8.8:(input.speed??6.2);
 h.vx=x/n*speed;h.vz=z/n*speed;
 const step=Math.min(Math.max(dt,0),.1);
 h.x=clamp(h.x+h.vx*step,FIELD.left,FIELD.right);h.z=clamp(h.z+h.vz*step,input.back??FIELD.goal,FIELD.back); // back: a receiver may run deeper, into the end zone
}
export function demoInput(m){const h=m.hero,target=h.z>3.4?{x:2.5,z:2.8}:h.z>-.2?{x:-2.8,z:-1.2}:h.z>-6?{x:-3.8,z:-6.8}:{x:-2.2,z:-12},x=target.x-h.x,z=target.z-h.z,n=Math.hypot(x,z)||1;return {x:x/n,z:z/n,boost:h.z< -5.5};}
export function stepMatch(m,input,dt){if(m.outcome)return;let remaining=Math.min(dt,.1);while(remaining>1e-9&&!m.outcome){const step=Math.min(remaining,1/120);tick(m,input,step);remaining-=step;}}
function tick(m,input,dt){
 m.time+=dt;const h=m.hero,b=m.blocker,all=[h,b,...m.defenders],old=all.map(a=>({x:a.x,z:a.z}));
 m.burst=!!input.boost&&m.boost>.03&&Math.hypot(input.x,input.z)>.05;m.boost=clamp(m.boost+dt*(m.burst?-.7:.22),0,1);
 velocity(h,input.x,input.z,m.burst?8.8:6.2,40,dt);
 const mark=m.defenders[0],dx=h.x-mark.x,dz=h.z-mark.z,len=Math.hypot(dx,dz)||1;
 toward(b,{x:mark.x+dx/len*1.98,z:mark.z+dz/len*1.98},4.0,20,dt);
 for(const d of m.defenders){d.clock-=dt;const dist=Math.hypot(h.x-d.x,h.z-d.z);
  if(d.phase==='windup'){velocity(d,0,0,0,12,dt);if(d.clock<=0){d.phase='lunge';d.clock=.42;d.vx=d.aimX*7.2;d.vz=d.aimZ*7.2;}}
  else if(d.phase==='lunge'){if(d.clock<=0){d.phase='recover';d.clock=.85;m.dodges++;}}
  else if(d.phase==='recover'){velocity(d,0,0,0,8,dt);if(d.clock<=0)d.phase='chase';}
  else if(m.time>.3){toward(d,h,3.65,7,dt);const blocked=d===mark&&Math.hypot(d.x-b.x,d.z-b.z)<2.15;if(dist<4.1&&!blocked){d.phase='windup';d.clock=.32;d.aimX=(h.x-d.x)/(dist||1);d.aimZ=(h.z-d.z)/(dist||1);}}
 }
 for(const a of all){a.x=clamp(a.x+a.vx*dt,FIELD.left,FIELD.right);a.z=clamp(a.z+a.vz*dt,-12,FIELD.back);}
 for(let pass=0;pass<4;pass++){for(const d of m.defenders)if(separate(b,d,.35)&&pass===0)m.blocks++;separate(m.defenders[0],m.defenders[1]);separate(b,h,0);}
 // Earliest swept contact wins, even at boost speed or low frame rates.
 let first=null,hit=null;
 for(let i=0;i<m.defenders.length;i++){const d=m.defenders[i],t=sweepHit(old[0],h,old[i+2],d,h.radius+d.radius);if(t!==null&&(first===null||t<first)){first=t;hit=d;}}
 const goalT=old[0].z>FIELD.goal&&h.z<=FIELD.goal?(FIELD.goal-old[0].z)/(h.z-old[0].z):h.z<=FIELD.goal?0:null;
 if(goalT!==null&&(first===null||goalT<first)){m.outcome='touchdown';h.z=FIELD.goal;}
 else if(hit){const i=all.indexOf(hit);h.x=old[0].x+(h.x-old[0].x)*first;h.z=old[0].z+(h.z-old[0].z)*first;hit.x=old[i].x+(hit.x-old[i].x)*first;hit.z=old[i].z+(hit.z-old[i].z)*first;separate(h,hit,0);m.outcome='tackle';m.contact=hit.id;}
 else if(m.time>=15)m.outcome='timeout';
 if(m.outcome)for(const a of all){a.vx=0;a.vz=0;}
}
