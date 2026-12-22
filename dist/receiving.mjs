// First receiving exercise: position opens the throw; flight has a fixed target.
// This is assisted practice, not a complete passing/penalty rules engine.
export const PASS={openGap:2.3,laneGap:.85,settle:.18,flight:.65,catchRadius:1.65,readTime:7};
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function createReceiving(attempt=1){return {stage:'route',attempt,openFor:0,flightTime:0,caught:false,catchZ:null,reason:null,trace:[],lastBlocked:null,review:null,from:null,target:null,catchTime:0};}
// The team game sets its own `openGap` (wider after two passes that did not work) and how deep a throw may go.
export function receiverRead(q,h,defenders,lineZ,{openGap=PASS.openGap,deepest=9}={}){
 if(h.z>lineZ-1||h.z<lineZ-deepest||Math.abs(h.x)>9)return {open:false,reason:'depth'};
 const dx=h.x-q.x,dz=h.z-q.z,length=dx*dx+dz*dz;
 if(length<1)return {open:false,reason:'depth'};
 for(const a of defenders){
  const gap=distance(a,h);
  if(gap<openGap)return {open:false,reason:'close',defenderId:a.id,distance:gap};
  const t=((a.x-q.x)*dx+(a.z-q.z)*dz)/length;
  if(t>.1&&t<.95&&distance(a,{x:q.x+dx*t,z:q.z+dz*t})<=PASS.laneGap)return {open:false,reason:'lane',defenderId:a.id};
 }
 return {open:true};
}
export function isReceiverOpen(q,h,defenders,lineZ){return receiverRead(q,h,defenders,lineZ).open;}
export function launchPass(pass,q,h,goalZ){
 if(pass.stage!=='route')return false;
 pass.stage='flight';pass.from={x:q.x,z:q.z};pass.flightTime=0;
 pass.target={x:clamp(h.x+h.vx*PASS.flight,-9,9),z:clamp(h.z+h.vz*PASS.flight,goalZ+.8,q.z-1)};
 return true;
}
export function passBallPosition(pass){
 if(!pass.from||!pass.target)return null;
 const t=clamp(pass.flightTime/PASS.flight,0,1);
 return {x:pass.from.x+(pass.target.x-pass.from.x)*t,z:pass.from.z+(pass.target.z-pass.from.z)*t,y:1.2+Math.sin(Math.PI*t)*2};
}
export function advanceFlight(pass,h,defenders,dt){
 if(pass.stage!=='flight')return null;
 pass.flightTime+=dt;
 if(pass.flightTime<PASS.flight)return null;
 if(distance(h,pass.target)<=PASS.catchRadius&&defenders.every(a=>distance(a,h)>.85)){
  pass.stage='caught';pass.caught=true;pass.catchZ=h.z;pass.catchTime=0;return 'caught';
 }
 pass.stage='failed';return 'incomplete';
}
