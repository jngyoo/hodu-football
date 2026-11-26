// [I3-A1,I3-A3,I3-A4,I3-A6] Real page controllers with event-capable DOM/GPU stubs.
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import * as Three from '../../dist/vendor/three.module.js';
import * as Experience from '../../dist/experience.mjs';
import * as Team from '../../dist/team-match.mjs';
import * as Position from '../../dist/position-intro.mjs';
import * as Story from '../../dist/story-flow.mjs';
import * as Juke from '../../dist/juke-model.mjs';
import {passBallPosition} from '../../dist/receiving.mjs';
import {releaseLabel} from '../../dist/release.mjs';
import {YARD} from '../../dist/rules.mjs';
import {foundationStub} from './foundation-stub.mjs';
export function inputCueHarness(page='team',{search='',reduced=false,blockedStorage=false,savedHint=false,soundOn=false}={}){
 const elements=new Map(),listeners=new Map(),storage=new Map(),events=[];let nextFrame,now=0,enabled=soundOn,toggles=0;
 if(savedHint)storage.set('hodu-sound-hint-seen','1');
 const listen=(map,type,fn)=>map.set(type,[...(map.get(type)??[]),fn]);
 const fire=(map,type,event)=>{for(const fn of map.get(type)??[])fn(event);};
 const ctx={fillRect(){},fillText(){},createRadialGradient:()=>({addColorStop(){}})};
 function node(tagName='DIV'){
  const classes=new Set(),handlers=new Map();
  return {tagName,handlers,children:[],style:{},attrs:{},dataset:{},hidden:false,value:'',textContent:'',innerHTML:'',
   classList:{add:k=>classes.add(k),remove:k=>classes.delete(k),contains:k=>classes.has(k),toggle(k,on){if(on??!classes.has(k))classes.add(k);else classes.delete(k);}},
   appendChild(n){this.children.push(n);},prepend(){},remove(){},setAttribute(k,v){this.attrs[k]=v;},getAttribute(k){return this.attrs[k];},setPointerCapture(id){this.captured=id;},focus(){},closest(){return null;},querySelector(){return null;},querySelectorAll(){return [];},getContext:()=>ctx,
   getBoundingClientRect:()=>({top:450,left:0,width:900,height:250,bottom:700,right:900}),
   addEventListener(type,fn){listen(handlers,type,fn);},click(){this.onclick?.();}};
 }
 const html=readFileSync(new URL('../../dist/'+page+'.html',import.meta.url),'utf8');
 for(const match of html.matchAll(/<([a-z]+)[^>]*\bid="([^"]+)"[^>]*>/g)){const n=node(match[1].toUpperCase());n.hidden=/\bhidden\b/.test(match[0]);elements.set('#'+match[2],n);}
 const el=s=>{if(!elements.has(s))elements.set(s,node());return elements.get(s);};
 const directions=['up','left','down','right'].map(dir=>Object.assign(node('BUTTON'),{dataset:{dir}}));
 el('#tune-form').elements=[];
 const document={hidden:false,body:node(),querySelector:el,querySelectorAll:s=>s==='[data-dir]'?directions:[],createElement:tag=>node(tag.toUpperCase()),addEventListener:(t,fn)=>listen(listeners,t,fn)};
 const local={getItem(k){if(blockedStorage)throw Error('blocked');return storage.get(k)??null;},setItem(k,v){if(blockedStorage)throw Error('blocked');storage.set(k,v);}};
 const sound={setFrame(){},setScene(){},unlock(){},play(){},isEnabled:()=>enabled,setEnabled(v){enabled=v;},bind(){el('#sound').onclick=()=>{enabled=!enabled;toggles++;};}};
 class Renderer{constructor(){this.shadowMap={};this.domElement=node('CANVAS');}setPixelRatio(){}setSize(){}render(){}setViewport(){}setScissor(){}setScissorTest(){}clearDepth(){}}
 const sandbox={...foundationStub(events),...Experience,...Team,...Position,...Story,...Juke,passBallPosition,releaseLabel,YARD,sound,THREE:{...Three,WebGLRenderer:Renderer},document,HTMLButtonElement:class{},matchMedia:()=>({matches:reduced}),devicePixelRatio:1,innerWidth:900,innerHeight:640,performance:{now:()=>now},requestAnimationFrame:fn=>nextFrame=fn,addEventListener:(t,fn)=>listen(listeners,t,fn),localStorage:local,sessionStorage:local,location:{search,hash:'',assign(){}},URLSearchParams,URL,Blob,setTimeout(){},console};
 vm.createContext(sandbox);
 for(const file of ['characters.mjs','grounded-poses.mjs',...(page==='team'?['position-demo.mjs','journey.js']:['juke.js'])])vm.runInContext(readFileSync(new URL('../../dist/'+file,import.meta.url),'utf8').replace(/^import .*;\n/gm,'').replace(/^export /gm,''),sandbox,{filename:file});
 const g={elements,directions,storage,events,read:s=>vm.runInContext(s,sandbox),run:s=>vm.runInContext(s,sandbox),click:s=>el(s).onclick(),soundEnabled:()=>enabled,toggles:()=>toggles,
  frame(seconds=1/60){for(let i=0;i<Math.ceil(seconds*60);i++){now+=1000/60;nextFrame(now);}},
  key(code,type='keydown',repeat=false){fire(listeners,type,{code,repeat,target:document.body,preventDefault(){}});},
  pointer(dir,type='pointerdown',pointerId=1){fire(directions.find(n=>n.dataset.dir===dir).handlers,type,{pointerId,preventDefault(){}});},
  blur(){fire(listeners,'blur',{});},hide(){document.hidden=true;fire(listeners,'visibilitychange',{});}};
 g.frame();return g;
}
export function teamSnap(g){
 g.run('while(m.roleIntro)advancePositionIntro(m);continueTeamMatch(m);const h=getActor(m,"hodu");h.x=m.ready.x;h.z=m.ready.z;');
 for(let i=0;i<120&&g.read('m.phase')!=='snap';i++)g.frame();
 if(g.read('m.phase')!=='snap')throw Error('Expected a real formation-to-snap transition');
}
