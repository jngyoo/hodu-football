import './i18n.mjs';
import {startFoundation,resumeButton} from './foundation.mjs';
import {sound} from './audio.mjs';
import {renderExperience,openingExperience,wireExperience,SIGNALS,createContactDebug} from './experience.mjs';
import {releaseLabel} from './release.mjs';
import {introRecorder} from './intro-recording.mjs';
import {createGameOverview} from './game-overview.mjs';
import * as THREE from './vendor/three.module.js';
import { createMatch, stepMatch, demoInput } from './physics.mjs';
import {storyHandoff,trainingHandoff,handoffURL,STORY_KEY} from './story-flow.mjs';
import {resumeTarget} from './progress.mjs';
import {createTraining,advanceTraining,pressTraining,reviewTraining,chooseTraining,judgeTraining,chooseJersey,turnJersey,keepJersey,stepTraining,trainingView,trainingResult,drainTraining,startBeatFor,previousStep} from './rookie-training.mjs';
import {createStage,LOCKER} from './rookie-stage.mjs';
import {cheerJump,cheerArms} from './play-motion.mjs';
import {ko,fill as copyFill} from './rookie-copy.mjs';
import { createOnboarding, beginOnboarding, advanceOnboarding, stepOnboarding, onboardingView, canSkipResult, attemptNumber, PRACTICE_BALL, YARD, KICKOFF, kickoffBall, chooseCelebration } from './onboarding.mjs';

const $ = (s) => document.querySelector(s);
// [P0] Funnel events, saved chapter and resume. Opening = connected story.
const foundation=startFoundation(document.body?.dataset?.story==='connected'?'opening':'practice');
const resumeStory=document.body?.dataset?.story==='connected'?resumeButton(foundation,document,{onTraining:target=>resumeTraining(target)}):null;
let firstTouchdownLogged=false;
const clamp = THREE.MathUtils.clamp;
const lerp = THREE.MathUtils.lerp;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const scene = new THREE.Scene();
const contactDebug=createContactDebug(THREE,scene,location.search);
scene.background = new THREE.Color('#f6f1e7');
scene.fog = new THREE.Fog('#f6f1e7', 45, 100);
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
} catch (err) {
  $('#loading').classList.add('hidden'); $('#error').classList.remove('hidden'); throw err;
}
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.8));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
$('#world').appendChild(renderer.domElement);
const camera = new THREE.OrthographicCamera(-10,10,10,-10,.1,150);
const hemi = new THREE.HemisphereLight(0xfff7ed,0xa69787,1.7); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff3e5,2.5); sun.position.set(-12,24,15); sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-25;sun.shadow.camera.right=25;sun.shadow.camera.top=25;sun.shadow.camera.bottom=-25;sun.shadow.camera.far=70;sun.shadow.normalBias=.04;sun.shadow.bias=-.00015;scene.add(sun);
const fill=new THREE.DirectionalLight(0xf2f9ff,1.1);fill.position.set(12,8,-12);scene.add(fill);
const mats = new Map();
function mat(color,roughness=.8){const k=color+':'+roughness;if(!mats.has(k))mats.set(k,new THREE.MeshStandardMaterial({color,roughness}));return mats.get(k);}
function mesh(geo,color,parent,pos=[0,0,0],scale=[1,1,1]){const o=new THREE.Mesh(geo,typeof color==='object'?color:mat(color));o.position.set(...pos);o.scale.set(...scale);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;}
const sphere=new THREE.SphereGeometry(1,24,16);
const cube=new THREE.BoxGeometry(1,1,1);
// Players without a name use rounder-enough spheres with a quarter of the triangles.
const roughSphere=new THREE.SphereGeometry(1,12,8);let rough=false;
function ball(parent,color,pos,scale){return mesh(rough?roughSphere:sphere,color,parent,pos,scale);}
function box(parent,color,pos,scale){return mesh(cube,color,parent,pos,scale);}
function capsule(parent,color,pos,r,len){return mesh(new THREE.CapsuleGeometry(r,len,5,12),color,parent,pos);}
function tube(parent,points,r,color){return mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p))),24,r,8,false),color,parent);}
function labelTexture(text,color,bg,w=512,h=256,font=140){const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d');if(bg){ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);}ctx.fillStyle=color;ctx.font=`900 ${font}px Arial`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,w/2,h/2+4);const tx=new THREE.CanvasTexture(c);tx.colorSpace=THREE.SRGBColorSpace;return tx;}
function textPlane(parent,text,color,pos,w,h,font=120,bg=null){const tx=labelTexture(text,color,bg,512,256,font);const m=new THREE.MeshBasicMaterial({map:tx,transparent:!bg,depthWrite:false,side:THREE.DoubleSide});const o=mesh(new THREE.PlaneGeometry(w,h),m,parent,pos);o.castShadow=false;return o;}
function roundedBlock(w,h,d,r,color,y){const s=new THREE.Shape();const x=-w/2,z=-d/2;s.moveTo(x+r,z);s.lineTo(x+w-r,z);s.quadraticCurveTo(x+w,z,x+w,z+r);s.lineTo(x+w,z+d-r);s.quadraticCurveTo(x+w,z+d,x+w-r,z+d);s.lineTo(x+r,z+d);s.quadraticCurveTo(x,z+d,x,z+d-r);s.lineTo(x,z+r);s.quadraticCurveTo(x,z,x+r,z);const g=new THREE.ExtrudeGeometry(s,{depth:h,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:.14,bevelThickness:.12});const o=mesh(g,color,scene,[0,y,0]);o.rotation.x=-Math.PI/2;return o;}
const ground=mesh(new THREE.PlaneGeometry(300,300),'#f6f1e7',scene,[0,-.61,0]);ground.rotation.x=-Math.PI/2;ground.castShadow=false;
roundedBlock(16,.45,30,1.3,'#d6d8bb',-.45);
roundedBlock(14.8,.11,28.8,1,'#b7c78f',.02);
for(let i=0;i<12;i++)box(scene,i%2?'#659575':'#73a481',[0,.19,-9.5+i*1.7],[13.2,.025,1.7]);
box(scene,'#df927e',[0,.275,-11.8],[13.2,.035,3]);
box(scene,'#bccd96',[0,.205,12.1],[13.2,.035,2.3]);
for(const x of [-6.7,6.7])box(scene,'#f9f6d8',[x,.23,0],[.1,.02,26.8]);
const yardMarks=new THREE.Group();scene.add(yardMarks);
for(let z=-10;z<=10;z+=2){box(yardMarks,'#edf0ce',[0,.23,z],[13.4,.02,.06]);for(const x of [-2.5,2.5])box(yardMarks,'#edf0ce',[x,.24,z+1],[.32,.02,.06]);}
const farGoalLine=box(scene,'#bd624e',[0,.25,-10.2],[13.4,.025,.17]);
// Lesson overlays share the field's world coordinates (four world units = ten yards).
const lessonMarks=new THREE.Group();scene.add(lessonMarks);lessonMarks.visible=false;
const startMark=box(lessonMarks,'#438ac5',[0,.30,0],[13.3,.035,.12]);
const gainMat=new THREE.MeshBasicMaterial({color:'#76a8cf',transparent:true,opacity:.35,depthWrite:false});
const gainArea=box(lessonMarks,gainMat,[0,.275,0],[13.2,.015,1]);gainArea.castShadow=false;
const targetMat=new THREE.MeshBasicMaterial({color:'#f4bd36',transparent:true,opacity:1});
const targetMark=box(scene,targetMat,[0,.32,0],[13.35,.045,.17]);targetMark.visible=false;targetMark.castShadow=false;
const distanceGuide=box(scene,new THREE.MeshBasicMaterial({color:'#f4bd36',transparent:true,opacity:1,depthWrite:false}),[-3.7,.35,0],[.1,.025,1]);distanceGuide.visible=false;distanceGuide.castShadow=false;
// MI01: the first run crosses the same gold 10-yard boxes the opening counted.
const distanceCaps=[0,1].map(()=>box(scene,'#d59c16',[-3.7,.36,0],[.85,.035,.12]));
distanceCaps.forEach(c=>c.visible=false);
const distanceBand=box(scene,new THREE.MeshBasicMaterial({color:'#f4bd36',transparent:true,opacity:.15,depthWrite:false}),[-3.7,.34,0],[.85,.02,1]);distanceBand.visible=false;distanceBand.castShadow=false;
const homeZone=box(scene,'#78a9c3',[0,.285,12],[13.2,.035,2.4]);homeZone.visible=false;
const homeBoundary=box(scene,'#438ac5',[0,.31,10.8],[13.3,.035,.14]);homeBoundary.visible=false;
const endText=textPlane(scene,'T O U C H D O W N','#6f895e',[0,.26,-11.8],10.6,1.7,57);endText.rotation.x=-Math.PI/2;
for(const z of [-6,-2,2,6])for(const x of [-5.7,5.7]){const t=textPlane(yardMarks,String(10+(z+6)*2.5),'#f2f1d4',[x,.26,z],.65,.9,160);t.rotation.x=-Math.PI/2;if(x>0)t.rotation.z=Math.PI;}
// Small, welcoming toy stadium: planted borders, fans, bunting and a goalpost.
for(const sign of [-1,1]){
  for(let row=0;row<2;row++){box(scene,'#e2d8be',[sign*(9+row*.75),.1+row*.5,-1],[1.15,.45,18]);
    for(let i=0;i<12;i++){const x=sign*(9+row*.75),z=-9+i*1.45;const colors=['#d48268','#f0d59b','#81998c','#f4e4c3','#c1a8ad'];const color=colors[(i+row*2+(sign+1))%colors.length];ball(scene,color,[x,.8+row*.5,z],[.27,.35,.27]);ball(scene,'#e8bf96',[x,1.22+row*.5,z],[.23,.24,.23]);}}
  for(let i=0;i<5;i++){const x=sign*11.9,z=-11+i*5;capsule(scene,'#b3a48a',[x,.5,z],.13,1.1);ball(scene,i%2?'#9cab86':'#b7bf94',[x,1.6,z],[.95,1.15,.9]);}
  for(const z of [-12,10]){capsule(scene,'#bcae8d',[sign*8.3,1.6,z],.07,3);const flag=mesh(new THREE.PlaneGeometry(.9,.5),'#cc8068',scene,[sign*8.3+.4,2.8,z]);flag.rotation.y=.25;}
}
const post=new THREE.Group();scene.add(post);capsule(post,'#d8b461',[0,2,-13.6],.1,3.6);box(post,'#d8b461',[0,3.8,-13.6],[5,.16,.16]);for(const x of [-2.4,2.4])capsule(post,'#d8b461',[x,5.1,-13.6],.08,2.5);
const farPylons=[];for(const z of [-10.1,10.3])for(const x of [-6.65,6.65]){const p=box(scene,'#d78058',[x,.48,z],[.22,.5,.22]);if(z<0)farPylons.push(p);}
// Fourth-try scene 1 looks at midfield: the far goal line, pylons and goalpost would read as their end zone.
function showFarGoal(on){post.visible=on;farGoalLine.visible=on;for(const p of farPylons)p.visible=on;}
// Hodu: B's swept hair and off-centre smile, A's soft compact silhouette.
// Shared articulated proportions keep the feet and hands attached during poses.
const RIG={hip:1.30,thigh:.62,shin:.56,shoulder:2.25,upperArm:.43,forearm:.42};
// `hodu` marks the hero (hair, no helmet) independently of the jersey number the player picks.
// `lite`: a player with no name. Same build, without the small details nobody sees under a helmet, in a few baked meshes.
function character({jersey='#a84335',pants='#e6d5b6',helmet='#d4a65d',skin='#efbc93',number='13',hair='#65402c',size=1,hodu=false,lite=false}={}){
  rough=lite;const detail=lite?2:1;
  const root=new THREE.Group();scene.add(root);
  const body=new THREE.Group();root.add(body);
  const skinMat=new THREE.MeshStandardMaterial({color:skin,roughness:.86});
  const cloth=new THREE.MeshStandardMaterial({color:jersey,roughness:1});
  // A continuous tapered jersey, not a row of spherical shoulder pads.
  const profile=[[0,1.32],[.43,1.32],[.52,1.40],[.57,1.67],[.61,2.04],[.61,2.19],[.48,2.34],[.26,2.40],[0,2.40]];
  mesh(new THREE.LatheGeometry(new THREE.SplineCurve(profile.map(([r,y])=>new THREE.Vector2(r,y))).getPoints(64/detail/detail),48/detail),cloth,body,[0,0,0],[1,1,.67]);
  ball(body,pants,[0,1.29,0],[.50,.24,.33]);
  capsule(body,skinMat,[0,2.48,0],.19,.18);
  tube(body,[[-.24,2.38,.15],[-.20,2.28,.31],[0,2.18,.40],[.20,2.28,.31],[.24,2.38,.15]],.035,'#f4e5c7');
  const front=textPlane(body,number,'#fff1d6',[0,1.89,.414],.71,.72,175);
  const rear=textPlane(body,number,'#fff1d6',[0,1.89,-.414],.71,.72,175);rear.rotation.y=Math.PI;
  const head=new THREE.Group();head.position.y=3.10;body.add(head);
  const faceGeo=new THREE.SphereGeometry(1,48/detail,36/detail),pos=faceGeo.attributes.position;
  for(let i=0;i<pos.count;i++){
    const y=pos.getY(i),x=pos.getX(i),z=pos.getZ(i);
    const jaw=y<-.15?1-.19*Math.min(1,(-y-.15)/.7):1;
    pos.setXYZ(i,x*.66*jaw,y*.72,z*.57*(z>0?1+.06*Math.exp(-(((y+.25)/.3)**2)):1));
  }
  faceGeo.computeVertexNormals();mesh(faceGeo,skinMat,head);
  for(const side of [-1,1]){
    ball(head,skinMat,[side*.65,-.04,0],[.13,.19,.10]);
    ball(head,'#d99071',[side*.705,-.035,.064],[.052,.10,.025]);
  }
  const eyes=[],pupils=[],brows=[];
  for(const side of [-1,1]){
    const eye=new THREE.Group();eye.position.set(side*.255,.025,.515);eye.rotation.y=side*.13;head.add(eye);eyes.push(eye);
    ball(eye,'#fff9e8',[0,0,0],[.14,.15,.055]);
    const pupil=new THREE.Group();eye.add(pupil);pupils.push(pupil);
    ball(pupil,'#613d27',[.014,0,.058],[.094,.118,.025]);
    ball(pupil,'#211b19',[.017,.003,.079],[.058,.092,.012]);
    ball(pupil,'#ffffff',[-.011,.049,.092],[.026,.032,.008]);
    tube(eye,[[-.13,.065,.025],[-.07,.16,.03],[.05,.165,.025],[.13,.07,.02]],.013,hair);
    const brow=tube(head,[[side*.12,.25,.54],[side*.23,.30+(side<0?.035:0),.53],[side*.37,.28,.47]],.035,hair);brows.push(brow);
    // Small freckles follow the cheek surface; avoid large painted circles.
    if(!lite)for(const [dx,dy] of [[0,0],[.07,.025],[.12,-.015]])ball(head,'#c78465',[side*(.29+dx),-.16+dy,.535-dx*.35],[.012,.011,.006]);
  }
  ball(head,skinMat,[0,-.12,.56],[.085,.105,.09]);
  ball(head,'#d38d6c',[0,-.168,.604],[.055,.018,.025]);
  const smile=tube(head,[[-.18,-.32,.515],[-.08,-.345,.553],[.045,-.335,.558],[.18,-.29,.517]],.017,'#8c4c38');
  for(const side of [-1,1])ball(head,'#bc7f61',[side*.19,-.30+(side>0?.025:0),.51],[.019,.022,.008]);
  // Swept, tapered locks give B a recognisable asymmetrical silhouette.
  const hairGroup=new THREE.Group();head.add(hairGroup);
  const hairMat=new THREE.MeshStandardMaterial({color:hair,roughness:.72});
  if(!lite)mesh(new THREE.SphereGeometry(1,40,28,0,Math.PI*2,0,Math.PI*.60),hairMat,hairGroup,[0,.10,-.075],[.70,.73,.59]);
  function lock(points,width,depth,color=hairMat){
    if(lite)return;
    const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p))),frames=curve.computeFrenetFrames(32,false),vertices=[],indices=[];
    for(let i=0;i<=32;i++){
      const t=i/32,p=curve.getPointAt(t),r=Math.max(.008,Math.sin(Math.PI*(.16+t*.84))**.7);
      for(let j=0;j<16;j++){const ang=j/16*Math.PI*2,v=p.clone().addScaledVector(frames.normals[i],Math.cos(ang)*width*r).addScaledVector(frames.binormals[i],Math.sin(ang)*depth*r);vertices.push(v.x,v.y,v.z);}
    }
    for(let i=0;i<32;i++)for(let j=0;j<16;j++){const a=i*16+j,b=i*16+(j+1)%16;indices.push(a,b,a+16,b,b+16,a+16);}
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geo.setIndex(indices);geo.computeVertexNormals();mesh(geo,color,hairGroup);
  }
  lock([[.39,.56,.28],[.17,.85,.35],[-.24,.77,.53],[-.53,.41,.52],[-.58,.12,.37]],.19,.10);
  lock([[.20,.71,.15],[.05,.90,.42],[-.11,.67,.64],[-.15,.35,.60],[.015,.20,.57]],.17,.095);
  lock([[.43,.51,.02],[.56,.70,.20],[.52,.41,.46],[.62,.14,.31]],.19,.085);
  lock([[-.15,.61,-.18],[-.43,.75,-.10],[-.66,.55,.10],[-.78,.58,.04]],.16,.085);
  lock([[-.42,.47,.05],[-.69,.50,.18],[-.76,.26,.23],[-.66,.06,.25]],.17,.09);
  lock([[.03,.65,-.20],[.27,.83,-.18],[.48,.79,-.21],[.56,.85,-.23]],.14,.08);
  // Helmet remains a separate object: warm-up shows Hodu's face and hair.
  const helmetGroup=new THREE.Group();head.add(helmetGroup);
  const helmetMat=new THREE.MeshPhysicalMaterial({color:helmet,roughness:.54,clearcoat:.15});
  mesh(new THREE.SphereGeometry(1,32/detail,20/detail,0,Math.PI*2,0,Math.PI*.46),helmetMat,helmetGroup,[0,.13,-.05],[.82,.87,.74]);
  for(const side of [-1,1])ball(helmetGroup,helmetMat,[side*.72,-.01,-.05],[.13,.32,.40]);
  tube(helmetGroup,[[0,1,-.09],[0,.85,.38],[0,.60,.65]],.045,'#fff1cf');
  tube(helmetGroup,[[-.73,.05,.29],[-.66,-.40,.66],[0,-.43,.83],[.66,-.40,.66],[.73,.05,.29]],.028,'#b7ad90');
  helmetGroup.visible=!hodu;hairGroup.visible=hodu;
  const arms=[];for(const side of [-1,1]){
    const arm=new THREE.Group();arm.position.set(side*.57,RIG.shoulder,0);body.add(arm);
    const sleeve=capsule(arm,cloth,[side*.025,-.12,0],.20,.18);sleeve.rotation.z=side*.12;
    capsule(arm,'#ebd5ac',[side*.025,-.255,0],.178,.025);
    capsule(arm,skinMat,[0,-.31,0],.135,.22);
    const elbow=new THREE.Group();elbow.position.y=-RIG.upperArm;arm.add(elbow);
    capsule(elbow,skinMat,[0,-.17,0],.125,.23);
    const hand=new THREE.Group();hand.position.y=-RIG.forearm;elbow.add(hand);
    ball(hand,skinMat,[0,0,.015],[.145,.19,.095]);ball(hand,skinMat,[-side*.11,.04,.055],[.065,.095,.065]);
    arm.userData={elbow,hand};arms.push(arm);
  }
  const legs=[];for(const side of [-1,1]){
    const leg=new THREE.Group();leg.position.set(side*.27,RIG.hip,0);body.add(leg);
    capsule(leg,pants,[0,-.24,0],.235,.34);
    const knee=new THREE.Group();knee.position.y=-RIG.thigh;leg.add(knee);
    capsule(knee,pants,[0,-.12,0],.19,.17);ball(knee,'#efdfbf',[0,-.035,.14],[.15,.19,.07]);
    capsule(knee,jersey,[0,-.37,0],.14,.21);
    const foot=new THREE.Group();foot.position.y=-RIG.shin;knee.add(foot);
    ball(foot,'#f3e5cc',[0,.075,.12],[.24,.15,.34]);box(foot,'#ab6952',[0,-.035,.13],[.42,.065,.53]);
    if(!lite)for(const xx of [-.13,.13])for(const zz of [-.04,.30])box(foot,'#685746',[xx,-.085,zz],[.06,.05,.07]);
    if(!lite)for(const zz of [.08,.17,.26])box(foot,'#fff5de',[0,.21,zz],[.24,.024,.025]);
    leg.userData={knee,foot};legs.push(leg);
  }
  const football=new THREE.Group();body.add(football);football.position.set(.59,1.75,.42);football.rotation.z=-.25;
  ball(football,'#825038',[0,0,0],[.22,.4,.22]);for(const yy of [-.25,.25]){const ring=mesh(new THREE.TorusGeometry(.15,.025,6,20),'#f5e5c6',football,[0,yy,0]);ring.rotation.x=Math.PI/2;}
  for(let i=0;i<4;i++)box(football,'#fff0ce',[0,-.13+i*.08,.216],[.12,.025,.018]);
  // Only the joints move, so everything that hangs on one joint becomes one mesh: about 20 draws a player instead of 100.
  // Faces without a name do not blink, so their eyes stay part of the head.
  const joints=[body,head,football,helmetGroup,...arms.flatMap(a=>[a,a.userData.elbow]),...legs.flatMap(l=>[l,l.userData.knee,l.userData.foot]),...(lite?[]:[smile,...eyes,...pupils,...brows])];
  rough=false;root.updateMatrixWorld(true);for(const j of joints)bake(j,joints,j===helmetGroup?helmetMat:null);
  root.scale.setScalar(size);
  if(lite)return {root,body,head,arms,legs,football,smile,eyes:[],pupils:[],brows:[new THREE.Object3D()],helmet:helmetGroup,numbers:[front,rear],phase:0,face:0,lean:0};
  return {root,body,head,arms,legs,football,smile,eyes,pupils,brows,helmet:helmetGroup,numbers:[front,rear],phase:0,face:0,lean:0};
}
const bakedMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.88});
function bake(joint,joints,surface){
  const parts=[],walk=o=>{for(const c of o.children){if(joints.includes(c)||!c.visible)continue;if(c.isMesh&&!c.material.map)parts.push(c);walk(c);}};walk(joint);
  if(parts.length<2)return;
  const inverse=joint.matrixWorld.clone().invert(),position=[],normal=[],color=[],index=[],v=new THREE.Vector3(),nm=new THREE.Matrix3();
  for(const m of parts){
    const g=m.geometry,to=inverse.clone().multiply(m.matrixWorld),first=position.length/3,p=g.attributes.position,n=g.attributes.normal,c=m.material.color;nm.getNormalMatrix(to);
    for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(to);position.push(v.x,v.y,v.z);v.fromBufferAttribute(n,i).applyMatrix3(nm).normalize();normal.push(v.x,v.y,v.z);color.push(c.r,c.g,c.b);}
    if(g.index)for(let i=0;i<g.index.count;i++)index.push(first+g.index.getX(i));else for(let i=0;i<p.count;i++)index.push(first+i);
  }
  for(const m of parts)m.removeFromParent();
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(position,3));geo.setAttribute('normal',new THREE.Float32BufferAttribute(normal,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(color,3));geo.setIndex(index);
  if(surface){surface.vertexColors=true;surface.color.set('#ffffff');}
  mesh(geo,surface??bakedMat,joint);
}
// Repaint both jersey numbers in place (Level 1 jersey choice).
function setNumber(c,number){for(const plane of c.numbers){plane.material.map?.dispose?.();plane.material.map=labelTexture(String(number),'#fff1d6',null,512,256,175);plane.material.needsUpdate=true;}}
const teammate=character({number:'7',size:.9});teammate.root.visible=false;teammate.football.visible=false;
// The number the player kept travels to the opening and the first run too.
const heroNumber=(()=>{const saved=foundation.progress.load().training;return saved?.jerseyConfirmed?saved.jersey:'13';})();
const hodu=character({hodu:true,number:heroNumber});hodu.root.position.set(0,.25,6);
const blocker=character({jersey:'#bc5948',number:'72',skin:'#bd855e',size:.88});blocker.football.visible=false;
const defenders=[character({jersey:'#537f82',pants:'#e9dfc4',helmet:'#a5beb1',number:'54',skin:'#efbc93',size:.9}),character({jersey:'#698d89',pants:'#e9dfc4',helmet:'#b3c6b8',number:'21',skin:'#9c694d',size:.92})];
defenders.forEach(d=>{d.football.visible=false;d.velocity=new THREE.Vector2();d.stumble=0;});
// Rookie Training adds a third opponent, #91, on the line.
const lineman=character({jersey:'#4f7774',pants:'#e9dfc4',helmet:'#a5beb1',number:'91',skin:'#c58f6a',size:.95});lineman.root.visible=false;lineman.football.visible=false;
// Level 2 is five against five: two more linemen a side.
const extraLine={g64:character({jersey:'#bc5948',number:'64',skin:'#efbc93',size:.9}),g66:character({jersey:'#bc5948',number:'66',skin:'#9c694d',size:.9}),r93:character({jersey:'#4f7774',pants:'#e9dfc4',helmet:'#a5beb1',number:'93',skin:'#efbc93',size:.93}),r97:character({jersey:'#4f7774',pants:'#e9dfc4',helmet:'#a5beb1',number:'97',skin:'#bd855e',size:.93})};
for(const c of Object.values(extraLine)){c.root.visible=false;c.football.visible=false;}
// Level 3 is eleven against eleven. The other twelve are built only when Level 3 opens.
let twelve=null;
function buildTwelve(){
  if(twelve)return twelve;
  const us={jersey:'#bc5948'},them={jersey:'#4f7774',pants:'#e9dfc4',helmet:'#a5beb1'},skins=['#efbc93','#9c694d','#c58f6a','#bd855e'];
  twelve=Object.fromEntries([['g68',.92],['g76',.92],['w88',.9],['w84',.86],['w19',.86],['w11',.86],['r95',.94],['r52',.9],['r58',.9],['r24',.87],['r29',.87],['r31',.87]]
    .map(([id,size],i)=>[id,character({...(id[0]==='r'?them:us),number:id.slice(1),skin:skins[i%skins.length],size,lite:true})]));
  for(const c of Object.values(twelve)){c.root.visible=false;c.football.visible=false;}
  return twelve;
}
const ring=mesh(new THREE.RingGeometry(.9,1.02,48),new THREE.MeshBasicMaterial({color:SIGNALS.player,side:THREE.DoubleSide,transparent:true,opacity:.9}),scene,[0,.3,6]);ring.rotation.x=-Math.PI/2;ring.castShadow=false;ring.renderOrder=3;
const particles=[];let seed=13;function rand(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;}
for(let i=0;i<80;i++){const o=box(scene,['#db7961','#f0cf70','#8ca984','#fff0cd'][i%4],[0,-10,0],[.09,.19,.045]);o.visible=false;o.castShadow=false;particles.push({o,v:new THREE.Vector3(),spin:rand()*8});}
// Field entrance and practice props, kept separate from match actors.
const entrance=new THREE.Group();scene.add(entrance);
for(const x of [-3.6,3.6]){box(entrance,'#d7c9ae',[x,1.5,12.5],[.55,3,2]);box(entrance,'#ba6a50',[x,3.05,12.5],[.65,.15,2.1]);}
box(entrance,'#ba9470',[-2.6,.63,13.4],[2.2,.18,.7]);
for(const x of [-3.4,-1.8])box(entrance,'#556858',[x,.3,13.4],[.15,.6,.5]);
const bag=ball(entrance,'#a85e47',[-2.4,.95,13.4],[.48,.28,.3]);
tube(entrance,[[-2.6,1.13,13.4],[-2.4,1.35,13.4],[-2.2,1.13,13.4]],.035,'#76533d');
const practiceBall=hodu.football.clone();scene.add(practiceBall);practiceBall.scale.setScalar(1.25);practiceBall.position.set(PRACTICE_BALL.x,.85,PRACTICE_BALL.z);practiceBall.rotation.set(0,0,Math.PI/2);
const pickupGlow=mesh(new THREE.CircleGeometry(1.35,48),new THREE.MeshBasicMaterial({color:'#ffe5a2',transparent:true,opacity:.28,depthWrite:false}),scene,[PRACTICE_BALL.x,.27,PRACTICE_BALL.z]);pickupGlow.rotation.x=-Math.PI/2;pickupGlow.castShadow=false;
const carrierDiamond=mesh(new THREE.OctahedronGeometry(.22),new THREE.MeshBasicMaterial({color:SIGNALS.ball}),scene,[0,4.8,0]);
const pickupRing=mesh(new THREE.RingGeometry(.85,.93,48),new THREE.MeshBasicMaterial({color:'#fff3c4',transparent:true,opacity:.9,side:THREE.DoubleSide,depthWrite:false}),scene,[PRACTICE_BALL.x,.29,PRACTICE_BALL.z]);pickupRing.rotation.x=-Math.PI/2;pickupRing.castShadow=false;
const endGlow=mesh(new THREE.PlaneGeometry(13.2,2.7),new THREE.MeshBasicMaterial({color:'#eea08d',transparent:true,opacity:0,depthWrite:false}),scene,[0,.32,-11.7]);endGlow.rotation.x=-Math.PI/2;endGlow.castShadow=false;
let onboarding=createOnboarding({connected:document.body?.dataset?.story==='connected'}),lastOnboardPhase='',lastOnboardLine='';
let state='intro', mode='demo',time=0,absolute=0,paused=false,boost=1,burst=false,won=false,ready=false;
let match=createMatch(), tackleTime=0, impact=0, lastFootstep=0,celebrationTime=0;
let viewSize=10,camTarget=new THREE.Vector3(),camPos=new THREE.Vector3();
const keys=new Set(),padInput=new THREE.Vector2();let touchBoost=false, spectating=false;
sound.bind({document,project:point=>new THREE.Vector3(point.x,1,point.z).project(camera).x});
function show(selector,yes){$(selector).classList.toggle('hidden',!yes);}
function cue(message){$('#cue').textContent=message;}
function resetActors(){match=createMatch();impact=0;celebrationTime=0;lastFootstep=0;tackleTime=0;burst=false;touchBoost=false;for(const c of [hodu,blocker,...defenders]){c.body.rotation.set(0,0,0);c.body.position.set(0,0,0);c.phase=0;} hodu.football.visible=true;hodu.football.rotation.z=-.25;hodu.smile.scale.set(1,1,1);hodu.root.position.set(0,.25,8);hodu.root.rotation.set(0,Math.PI,0);hodu.body.rotation.set(0,0,0);hodu.face=Math.PI;hodu.lean=0;blocker.root.position.set(match.blocker.x,.25,match.blocker.z);blocker.face=0;defenders.forEach((d,i)=>d.root.position.set(match.defenders[i].x,.25,match.defenders[i].z));for(const d of defenders){d.velocity.set(0,0);d.stumble=0;d.root.rotation.z=0;}}
let overviewBacks=0;
// Hodu and Bori host the opening. They are separate figures from the playable Hodu.
const hosts = onboarding.connected ? {hodu:character({hodu:true,number:heroNumber}),bori:character({number:'7',size:.9})} : null;
const overview = onboarding.connected ? createGameOverview({
  doc: document, reduced, labelTexture,
  hosts,
  onCue: (name,params) => name==='stop' ? (sound.stopVoices('sfx'),sound.stopVoices('crowd')) : sound.play(name,params),
  onScene: ({scene,index,via,part}) => {if(via==='back')overviewBacks++;foundation.tracker.track('overview_scene',{scene,index,via,part});},
}) : null;
function intro(){
  if(!overview){startOnboarding();return;}
  openOverview(1);
}
// Part 1 opens the game. Part 2 plays after the first touchdown, before Rookie Training.
function openOverview(part){
  state='overview';paused=false;overviewBacks=0;
  keys.clear();releaseDirections();
  $('#app').classList.add('overview-active');
  for(const id of ['#intro','#nameplate','#onboard-dialogue','#result','#controls','#hud','#cue','#back','#pause','#begin','#move-hint','#touchdown-banner','#chances-hud','#gain-note','#line-feedback','#start-label','#target-label','#end-label','#measure-label','#lesson-status','#field-orientation','#carrier-label','#home-label','#opponent-label'])show(id,false);
  if(part===2)$('#experience').hidden=true;
  overview.open(part);
}
// The player turns every page: Next, a tap on the field, Enter, Space or an arrow key.
function overviewNext(){
  if(state!=='overview'||paused)return;
  if(overview.next())finishOverview('watched');
}
function overviewBack(){if(state==='overview'&&!paused)overview.back();}
function finishOverview(how='skipped'){
  if(state!=='overview'||paused)return;
  const skippedWithFocus=[$('#overview-skip'),$('#overview-next')].includes(document.activeElement);
  const part=overview.part;
  foundation.tracker.track('overview_done',{how,part,scene:overview.id,index:overview.index+1,backs:overviewBacks,seconds:Math.round(overview.total*10)/10});
  overview.close();
  keys.clear();releaseDirections();
  $('#app').classList.remove('overview-active');
  if(skippedWithFocus)$('#world').focus({preventScroll:true});
  if(part===2){startTraining('offense');return;}
  startOnboarding();
  onboardingCamera(0,true);
  showChapterCard(1);
}
if(overview){$('#overview-skip').onclick=()=>finishOverview();$('#overview-next').onclick=overviewNext;$('#overview-field').onclick=overviewNext;$('#overview-back').onclick=overviewBack;$('#overview-more').onclick=()=>{if(state==='overview'&&!paused&&overview.ask())foundation.tracker.track('overview_more',{scene:overview.id,part:overview.part});};}
// ---------- Rookie Training (Major Iteration 01) ----------
// The first practice game through the jersey choice. Rules and flow live in
// rookie-training.mjs; the stage draws it with this page's field and actors.
let training=null,stage=null,trainingIntro=0,chapterCard=null;
const judgeSetting={get on(){try{return localStorage.getItem('hodu-judge')==='1';}catch{return false;}},set on(v){try{v?localStorage.setItem('hodu-judge','1'):localStorage.removeItem('hodu-judge');}catch{}}};
// Accessibility setting: judge the two final missions from the sideline instead of running them.
// Training reads it when each mission begins, so a change in the pause card applies to the next mission.
const judgeToggle=$('#judge-toggle');
function syncJudgeToggle(){if(!judgeToggle)return;judgeToggle.hidden=state!=='training';judgeToggle.setAttribute('aria-checked',judgeSetting.on?'true':'false');}
if(judgeToggle)judgeToggle.onclick=()=>{judgeSetting.on=!judgeSetting.on;if(training?.settings)training.settings.judge=judgeSetting.on;syncJudgeToggle();};
const projected=new THREE.Vector3();
function projectPoint(v){projected.copy(v).project(camera);return {x:(projected.x+1)*innerWidth/2,y:(1-projected.y)*innerHeight/2,visible:projected.z<1&&Math.abs(projected.x)<1.05&&Math.abs(projected.y)<1.05};}
function setTrainingView(pos,target,size,snap,dt){
  camPos.set(...pos);camTarget.set(...target);
  const s=ready&&!snap?1-Math.exp(-dt*(reduced?20:4)):1;
  camera.position.lerp(camPos,s);camera.userData.target??=camTarget.clone();camera.userData.target.lerp(camTarget,s);camera.lookAt(camera.userData.target);
  viewSize=lerp(viewSize,size,s);projection();
}
const trainingChars={hodu,bori:teammate,mond:blocker,r54:defenders[0],r21:defenders[1],r91:lineman,...extraLine};
function trainingStage(){
  stage??=createStage({doc:document,THREE,scene,setView:setTrainingView,chars:trainingChars,portrait,television:overview?(p,seconds)=>overview.televise(renderer,p,seconds):()=>null,
    animate:animateCharacter,ring,diamond:carrierDiamond,practiceBall,labelTexture,setNumber,project:projectPoint,reduced,onAction:trainingAction,celebrate:celebrationPose,celebration:()=>keepsake?.kind??'jump'});
  return stage;
}
// A short chapter card over the field.
function showChapterCard(n){
  chapterCard={n,at:absolute};
  const root=$('#training');root.hidden=false;root.classList.add('card-only');
  $('#tr-transition').hidden=false;$('#tr-count').textContent=ko('chapter_'+n+'_kicker');
  $('#tr-title').textContent=ko('chapter_'+n);$('#tr-sub').textContent=ko('chapter_'+n+'_sub');
}
function hideChapterCard(){if(!chapterCard)return;chapterCard=null;$('#training').classList.remove('card-only');$('#tr-transition').hidden=true;if(state!=='training')$('#training').hidden=true;}
function startTraining(start='offense',opts={}){
  hideChapterCard();
  const saved=foundation.progress.load().training;
  yardMarks.visible=false;
  state='training';paused=false;keys.clear();releaseDirections();touchBoost=false;
  training=createTraining({start,judge:judgeSetting.on,reduced,fourth:!!saved?.fourth,level:saved?.level??0,jerseyConfirmed:!!saved?.jerseyConfirmed,jersey:saved?.jersey??'13',checkpoint:saved?.checkpoint??null,scene:opts.scene??1,skippedDrive:!!opts.skippedDrive,game:opts.game??null,cards:foundation.progress.load().cards});
  trainingIntro=onboarding.metrics?.totalSeconds??0;
  $('#app').classList.add('onboarding','training-active');
  for(const id of ['#onboard-dialogue','#begin','#move-hint','#touchdown-banner','#chances-hud','#gain-note','#line-feedback','#start-label','#target-label','#end-label','#measure-label','#lesson-status','#training-transition','#rookie-card','#contribution-note','#field-orientation','#carrier-label','#home-label','#opponent-label','#intro','#nameplate','#hud','#cue','#result','#back'])show(id,false);
  $('#experience').hidden=true;
  entrance.visible=false;homeZone.visible=false;homeBoundary.visible=false;endGlow.material.opacity=0;endText.visible=false;pickupGlow.visible=pickupRing.visible=false;
  lessonMarks.visible=false;targetMark.visible=false;distanceGuide.visible=false;distanceCaps.forEach(c=>c.visible=false);distanceBand.visible=false;particles.forEach(p=>p.o.visible=false);
  if(saved?.jerseyConfirmed)trainingStage().wear(saved.jersey);
  trainingStage().show(trainingView(training));
  handleTrainingEvents();
}
function resumeTraining(target){
  if(state==='overview'){overview.close();$('#app').classList.remove('overview-active');}
  {const saved=foundation.progress.load().training;startTraining(startBeatFor(target.checkpoint,{jerseyConfirmed:!!saved?.jerseyConfirmed,fourth:!!saved?.fourth}),{game:saved?.game});}
}
function saveTraining(update){
  const {ok}=foundation.progress.saveTraining(update);
  trainingStage().saveNotice(ok);
  return ok;
}
function handleTrainingEvents(){
  for(const e of drainTraining(training)){
    if(e.type==='sound')sound.play(e.name);
    else if(e.type==='track')foundation.tracker.track(e.name,Object.fromEntries(Object.entries(e).filter(([k])=>!['type','name'].includes(k))));
    else if(e.type==='beat'){if(e.name.startsWith('l3_'))Object.assign(trainingChars,buildTwelve());foundation.tracker.phase?.(e.name);if(e.name==='l2_intro')foundation.milestone('opening_done',{seconds:Math.round(trainingIntro),via:'rookie_training',exit:'level_2'});}
    else if(e.type==='card'){trainingStage().saveNotice(foundation.progress.saveCard(e.name,e.card).ok);}
    else if(e.type==='checkpoint')saveTraining({checkpoint:e.name,...(e.game&&{game:e.game})});
    else if(e.type==='photo'&&e.name==='fourth')fourthShotAt=absolute+1.7;
    else if(e.type==='photo'&&e.name==='match')matchShotAt=absolute+1.7; // once the team has run in and the celebration is in full swing
    else if(e.type==='save'&&e.name==='fourth')saveTraining({fourth:true});
    else if(e.type==='save'&&e.name==='level'){if(saveTraining({checkpoint:'jersey',level:1,paths:training.paths}))foundation.milestone('level_earned',{paths:training.paths});else foundation.tracker.milestone('level_earned',{paths:training.paths,saved:false});}
    else if(e.type==='save'&&e.name==='level2')saveTraining({checkpoint:'L2-E',level:2});
    else if(e.type==='save'&&e.name==='jersey'){trainingStage().wear(training.jersey);if(hosts)setNumber(hosts.hodu,training.jersey);if(saveTraining({checkpoint:'jersey',level:1,jersey:training.jersey,jerseyConfirmed:true}))foundation.milestone('jersey_confirmed',{number:training.jersey});else foundation.tracker.milestone('jersey_confirmed',{number:training.jersey,saved:false});}
  }
  if(training.firstControl&&!training.firstControlLogged){training.firstControlLogged=true;foundation.tracker.track('first_control',{seconds:Math.round(absolute)});}
}
function trainingAction(a){
  if(state!=='training'||paused||!training)return;
  if(a.type==='advance')advanceTraining(training);
  else if(a.type==='press')pressTraining(training,a.value);
  else if(a.type==='review')reviewTraining(training,a.value);
  else if(a.type==='choose')chooseTraining(training,a.value);
  else if(a.type==='judge')judgeTraining(training,a.part,a.value);
  else if(a.type==='jersey')chooseJersey(training,a.value);
  else if(a.type==='turn')turnJersey(training);
  else if(a.type==='keep')keepJersey(training);
  sound.play('ui');
  afterTrainingInput();
}
function afterTrainingInput(){
  handleTrainingEvents();
  keys.clear();releaseDirections();
  trainingStage().update(trainingView(training),0);
  if(training.exit)exitTraining(training.exit);
}
let trainingLeaving=false;
function exitTraining(exit){
  if(trainingLeaving)return;trainingLeaving=true;
  // The whole story lives in this page now: leaving always goes home, and the training save brings the player back.
  // The jersey still travels to the labs (team.html?lab=1, juke.html?lab=1) in this tab.
  try{sessionStorage.setItem(STORY_KEY,JSON.stringify(trainingHandoff(trainingResult(training),trainingIntro)));}catch{}
  foundation.milestone('opening_done',{seconds:Math.round(trainingIntro),via:'rookie_training',exit});
  location.assign('./'+(location.search||''));
}
// ---------- Previous step (pause card) ----------
// The chain: opening part 1 → first run → part 2 → offense → defense → locker → fourth-try talk → its three scenes → locker → Level 2's locker talk → its offense → extra point → kickoff → defense.
// Each step restarts from its own beginning; saved progress never moves back.
const backButton=$('#experience-back');
function previousTarget(){
  if(state==='training'&&training)return previousStep(training);
  if(state==='overview'&&overview)return overview.part===2?{start:'first_run'}:null;
  if(state==='onboarding'&&overview&&onboarding.connected&&onboarding.round===0)return {start:'opening'};
  return null;
}
function backLabel(target){
  if(target.start==='f_scene')return copyFill('back_f_scene',{n:target.scene});
  return ko({opening:'back_opening',first_run:'back_first_run',part2:'back_part2',offense:'back_offense',defense:'back_defense',locker:'back_locker',invite:'back_locker',f_intro:'back_f_intro',f_locker:'back_locker',l2_intro:'back_l2_intro',l2_toss:'back_l2_toss',l2_pass:'back_l2_pass',l2_last:'back_l2_last',l2_offense:'back_l2_offense',l2_xp:'back_l2_xp',l2_kickoff:'back_l2_kickoff',l2_defense:'back_l2_defense',l2_locker:'back_l2_locker',l3_tv:'back_l3_tv',l3_rb:'back_l3_rb',l3_qb:'back_l3_qb'}[target.start]??'back_training');
}
function syncBackStep(){
  if(!backButton)return;
  const target=paused?previousTarget():null;
  backButton.hidden=!target;
  if(target){backButton.querySelector('b').textContent=ko('back_step');$('#experience-back-to').textContent=backLabel(target);}
}
function leaveTraining(){
  show('#controls',false);showFarGoal(true);stage?.hide();stage?.clearNotice();$('#training').hidden=true;$('#app').classList.remove('training-active');training=null;
  for(const id of ['#tr-keepsake','#tr-match','#tr-fourth'])$(id).hidden=true;
  for(const c of [hodu,teammate,blocker,lineman,...defenders]){c.root.visible=false;c.body.rotation.set(0,0,0);c.body.position.set(0,0,0);}
  hodu.root.visible=true; // The first run never hides Hodu, so it does not show them again either.
  ring.visible=false;carrierDiamond.visible=false;practiceBall.visible=false;
}
function goPrevious(){
  const target=previousTarget();if(!target)return;
  foundation.tracker.track('step_back',{from:state==='training'?training.beat:state==='overview'?'part'+overview.part:'first_run',to:target.start,scene:target.scene??null});
  paused=false;keys.clear();releaseDirections();touchBoost=false;syncExperiencePause();syncBackStep();syncJudgeToggle();
  if(target.start==='opening'){hideChapterCard();for(const id of ['#celebration-pick','#keepsake'])show(id,false);openOverview(1);}
  else if(target.start==='first_run'){overview.close();$('#app').classList.remove('overview-active');startOnboarding();onboardingCamera(0,true);showChapterCard(1);}
  else if(target.start==='part2'){leaveTraining();if(overview)openOverview(2);else startTraining('offense');}
  else startTraining(target.start,target);
  $('#world').focus({preventScroll:true});
}
if(backButton)backButton.onclick=goPrevious;
function updateTraining(dt){
  if(chapterCard)hideChapterCard();
  stepTraining(training,playerInput(),dt);
  handleTrainingEvents();
  const v=trainingView(training);
  showFarGoal(!v.marks?.far);if(v.marks?.posts)post.visible=false; // one pair of goal posts at a time: the kick scenes bring their own
  // The direction pad for touch. A kick is one tap anywhere, so its timing bar takes that place.
  show('#controls',v.controllable&&!v.kick&&!training.settings.judge);
  trainingStage().update(v,dt);updateLockerKeepsake(v);updateLockerMatch(v);updateLockerFourth(v);
  if(v.exit)exitTraining(v.exit);
}
function trainingEnter(){
  const v=trainingView(training);
  if(v.canAdvance){advanceTraining(training);afterTrainingInput();return true;}
  const first=v.buttons[0];
  // Enter turns pages in front of the TV; it must not skip the scene by accident.
  if(first&&first!=='tv_skip'&&!v.question&&!v.judge&&!v.jerseyOpen){pressTraining(training,first);afterTrainingInput();return true;}
  return false;
}

function legacyIntro(){blocker.root.visible=false;defenders.forEach(d=>d.root.visible=false);state='intro';paused=false;keys.clear();time=0;won=false;resetActors();hodu.root.position.set(0,.25,6);hodu.face=0;hodu.root.rotation.y=0;show('#intro',true);show('#nameplate',true);for(const s of ['#hud','#controls','#cue','#result','#back','#pause'])show(s,false);particles.forEach(p=>p.o.visible=false);$('#pause').textContent='Ⅱ';}
function start(nextMode){leaveOnboarding();blocker.root.visible=true;defenders.forEach(d=>d.root.visible=true);releaseDirections();mode=nextMode;state='running';paused=false;time=0;boost=1;won=false;resetActors();keys.clear();padInput.set(0,0);show('#intro',false);show('#nameplate',false);show('#result',false);show('#hud',true);show('#cue',true);show('#controls',mode==='play');show('#back',true);show('#pause',true);$('#mode-label').textContent=mode==='demo'?'HODU’S FIRST RUN':'YOUR FIRST TOUCHDOWN';$('#goal-label').textContent='공을 들고 엔드존으로!';$('#pause').textContent='Ⅱ';cue(mode==='demo'?'호두의 첫 출전. 같이 응원해줘!':'엔드존까지 달려봐!');particles.forEach(p=>p.o.visible=false);sound.play('snap');}
function celebrate(){if(won)return;won=true;for(const p of particles){p.o.visible=true;p.o.position.copy(hodu.root.position).add(new THREE.Vector3((rand()-.5)*4,2+rand()*4,(rand()-.5)*3));p.v.set((rand()-.5)*3,2+rand()*4,(rand()-.5)*3);}cue('TOUCHDOWN! 호두가 해냈어! +6');$('#goal-label').textContent='호두의 첫 터치다운!';if(mode==='play'){state='celebrating';time=0;show('#controls',false);show('#hud',false);}}
function finish(success){sound.play(success?'touchdown':'oops');state='result';hodu.face=0;hodu.body.rotation.z=0;won=success;show('#hud',false);show('#controls',false);show('#cue',false);show('#pause',false);show('#result',true);$('#result-kicker').textContent=success?'FIRST OF MANY':'EVERY ROOKIE STARTS SOMEWHERE';$('#result-title').textContent=success?'Touchdown!':'One more try?';$('#result-copy').textContent=success?'해냈다! 호두의 첫 터치다운.':match.outcome==='tackle'?'수비에게 잡혔어. 수비가 몸을 낮추는 순간, 옆으로 피해봐!':'시간이 다 됐어. 빈틈에서 가속해봐!';show('#reward',success);}
$('#watch').onclick=()=>start('demo');$('#play').onclick=()=>start('play');$('#again').onclick=()=>start('play');$('#rewatch').onclick=()=>start('demo');$('#back').onclick=intro;
function pauseToggle(){if(!['overview','onboarding','training','running','celebrating','tackled'].includes(state))return;paused=!paused;syncJudgeToggle();syncBackStep();keys.clear();releaseDirections();syncExperiencePause();$('#pause').textContent=paused?'▶':'Ⅱ';$('#pause').setAttribute('aria-label',paused?'계속하기':'일시 정지');}
$('#pause').onclick=pauseToggle;
function advanceDialogue(){
  if(state!=='onboarding'||paused)return false;
  if(!advanceOnboarding(onboarding))return false;
  keys.clear();releaseDirections();updateOnboarding(0);
  return true;
}
addEventListener('keydown',e=>{
  if(paused&&e.code!=='Escape')return;
  if(state==='overview'){
    if(e.code==='Escape'){pauseToggle();return;}
    // Holding a key turns one page, not all of them.
    if(e.repeat){if(['Enter','Space','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();return;}
    if(e.target?.closest?.('select'))return;
    if(e.code==='ArrowRight'){e.preventDefault();overviewNext();}
    else if(e.code==='ArrowLeft'){e.preventDefault();overviewBack();}
    // Keep native keyboard activation for Back, Skip, Resume, language and menu buttons.
    else if((e.code==='Enter'||e.code==='Space')&&!e.target?.closest?.('button, a, select')){e.preventDefault();overviewNext();}
    return;
  }
  if(state==='training'){
    if(e.code==='Escape'){pauseToggle();return;}
    if(e.code==='Enter'){if(e.target?.closest?.('button, a, select, input'))return;e.preventDefault();if(!e.repeat)trainingEnter();return;}
    if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space'].includes(e.code))e.preventDefault();
    if(e.repeat&&!keys.has(e.code))return;
    const v=trainingView(training);
    // Level 2 play calls: 1, 2 and 3 pick the button with that number.
    if(v.buttons.includes('l2_run')&&/^(Digit|Numpad)[123]$/.test(e.code)){const id=v.buttons[Number(e.code.at(-1))-1];if(id){e.preventDefault();trainingAction({type:'press',value:id});}return;}
    // While the game waits on a line: ← reads the one before again, → goes on.
    if(!v.controllable&&!e.repeat&&e.code==='ArrowLeft'&&v.canBack){trainingAction({type:'review',value:-1});return;}
    if(!v.controllable&&!e.repeat&&e.code==='ArrowRight'&&v.canAdvance&&!v.transition){trainingAction({type:'advance'});return;}
    if(!v.controllable)return;
    // A kick is timed by the press itself: a tap shorter than one frame still counts.
    if(v.kick&&!e.repeat&&/^(Space|Arrow|Key[WASD]$)/.test(e.code)&&pressTraining(training,'kick')){handleTrainingEvents();return;}
    keys.add(e.code);return;
  }
  if(chapterCard&&state==='onboarding'&&(e.code==='Enter'||e.code.startsWith('Arrow')))hideChapterCard();
  if(state==='onboarding'&&onboardingView(onboarding).choices&&/^(Digit|Numpad)[123]$/.test(e.code)){e.preventDefault();pickCelebration(['spike','dance','jump'][Number(e.code.at(-1))-1]);return;}
  if(e.code==='Enter'&&state==='onboarding'){
    e.preventDefault();if(!e.repeat)advanceDialogue();return;
  }
  if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space'].includes(e.code))e.preventDefault();
  // Auto-repeat must not resurrect a key cleared at a play boundary.
  if(e.repeat&&!keys.has(e.code))return;
  if(state==='onboarding'&&!onboardingView(onboarding).controllable)return;
  keys.add(e.code);if(e.code==='Escape')pauseToggle();
});
addEventListener('keyup',e=>keys.delete(e.code));
addEventListener('blur',()=>{if(spectating)return;keys.clear();releaseDirections();touchBoost=false;if(['overview','onboarding','training','running','celebrating','tackled'].includes(state)){paused=true;$('#pause').textContent='▶';syncExperiencePause();}});
$('#dialogue-next').onclick=advanceDialogue;
for(const kind of ['spike','dance','jump'])$('#celebrate-'+kind).onclick=()=>pickCelebration(kind);
$('#onboard-dialogue').addEventListener('click',e=>{if(!e.target?.closest?.('button'))advanceDialogue();});
$('#world').addEventListener('click',()=>{if(state==='onboarding'&&(onboardingView(onboarding).canAdvance||canSkipResult(onboarding)))advanceDialogue();});
const directionPointers=new Map();
const directionButtons=[['up',0,-1],['left',-1,0],['down',0,1],['right',1,0]].map(([name,x,z])=>({el:$('#dir-'+name),name,x,z}));
function updateDirections(){
  padInput.set(0,0);
  for(const button of directionButtons){
    const held=[...directionPointers.values()].includes(button.name);
    button.el.classList.toggle('pressed',held);button.el.setAttribute('aria-pressed',String(held));
    if(held){padInput.x+=button.x;padInput.y+=button.z;}
  }
  if(padInput.length()>1)padInput.normalize();
}
function releaseDirections(){directionPointers.clear();updateDirections();}
for(const button of directionButtons){
  button.el.addEventListener('pointerdown',e=>{
    e.preventDefault();if(paused||!(state==='running'||state==='onboarding'&&onboardingView(onboarding).controllable||state==='training'&&trainingView(training).controllable))return;
    directionPointers.set(e.pointerId,button.name);button.el.setPointerCapture(e.pointerId);updateDirections();
  });
  for(const event of ['pointerup','pointercancel','lostpointercapture'])button.el.addEventListener(event,e=>{directionPointers.delete(e.pointerId);updateDirections();});
  button.el.addEventListener('keydown',e=>{if(e.code==='Space'||e.code==='Enter'){e.preventDefault();e.stopPropagation();if(!paused&&(state==='running'||state==='onboarding'&&onboardingView(onboarding).controllable||state==='training'&&trainingView(training).controllable)){directionPointers.set('key-'+button.name,button.name);updateDirections();}}});
  button.el.addEventListener('keyup',e=>{if(e.code==='Space'||e.code==='Enter'){e.preventDefault();e.stopPropagation();directionPointers.delete('key-'+button.name);updateDirections();}});
  button.el.addEventListener('blur',()=>{directionPointers.delete('key-'+button.name);updateDirections();});
  button.el.addEventListener('contextmenu',e=>e.preventDefault());
}
$('#boost').addEventListener('pointerdown',e=>{touchBoost=true;e.currentTarget.setPointerCapture(e.pointerId);});for(const type of ['pointerup','pointercancel'])$('#boost').addEventListener(type,()=>touchBoost=false);
function resize(){renderer.setSize(innerWidth,innerHeight);projection();if(state==='overview')overview.layout();}function projection(){const aspect=innerWidth/innerHeight;camera.left=-viewSize*aspect/2;camera.right=viewSize*aspect/2;camera.top=viewSize/2;camera.bottom=-viewSize/2;camera.updateProjectionMatrix();}addEventListener('resize',resize);
function animateCharacter(c,dt,speed,celebrating=false){
  // Longer strides lower the cadence without slowing the runner itself.
  // Stance span / stance duration equals actual speed, avoiding treadmill feet.
  const a=clamp(speed/.8,0,1);
  const cycleDistance=1.6+1.05*clamp(speed/6.2,0,1)+.75*clamp((speed-6.2)/2.6,0,1);
  const stanceSpan=.8+.2*clamp(speed/6.2,0,1);
  const stanceShare=stanceSpan/cycleDistance;
  c.phase+=dt*speed/(cycleDistance*c.root.scale.x)*Math.PI*2;
  const swing=Math.sin(c.phase);
  // A cheer is two real jumps: the knees bend for the take-off and the landing, and both feet leave the grass.
  c.cheer=celebrating?(c.cheer??0)+dt:0;
  const jump=celebrating&&!reduced?cheerJump(c.cheer):null;
  // Keep the hips low and steady instead of bobbing twice on every stride.
  c.body.position.y=jump?jump.y:-.12*a;
  c.body.rotation.x=lerp(c.body.rotation.x,speed>0?-.13:0,1-Math.exp(-dt*10));
  for(let i=0;i<2;i++){
    const phase=((c.phase/(Math.PI*2)+i*.5)%1+1)%1;
    const stance=phase<stanceShare,part=stance?phase/stanceShare:(phase-stanceShare)/(1-stanceShare);
    // A low recovery arc, with a smooth change of direction at toe-off/contact.
    const recovery=part*part*(3-2*part);
    const fz=(stance?lerp(stanceSpan/2,-stanceSpan/2,part):lerp(-stanceSpan/2,stanceSpan/2,recovery))*a;
    const fy=.12+(stance?0:Math.sin(part*Math.PI)**2*.09*a)+(jump?jump.lift:0);
    const vertical=RIG.hip+c.body.position.y-fy,distance=clamp(Math.hypot(fz,vertical),.2,RIG.thigh+RIG.shin-.001),base=-Math.atan2(fz,vertical);
    const thigh=base-Math.acos(clamp((RIG.thigh**2+distance*distance-RIG.shin**2)/(2*RIG.thigh*distance),-1,1));
    const knee=Math.PI-Math.acos(clamp((RIG.thigh**2+RIG.shin**2-distance*distance)/(2*RIG.thigh*RIG.shin),-1,1));
    c.legs[i].rotation.x=thigh;c.legs[i].userData.knee.rotation.x=knee;
    c.legs[i].userData.foot.rotation.x=-thigh-knee-c.body.rotation.x;
  }
  c.arms[0].rotation.x=-swing*.46*a-.25;c.arms[1].rotation.x=c.football.visible?-.82:swing*.46*a-.25;
  c.arms[1].rotation.z=c.football.visible?-.25:0;c.arms[0].rotation.z=.06;
  c.arms.forEach(arm=>{arm.userData.elbow.rotation.x=-.30-.32*a;arm.scale.setScalar(1);});
  const blinkTime=absolute%4.7,blink=blinkTime<.16?Math.sin(blinkTime/.16*Math.PI):0;
  c.eyes.forEach(eye=>eye.scale.y=1-blink*.94);
  c.pupils.forEach(p=>{p.position.x=Math.sin(absolute*.55)*.018;p.position.y=Math.sin(absolute*.3)*.006;});
  c.brows[0].rotation.z=Math.sin(absolute*.6)*.035;
  c.head.rotation.z=speed>.1?0:Math.sin(absolute*.65)*.022;c.head.rotation.x=-c.body.rotation.x*.4;
  c.root.rotation.y+=Math.atan2(Math.sin(c.face-c.root.rotation.y),Math.cos(c.face-c.root.rotation.y))*(1-Math.exp(-dt*14));
  if(celebrating){
    // Arms up for the jumps and a moment after, then back to rest: a cheer ends, it does not loop.
    const up=cheerArms(c.cheer),wave=reduced?0:Math.sin(c.cheer*7)*.1*up;
    c.body.rotation.set(0,0,0);
    c.arms[0].rotation.z=lerp(c.arms[0].rotation.z,-2.4+wave,up);c.arms[1].rotation.z=lerp(c.arms[1].rotation.z,2.2-wave,up);
    c.arms[0].rotation.x=lerp(c.arms[0].rotation.x,-.25,up);c.arms[1].rotation.x=lerp(c.arms[1].rotation.x,-.25,up);
    c.head.rotation.z=reduced?0:Math.sin(c.cheer*5)*.08*up;c.football.position.set(lerp(.53,1.07,up),lerp(1.75,2.15,up),lerp(.49,.4,up));
  }else c.football.position.set(.53,1.75,.49);
}
function playerInput(){return {x:(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0)+padInput.x,z:(keys.has('KeyS')||keys.has('ArrowDown')?1:0)-(keys.has('KeyW')||keys.has('ArrowUp')?1:0)+padInput.y,boost:keys.has('Space')||touchBoost};}
function syncActors(dt){
  [hodu,blocker,...defenders].forEach((c,i)=>{
    const a=[match.hero,match.blocker,...match.defenders][i],speed=Math.hypot(a.vx,a.vz);c.root.position.set(a.x,.25,a.z);
    if(speed>.1)c.face=Math.atan2(a.vx,a.vz);
    const turn=Math.atan2(Math.sin(c.face-c.root.rotation.y),Math.cos(c.face-c.root.rotation.y));c.body.rotation.z=lerp(c.body.rotation.z,clamp(-turn*.26,-.24,.24),1-Math.exp(-dt*10));
    animateCharacter(c,dt,speed);
    if(a.phase==='windup'){c.body.position.y-=.12;c.body.rotation.x=-.04;c.arms.forEach(arm=>arm.rotation.x=-1.2);}
    if(a.phase==='lunge'){c.body.rotation.x=-.06;c.arms.forEach(arm=>arm.rotation.x=-1.6);}
    if(a.phase==='recover'){c.body.rotation.x=.22;c.head.rotation.z=.15;}
  });
  const d=match.defenders[0];if(Math.hypot(match.blocker.x-d.x,match.blocker.z-d.z)<2.15){blocker.face=Math.atan2(d.x-match.blocker.x,d.z-match.blocker.z);blocker.arms.forEach(a=>a.rotation.x=-1.3);blocker.body.rotation.x=-.04;}
}
function runStep(dt){
  if(mode==='demo'&&won){celebrationTime+=dt;animateCharacter(hodu,dt,0,true);hodu.face=0;if(celebrationTime>=2.4)finish(true);return;}
  if(time<.22){syncActors(dt);cue('READY… 수비와 빈 공간을 봐.');return;}
  stepMatch(match,mode==='demo'?demoInput(match):playerInput(),dt);burst=match.burst;boost=match.boost;syncActors(dt);
  $('#boost-meter i').style.width=`${boost*100}%`;$('#goal-label').textContent=`엔드존까지 ${Math.max(0,Math.ceil(match.hero.z+10.3))}야드`;
  if(match.outcome==='touchdown'){celebrate();return;}
  if(match.outcome==='tackle'){state='tackled';tackleTime=0;impact=1;const contact=match.defenders.find(d=>d.id===match.contact);hodu.face=Math.atan2(contact.x-match.hero.x,contact.z-match.hero.z);hodu.root.rotation.y=hodu.face;show('#controls',false);cue('태클! 접촉한 자리에서 플레이 종료.');$('#goal-label').textContent='수비에게 잡혔어';sound.play('tackle',{point:match.hero,intensity:1});sound.play('down_end');return;}
  if(match.outcome==='timeout'){finish(false);return;}
  const danger=match.defenders.some(d=>d.phase==='windup');
  cue(danger?'수비가 몸을 낮췄어. 지금 방향을 바꿔!':match.dodges?'따돌렸다! 엔드존으로 달려!':match.hero.z<3?'틈으로 꺾어! 수비는 바로 돌지 못해.':'동료가 수비를 막고 있어. 옆으로 돌아가!');
  const stepIndex=Math.floor(hodu.phase/Math.PI);if(stepIndex!==lastFootstep&&Math.hypot(match.hero.vx,match.hero.vz)>.5){lastFootstep=stepIndex;sound.play('footstep',{point:match.hero});}
}
function tackleStep(dt){
  tackleTime+=dt;impact=Math.max(0,1-tackleTime*4);
  const t=clamp((tackleTime-.1)/.6,0,1),ease=t*t*(3-2*t);
  hodu.body.rotation.x=ease*.65;hodu.body.rotation.z=.2*ease;hodu.body.position.y=-.25*ease;hodu.head.rotation.x=.18*ease;hodu.arms[0].rotation.x=-1.1;hodu.arms[1].rotation.x=-.8;
  const tackler=defenders[match.defenders.findIndex(d=>d.id===match.contact)];
  if(tackler){tackler.face=Math.atan2(hodu.root.position.x-tackler.root.position.x,hodu.root.position.z-tackler.root.position.z);tackler.root.rotation.y=tackler.face;tackler.arms.forEach(a=>a.rotation.x=-1.4);tackler.body.rotation.x=-.04;}
  if(tackleTime>1.45)finish(false);
}
function startOnboarding(){
  state='onboarding';paused=false;won=false;burst=false;onboarding=createOnboarding({connected:document.body?.dataset?.story==='connected'});lastOnboardPhase='';lastOnboardLine='';
  keys.clear();releaseDirections();touchBoost=false;
  $('#app').classList.add('onboarding');
  for(const id of ['#intro','#nameplate','#hud','#controls','#cue','#result','#back','#pause','#begin','#move-hint','#onboard-dialogue','#touchdown-banner','#chances-hud','#gain-note','#line-feedback','#start-label','#target-label','#end-label','#measure-label','#lesson-status','#training-transition','#rookie-card','#contribution-note','#field-orientation','#carrier-label','#home-label','#opponent-label'])show(id,false);
  blocker.root.visible=false;defenders.forEach(d=>d.root.visible=false);particles.forEach(p=>p.o.visible=false);
  entrance.visible=true;practiceBall.visible=false;pickupGlow.visible=false;pickupRing.visible=false;endText.visible=false;endGlow.material.opacity=0;ring.visible=false;
  hodu.football.visible=false;hodu.root.position.set(0,.25,11.2);hodu.root.rotation.set(0,0,0);hodu.face=0;hodu.phase=0;
  kickSounded=dropSounded=false;keepsakeShot=0;
  $('#begin').onclick=advanceDialogue;
  updateOnboarding(0);
}
function leaveOnboarding(){
  $('#app').classList.remove('onboarding');
  for(const id of ['#onboard-dialogue','#begin','#move-hint','#touchdown-banner','#chances-hud','#gain-note','#line-feedback','#start-label','#target-label','#end-label','#measure-label','#lesson-status','#training-transition','#rookie-card','#contribution-note','#field-orientation','#carrier-label','#home-label','#opponent-label'])show(id,false);
  homeZone.visible=false;homeBoundary.visible=false;defenders[0].football.visible=false;entrance.visible=false;practiceBall.visible=false;pickupGlow.visible=false;pickupRing.visible=false;endGlow.material.opacity=0;endText.visible=true;ring.visible=true;lessonMarks.visible=false;targetMark.visible=false;distanceGuide.visible=false;yardMarks.visible=true;distanceCaps.forEach(c=>c.visible=false);distanceBand.visible=false;
}
let storyNavigating=false;
addEventListener('pageshow',event=>{if(event.persisted&&onboarding.phase==='team_departure'){onboarding.phase='team_join';onboarding.time=0;storyNavigating=false;}});
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
function updateOnboarding(dt,elapsed=dt){
  const o=onboarding;stepOnboarding(o,playerInput(),dt,elapsed);
  if(o.phase==='training'){if(overview)openOverview(2);else startTraining('offense');return;}
  if(o.phase==='team_departure'){if(!storyNavigating){storyNavigating=true;const handoff=storyHandoff(o);try{sessionStorage.setItem(STORY_KEY,JSON.stringify(handoff));}catch{}foundation.progress.saveChapter(handoff);foundation.milestone('opening_done',{seconds:Math.round(o.metrics?.totalSeconds??0)});location.assign(handoffURL(handoff,location.search));}return;}
  const v=onboardingView(o),phase=o.phase,t=o.time;renderExperience(document,openingExperience(o,v));
  $('#app').classList.toggle('stopped-review',v.stopped||v.defenseStopped); // [A3]
  // The offer to resume is for the opening: it leaves once the player can move.
  if(resumeStory&&(v.controllable||!['tying','greeting','move'].includes(phase)))resumeStory.hidden=true;
  if(phase!==lastOnboardPhase){
    // Input from a cutscene must not spill into the next controllable scene.
    const continuous=['greeting','move','ready'].includes(lastOnboardPhase)&&['greeting','move','ready'].includes(phase);
    if(!continuous){keys.clear();padInput.set(0,0);releaseDirections();touchBoost=false;}lastOnboardPhase=phase;
    // Local research timing only; no identity or network collection.
    try{sessionStorage.setItem('hodu-onboarding-v16',JSON.stringify({phase,metrics:o.metrics,practiceLog:o.practiceLog,learning:o.learning}));}catch{}
    foundation.tracker.phase(phase);
    if(phase==='touchdown'&&!firstTouchdownLogged){firstTouchdownLogged=true;foundation.milestone('first_touchdown');}
    if(phase==='ready'&&o.connected&&o.round===0)foundation.tracker.track('first_catch',{how:o.caught,seconds:Math.round(o.metrics.totalSeconds*10)/10});
    if(phase==='keepsake')sound.play('chapter');
    if(phase==='touchdown'){
      const firstTeamScore=o.connected&&o.round===0;
      const banner=$('#touchdown-banner');
      banner.classList.toggle('team-score',firstTeamScore);
      banner.textContent=firstTeamScore?'터치다운!\n우리 팀 +6점':'터치다운! 6점';
      sound.play('touchdown',{point:o.hero});
      for(const p of particles.slice(0,22)){p.o.visible=true;p.o.position.set(o.hero.x+(rand()-.5)*2,1.5+rand()*2,o.hero.z);p.v.set((rand()-.5)*2,2+rand()*2,(rand()-.5)*2);}
    }
    if(v.stopped||v.defenseStopped){sound.play('tackle',{point:o.hero,intensity:o.defender.phase==='lunge'?1:.65});sound.play('down_end');}
    sound.play(({ready:'pass_catch',drive:'snap',defend:'snap',earned:'first_down',defense_earned:'first_down',exhausted:'turnover',defense_exhausted:'first_down',defense_missed:'touchdown',team_join:'chapter',rules_intro:'chapter'})[phase],{point:o.hero});
    if(phase==='lineup')particles.forEach(p=>p.o.visible=false);
  }
  if(v.line!==lastOnboardLine){if(v.line)sound.play('dialogue',{speaker:v.voice??v.speaker});$('#onboard-line').textContent=v.line;lastOnboardLine=v.line;}
  $('#onboard-dialogue .speaker').textContent=v.speaker;
  if(v.voice)$('#onboard-dialogue').setAttribute('data-who',v.voice);else $('#onboard-dialogue').removeAttribute('data-who');
  $('#onboard-dialogue').classList.toggle('moving-dialogue',v.controllable);
  show('#onboard-dialogue',!v.contactFocus&&(!!v.line||v.button));$('#onboard-dialogue').classList.toggle('action-only',!v.line);show('#dialogue-next',v.canAdvance);$('#onboard-dialogue').classList.toggle('advanceable',v.canAdvance);$('#begin').textContent=v.buttonLabel;show('#begin',v.button);show('#touchdown-banner',phase==='touchdown'||phase==='memory'&&t<1.5&&!o.connected);$('#app').classList.toggle('scored',v.celebrating||phase==='opponent'||v.stopped);show('#controls',v.controllable);show('#move-hint',v.hint);
  $('#move-hint').classList.toggle('nudge',v.nudge);$('#dpad').classList.toggle('idle-hint',v.nudge);
  $('#app').classList.toggle('practice',!['tying','establish','greeting','waiting'].includes(phase));
  show('#rookie-card',false);
  updateLessonUI(o,v);
  updateKeepsakeUI(o,v);
  const h=o.hero,withBori=o.connected&&o.round===0&&!!o.buddy&&!['team_join','team_departure'].includes(phase);teammate.root.visible=phase==='team_join'||withBori;
  if(withBori)poseBuddy(o,phase,t,dt);
  if(phase==='team_join'){const walk=smooth(t/.9);teammate.root.position.set(lerp(6,3.4,walk),.25,h.z+1.5);teammate.face=t<.9?-Math.PI/2:Math.atan2(camera.position.x-teammate.root.position.x,camera.position.z-teammate.root.position.z);animateCharacter(teammate,dt,t<.9?2.8:0);teammate.arms[0].rotation.z=-2.2+(reduced?0:Math.sin(t*5)*.15);teammate.arms[0].userData.elbow.rotation.x=-.7;}
  hodu.root.position.set(h.x,.25,h.z);hodu.body.rotation.z=0;hodu.smile.scale.setScalar(1);hodu.arms.forEach(a=>a.scale.setScalar(1));
  const speed=Math.hypot(h.vx,h.vz);
  if((v.controllable||phase==='lineup')&&speed>.1)hodu.face=Math.atan2(h.vx,h.vz);
  animateCharacter(hodu,dt,phase==='enter'&&t>.25&&t<1.1?6.2:speed);
  hodu.football.visible=o.hasBall&&!['turnover','return_ball'].includes(phase);
  if(!o.hasBall){hodu.arms[1].rotation.x=hodu.arms[0].rotation.x;hodu.arms[1].rotation.z=-.06;}
  if(phase==='tying'){
    // Hodu walks on standing tall and waves: ready for the first kick.
    // (The owner could not tell why Hodu knelt and trembled here, so the old shoe-tying pose is gone.)
    hodu.face=0;
    hodu.arms[0].rotation.z=-2.2+(reduced?0:Math.sin(t*9)*.18);hodu.arms[0].userData.elbow.rotation.x=-.6;
  }
  if(phase==='waiting'){
    // Two small nervous toe taps, distinct from the grounded running gait.
    hodu.face=t<.7?0:-.25;hodu.head.rotation.y=-.25*smooth(t/.5);
    const tap=reduced?0:Math.sin(Math.min(t,2)*Math.PI*2)**2*.08*(t<2?1:0);
    hodu.legs[0].rotation.x=-tap;hodu.legs[0].userData.knee.rotation.x=tap*2;hodu.legs[0].userData.foot.rotation.x=-tap;
  }else hodu.head.rotation.y=0;
  if(phase==='enter'){
    hodu.smile.scale.set(1.35,1.15,1);hodu.face=t<.25?0:Math.PI;
  }
  if(phase==='coach')hodu.face=Math.atan2(PRACTICE_BALL.x-h.x,PRACTICE_BALL.z-h.z);
  if(phase==='pickup'){
    hodu.face=0;const bend=Math.sin(Math.min(1,t/.65)*Math.PI);
    hodu.body.position.y=-.18*bend;hodu.body.rotation.x=.3*bend;
  }
  // Hodu reaches up for Bori's kick while it comes down nearby.
  const incoming=kickoffBall(o);
  if(incoming?.state==='air'&&Math.hypot(h.x-PRACTICE_BALL.x,h.z-PRACTICE_BALL.z)<=KICKOFF.reach+1.6){
    const up=smooth((incoming.k-.35)/.35);
    hodu.arms[0].rotation.set(-.55*up,0,-2.2*up);hodu.arms[1].rotation.set(-.55*up,0,2.2*up);hodu.arms.forEach(a=>a.userData.elbow.rotation.x=-.3*up);hodu.head.rotation.x=-.25*up;
  }else if(['greeting','move','ready'].includes(phase))hodu.head.rotation.x=0;
  if(o.hasBall){
    hodu.football.position.set(.02,1.93,.69);hodu.football.rotation.z=Math.PI/2;
    hodu.arms[0].rotation.set(-.40,0,.35);hodu.arms[1].rotation.set(-.40,0,-.35);hodu.arms.forEach(a=>a.userData.elbow.rotation.x=-1.25);
  }else hodu.football.rotation.z=-.25;
  if(v.celebrating){
    hodu.face=0;hodu.smile.scale.set(1.2,1.12,1);
    const lift=phase==='touchdown'?smooth((t-.3)/.55):1;
    hodu.root.position.z=lerp(h.z,o.celebrationZ??h.z-.65,phase==='touchdown'?smooth(t/.8):1);
    hodu.body.rotation.x=0;hodu.body.position.y=0;
    hodu.arms[0].rotation.set(-.2,0,-2.55*lift);hodu.arms[1].rotation.set(-.2,0,2.65*lift);
    hodu.arms.forEach(a=>a.userData.elbow.rotation.x=-.25);
    hodu.root.updateMatrixWorld(true);
    const hand=hodu.arms[1].userData.hand.getWorldPosition(new THREE.Vector3());
    hodu.football.position.copy(hodu.body.worldToLocal(hand)).add(new THREE.Vector3(0,.12,.04));hodu.football.rotation.z=-.35;
    // The chosen celebration replaces the plain arms-up pose until the talk resumes.
    if(o.celebration&&phase!=='memory'){
      const ct=phase==='celebrate'?t:absolute;
      celebrationPose(hodu,o.celebration,o.celebration==='spike'&&phase!=='celebrate'?9:ct);
      hodu.root.updateMatrixWorld(true);
      hodu.football.position.copy(hodu.body.worldToLocal(hodu.arms[1].userData.hand.getWorldPosition(new THREE.Vector3()))).add(new THREE.Vector3(0,.12,.04));
      if(phase==='celebrate'&&!keepsakeShot&&t>=(o.celebration==='spike'?1.25:1.1))keepsakeShot=1;
    }
    if(o.celebration==='spike'&&(phase!=='celebrate'||t>.62))hodu.football.visible=false;
  }
  const opponentVisible=['opponent_arrival','lineup','establish','opponent','reset','dodge','caught','regroup','rules_intro','drive','drive_caught','earned','exhausted','measure','new_goal','turnover','role_switch','defense_pan','defense_intro','defend','defense_caught','defense_earned','defense_new_goal','defense_exhausted','defense_missed','return_ball','practice_done','practice_restart','safety'].includes(phase)||(o.round>=1&&v.celebrating);
  const opponent=defenders[0];opponent.root.visible=opponentVisible;
  if(opponentVisible){
    const d=o.defender,entering=phase==='opponent';
    opponent.root.position.set(entering?lerp(6.8,0,smooth(t/1.2)):d.x,.25,entering?-6:d.z);
    opponent.face=phase==='lineup'?d.facing:phase==='opponent_arrival'&&t<1.4?-Math.PI/2:o.defenseLesson?0:Math.atan2(h.x-opponent.root.position.x,h.z-opponent.root.position.z);
    animateCharacter(opponent,dt,entering&&t<1.2?3.5:Math.hypot(d.vx,d.vz));
    if((entering&&t>1.2)||(phase==='opponent_arrival'&&t>=1.4)){opponent.arms[0].rotation.z=-2.1;opponent.arms[0].userData.elbow.rotation.x=-.7;}
  }
  opponent.football.visible=!!o.defenseLesson&&!o.hasBall&&phase!=='return_ball';
  if(o.defenseLesson){
    opponent.football.position.set(.02,1.93,.69);opponent.football.rotation.z=Math.PI/2;
    opponent.arms[0].rotation.set(-.40,0,.35);opponent.arms[1].rotation.set(-.40,0,-.35);
    opponent.arms.forEach(a=>a.userData.elbow.rotation.x=-1.25);
  }
  if(v.defenseStopped){
    const fall=smooth(t/.3)*(1-smooth((t-.6)/.55));
    opponent.body.rotation.x=.55*fall;opponent.body.position.y=-.38*fall;
    hodu.face=Math.atan2(o.defender.x-h.x,o.defender.z-h.z);
    hodu.arms.forEach(a=>{a.rotation.x=-.75;a.userData.elbow.rotation.x=-.4;});
  }
  if(v.stopped){
    const fall=smooth(t/.3)*(1-smooth((t-.6)/.55));
    hodu.face=h.facing;hodu.body.rotation.x=.55*fall;hodu.body.rotation.z=.35*fall;hodu.body.position.y=-.38*fall;
    opponent.arms.forEach(a=>{a.rotation.x=-.75;a.userData.elbow.rotation.x=-.4;});
  }
  const ballVisible=['greeting','enter','coach','move','pickup'].includes(phase)&&!o.hasBall;
  practiceBall.visible=ballVisible;pickupGlow.visible=ballVisible;pickupRing.visible=ballVisible;
  practiceBall.position.set(PRACTICE_BALL.x,.85+(reduced?0:Math.sin(absolute*2.4)*.06),PRACTICE_BALL.z);practiceBall.rotation.set(0,0,Math.PI/2);
  // First run: the ball is in Bori's hands, on the tee, in the air, then on the grass.
  const kicked=kickoffBall(o);
  if(kicked){
    practiceBall.visible=true;pickupGlow.visible=pickupRing.visible=phase!=='tying';
    practiceBall.position.set(kicked.x,kicked.y+.3,kicked.z);if(kicked.state==='air'&&!reduced)practiceBall.rotation.x=absolute*11;
  }
  // A spiked ball bounces away in front of Hodu and stays on the grass.
  if(o.celebration==='spike'&&['celebrate','keepsake','memory'].includes(phase)&&(phase!=='celebrate'||t>.62)){
    const since=phase==='celebrate'?t-.62:9;practiceBall.visible=true;
    practiceBall.position.set(h.x+.45+Math.min(1.1,since*.8),.5+Math.abs(Math.sin(since*6.5))*1.7*Math.exp(-since*1.9),(o.celebrationZ??h.z)+.9+Math.min(.5,since*.4));
  }
  if(phase==='turnover'||phase==='return_ball'){
    const pass=smooth(t/1.1),from=phase==='turnover'?h:o.defender,to=phase==='turnover'?o.defender:h;practiceBall.visible=true;
    practiceBall.position.set(lerp(from.x,to.x,pass),2.1+Math.sin(pass*Math.PI)*.7,lerp(from.z,to.z,pass));
  }
  homeZone.visible=homeBoundary.visible=phase!=='tying'&&phase!=='greeting';
  pickupRing.scale.setScalar(1+(reduced?0:Math.sin(absolute*2)*.08));
  endGlow.material.opacity=phase==='reveal'?.7*smooth(t/.5):['ready','dodge','reset','opponent','touchdown','memory','complete','drive','rules_intro','earned','measure','new_goal'].includes(phase)?(.65+(v.nudge&&!reduced?.12*Math.sin(absolute*3):0)):0;
  // After a score the ring would sit half inside the raised end zone and read as a stray half circle, so it goes away.
  ring.visible=(v.controllable||o.hasBall||o.defenseLesson)&&!['turnover','return_ball','role_switch','practice_restart','practice_done','tying','establish','touchdown','celebrate','keepsake','memory','complete'].includes(phase);
  ring.material.color.set(SIGNALS.player); // [F3] The controlled Hodu ring keeps one meaning.
}
// The first run keeps the field's yard lines but counts nothing: 10 yards is Part 2's subject.
function updateFirstRun(o,phase){
  yardMarks.visible=o.connected&&o.round===0&&['tying','greeting','move','ready','touchdown','celebrate','keepsake','memory'].includes(phase);
}
// ---------- First run with Bori (Major Iteration 01) ----------
// Bori kicks the ball to Hodu, runs the sideline cheering, joins the chosen
// celebration and stands in the keepsake photo. Positions come from onboarding.mjs.
const KEEPSAKE_KEY='hodu-first-touchdown-v1';
let kickSounded=false,dropSounded=false,keepsakeShot=0; // 0 not taken · 1 due after this frame's render · 2 taken
let keepsake=(()=>{try{return JSON.parse(sessionStorage.getItem(KEEPSAKE_KEY))??null;}catch{return null;}})();
function celebrationPose(c,kind,t,partner=false){
  const live=reduced?0:1,up=a=>{c.arms[0].rotation.set(-.2,0,-a);c.arms[1].rotation.set(-.2,0,a);c.arms.forEach(x=>x.userData.elbow.rotation.x=-.25);};
  c.body.rotation.x=0;c.body.rotation.z=0;c.body.position.y=0;
  if(kind==='jump'||partner&&kind==='spike'){
    const hop=live?Math.abs(Math.sin(t*5.2+(partner?.7:0))):.6;
    c.body.position.y=.9*hop;up(2.45+.25*hop);c.legs.forEach(l=>{l.rotation.x=-.3*hop;l.userData.knee.rotation.x=.8*hop;});
  }else if(kind==='dance'){
    const beat=live?Math.sin(t*7):.7; // both sway the same way, so they never bump heads
    c.body.rotation.z=.22*beat;c.body.position.y=.14*Math.abs(beat);
    c.arms[0].rotation.set(-.3,0,-1.7-beat*.85);c.arms[1].rotation.set(-.3,0,1.7-beat*.85);c.arms.forEach(x=>x.userData.elbow.rotation.x=-1.1);
    c.legs[beat>0?0:1].rotation.x=-.35*Math.abs(beat);
  }else{
    // Spike: wind up overhead, slam the ball down, then pump the other fist.
    const wind=smooth(t/.45),slam=smooth((t-.5)/.16),pump=smooth((t-.85)/.3),settle=1-smooth((t-.9)/.45);
    c.arms[1].rotation.set(lerp(-.2,-1.35,slam),0,lerp(2.9*wind,.25,slam));c.arms[1].userData.elbow.rotation.x=-.2;
    c.arms[0].rotation.set(-.2,0,-2.5*pump);c.arms[0].userData.elbow.rotation.x=-.9*pump;
    c.body.rotation.x=.32*slam*settle;c.body.position.y=live*.18*pump*Math.abs(Math.sin(t*6));
  }
}
function poseBuddy(o,phase,t,dt){
  const b=o.buddy,K=KICKOFF,c=o.kick.clock,speed=Math.hypot(b.vx,b.vz),bori=teammate;
  bori.root.position.set(b.x,.25,b.z);bori.face=b.facing;
  animateCharacter(bori,dt,speed);
  bori.football.visible=false;
  if(['greeting','move'].includes(phase)){
    if(c===null){bori.arms[0].rotation.z=-2.2+(reduced?0:Math.sin(absolute*5)*.15);bori.arms[0].userData.elbow.rotation.x=-.7;} // waving from the kick spot: ready when you are
    else if(c<K.windup+.4){
      // The kicking leg swings back, then through the ball.
      const back=smooth(c/K.windup),through=smooth((c-K.windup)/.14),down=smooth((c-K.windup-.14)/.26);
      const leg=bori.legs[1];leg.rotation.x=c<K.windup?.75*back:lerp(lerp(.75,-1.3,through),0,down);leg.userData.knee.rotation.x=c<K.windup?.9*back:0;
      bori.arms[0].rotation.z=-1.1;bori.arms[1].rotation.z=1.1;bori.body.rotation.x=c<K.windup?.1:-.12*(1-down);
    }else{bori.arms[0].rotation.set(-.2,0,-2.4);bori.arms[1].rotation.set(-.2,0,2.4);} // arms up while the ball is in the air
    if(c!==null&&c>=K.windup&&!kickSounded){kickSounded=true;sound.play('snap',{point:b});}
    if(c!==null&&c>=K.windup+K.flight&&!dropSounded){dropSounded=true;if(!o.hasBall&&Math.hypot(o.hero.x-PRACTICE_BALL.x,o.hero.z-PRACTICE_BALL.z)>K.reach)sound.play('pass_drop',{point:PRACTICE_BALL});}
  }else if(phase==='ready'){
    // Cheering on the run: arms pump overhead.
    const pump=reduced?0:Math.sin(absolute*9)*.3;bori.arms[0].rotation.set(-.2,0,-2.3-pump);bori.arms[1].rotation.set(-.2,0,2.3-pump);bori.arms.forEach(a=>a.userData.elbow.rotation.x=-.5);
  }else if(speed<.1){
    if(o.celebration&&phase!=='memory')celebrationPose(bori,o.celebration,phase==='celebrate'?t:absolute,true);
    else if(phase==='memory'){bori.face=Math.atan2(o.hero.x-b.x,(o.celebrationZ??o.hero.z)-b.z)*.6;}
    else{bori.arms[0].rotation.set(-.2,0,-2.5);bori.arms[1].rotation.set(-.2,0,2.5);bori.body.position.y=reduced?0:.25*Math.abs(Math.sin(absolute*6));}
  }
}
// A head-and-shoulders picture of one player, for the position cards and the team diagram.
const portraits=new Map();let booth=null;
function portrait(who,number){
  const key=who+number;if(portraits.has(key))return portraits.get(key);
  const c={hodu,bori:teammate,mond:blocker}[who];if(!c)return null;
  const root=c.root,keep={parent:root.parent,p:root.position.clone(),r:root.rotation.clone(),s:root.scale.clone(),v:root.visible,f:c.football.visible,b:c.body.position.y};let photo=null;
  try{
    if(!booth){booth={scene:new THREE.Scene(),camera:new THREE.OrthographicCamera(-1.5,1.5,1.5,-1.5,.1,40)};booth.scene.background=new THREE.Color('#9cc4b0');booth.scene.add(new THREE.HemisphereLight(0xfff7ed,0xa69787,1.9));const key=new THREE.DirectionalLight(0xfff3e5,2.4);key.position.set(-5,7,9);booth.scene.add(key);}
    booth.scene.add(root);root.position.set(0,0,0);root.rotation.set(0,.22,0);root.scale.setScalar(1);root.visible=true;c.football.visible=false;
    animateCharacter(c,0,0);c.body.rotation.set(0,0,0);root.rotation.y=.22;
    const source=renderer.domElement,aspect=source.width/source.height;const wide=1.5*Math.max(1,aspect),tall=1.5*Math.max(1,1/aspect);booth.camera.left=-wide;booth.camera.right=wide;booth.camera.top=tall;booth.camera.bottom=-tall;booth.camera.updateProjectionMatrix();booth.camera.position.set(0,3.15,12);booth.camera.lookAt(0,2.95,0);
    renderer.render(booth.scene,booth.camera);
    const shot=document.createElement('canvas'),ctx=shot.getContext?.('2d'),side=Math.min(source.width,source.height);
    if(ctx&&source.width&&shot.toDataURL){shot.width=shot.height=360;ctx.drawImage(source,(source.width-side)/2,(source.height-side)/2,side,side,0,0,360,360);photo=shot.toDataURL('image/jpeg',.88);}
  }catch{}
  keep.parent?.add(root);root.position.copy(keep.p);root.rotation.copy(keep.r);root.scale.copy(keep.s);root.visible=keep.v;c.football.visible=keep.f;c.body.position.y=keep.b;
  portraits.set(key,photo);return photo;
}
// The keepsake is a real photo of the celebration, cropped around Hodu and Bori.
function snapshotPair(){
  try{
    const source=renderer.domElement,shot=document.createElement('canvas'),ctx=shot.getContext?.('2d');
    if(ctx&&source?.width&&shot.toDataURL){
      const mid=hodu.root.position.clone().lerp(teammate.root.position,.5);mid.y=2.25;mid.project(camera);
      // About five field units square: both friends, head to toe, with room to jump.
      const side=Math.min(source.width,source.height,5.2/viewSize*source.height),cx=(mid.x+1)/2*source.width,cy=(1-mid.y)/2*source.height;
      const x=clamp(cx-side/2,0,source.width-side),y=clamp(cy-side/2,0,source.height-side);
      shot.width=shot.height=420;ctx.drawImage(source,x,y,side,side,0,0,420,420);
      return shot.toDataURL('image/jpeg',.86);
    }
  }catch{}
  return null;
}
function takeKeepsake(){
  keepsakeShot=2;const photo=snapshotPair();
  const now=new Date();
  keepsake={kind:onboarding.celebration,photo,date:`${now.getFullYear()}.${String(now.getMonth()+1).padStart(2,'0')}.${String(now.getDate()).padStart(2,'0')}`};
  try{sessionStorage.setItem(KEEPSAKE_KEY,JSON.stringify(keepsake));}catch{}
}
// A second photo: the touchdown celebration of the first practice game.
const MATCH_KEY='hodu-first-match-v1';
let matchShotAt=0,matchPhoto=(()=>{try{return JSON.parse(sessionStorage.getItem(MATCH_KEY))??null;}catch{return null;}})();
function takeMatchPhoto(){
  matchShotAt=0;const photo=snapshotPair();if(!photo)return;
  matchPhoto={photo,score:training?.score??6};
  try{sessionStorage.setItem(MATCH_KEY,JSON.stringify(matchPhoto));}catch{}
}
function updateKeepsakeUI(o,v){
  show('#celebration-pick',!!v.choices);show('#keepsake',!!v.keepsake);
  if(!v.keepsake)return;
  const photo=$('#keepsake-photo'),has=!!keepsake?.photo;
  if(has&&photo.src!==keepsake.photo)photo.src=keepsake.photo;
  photo.hidden=!has;$('#keepsake-blank').hidden=has;
  $('#keepsake-note').textContent=`${ko('cele_'+o.celebration)} · ${ko('keep_with')}${keepsake?.date?' · '+keepsake.date:''}`;
}
// The same card hangs in the locker room when Hodu picks a jersey: pinned to
// the divider beside Hodu's locker, so it follows the scene at any screen shape.
const KEEPSAKE_PIN=new THREE.Vector3(LOCKER.x+2.1,5.3,LOCKER.z-2.6);
function updateLockerKeepsake(v){
  const on=v.scene==='locker'&&!!keepsake?.photo,el=$('#tr-keepsake');
  el.hidden=!on;if(!on)return;
  if($('#tr-keepsake-photo').src!==keepsake.photo)$('#tr-keepsake-photo').src=keepsake.photo;
  camera.updateMatrixWorld();const at=KEEPSAKE_PIN.clone().project(camera);
  el.style.left=`${(at.x+1)/2*innerWidth}px`;el.style.top=`${(1-at.y)/2*innerHeight}px`;
}
// A third photo: the last play of the fourth-try chapter.
const FOURTH_KEY='hodu-fourth-try-v1';
let fourthShotAt=0,fourthPhoto=(()=>{try{return JSON.parse(sessionStorage.getItem(FOURTH_KEY))??null;}catch{return null;}})();
function takeFourthPhoto(){
  fourthShotAt=0;const photo=snapshotPair();if(!photo)return;
  fourthPhoto={photo,a:training?.score??0,b:training?.scoreThem??0};
  try{sessionStorage.setItem(FOURTH_KEY,JSON.stringify(fourthPhoto));}catch{}
}
const FOURTH_PIN=new THREE.Vector3(LOCKER.x-2.1,3.1,LOCKER.z-2.6);
function updateLockerFourth(v){
  const on=v.scene==='locker'&&!!fourthPhoto?.photo,el=$('#tr-fourth');
  el.hidden=!on;if(!on)return;
  if($('#tr-fourth-photo').src!==fourthPhoto.photo)$('#tr-fourth-photo').src=fourthPhoto.photo;
  $('#tr-fourth-cap').textContent=copyFill('fourth_photo',{a:fourthPhoto.a,b:fourthPhoto.b});
  camera.updateMatrixWorld();const at=FOURTH_PIN.clone().project(camera);
  el.style.left=`${(at.x+1)/2*innerWidth}px`;el.style.top=`${(1-at.y)/2*innerHeight}px`;
}
const MATCH_PIN=new THREE.Vector3(LOCKER.x-2.1,5.3,LOCKER.z-2.6);
function updateLockerMatch(v){
  const on=v.scene==='locker'&&!!matchPhoto?.photo,el=$('#tr-match');
  el.hidden=!on;if(!on)return;
  if($('#tr-match-photo').src!==matchPhoto.photo)$('#tr-match-photo').src=matchPhoto.photo;
  $('#tr-match-cap').textContent=copyFill('match_title',{a:matchPhoto.score,b:0});
  camera.updateMatrixWorld();const at=MATCH_PIN.clone().project(camera);
  el.style.left=`${(at.x+1)/2*innerWidth}px`;el.style.top=`${(1-at.y)/2*innerHeight}px`;
}
function pickCelebration(kind){
  if(state!=='onboarding'||paused||!chooseCelebration(onboarding,kind))return;
  foundation.tracker.track('first_celebration',{kind});
  sound.play('home_cheer');
  updateOnboarding(0);
}
function updateLessonUI(o,v){
  const phase=o.phase,t=o.time,hasSpot=o.playStartZ!==null,defense=o.defenseLesson;
  const goal=defense?10.8:-10.2,direction=defense?1:-1;
  const stopped=v.stopped||v.defenseStopped;
  const mapping=phase==='measure'||phase==='defense_new_goal'||phase==='regroup'&&o.afterRegroup==='defense_new_goal';
  yardMarks.visible=false;
  $('#chapter-label span').textContent=defense?'03 / DEFEND YOUR END ZONE':o.round===2?'02 / FOUR ATTEMPTS':o.round===1?'02 / KEEP YOUR GROUND':'01 / FIRST DAY';
  $('#chapter-label strong').textContent=phase==='team_join'?'동료가 건넨 첫 연습':phase==='opponent_arrival'||phase==='lineup'?'몸풀기 끝 · 상대와 연습':phase==='practice_done'?'공격·수비 연습 완료':defense?'수비 연습':o.round===2?'상대와 공격 연습':o.round===1?'잡혀도, 여기서 다시':'경기 전, 몸풀기';
  const orient=['enter','move','pickup','reveal','ready','lineup','rules_intro','drive','drive_caught','earned','measure','regroup','defense_pan','defense_intro','defend','defense_caught','defense_earned','defense_new_goal'].includes(phase);
  // The connected first run states its goal once, in the goal strip.
  show('#field-orientation',orient&&!(o.connected&&o.round===0)&&phase!=='rules_intro'&&!v.contactFocus&&!v.showChances);
  $('#field-orientation').textContent=defense?'↓ 상대 공격 · 우리 엔드존을 지켜요':o.round>=2?'↑ 우리 공격 · 엔드존으로':'↑ 공을 들고 주황색 엔드존까지';
  show('#chances-hud',v.showChances);
  $('#chance-owner').textContent=defense?'상대 공격':'우리 공격';
  const renewed=['earned','defense_earned','measure'].includes(phase)||phase==='regroup'&&o.rules.outcome==='first_down';
  const attempt=renewed?1:attemptNumber(o);
  $('#chance-count').textContent=renewed?'새 공격 기회 · 다시 4번':`${attempt}번째 기회${stopped?' 끝':''} / 최대 4번`;
  $('#chances-hud').setAttribute('aria-label',renewed?`${defense?'상대':'우리'} 공격 계속, 새로운 기회 4번`:`${defense?'상대':'우리'} 공격, ${attempt}번째 기회${stopped?' 끝':''}, 최대 4번`);
  $('#chances-hud').classList.toggle('refilled',phase==='earned'||phase==='defense_earned');
  for(let i=0;i<4;i++){const dot=$('#chance-'+i);dot.textContent=i+1;dot.classList.toggle('used',!renewed&&i<attempt-(stopped?0:1));dot.classList.toggle('current',i===attempt-1&&(!stopped||renewed));}
  const goalToGo=o.targetZ===goal,carrier=defense?o.defender:o.hero;
  const ballFront=carrier.z+Math.cos(carrier.facing??Math.PI)*.69-.22;
  const live=v.controllable?ballFront:o.spotZ;
  const distance=Math.max(0,(o.targetZ-live)*direction/YARD);
  const remaining=distance>0?Math.max(.1,Number(distance.toFixed(1))):0;
  $('#distance-label').textContent=phase==='rules_intro'?'4번 안에 노란 선까지':phase==='exhausted'?'기회 끝 · 상대 공격':phase==='defense_exhausted'?'기회 끝 · 우리 공격':['earned','defense_earned'].includes(phase)?'목표 도달':mapping?(o.nextTargetZ===goal?'이제 엔드존까지':'여기서 다시 10야드'):o.crossed?'목표 도달 · 플레이 진행 중':`${goalToGo?'엔드존':'목표'}까지 ${remaining}야드`;
  targetMark.visible=(v.showChances||phase==='rules_intro')&&!goalToGo&&phase!=='earned'; // [B1,L1] Retire the reached goal before showing the next starting spot.
  targetMat.opacity=1;distanceGuide.visible=false;
  if(o.targetZ!==null)targetMark.position.z=o.targetZ;
  if(!mapping&&phase==='rules_intro'){
    const from=phase==='regroup'?o.spotZ:o.playStartZ;
    const end=phase==='rules_intro'?lerp(from,o.targetZ,smooth(t/.9)):o.targetZ;
    distanceGuide.visible=true;distanceGuide.scale.z=Math.max(.001,Math.abs(end-from));distanceGuide.position.z=(from+end)/2;
  }
  if(phase==='measure'){
    // [L1] The old goal has already disappeared; measure forward from the new spot.
    targetMark.visible=t>=1.5&&o.nextTargetZ!==goal;
    targetMark.position.z=o.nextTargetZ;
    targetMat.opacity=smooth((t-1.5)/.45);
    const length=(o.nextTargetZ-o.spotZ)*smooth((t-.55)/.95);
    distanceGuide.visible=t>=.55;distanceGuide.scale.z=Math.max(.001,Math.abs(length));distanceGuide.position.z=o.spotZ+length/2;
  }
  for(let i=0;i<2;i++){distanceCaps[i].visible=distanceGuide.visible;distanceCaps[i].position.z=distanceGuide.position.z+(i?1:-1)*distanceGuide.scale.z/2;}
  distanceBand.visible=distanceGuide.visible;distanceBand.position.z=distanceGuide.position.z;distanceBand.scale.z=distanceGuide.scale.z;
  lessonMarks.visible=phase!=='rules_intro'&&hasSpot&&o.round>=1&&!v.celebrating&&!['turnover','return_ball','role_switch','practice_restart','practice_done','defense_missed','defense_pan'].includes(phase);
  startMark.position.z=phase==='earned'||phase==='regroup'||mapping?o.spotZ:o.playStartZ??0; // [L1] Other stopped plays keep their original starting line.
  gainArea.visible=v.showGain;
  if(v.showGain){
    gainArea.position.z=(o.playStartZ+o.spotZ)/2;gainArea.scale.z=Math.max(.02,Math.abs(o.playStartZ-o.spotZ));
    gainMat.opacity=.32;
  }
  show('#gain-note',v.showGain);
  const format=n=>Number(n.toFixed(1));
  $('#gain-note').textContent=v.feedback?.detail??`${format(Math.abs(o.gain))}야드 ${o.gain<0?'후퇴':'전진'} · ${format(remaining)}야드 남음`;
  // The result status and refilled HUD explain first downs without overlapping banners.
  show('#line-feedback',false);
  updateFirstRun(o,phase);
  const status=v.feedback?.status??(phase==='lineup'?'같은 필드에서 출발 위치로':phase==='rules_intro'?'':phase==='drive_caught'?(o.learning.seen.stopped_play?`${attempt}번째 기회 끝 · 여기서 이어 달리기`:'방금 달린 게 한 번의 기회야.'):phase==='exhausted'||phase==='turnover'?'기회 끝 → 상대 공격':phase==='defense_exhausted'||phase==='return_ball'?'기회 끝 → 우리 공격':phase==='defense_pan'?'우리 엔드존 — 여기를 지켜야 해':phase==='defense_intro'||phase==='defend'?'공 든 상대의 앞길을 몸으로 막아봐':phase==='defense_caught'?'상대 공격 계속 · 잡힌 자리에서 다시 시작':phase==='defense_earned'?'상대 목표 달성 · 공격권은 그대로':phase==='defense_missed'?'상대 터치다운 · 6점':phase==='measure'&&!defense?'우리 공격 계속 · 새 출발점에서 다시 4번':phase==='regroup'&&!defense&&o.rules.outcome==='first_down'?'우리 공격 계속 · 준비되면 방향키로 출발':phase==='practice_done'?'연습 완료 · 공격과 수비를 모두 해봤어요':phase==='safety'?'세이프티 · 상대 2점':'');
  $('#lesson-status').textContent=status;show('#lesson-status',!!status&&!v.controllable&&!v.contactFocus);
  const switching=phase==='role_switch'||phase==='practice_restart';
  show('#training-transition',switching);
  $('#training-transition strong').textContent=phase==='practice_restart'?'공격·수비 다시 연습':'연습: 역할 바꾸기';
  $('#training-transition p').textContent=phase==='practice_restart'?'새 공격 연습을 시작해요':'공격 연습 끝 · 이번엔 우리 엔드존을 지켜요';
  const contribution=phase==='complete'?'공을 엔드존까지 옮겨 6점을 얻었어.':'';
  $('#contribution-note').textContent=contribution;show('#contribution-note',!!contribution);
}
function updateFieldLabels(){
  if(state!=='onboarding')return;
  const o=onboarding,v=onboardingView(o),phase=o.phase,t=o.time,defense=o.defenseLesson;
  // [A3] Position the gain above the actual dialogue height, including wrapped mobile copy.
  const dialogue=$('#onboard-dialogue').getBoundingClientRect?.();
  if(v.showGain&&dialogue?.height)$('#gain-note').style.bottom=`${innerHeight-dialogue.top+10}px`;
  if(phase==='team_join'||v.contactFocus){for(const id of ['#target-label','#start-label','#measure-label','#end-label','#home-label','#carrier-label','#opponent-label'])show(id,false);targetMark.visible=lessonMarks.visible=false;return;}
  const mapping=['measure','defense_new_goal'].includes(phase)||phase==='regroup'&&o.afterRegroup==='defense_new_goal';
  function label(id,text,x,z,visible,opacity=1,height=.36,offsetY=-22){
    const p=new THREE.Vector3(x,height,z).project(camera),px=(p.x*.5+.5)*innerWidth,py=(-p.y*.5+.5)*innerHeight;
    const el=$(id);el.textContent=text;el.style.left=`${clamp(px,Math.min(100,innerWidth/4),innerWidth-Math.min(100,innerWidth/4))}px`;el.style.top=`${py+offsetY}px`;el.style.opacity=opacity;
    // Keep the projected end-zone caption out of the fixed attempt/result HUD.
    const underHud=id==='#end-label'&&v.showChances&&py<250;
    show(id,visible&&!underHud&&py>70&&py<innerHeight-90);
  }
  // The connected arrival labels the turf below the defender, clear of both faces.
  label('#opponent-label',o.connected?'54 · 득점을 막는 수비':'54 · 상대 수비',o.defender.x,o.defender.z,phase==='opponent_arrival',1,o.connected ? .25 : 3.8,o.connected ? 18 : -22);
  const startLabel=lessonMarks.visible&&!v.controllable;
  label('#start-label',defense?'상대 출발':phase==='earned'||phase==='measure'?'다음 출발선':'이번 출발',-4.8,startMark.position.z,startLabel,1);
  label('#target-label',defense?'상대 공격 유지':'노란 선',-4.8,targetMark.position.z,targetMark.visible&&!v.controllable,targetMat.opacity);
  const goal=defense?10.8:-10.2,goalFocus=o.targetZ===goal||mapping&&o.nextTargetZ===goal;
  const fieldVisible=['enter','move','pickup','reveal','ready','lineup','rules_intro','drive','drive_caught','earned','measure','regroup','defense_pan','defense_intro','defend','defense_caught','defense_earned','defense_new_goal'].includes(phase);
  label('#end-label',defense?'우리 엔드존 · 상대 득점':'엔드존 · 터치다운 6점',0,defense?11.3:-11.2,fieldVisible&&phase!=='rules_intro');
  label('#home-label','우리 쪽',4.7,10.8,false);
  const carrier=defense?o.defender:o.hero;
  label('#carrier-label',defense?'공 · 상대':'공 · 호두',carrier.x,carrier.z,fieldVisible&&defense&&v.controllable&&!v.celebrating,1,4.1);
  $('#carrier-label').classList.toggle('opponent',!!defense);
  const target=o.nextTargetZ??o.targetZ;
  const measuring=phase==='measure';
  const from=measuring||phase==='regroup'?o.spotZ:o.playStartZ,to=measuring?target:o.targetZ;
  const yards=Math.abs(to-from)/YARD;
  label('#measure-label',`${measuring?'다음 출발 → 목표':o.rules.history?.length?'이번 출발 → 목표':'출발 → 목표'}\n${Number(yards.toFixed(1))}야드 ≈ ${Number((yards*.9144).toFixed(1))}m${to===goal&&yards<10?'\n엔드존이 10야드보다 가까우면, 이제 목표는 엔드존!':''}`,-3.7,(from+to)/2,distanceGuide.visible&&(!measuring||t>=.55));
}
function onboardingCamera(dt,snap=false){
  const o=onboarding,p=hodu.root.position,mobile=innerWidth<580;
  const scored=['touchdown','celebrate','keepsake','memory','complete'].includes(o.phase);
  // Hodu and Bori share the close-up after the first touchdown.
  const pair=o.connected&&o.round===0&&o.buddy&&['celebrate','keepsake','memory'].includes(o.phase)?clamp((o.buddy.x-o.hero.x)/2,-1.05,1.05):0;
  const firstCrossing=o.connected&&o.round===0&&o.phase==='touchdown';
  const close=['tying','waiting'].includes(o.phase)||scored&&!firstCrossing;
  if(o.phase==='team_join'){camTarget.set(1.7,1,o.hero.z+.8);camPos.copy(camTarget).add(new THREE.Vector3(0,10,14));}
  else if(firstCrossing){camTarget.set(p.x*.65,.7,-9.7);camPos.copy(camTarget).add(new THREE.Vector3(0,17,19));}
  else if(onboardingView(o).contactFocus){camTarget.set((o.hero.x+o.defender.x)/2,.8,(o.hero.z+o.defender.z)/2+1);camPos.copy(camTarget).add(new THREE.Vector3(0,17,19));}
  else if(o.phase==='establish'){
    const sweep=reduced?.5:smooth(o.time/2.4);
    camTarget.set(0,.7,lerp(-7,6,sweep));camPos.copy(camTarget).add(new THREE.Vector3(0,20,22));
  }
  else if(close){camTarget.set(scored?p.x+pair:0,1.65,scored?p.z:11.2);camPos.copy(camTarget).add(new THREE.Vector3(2.0,2.0,8));}
  else if(o.defenseLesson){
    const sweep=o.phase==='defense_pan'&&!reduced?Math.sin(Math.min(1,o.time/2.3)*Math.PI):0;
    const look=(o.hero.z+o.defender.z)/2+1;
    camTarget.set(0,.6,lerp(look,9.5,sweep));camPos.copy(camTarget).add(new THREE.Vector3(0,17,19));
  }
  else if(o.phase==='opponent_arrival'||o.phase==='lineup'){
    camTarget.set(0,.8,(o.hero.z+o.defender.z)/2);camPos.copy(camTarget).add(new THREE.Vector3(0,17,19));
  }
  else if(o.phase==='opponent'){camTarget.set(0,.8,-7);camPos.copy(camTarget).add(new THREE.Vector3(2,15,18));}
  else{
    let reveal=0;
    if(o.phase==='reveal')reveal=o.time<.9?smooth(o.time/.9):o.time<1.7?1:1-smooth((o.time-1.7)/1.1);
    // Reduced-motion users see the same goal highlight without a camera sweep.
    if(reduced)reveal=0;
    const lesson=o.round>=2&&!scored;
    const stopped=['caught','drive_caught','earned','exhausted'].includes(o.phase);
    const mapping=['earned','measure'].includes(o.phase);
    // Before the catch the first run frames Hodu, the ring and Bori's kick together.
    const awaitingKick=o.connected&&o.round===0&&!!o.buddy&&!o.hasBall&&['greeting','move'].includes(o.phase);
    const lookZ=mapping?(o.seriesCameraZ??p.z-2.6):stopped?(o.playStartZ+o.spotZ)/2+2:lesson?Math.min(p.z-2.6,(p.z+(o.targetZ??p.z))/2):awaitingKick?Math.min(p.z-2.6,(p.z+PRACTICE_BALL.z)/2-1):p.z-2.6;
    camTarget.set(mobile?p.x*.4:0,.6,lerp(lookZ,-9.3,reveal));camPos.copy(camTarget).add(new THREE.Vector3(0,17,19));
  }
  // Orthographic framing stays identical when pulled back along the viewing axis.
  // Keep foreground opponents behind the near plane during the victory close-up.
  camPos.addScaledVector(camPos.clone().sub(camTarget).normalize(),14);
  const s=ready&&!snap?1-Math.exp(-dt*(close?6:8)):1;
  camera.position.lerp(camPos,s);camera.userData.target??=camTarget.clone();camera.userData.target.lerp(camTarget,s);camera.lookAt(camera.userData.target);
  viewSize=lerp(viewSize,o.phase==='team_join'?16:o.phase==='establish'?(mobile?38:34):close?(mobile?9.7:9.0):o.phase==='opponent_arrival'?(mobile?22:17):o.phase==='lineup'?(mobile?28:25):o.phase==='opponent'?(mobile?22:17):o.round>=2?(mobile?26:24):(mobile?23:20),s);projection();
}
function updateCamera(dt){if(state==='onboarding'){onboardingCamera(dt);return;}const mobile=innerWidth<580;const close=state==='intro'||(state==='result'&&won)||state==='celebrating'||(mode==='demo'&&won);let desiredSize;
  if(close){const p=hodu.root.position;const offsetX=mobile?0:-2.65;camTarget.set(p.x+offsetX,p.y+(mobile?1.0:1.4),p.z);camPos.copy(camTarget).add(new THREE.Vector3(4.7,4.4,11));desiredSize=mobile?10.2:8.5;if(state==='intro'&&mobile){camTarget.y=1.0;camPos.copy(camTarget).add(new THREE.Vector3(4,4.2,11));}}
  else{const p=hodu.root.position;camTarget.set(p.x*.28,.5,clamp(p.z-3,-6.5,4));camPos.copy(camTarget).add(new THREE.Vector3(4,18,21));desiredSize=mobile?25:19;if(burst&&!reduced)desiredSize+=1.1;}
  const s=ready?1-Math.exp(-dt*(reduced?20:3)):1;camera.position.lerp(camPos,s);camera.userData.target??=camTarget.clone();camera.userData.target.lerp(camTarget,s);camera.lookAt(camera.userData.target);if(impact&&!reduced)camera.position.x+=Math.sin(absolute*90)*impact*.07;viewSize=lerp(viewSize,desiredSize,s);projection();}
let previous=performance.now();
addEventListener('visibilitychange',()=>{previous=performance.now();keys.clear();releaseDirections();});
const recordIntro=introRecorder(renderer.domElement,()=>onboardingView(onboarding).line||document.querySelector('#lesson-status').textContent);
function frame(now){
  requestAnimationFrame(frame);
  const elapsed=document.hidden?0:Math.max(0,(now-previous)/1000),dt=Math.min(elapsed,.04);
  previous=now;
  if(spectating)return;
  sound.setFrame(now);
  if(state==='overview'){
    if(!paused)overview.step(ready?Math.min(elapsed,.5):0);
    renderer.render(overview.scene,overview.camera);
    overview.drawHosts(renderer);
    if(!ready){ready=true;$('#loading').classList.add('hidden');}
    return;
  }
  const tv=state==='training'?trainingView(training):null;
  if(chapterCard&&!paused&&absolute-chapterCard.at>(chapterCard.n===1&&state==='onboarding'?1.2:2.4))hideChapterCard();
  if(tv)sound.setScene({playing:true,paused,activity:tv.live?.started?1:0,progress:tv.controllable&&tv.live?.kind!=='control'?(8-hodu.root.position.z)/20:0,speed:tv.controllable?Math.hypot(training.live?.hero?.vx??0,training.live?.hero?.vz??0):0,time:absolute,point:hodu.root.position,theme:tv.scene==='locker'?'menu':null,musicLevel:tv.musicLow?.45:1});
  else sound.setScene({playing:state==='running'||state==='onboarding'&&onboardingView(onboarding).controllable,paused,activity:state==='running'||state==='onboarding'&&onboarding.hasBall?1:0,progress:state==='onboarding'?(8-onboarding.hero.z)/20:0,speed:state==='onboarding'?Math.hypot(onboarding.hero.vx,onboarding.hero.vz):0,time:absolute,point:state==='onboarding'?onboarding.hero:match.hero});if(!paused){absolute+=dt;if(state==='onboarding'){updateOnboarding(dt,elapsed);}else if(state==='training'){updateTraining(dt);}else if(state==='running'){time+=dt;runStep(dt);$('#timer').textContent=Math.max(0,15-time).toFixed(1);$('#progress-bar').style.width=`${clamp((8-hodu.root.position.z)/18.3,0,1)*100}%`;}else if(state==='tackled'){tackleStep(dt);}else if(state==='celebrating'){time+=dt;hodu.face=0;animateCharacter(hodu,dt,0,true);if(time>2.4)finish(true);}else if(state==='intro'||won){animateCharacter(hodu,dt,0,state==='result'&&won);}for(const p of particles)if(p.o.visible){p.v.y-=dt*2;p.o.position.addScaledVector(p.v,dt);p.o.rotation.x+=dt*p.spin;p.o.rotation.z+=dt*2;if(p.o.position.y<.25)p.o.visible=false;}if(state!=='training'){const carrier=state==='onboarding'&&onboarding.defenseLesson?defenders[0].root:hodu.root;ring.position.set(hodu.root.position.x,.3,hodu.root.position.z);carrierDiamond.visible=state==='onboarding'?(onboarding.hasBall||onboarding.defenseLesson||practiceBall.visible):state==='running';if(state==='onboarding'&&!onboarding.hasBall&&!onboarding.defenseLesson&&practiceBall.visible)carrierDiamond.position.copy(practiceBall.position).add(new THREE.Vector3(0,.8,0));else carrierDiamond.position.set(carrier.position.x,4.6,carrier.position.z);updateCamera(dt);updateFieldLabels();}ring.scale.setScalar(1+Math.sin(absolute*2)*.025);}if(contactDebug){
 // [I3-A6] Connected onboarding uses sweepHit(...,1.5), unlike legacy physics actors.
 const actors=state==='onboarding'?[{...onboarding.hero,id:'hodu',radius:.75},...(defenders[0].root.visible?[{...onboarding.defender,id:'54',radius:.75}]:[])]:[match.hero,match.blocker,...match.defenders];
 contactDebug.update(actors);
 }renderer.render(scene,camera);if(keepsakeShot===1&&state==='onboarding')takeKeepsake();if(matchShotAt&&state==='training'&&absolute>=matchShotAt)takeMatchPhoto();if(fourthShotAt&&state==='training'&&absolute>=fourthShotAt)takeFourthPhoto();recordIntro();if(!ready){ready=true;$('#loading').classList.add('hidden');}}
intro();resize();requestAnimationFrame(frame);
// Old links to the team chapter, and "Previous step" in that lab, land here: the training goes on at its last saved step.
if(/[?&]step=training(&|$)/.test(location.search??'')){
 const rest=location.search.replace(/([?&])step=training(&|$)/,(m,lead,tail)=>tail?lead:'');
 try{history.replaceState(null,'',location.pathname+rest+location.hash);}catch{}
 const target=resumeTarget(foundation.progress.load());
 if(target&&overview){resumeTraining(target);if(resumeStory)resumeStory.hidden=true;}
}
window.addEventListener('error',()=>{if(!ready){$('#loading').classList.add('hidden');$('#error').classList.remove('hidden');}});

const syncExperiencePause=wireExperience(document,{isPaused:()=>paused,setPaused:v=>{paused=v;keys.clear();releaseDirections();syncJudgeToggle();syncBackStep();},
 setSpectating:active=>{
  spectating=active;previous=performance.now();keys.clear();releaseDirections();touchBoost=false;
  if(active)sound.setScene({paused:true});
 },tracker:foundation.tracker,release:releaseLabel()});
