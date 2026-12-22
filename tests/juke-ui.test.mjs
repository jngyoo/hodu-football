import * as Experience from '../dist/experience.mjs';
import {releaseLabel} from '../dist/release.mjs';
// Headless controller/scene tests: real Three.js geometry, stubbed DOM/GPU.
// No claim of rendered browser visual quality or perceived sound quality.
import {foundationStub} from './helpers/foundation-stub.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import * as Three from '../dist/vendor/three.module.js';
import * as S from '../dist/story-flow.mjs';
import * as J from '../dist/juke-model.mjs';
import {YARD} from '../dist/rules.mjs';
function harness({width=1360,height=900,reduced=false,blockedStorage=false,search='',hash=''}={}){
 const html=readFileSync(new URL('../dist/juke.html',import.meta.url),'utf8'),elements=new Map(),listeners=new Map(),storage=new Map(),sounds=[];let nextFrame,now=0,focused=null;
 const ctx={fillRect(){},fillText(){},createRadialGradient(){return {addColorStop(){}};}};
 function node(tagName='DIV'){const classes=new Set(),events=new Map();return {tagName,events,children:[],style:{},attrs:{},dataset:{},hidden:false,value:'',textContent:'',classList:{add:k=>classes.add(k),remove:k=>classes.delete(k),contains:k=>classes.has(k),toggle(k,on){if(on??!classes.has(k))classes.add(k);else classes.delete(k);}},appendChild(n){this.children.push(n);},remove(){},click(){this.onclick?.();},focus(){if(!this.disabled)focused=this;},setAttribute(k,v){this.attrs[k]=v;},setPointerCapture(){},addEventListener(k,fn){events.set(k,fn);},getContext:()=>ctx};}
 for(const match of html.matchAll(/<([a-z]+)[^>]*\bid="([^"]+)"[^>]*>/g)){const n=node(match[1].toUpperCase());n.hidden=/\bhidden\b/.test(match[0]);elements.set('#'+match[2],n);}
 const directions=['up','left','down','right'].map(dir=>{const n=node('BUTTON');n.dataset.dir=dir;return n;});
 const form=elements.get('#tune-form');form.elements=[...html.matchAll(/<(input|select)[^>]*name="([^"]+)"[^>]*>/g)].map(match=>Object.assign(node(match[1].toUpperCase()),{name:match[2]}));
 const document={hidden:false,body:node(),querySelector:s=>{assert.ok(elements.has(s),`HTML element ${s} exists`);return elements.get(s);},querySelectorAll:s=>s==='[data-dir]'?directions:[],createElement:tag=>node(tag.toUpperCase()),addEventListener:(name,fn)=>listeners.set(name,fn)};
 class Renderer{constructor(){this.shadowMap={};this.domElement=node('CANVAS');}setPixelRatio(){}setSize(){}render(){}}
 let enabled=true;const audio={setFrame(){},setScene(){},bind(){},unlock(){},play:(...args)=>sounds.push(args),setEnabled:v=>enabled=v,isEnabled:()=>enabled};
 const navigation=[];
 const sandbox={...foundationStub(),YARD,...Experience,releaseLabel,...J,...S,THREE:{...Three,WebGLRenderer:Renderer},sound:audio,document,matchMedia:()=>({matches:reduced}),devicePixelRatio:1,innerWidth:width,innerHeight:height,performance:{now:()=>now},requestAnimationFrame:fn=>nextFrame=fn,addEventListener:(name,fn)=>listeners.set(name,fn),localStorage:{getItem:k=>{if(blockedStorage)throw Error('blocked');return storage.get(k)??null;},setItem:(k,v)=>{if(blockedStorage)throw Error('blocked');storage.set(k,v);}},sessionStorage:{getItem:key=>{if(blockedStorage)throw Error('blocked');return storage.get(key)??null;},setItem(key,value){if(blockedStorage)throw Error('blocked');storage.set(key,value);}},location:{search,hash,assign:url=>navigation.push(url)},URLSearchParams,URL,Blob,setTimeout:()=>{},console};
 vm.createContext(sandbox);for(const file of ['characters.mjs','grounded-poses.mjs','juke.js'])vm.runInContext(readFileSync(new URL('../dist/'+file,import.meta.url),'utf8').replace(/^import .*;\n/gm,'').replace(/^export /gm,''),sandbox,{filename:file});
 const g={read:s=>vm.runInContext(s,sandbox),run:s=>vm.runInContext(s,sandbox),elements,directions,listeners,sounds,storage,navigation,focused:()=>focused,click:id=>elements.get(id).onclick(),frame(seconds=1/60){for(let i=0;i<Math.ceil(seconds*60);i++){now+=1000/60;nextFrame(now);}},key(code,type='keydown',repeat=false){listeners.get(type)({code,repeat,target:{tagName:'BODY'},preventDefault(){}});}};g.frame();return g;
}
for(const width of [1360,390])test(`experiment starts, moves, tackles and restarts at ${width}px`,()=>{
 const g=harness({width});assert.equal(g.read('m.phase'),'ready');assert.equal(g.elements.get('#welcome').hidden,false);g.click('#start');assert.equal(g.elements.get('#controls').hidden,false);
 g.key('ArrowUp');g.frame(1.5);assert.equal(g.read('m.outcome'),'tackle');assert.equal(g.read('session.runs.length'),1);assert.equal(g.read('commitRing.visible'),true);assert.equal(g.read('reviewLine.visible'),true);
 g.frame(.6);assert.equal(g.elements.get('#result').hidden,false);assert.match(g.elements.get('#result-title').textContent,/달려오는 길/);assert.equal(g.read('keys.size'),0);
 g.click('#restart');g.frame();assert.equal(g.read('m.phase'),'running');assert.equal(g.read('session.restarts.length'),1);assert.equal(g.read('m.hero.z'),14);assert.equal(g.read('commitRing.visible'),false);assert.equal(g.read('hero.football.visible'),true);
 assert.equal(g.read('defenders.length'),3);assert.ok(Math.abs(g.read('hero.body.rotation.x'))<.1);assert.ok(Math.abs(g.read('defenders[0].body.rotation.x'))<.1);
});
test('windup, committed plant and missed tackle use distinct actual model poses',()=>{
 const g=harness();g.click('#start');g.run("while(m.defenders[0].phase!=='windup')stepJuke(m,{z:-1},1/120)");g.frame();assert.ok(g.read('defenders[0].body.rotation.x')>.3);assert.equal(g.read('warningRings[0].visible'),true);
 g.run("while(m.defenders[0].phase!=='lunge')stepJuke(m,{z:-1},1/120)");g.frame();assert.equal(g.read('marks[0].visible'),true);assert.equal(g.read('warningRings[0].visible'),false);assert.ok(g.read('defenders[0].body.rotation.x')>1);
 g.run("m.defenders[0].phase='recover';m.defenders[0].clock=.8");g.frame();assert.ok(g.read('defenders[0].body.rotation.x')>1);assert.ok(g.read('new THREE.Box3().setFromObject(defenders[0].body).min.y')>=.139);
});
test('JUKE triggers one sound/flash event, slow motion and combo without duplicate character',()=>{
 const g=harness();g.click('#start');g.run("while(!m.jukes&&m.phase==='running'){const d=m.defenders[m.active];stepJuke(m,{z:-1,x:d?.encounter?.commit&&m.time-d.encounter.commit.sim>=.2?1:0},1/120)}");g.frame();assert.equal(g.read('m.jukes'),1);assert.equal(g.elements.get('#burst').textContent,'JUKE!');assert.equal(g.elements.get('#combo').textContent,'1 COMBO');assert.equal(g.sounds.filter(s=>s[0]==='juke').length,1);
 g.frame(.1);assert.equal(g.sounds.filter(s=>s[0]==='juke').length,1);assert.equal(g.read('defenders.length'),3);assert.equal(g.read('hero.root.visible'),true);
});
test('blur clears input and pauses until explicit resume',()=>{
 const g=harness();g.click('#start');g.key('ArrowUp');g.frame(.1);g.listeners.get('blur')();const z=g.read('m.hero.z');g.frame(1);assert.equal(g.read('m.hero.z'),z);assert.equal(g.read('paused'),true);
 g.click('#resume');g.frame(.1);assert.equal(g.read('m.hero.z'),z);g.key('ArrowUp','keydown',true);g.frame(.1);assert.equal(g.read('m.hero.z'),z);g.key('ArrowUp','keyup');g.key('ArrowUp');g.frame(.1);assert.ok(g.read('m.hero.z')<z);
});
test('pointer cancel releases lateral input and simultaneous touch directions combine',()=>{
 const g=harness();g.click('#start');const up=g.directions[0],right=g.directions[3],event=id=>({pointerId:id,preventDefault(){}});up.events.get('pointerdown')(event(1));right.events.get('pointerdown')(event(2));g.frame(.1);assert.ok(g.read('m.hero.x')>0);assert.ok(g.read('m.hero.z')<14);
 right.events.get('pointercancel')(event(2));up.events.get('pointerup')(event(1));g.frame(.2);assert.equal(g.read('m.hero.vx'),0);assert.equal(g.read('m.hero.vz'),0);
});
test('tuning freezes the encounter and applies auto-forward/feedback variant only to a new run',()=>{
 const g=harness();g.click('#start');g.key('ArrowUp');g.frame(.1);g.key('KeyT');const t=g.read('m.time');g.frame(.5);assert.equal(g.read('m.time'),t);
 const form=g.elements.get('#tune-form');form.elements.find(e=>e.name==='autoForward').value='true';form.elements.find(e=>e.name==='feedback').value='false';form.onsubmit({preventDefault(){},currentTarget:form});g.frame(.1);
 assert.equal(g.read('m.config.autoForward'),true);assert.equal(g.read('session.runs[0].outcome'),'aborted_for_tuning');assert.equal(g.read('session.restarts.length'),0);assert.ok(g.read('m.hero.z')<14);
 g.frame(2);assert.equal(g.read('m.outcome'),'tackle');assert.equal(g.read('commitRing.visible'),false);assert.equal(g.elements.get('#review-legend').hidden,true);assert.match(g.elements.get('#result-title').textContent,/다시 해볼까/);
});
test('reduced motion disables camera jitter and flash; blocked storage does not break play',()=>{
 const g=harness({reduced:true,blockedStorage:true});g.click('#start');g.key('ArrowUp');g.frame(1.5);assert.equal(g.read('m.outcome'),'tackle');assert.equal(g.elements.get('#impact-flash').style.opacity,0);assert.match(g.elements.get('#storage-note').textContent,/저장이 불가능/);
});
test('mobile failure camera keeps the committed-position marker above the result panel area',()=>{
 const g=harness({width:390,height:844});g.click('#start');g.key('ArrowUp');g.frame(2.5);
 const y=g.read("(-commitRing.position.clone().project(camera).y*.5+.5)");assert.ok(y<.5,`review marker vertical fraction ${y}`);
});
for(const width of [390,900,1280])test(`[U4] next defender remains discoverable between encounters at ${width}px`,()=>{
 const g=harness({width,height:844});g.click('#start');
 g.run("while(m.active===0&&m.phase==='running'){const d=m.defenders[0];stepJuke(m,{z:-1,x:d.encounter?.commit?1:0},1/120)}");g.frame(.5);
 assert.equal(g.read('m.active'),1);assert.equal(g.elements.get('#experience').hidden,true);
 assert.match(g.elements.get('#cue').textContent,/↑ 앞으로 계속 · 다음 수비는 21번/);
 const y=g.read("(()=>{const d=m.defenders[1];return (1-new THREE.Vector3(d.x,3.2,d.z).project(camera).y)*innerHeight/2})()");
 assert.ok(y>200&&y<600,`next defender head is below the compact HUD: ${y}`);
 g.run("m.active=2;m.hero.z=-14;m.defenders[2].phase='waiting'");g.frame();assert.match(g.elements.get('#cue').textContent,/54번/);
});
for(const blockedStorage of [false,true])test(`tackled player can continue into the team story without a win, storage blocked=${blockedStorage}`,()=>{
 const previous={version:18,stage:'juke',learning:{seen:{stopped_play:true}},introSeconds:24},hash=S.handoffURL(previous).split('#')[1];
 const g=harness({blockedStorage,hash:'#'+hash});g.click('#continue-story');assert.equal(g.navigation.length,0);
 g.click('#start');g.key('ArrowUp');g.frame(2);assert.equal(g.read('m.outcome'),'tackle');assert.equal(g.elements.get('#continue-story').hidden,false);g.click('#continue-story');g.click('#continue-story');
 assert.equal(g.navigation.length,1);assert.match(g.navigation[0],/^\.\/team\.html\?lab=1#story=/);
 const data=S.loadHandoff(()=>null,g.navigation[0].slice(g.navigation[0].indexOf('#')));assert.equal(data.learning.seen.stopped_play,true);assert.equal(data.juke.outcome,'tackle');assert.equal(data.juke.attempts,1);assert.equal(data.introSeconds,24);
});
test('successful evasion offers team progression; lab variant preserves isolated replay',()=>{
 const g=harness();g.click('#start');g.run("while(m.phase==='running'){const d=m.defenders[m.active],c=d?.encounter?.commit;const x=c&&m.time-c.sim>=.15?(m.active%2===0?1:-1):!d?.encounter&&Math.abs(m.hero.x)>.15?-Math.sign(m.hero.x):0;stepJuke(m,{x,z:-1},1/60);}");g.frame(.6);assert.equal(g.read('m.outcome'),'finish');g.click('#continue-story');assert.equal(g.navigation.length,1);
 const lab=harness({search:'?lab=1'});lab.click('#start');lab.key('ArrowUp');lab.frame(2);assert.equal(lab.elements.get('#continue-story').hidden,true);lab.click('#continue-story');assert.equal(lab.navigation.length,0);lab.key('Enter');assert.equal(lab.read('m.phase'),'running');
});

test('missed defender stays above grass, gets up and remains present after recovery',()=>{
 const g=harness();g.click('#start');
 for(const remaining of [.85,.7,.5,.25,.01]){
  g.run(`m.defenders[0].phase='recover';m.defenders[0].clock=${remaining};poseCharacter(defenders[0],m.defenders[0],0)`);
  assert.ok(g.read('new THREE.Box3().setFromObject(defenders[0].body).min.y')>=.139);
  assert.equal(g.read('defenders[0].root.visible'),true);
 }
 assert.ok(g.read('defenders[0].body.rotation.x')<.05);
 g.run("m.defenders[0].phase='done';poseCharacter(defenders[0],m.defenders[0],0)");
 assert.equal(g.read('defenders[0].root.visible'),true);assert.equal(g.read('defenders[0].body.rotation.x'),0);
 assert.ok(g.read('new THREE.Box3().setFromObject(defenders[0].body).max.y')>3);
});

test('shared pause and information menu stop evasion without changing the current run',()=>{
 const g=harness();g.click('#start');g.frame(.2);g.click('#experience-info');const before=g.read('m.time');g.frame(2);assert.equal(g.read('m.time'),before);
 g.click('#experience-close');g.frame(.1);assert.ok(g.read('m.time')>before);assert.equal(g.read('chapterAttempts'),0);
 assert.equal(g.read('playerRing.material.color.getHexString()'),'73ded0');
});

// [D1-D6] Camera and result behavior are story-only.
test('[D1,D3,D4,D5,D6,L3] cue stages, side camera and retry-first zero-evasion result',()=>{
 const g=harness({width:900,height:640});assert.equal(g.elements.get('#welcome-title').textContent,'달려드는 순간, 옆으로!');g.click('#start');
 g.run("while(m.defenders[0].phase!=='windup')stepJuke(m,{z:-1},1/120)");g.frame();assert.match(g.elements.get('#defender-cue').textContent,/달려들 준비/);
 const angle=g.read('Math.atan2(camera.position.x-look.x,camera.position.z-look.z)*180/Math.PI');assert.ok(angle>=15&&angle<=20);assert.equal(g.read('camera.position.y-look.y'),20);
 g.run("m.defenders[0].clock=.14");g.frame();assert.match(g.elements.get('#defender-cue').textContent,/곧 달려든다!/);
 g.run("while(m.defenders[0].phase!=='lunge')stepJuke(m,{z:-1},1/120)");g.frame();assert.equal(g.elements.get('#defender-cue').textContent,'지금 옆으로!');
 g.run("while(m.phase==='running')stepJuke(m,{z:-1},1/120)");g.frame(.6);assert.equal(g.focused(),g.elements.get('#restart'));assert.equal(g.elements.get('#continue-story').hidden,false);
 assert.match(g.elements.get('#result-stats').textContent,/^[0-9.]+야드 전진 · 수비 0\/3명 통과$/);g.key('Enter');assert.equal(g.read('m.phase'),'running');assert.equal(g.navigation.length,0);
});

test('[L3] story yardage measures forward gain, not lateral travel or elapsed time',()=>{
 const g=harness();g.click('#start');g.key('ArrowRight');g.frame(.4);g.key('ArrowRight','keyup');
 assert.equal(g.elements.get('#attempt').textContent,'0야드 전진');
 g.key('ArrowUp');g.frame(.4);g.key('ArrowUp','keyup');g.frame(.2);
 const gain=g.read('(COURSE.start-m.hero.z)/YARD');
 assert.ok(gain>0);assert.equal(g.elements.get('#attempt').textContent,`${Number(gain.toFixed(1))}야드 전진`);
 g.key('ArrowDown');g.frame(.8);g.key('ArrowDown','keyup');g.frame(.2);
 assert.ok(g.read('m.hero.z')>J.COURSE.start);assert.match(g.elements.get('#attempt').textContent,/야드 후퇴$/);
 const lab=harness({search:'?lab=1'});lab.click('#start');lab.key('ArrowUp');lab.frame(2);
 assert.match(lab.elements.get('#result-stats').textContent,/게임 [0-9.]+초$/,'isolated tuning lab keeps its timing metric');
});
