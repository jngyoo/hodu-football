import * as THREE from './vendor/three.module.js';
import { createMatch, stepMatch, demoInput } from './physics.mjs';

const $ = (s) => document.querySelector(s);
const clamp = THREE.MathUtils.clamp;
const lerp = THREE.MathUtils.lerp;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const scene = new THREE.Scene();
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
const hemi = new THREE.HemisphereLight(0xfff5dd,0x6f8465,1.8); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffedcf,3.0); sun.position.set(-12,24,15); sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-25;sun.shadow.camera.right=25;sun.shadow.camera.top=25;sun.shadow.camera.bottom=-25;sun.shadow.camera.far=70;sun.shadow.normalBias=.04;sun.shadow.bias=-.00015;scene.add(sun);
const fill=new THREE.DirectionalLight(0xf2f9ff,1.1);fill.position.set(12,8,-12);scene.add(fill);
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
function roundedBlock(w,h,d,r,color,y){const s=new THREE.Shape();const x=-w/2,z=-d/2;s.moveTo(x+r,z);s.lineTo(x+w-r,z);s.quadraticCurveTo(x+w,z,x+w,z+r);s.lineTo(x+w,z+d-r);s.quadraticCurveTo(x+w,z+d,x+w-r,z+d);s.lineTo(x+r,z+d);s.quadraticCurveTo(x,z+d,x,z+d-r);s.lineTo(x,z+r);s.quadraticCurveTo(x,z,x+r,z);const g=new THREE.ExtrudeGeometry(s,{depth:h,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:.14,bevelThickness:.12});const o=mesh(g,color,scene,[0,y,0]);o.rotation.x=-Math.PI/2;return o;}
const ground=mesh(new THREE.PlaneGeometry(300,300),'#f6f1e7',scene,[0,-.61,0]);ground.rotation.x=-Math.PI/2;ground.castShadow=false;
roundedBlock(16,.45,30,1.3,'#d6d8bb',-.45);
roundedBlock(14.8,.11,28.8,1,'#b7c78f',.02);
for(let i=0;i<12;i++)box(scene,i%2?'#659575':'#73a481',[0,.19,-9.5+i*1.7],[13.2,.025,1.7]);
box(scene,'#e0e6bb',[0,.205,-11.8],[13.2,.035,3]);
box(scene,'#bccd96',[0,.205,12.1],[13.2,.035,2.3]);
for(const x of [-6.7,6.7])box(scene,'#f9f6d8',[x,.23,0],[.1,.02,26.8]);
for(let z=-10;z<=10;z+=2){box(scene,'#edf0ce',[0,.23,z],[13.4,.02,.06]);for(const x of [-2.5,2.5])box(scene,'#edf0ce',[x,.24,z+1],[.32,.02,.06]);}
box(scene,'#f5dc85',[0,.25,-10.2],[13.4,.025,.17]);
const endText=textPlane(scene,'T O U C H D O W N','#6f895e',[0,.26,-11.8],10.6,1.7,57);endText.rotation.x=-Math.PI/2;
for(const z of [-6,-2,2,6])for(const x of [-5.7,5.7]){const t=textPlane(scene,String(10+(z+6)*2.5),'#f2f1d4',[x,.26,z],.65,.9,160);t.rotation.x=-Math.PI/2;if(x>0)t.rotation.z=Math.PI;}
// Small, welcoming toy stadium: planted borders, fans, bunting and a goalpost.
for(const sign of [-1,1]){
  for(let row=0;row<2;row++){box(scene,'#e2d8be',[sign*(9+row*.75),.1+row*.5,-1],[1.15,.45,18]);
    for(let i=0;i<12;i++){const x=sign*(9+row*.75),z=-9+i*1.45;const colors=['#d48268','#f0d59b','#81998c','#f4e4c3','#c1a8ad'];const color=colors[(i+row*2+(sign+1))%colors.length];ball(scene,color,[x,.8+row*.5,z],[.27,.35,.27]);ball(scene,'#e8bf96',[x,1.22+row*.5,z],[.23,.24,.23]);}}
  for(let i=0;i<5;i++){const x=sign*11.9,z=-11+i*5;capsule(scene,'#b3a48a',[x,.5,z],.13,1.1);ball(scene,i%2?'#9cab86':'#b7bf94',[x,1.6,z],[.95,1.15,.9]);}
  for(const z of [-12,10]){capsule(scene,'#bcae8d',[sign*8.3,1.6,z],.07,3);const flag=mesh(new THREE.PlaneGeometry(.9,.5),'#cc8068',scene,[sign*8.3+.4,2.8,z]);flag.rotation.y=.25;}
}
const post=new THREE.Group();scene.add(post);capsule(post,'#d8b461',[0,2,-13.6],.1,3.6);box(post,'#d8b461',[0,3.8,-13.6],[5,.16,.16]);for(const x of [-2.4,2.4])capsule(post,'#d8b461',[x,5.1,-13.6],.08,2.5);
for(const z of [-10.1,10.3])for(const x of [-6.65,6.65])box(scene,'#d78058',[x,.48,z],[.22,.5,.22]);
// Rounded articulated character. All parts are real 3D geometry.
function character({jersey='#aa4334',pants='#eadac0',helmet='#deb35b',skin='#e8b88e',number='13',hair='#5b3929',size=1}={}){
  const root=new THREE.Group();scene.add(root);root.scale.setScalar(size);
  helmet=new THREE.MeshPhysicalMaterial({color:helmet,roughness:.34,metalness:.04,clearcoat:.4,clearcoatRoughness:.3});
  const contactCanvas=document.createElement('canvas');contactCanvas.width=contactCanvas.height=64;
  const sc=contactCanvas.getContext('2d'),gradient=sc.createRadialGradient(32,32,2,32,32,32);
  gradient.addColorStop(0,'rgba(25,37,22,.45)');gradient.addColorStop(.5,'rgba(25,37,22,.16)');gradient.addColorStop(1,'rgba(25,37,22,0)');
  sc.fillStyle=gradient;sc.fillRect(0,0,64,64);
  const shadow=mesh(new THREE.PlaneGeometry(2.7,2.1),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(contactCanvas),transparent:true,depthWrite:false}),root,[0,.016,0]);shadow.rotation.x=-Math.PI/2;shadow.castShadow=false;

  const body=new THREE.Group();root.add(body);
  const torso=ball(body,jersey,[0,1.53,0],[.72,.65,.44]);
  ball(body,jersey,[-.65,1.75,0],[.36,.35,.39]);ball(body,jersey,[.65,1.75,0],[.36,.35,.39]);
  ball(body,'#eee2c3',[0,1.04,0],[.56,.16,.4]);
  const front=textPlane(body,number,'#fff4cf',[0,1.55,.444],.66,.65,175);
  const rear=textPlane(body,number,'#fff4cf',[0,1.52,-.444],.66,.65,175);rear.rotation.y=Math.PI;
  const head=new THREE.Group();head.position.y=2.69;body.add(head);
  ball(head,skin,[0,0,0],[.85,.87,.77]);
  for(const x of [-.83,.83])ball(head,skin,[x,-.05,0],[.15,.22,.16]);
  const cap=mesh(new THREE.SphereGeometry(1,32,20,0,Math.PI*2,0,Math.PI*.43),helmet,head,[0,.02,-.07],[.98,.98,.94]);
  for(const x of [-.86,.86])ball(head,helmet,[x,-.02,-.14],[.14,.42,.55]);
  tube(head,[[-.9,.25,.25],[-.65,.48,.67],[0,.56,.83],[.65,.48,.67],[.9,.25,.25]],.065,helmet);
  // The facemask and ear pads read as football equipment at playing distance.
  tube(head,[[-.86,-.13,.25],[-.77,-.42,.76],[0,-.48,1.0],[.77,-.42,.76],[.86,-.13,.25]],.04,'#675f4e');
  tube(head,[[-.78,-.06,.65],[0,-.1,.97],[.78,-.06,.65]],.032,'#675f4e');
  for(const side of [-1,1]){tube(head,[[side*.59,-.09,.85],[side*.51,-.45,.9]],.03,'#675f4e');ball(head,'#fff1d2',[side*.91,-.12,-.02],[.1,.19,.2]);}
  ball(head,'#fff4df',[0,-.62,.64],[.26,.1,.12]);
  // White helmet stripe and tiny brown curls peeking out.
  tube(head,[[0,.99,-.1],[0,.9,.36],[0,.65,.7]],.058,'#f9efd5');
  for(let i=0;i<4;i++)ball(head,hair,[-.49+i*.26,.44+Math.sin(i)*.06,.66],[.2,.19,.16]);
  for(const side of [-1,1]){
    ball(head,'#fff9ed',[side*.31,.02,.681],[.177,.213,.087]);
    ball(head,'#30281f',[side*.30,.025,.76],[.105,.147,.048]);
    ball(head,'#ffffff',[side*.30-.025,.085,.806],[.029,.04,.018]);
    const brow=ball(head,hair,[side*.31,.27,.731],[.19,.049,.035]);brow.rotation.z=-side*.13;
    ball(head,'#dd947e',[side*.51,-.22,.644],[.16,.075,.025]);
  }
  ball(head,skin,[0,-.13,.79],[.115,.13,.12]);
  tube(head,[[-.17,-.35,.699],[0,-.4,.735],[.17,-.35,.699]],.025,'#714936');
  const arms=[];for(const side of [-1,1]){const p=new THREE.Group();p.position.set(side*.72,1.78,0);body.add(p);capsule(p,jersey,[0,-.15,0],.19,.27);capsule(p,skin,[0,-.47,0],.145,.25);ball(p,'#fff0cd',[0,-.65,.01],[.19,.2,.2]);arms.push(p);}
  const legs=[];for(const side of [-1,1]){
    const p=new THREE.Group();p.position.set(side*.31,.97,0);body.add(p);capsule(p,pants,[0,-.23,0],.23,.24);
    const knee=new THREE.Group();knee.position.y=-.46;p.add(knee);capsule(knee,'#f5edda',[0,-.18,0],.155,.22);
    const foot=new THREE.Group();foot.position.y=-.44;knee.add(foot);ball(foot,'#fff7e8',[0,.06,.1],[.225,.13,.32]);box(foot,'#8f4235',[0,-.045,.12],[.39,.055,.49]);
    for(const xx of [-.12,.12])for(const zz of [-.03,.27])box(foot,'#423c31',[xx,-.08,zz],[.065,.06,.07]);
    p.userData={knee,foot};legs.push(p);
  }
  const football=new THREE.Group();body.add(football);football.position.set(.63,1.35,.4);football.rotation.z=-.25;
  ball(football,'#825038',[0,0,0],[.22,.4,.22]);for(const yy of [-.25,.25]){const ring=mesh(new THREE.TorusGeometry(.15,.025,6,20),'#f5e5c6',football,[0,yy,0]);ring.rotation.x=Math.PI/2;}
  for(let i=0;i<4;i++)box(football,'#fff0ce',[0,-.13+i*.08,.216],[.12,.025,.018]);
  return {root,body,head,arms,legs,football,phase:0,face:0,lean:0};
}
const hodu=character();hodu.root.position.set(0,.25,6);
const blocker=character({jersey:'#bc5948',number:'72',skin:'#bd855e',size:.88});blocker.football.visible=false;
const defenders=[character({jersey:'#698d89',pants:'#e9dfc4',helmet:'#b3c6b8',number:'04',skin:'#d59d74',size:.9}),character({jersey:'#698d89',pants:'#e9dfc4',helmet:'#b3c6b8',number:'21',skin:'#9c694d',size:.92})];
defenders.forEach(d=>{d.football.visible=false;d.velocity=new THREE.Vector2();d.stumble=0;});
const ring=mesh(new THREE.RingGeometry(.9,1.02,48),new THREE.MeshBasicMaterial({color:'#fff6ce',side:THREE.DoubleSide,transparent:true,opacity:.9}),scene,[0,.28,6]);ring.rotation.x=-Math.PI/2;ring.castShadow=false;
const particles=[];let seed=13;function rand(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;}
for(let i=0;i<80;i++){const o=box(scene,['#db7961','#f0cf70','#8ca984','#fff0cd'][i%4],[0,-10,0],[.09,.19,.045]);o.visible=false;o.castShadow=false;particles.push({o,v:new THREE.Vector3(),spin:rand()*8});}
let state='intro', mode='demo',time=0,absolute=0,paused=false,boost=1,burst=false,won=false,ready=false;
let match=createMatch(), tackleTime=0, impact=0, lastFootstep=0;
let viewSize=10,camTarget=new THREE.Vector3(),camPos=new THREE.Vector3();
const keys=new Set(),stick=new THREE.Vector2();let touchBoost=false;
let audio=null, soundOn=false;
function tone(freq,duration=.1,type='sine',vol=.035){if(!soundOn)return;audio??=new (window.AudioContext||window.webkitAudioContext)();audio.resume();const o=audio.createOscillator(),g=audio.createGain();o.type=type;o.frequency.value=freq;g.gain.setValueAtTime(vol,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+duration);o.connect(g).connect(audio.destination);o.start();o.stop(audio.currentTime+duration);}
function cheer(){[523,659,784,1047].forEach((f,i)=>setTimeout(()=>tone(f,.25,'triangle',.055),i*110));}
function show(selector,yes){$(selector).classList.toggle('hidden',!yes);}
function cue(message){$('#cue').textContent=message;}
function resetActors(){match=createMatch();impact=0;tackleTime=0;burst=false;touchBoost=false;for(const c of [hodu,blocker,...defenders]){c.body.rotation.set(0,0,0);c.body.position.set(0,0,0);c.phase=0;} hodu.root.position.set(0,.25,8);hodu.root.rotation.set(0,Math.PI,0);hodu.body.rotation.set(0,0,0);hodu.face=Math.PI;hodu.lean=0;blocker.root.position.set(match.blocker.x,.25,match.blocker.z);blocker.face=0;defenders.forEach((d,i)=>d.root.position.set(match.defenders[i].x,.25,match.defenders[i].z));for(const d of defenders){d.velocity.set(0,0);d.stumble=0;d.root.rotation.z=0;}}
function intro(){blocker.root.visible=false;defenders.forEach(d=>d.root.visible=false);state='intro';paused=false;keys.clear();time=0;won=false;resetActors();hodu.root.position.set(0,.25,6);hodu.face=0;hodu.root.rotation.y=0;show('#intro',true);show('#nameplate',true);for(const s of ['#hud','#controls','#cue','#result','#back','#pause'])show(s,false);particles.forEach(p=>p.o.visible=false);$('#pause').textContent='Ⅱ';}
function start(nextMode){blocker.root.visible=true;defenders.forEach(d=>d.root.visible=true);mode=nextMode;state='running';paused=false;time=0;boost=1;won=false;resetActors();keys.clear();stick.set(0,0);show('#intro',false);show('#nameplate',false);show('#result',false);show('#hud',true);show('#cue',true);show('#controls',mode==='play');show('#back',true);show('#pause',true);$('#mode-label').textContent=mode==='demo'?'15-SECOND LITTLE ADVENTURE':'YOUR FIRST TOUCHDOWN';$('#goal-label').textContent='공을 들고 끝 구역으로!';$('#pause').textContent='Ⅱ';cue(mode==='demo'?'호두의 첫 출전. 같이 응원해줘!':'앞쪽 TOUCHDOWN 구역까지 달려봐!');particles.forEach(p=>p.o.visible=false);tone(440,.12);}
function celebrate(){if(won)return;won=true;cheer();for(const p of particles){p.o.visible=true;p.o.position.copy(hodu.root.position).add(new THREE.Vector3((rand()-.5)*4,2+rand()*4,(rand()-.5)*3));p.v.set((rand()-.5)*3,2+rand()*4,(rand()-.5)*3);}cue('TOUCHDOWN! 호두가 해냈어! +6');$('#goal-label').textContent='호두의 첫 터치다운!';if(mode==='play'){state='celebrating';time=0;show('#controls',false);show('#hud',false);}}
function finish(success){state='result';hodu.face=0;hodu.body.rotation.z=0;won=success;show('#hud',false);show('#controls',false);show('#cue',false);show('#pause',false);show('#result',true);$('#result-kicker').textContent=success?'FIRST OF MANY':'EVERY ROOKIE STARTS SOMEWHERE';$('#result-title').textContent=success?'Touchdown!':'One more try?';$('#result-copy').textContent=success?'해냈다! 호두의 첫 터치다운.':match.outcome==='tackle'?'수비에게 잡혔어. 몸을 낮추는 순간, 옆으로 피해봐!':'시간이 다 됐어. 빈틈에서 가속해봐!';show('#reward',success);}
$('#watch').onclick=()=>start('demo');$('#play').onclick=()=>start('play');$('#again').onclick=()=>start('play');$('#rewatch').onclick=()=>start('demo');$('#back').onclick=intro;
function pauseToggle(){if(!['running','celebrating','tackled'].includes(state))return;paused=!paused;$('#pause').textContent=paused?'▶':'Ⅱ';$('#pause').setAttribute('aria-label',paused?'계속하기':'일시 정지');}
$('#pause').onclick=pauseToggle;
$('#sound').onclick=()=>{soundOn=!soundOn;$('#sound span').textContent=soundOn?'ON':'OFF';$('#sound').setAttribute('aria-label',soundOn?'소리 끄기':'소리 켜기');if(soundOn)tone(660,.1);};
addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space'].includes(e.code))e.preventDefault();keys.add(e.code);if(e.code==='Escape')pauseToggle();});addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>{keys.clear();stick.set(0,0);touchBoost=false;if(state==='running'||state==='celebrating'||state==='tackled'){paused=true;$('#pause').textContent='▶';}});
const stickEl=$('#stick');let pointer=null;
function moveStick(e){const r=stickEl.getBoundingClientRect();stick.set((e.clientX-r.left-r.width/2)/34,(e.clientY-r.top-r.height/2)/34);if(stick.length()>1)stick.normalize();$('#stick-knob').style.transform=`translate(${stick.x*27}px,${stick.y*27}px)`;}
stickEl.addEventListener('pointerdown',e=>{pointer=e.pointerId;stickEl.setPointerCapture(e.pointerId);moveStick(e);});stickEl.addEventListener('pointermove',e=>{if(pointer===e.pointerId)moveStick(e);});
function releaseStick(){pointer=null;stick.set(0,0);$('#stick-knob').style.transform='';}stickEl.addEventListener('pointerup',releaseStick);stickEl.addEventListener('pointercancel',releaseStick);
$('#boost').addEventListener('pointerdown',e=>{touchBoost=true;e.currentTarget.setPointerCapture(e.pointerId);});for(const type of ['pointerup','pointercancel'])$('#boost').addEventListener(type,()=>touchBoost=false);
function resize(){renderer.setSize(innerWidth,innerHeight);projection();}function projection(){const aspect=innerWidth/innerHeight;camera.left=-viewSize*aspect/2;camera.right=viewSize*aspect/2;camera.top=viewSize/2;camera.bottom=-viewSize/2;camera.updateProjectionMatrix();}addEventListener('resize',resize);
function animateCharacter(c,dt,speed,celebrating=false){
  // Longer strides lower the cadence without slowing the runner itself.
  // Stance span / stance duration equals actual speed, avoiding treadmill feet.
  const a=clamp(speed/.8,0,1);
  const cycleDistance=1.6+.3*clamp(speed/3.8,0,1)+.45*clamp((speed-3.8)/2.3,0,1);
  const stanceShare=.8/cycleDistance;
  c.phase+=dt*speed/(cycleDistance*c.root.scale.x)*Math.PI*2;
  const swing=Math.sin(c.phase);
  // Keep the hips low and steady instead of bobbing twice on every stride.
  c.body.position.y=-.065*a;
  c.body.rotation.x=lerp(c.body.rotation.x,speed>0?-.08:0,1-Math.exp(-dt*10));
  for(let i=0;i<2;i++){
    const phase=((c.phase/(Math.PI*2)+i*.5)%1+1)%1;
    const stance=phase<stanceShare,part=stance?phase/stanceShare:(phase-stanceShare)/(1-stanceShare);
    // A low recovery arc, with a smooth change of direction at toe-off/contact.
    const recovery=part*part*(3-2*part);
    const fz=(stance?lerp(.4,-.4,part):lerp(-.4,.4,recovery))*a;
    const fy=.12+(stance?0:Math.sin(part*Math.PI)**2*.09*a);
    const vertical=.97+c.body.position.y-fy,distance=clamp(Math.hypot(fz,vertical),.2,.899),base=-Math.atan2(fz,vertical);
    const thigh=base-Math.acos(clamp((.46*.46+distance*distance-.44*.44)/(2*.46*distance),-1,1));
    const knee=Math.PI-Math.acos(clamp((.46*.46+.44*.44-distance*distance)/(2*.46*.44),-1,1));
    c.legs[i].rotation.x=thigh;c.legs[i].userData.knee.rotation.x=knee;
    c.legs[i].userData.foot.rotation.x=-thigh-knee-c.body.rotation.x;
  }
  c.arms[0].rotation.x=-swing*.46*a-.25;c.arms[1].rotation.x=c.football.visible?-.82:swing*.46*a-.25;
  c.arms[1].rotation.z=c.football.visible?-.25:0;c.arms[0].rotation.z=.06;
  c.head.rotation.z=0;c.head.rotation.x=-c.body.rotation.x*.4;
  c.root.rotation.y+=Math.atan2(Math.sin(c.face-c.root.rotation.y),Math.cos(c.face-c.root.rotation.y))*(1-Math.exp(-dt*14));
  if(celebrating){
    c.body.rotation.set(0,0,0);c.arms[0].rotation.z=-2.4;c.arms[1].rotation.z=2.2;c.arms[0].rotation.x=-.25;c.arms[1].rotation.x=-.25;
    c.body.position.y=reduced?0:Math.max(0,Math.sin(absolute*5))*.28;c.head.rotation.z=Math.sin(absolute*5)*.08;c.football.position.set(1.07,2.15,.4);
  }else c.football.position.set(.58,1.3,.49);
}
function playerInput(){return {x:(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0)+stick.x,z:(keys.has('KeyS')||keys.has('ArrowDown')?1:0)-(keys.has('KeyW')||keys.has('ArrowUp')?1:0)+stick.y,boost:keys.has('Space')||touchBoost};}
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
  if(mode==='demo'&&won){animateCharacter(hodu,dt,0,true);hodu.face=0;if(time>=15)finish(true);return;}
  if(time<.7){syncActors(dt);cue('READY… 수비와 빈 공간을 봐.');return;}
  stepMatch(match,mode==='demo'?demoInput(match):playerInput(),dt);burst=match.burst;boost=match.boost;syncActors(dt);
  $('#boost-meter i').style.width=`${boost*100}%`;$('#goal-label').textContent=`끝 구역까지 ${Math.max(0,Math.ceil(match.hero.z+10.3))}야드`;
  if(match.outcome==='touchdown'){celebrate();return;}
  if(match.outcome==='tackle'){state='tackled';tackleTime=0;impact=1;const contact=match.defenders.find(d=>d.id===match.contact);hodu.face=Math.atan2(contact.x-match.hero.x,contact.z-match.hero.z);hodu.root.rotation.y=hodu.face;show('#controls',false);cue('태클! 접촉한 자리에서 플레이 종료.');$('#goal-label').textContent='수비에게 잡혔어';tone(100,.18,'triangle',.07);return;}
  if(match.outcome==='timeout'){finish(false);return;}
  const danger=match.defenders.some(d=>d.phase==='windup');
  cue(danger?'수비가 몸을 낮췄어. 지금 방향을 바꿔!':match.dodges?'따돌렸다! 끝 구역으로 달려!':match.hero.z<3?'틈으로 꺾어! 수비는 바로 돌지 못해.':'동료가 수비를 막고 있어. 옆으로 돌아가!');
  const stepIndex=Math.floor(hodu.phase/Math.PI);if(stepIndex!==lastFootstep&&Math.hypot(match.hero.vx,match.hero.vz)>.5){lastFootstep=stepIndex;tone(75,.035,'triangle',.022);}
}
function tackleStep(dt){
  tackleTime+=dt;impact=Math.max(0,1-tackleTime*4);
  const t=clamp((tackleTime-.1)/.6,0,1),ease=t*t*(3-2*t);
  hodu.body.rotation.x=ease*.65;hodu.body.rotation.z=.2*ease;hodu.body.position.y=-.25*ease;hodu.head.rotation.x=.18*ease;hodu.arms[0].rotation.x=-1.1;hodu.arms[1].rotation.x=-.8;
  const tackler=defenders[match.defenders.findIndex(d=>d.id===match.contact)];
  if(tackler){tackler.face=Math.atan2(hodu.root.position.x-tackler.root.position.x,hodu.root.position.z-tackler.root.position.z);tackler.root.rotation.y=tackler.face;tackler.arms.forEach(a=>a.rotation.x=-1.4);tackler.body.rotation.x=-.04;}
  if(tackleTime>1.45)finish(false);
}
function updateCamera(dt){const mobile=innerWidth<580;const close=state==='intro'||(state==='result'&&won)||state==='celebrating'||(mode==='demo'&&won);let desiredSize;
  if(close){const p=hodu.root.position;const offsetX=mobile?0:-2.65;camTarget.set(p.x+offsetX,p.y+(mobile?1.0:1.4),p.z);camPos.copy(camTarget).add(new THREE.Vector3(4.7,4.4,11));desiredSize=mobile?10.2:8.5;if(state==='intro'&&mobile){camTarget.y=1.0;camPos.copy(camTarget).add(new THREE.Vector3(4,4.2,11));}}
  else{const p=hodu.root.position;camTarget.set(p.x*.28,.5,clamp(p.z-3,-6.5,4));camPos.copy(camTarget).add(new THREE.Vector3(4,18,21));desiredSize=mobile?25:19;if(burst&&!reduced)desiredSize+=1.1;}
  const s=ready?1-Math.exp(-dt*(reduced?20:3)):1;camera.position.lerp(camPos,s);camera.userData.target??=camTarget.clone();camera.userData.target.lerp(camTarget,s);camera.lookAt(camera.userData.target);if(impact&&!reduced)camera.position.x+=Math.sin(absolute*90)*impact*.07;viewSize=lerp(viewSize,desiredSize,s);projection();}
let previous=performance.now();
function frame(now){requestAnimationFrame(frame);const dt=Math.min((now-previous)/1000,.04);previous=now;if(!paused){absolute+=dt;if(state==='running'){time+=dt;runStep(dt);$('#timer').textContent=Math.max(0,15-time).toFixed(1);$('#progress-bar').style.width=`${clamp((8-hodu.root.position.z)/18.3,0,1)*100}%`;}else if(state==='tackled'){tackleStep(dt);}else if(state==='celebrating'){time+=dt;hodu.face=0;animateCharacter(hodu,dt,0,true);if(time>2.4)finish(true);}else if(state==='intro'||won){animateCharacter(hodu,dt,0,state==='result'&&won);}for(const p of particles)if(p.o.visible){p.v.y-=dt*2;p.o.position.addScaledVector(p.v,dt);p.o.rotation.x+=dt*p.spin;p.o.rotation.z+=dt*2;if(p.o.position.y<.25)p.o.visible=false;}ring.position.set(hodu.root.position.x,.28,hodu.root.position.z);ring.scale.setScalar(1+Math.sin(absolute*2)*.025);updateCamera(dt);}renderer.render(scene,camera);if(!ready){ready=true;$('#loading').classList.add('hidden');}}
intro();resize();requestAnimationFrame(frame);
window.addEventListener('error',()=>{if(!ready){$('#loading').classList.add('hidden');$('#error').classList.remove('hidden');}});
