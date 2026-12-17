import * as THREE from './vendor/three.module.js';
const clamp=THREE.MathUtils.clamp,lerp=THREE.MathUtils.lerp;
const RIG={hip:1.30,thigh:.62,shin:.56,shoulder:2.25,upperArm:.43,forearm:.42};

export function createCharacter(scene,options={}) {
const mats = new Map();
function mat(color,roughness=.8){const k=color+':'+roughness;if(!mats.has(k))mats.set(k,new THREE.MeshStandardMaterial({color,roughness}));return mats.get(k);}
function mesh(geo,color,parent,pos=[0,0,0],scale=[1,1,1]){const o=new THREE.Mesh(geo,typeof color==='object'?color:mat(color));o.position.set(...pos);o.scale.set(...scale);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;}
const sphere=new THREE.SphereGeometry(1,24,16);
const cube=new THREE.BoxGeometry(1,1,1);
function ball(parent,color,pos,scale){return mesh(sphere,color,parent,pos,scale);}
function box(parent,color,pos,scale){return mesh(cube,color,parent,pos,scale);}
function capsule(parent,color,pos,r,len){return mesh(new THREE.CapsuleGeometry(r,len,5,12),color,parent,pos);}
function tube(parent,points,r,color){return mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p))),24,r,8,false),color,parent);}
function labelTexture(text,color,bg,w=512,h=256,font=140){const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d');if(bg){ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);}ctx.fillStyle=color;ctx.font=`900 ${font}px Arial`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,w/2,h/2+4);const tx=new THREE.CanvasTexture(c);tx.colorSpace=THREE.SRGBColorSpace;return tx;}
function textPlane(parent,text,color,pos,w,h,font=120,bg=null){const tx=labelTexture(text,color,bg,512,256,font);const m=new THREE.MeshBasicMaterial({map:tx,transparent:!bg,depthWrite:false,side:THREE.DoubleSide});const o=mesh(new THREE.PlaneGeometry(w,h),m,parent,pos);o.castShadow=false;return o;}
// `hodu` marks the hero (hair, no helmet) whatever jersey number Hodu wears.
function character({jersey='#a84335',pants='#e6d5b6',helmet='#d4a65d',skin='#efbc93',number='13',hair='#65402c',size=1,hodu=false}={}){
  const root=new THREE.Group();scene.add(root);root.scale.setScalar(size);
  const body=new THREE.Group();root.add(body);
  const skinMat=new THREE.MeshStandardMaterial({color:skin,roughness:.86});
  const cloth=new THREE.MeshStandardMaterial({color:jersey,roughness:1});
  // A continuous tapered jersey, not a row of spherical shoulder pads.
  const profile=[[0,1.32],[.43,1.32],[.52,1.40],[.57,1.67],[.61,2.04],[.61,2.19],[.48,2.34],[.26,2.40],[0,2.40]];
  mesh(new THREE.LatheGeometry(new THREE.SplineCurve(profile.map(([r,y])=>new THREE.Vector2(r,y))).getPoints(64),48),cloth,body,[0,0,0],[1,1,.67]);
  ball(body,pants,[0,1.29,0],[.50,.24,.33]);
  capsule(body,skinMat,[0,2.48,0],.19,.18);
  tube(body,[[-.24,2.38,.15],[-.20,2.28,.31],[0,2.18,.40],[.20,2.28,.31],[.24,2.38,.15]],.035,'#f4e5c7');
  const front=textPlane(body,number,'#fff1d6',[0,1.89,.414],.71,.72,175);
  const rear=textPlane(body,number,'#fff1d6',[0,1.89,-.414],.71,.72,175);rear.rotation.y=Math.PI;
  const head=new THREE.Group();head.position.y=3.10;body.add(head);
  const faceGeo=new THREE.SphereGeometry(1,48,36),pos=faceGeo.attributes.position;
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
    for(const [dx,dy] of [[0,0],[.07,.025],[.12,-.015]])ball(head,'#c78465',[side*(.29+dx),-.16+dy,.535-dx*.35],[.012,.011,.006]);
  }
  ball(head,skinMat,[0,-.12,.56],[.085,.105,.09]);
  ball(head,'#d38d6c',[0,-.168,.604],[.055,.018,.025]);
  const smile=tube(head,[[-.18,-.32,.515],[-.08,-.345,.553],[.045,-.335,.558],[.18,-.29,.517]],.017,'#8c4c38');
  for(const side of [-1,1])ball(head,'#bc7f61',[side*.19,-.30+(side>0?.025:0),.51],[.019,.022,.008]);
  // Swept, tapered locks give B a recognisable asymmetrical silhouette.
  const hairGroup=new THREE.Group();head.add(hairGroup);
  const hairMat=new THREE.MeshStandardMaterial({color:hair,roughness:.72});
  const cap=mesh(new THREE.SphereGeometry(1,40,28,0,Math.PI*2,0,Math.PI*.60),hairMat,hairGroup,[0,.10,-.075],[.70,.73,.59]);
  function lock(points,width,depth,color=hairMat){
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
  mesh(new THREE.SphereGeometry(1,32,20,0,Math.PI*2,0,Math.PI*.46),helmetMat,helmetGroup,[0,.13,-.05],[.82,.87,.74]);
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
    for(const xx of [-.13,.13])for(const zz of [-.04,.30])box(foot,'#685746',[xx,-.085,zz],[.06,.05,.07]);
    for(const zz of [.08,.17,.26])box(foot,'#fff5de',[0,.21,zz],[.24,.024,.025]);
    leg.userData={knee,foot};legs.push(leg);
  }
  const football=new THREE.Group();body.add(football);football.position.set(.59,1.75,.42);football.rotation.z=-.25;
  ball(football,'#825038',[0,0,0],[.22,.4,.22]);for(const yy of [-.25,.25]){const ring=mesh(new THREE.TorusGeometry(.15,.025,6,20),'#f5e5c6',football,[0,yy,0]);ring.rotation.x=Math.PI/2;}
  for(let i=0;i<4;i++)box(football,'#fff0ce',[0,-.13+i*.08,.216],[.12,.025,.018]);
  return {root,body,head,arms,legs,football,smile,eyes,pupils,brows,helmet:helmetGroup,phase:0,face:0,lean:0};
}

return character(options);
}
export function animateCharacter(c,dt,speed,absolute,celebrating=false,reduced=false){
  // Longer strides lower the cadence without slowing the runner itself.
  // Stance span / stance duration equals actual speed, avoiding treadmill feet.
  const a=clamp(speed/.8,0,1);
  const cycleDistance=1.6+1.05*clamp(speed/6.2,0,1)+.75*clamp((speed-6.2)/2.6,0,1);
  const stanceSpan=.8+.2*clamp(speed/6.2,0,1);
  const stanceShare=stanceSpan/cycleDistance;
  c.phase+=dt*Math.min(speed/(cycleDistance*c.root.scale.x),2.2)*Math.PI*2;
  const swing=Math.sin(c.phase);
  // Keep the hips low and steady instead of bobbing twice on every stride.
  c.body.position.y=-.12*a;
  c.body.rotation.x=lerp(c.body.rotation.x,speed>0?-.13:0,1-Math.exp(-dt*10));
  for(let i=0;i<2;i++){
    const phase=((c.phase/(Math.PI*2)+i*.5)%1+1)%1;
    const stance=phase<stanceShare,part=stance?phase/stanceShare:(phase-stanceShare)/(1-stanceShare);
    // A low recovery arc, with a smooth change of direction at toe-off/contact.
    const recovery=part*part*(3-2*part);
    const fz=(stance?lerp(stanceSpan/2,-stanceSpan/2,part):lerp(-stanceSpan/2,stanceSpan/2,recovery))*a;
    const fy=.12+(stance?0:Math.sin(part*Math.PI)**2*.09*a);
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
    c.body.rotation.set(0,0,0);c.arms[0].rotation.z=-2.4;c.arms[1].rotation.z=2.2;c.arms[0].rotation.x=-.25;c.arms[1].rotation.x=-.25;
    c.body.position.y=reduced?0:Math.max(0,Math.sin(absolute*5))*.28;c.head.rotation.z=Math.sin(absolute*5)*.08;c.football.position.set(1.07,2.15,.4);
  }else c.football.position.set(.53,1.75,.49);
}
