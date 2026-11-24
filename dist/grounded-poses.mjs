import * as THREE from './vendor/three.module.js';
const poseClamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const poseSmooth=t=>{t=poseClamp(t,0,1);return t*t*(3-2*t);};
// The rig rotates around its feet, not its hips. Raising it from the actual
// transformed bounds keeps knees, hands and helmet above the grass when prone.
export function groundPose(c,floor=.14){
 c.root.updateMatrixWorld(true);const bounds=c.poseBounds??(c.poseBounds=new THREE.Box3());bounds.setFromObject(c.body);
 if(bounds.min.y<floor){c.body.position.y+=(floor-bounds.min.y)/c.root.scale.y;c.root.updateMatrixWorld(true);}
}
export function missedTacklePose(c,remaining,duration=.85){
 const elapsed=Math.max(0,duration-remaining),fall=poseSmooth(elapsed/.12),stand=poseSmooth((elapsed-.3)/Math.max(.1,duration-.3));
 c.body.rotation.x=(1.05+.4*fall)*(1-stand);c.body.rotation.z=0;c.body.position.y=0;
 c.arms.forEach(arm=>{arm.rotation.x=-1.5*(1-stand)-.25*stand;arm.userData.elbow.rotation.x=-.2;});
 c.legs.forEach(leg=>{leg.rotation.x=-.15*(1-stand);leg.userData.knee.rotation.x=.3*(1-stand);leg.userData.foot.rotation.x=-.15*(1-stand);});
 groundPose(c);
}
