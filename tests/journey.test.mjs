import {sound} from '../dist/audio.mjs';
import * as Experience from '../dist/experience.mjs';
import {releaseLabel} from '../dist/release.mjs';
// Real scene geometry and UI/controller integration, with DOM/GPU stubs.
// These checks do not substitute for desktop/mobile browser visual QA.
import {foundationStub} from './helpers/foundation-stub.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import * as Three from '../dist/vendor/three.module.js';
import * as T from '../dist/team-match.mjs';
import * as P from '../dist/position-intro.mjs';
import * as S from '../dist/story-flow.mjs';
import {passBallPosition} from '../dist/receiving.mjs';
import {YARD} from '../dist/rules.mjs';
function harness(width=1360,height=900,hash=''){
 const elements=new Map();let callback,now=0;
 const ctx={fillRect(){},fillText(){},createRadialGradient(){return {addColorStop(){}};}};
 function node(){const classes=new Set();return {children:[],style:{},attrs:{},textContent:'',innerHTML:'',dataset:{},classList:{toggle(k,on){if(on??!classes.has(k))classes.add(k);else classes.delete(k);},add:k=>classes.add(k),remove:k=>classes.delete(k),contains:k=>classes.has(k)},appendChild(el){this.children.push(el);},setAttribute(k,v){this.attrs[k]=v;},addEventListener(){},focus(){},closest(){return null;},getContext:()=>ctx,querySelectorAll:()=>[],getBoundingClientRect:()=>({top:450,left:0,width,height:250,bottom:700})};}
 const el=s=>{if(!elements.has(s))elements.set(s,node());return elements.get(s);};
 class Renderer{constructor(){this.shadowMap={};this.domElement=node();}setPixelRatio(){}setSize(){}render(){}setViewport(x,y,width,height){this.viewport={x,y,width,height};}setScissor(){}setScissorTest(){}clearDepth(){}}
 const sandbox={...foundationStub(),sound,...Experience,releaseLabel,createJukeAudio:()=>({unlock(){},play(){},isEnabled:()=>true,setEnabled(){}}),...T,...P,...S,passBallPosition,YARD,THREE:{...Three,WebGLRenderer:Renderer},document:{hidden:false,body:node(),querySelector:el,querySelectorAll:()=>[],createElement:node,addEventListener(){}},HTMLButtonElement:class{},matchMedia:()=>({matches:false}),devicePixelRatio:1,innerWidth:width,innerHeight:height,performance:{now:()=>now},requestAnimationFrame:fn=>callback=fn,addEventListener(){},sessionStorage:{getItem:()=>null,setItem(){}},location:{search:'',hash},URLSearchParams,console};
 vm.createContext(sandbox);
 for(const file of ['characters.mjs','grounded-poses.mjs','position-demo.mjs','journey.js']){const source=readFileSync(new URL('../dist/'+file,import.meta.url),'utf8').replace(/^import .*;\n/gm,'').replace(/^export /gm,'');vm.runInContext(source,sandbox,{filename:file});}
 return {read:s=>vm.runInContext(s,sandbox),run:s=>vm.runInContext(s,sandbox),elements,click:s=>el(s).onclick(),frame(){now+=1000/60;callback(now);},hidden:s=>el(s).classList.contains('hidden')};
}
for(const [width,height] of [[1360,900],[390,844]])test(`team renderer connects practice, growth comparison and pass at ${width}px`,()=>{
 const g=harness(width,height);g.frame();assert.equal(g.hidden('#position-intro'),false);
 g.run('while(m.roleIntro)advancePositionIntro(m);continueTeamMatch(m);');g.frame();assert.match(g.elements.get('#down-distance').textContent,/10야드/);
 g.run("m.phase='live';m.needsRelease=false;finishTeamPlay(m,-1,'tackle','rival')");g.frame();assert.equal(g.hidden('#play-note'),true);assert.equal(g.read('targetLine.visible'),false);
 g.run('m.clock=.6');g.frame();assert.match(g.elements.get('#down-distance').textContent,/1번째 기회/);assert.match(g.elements.get('#note-copy').textContent,/공은 아직 우리 팀에게/);
 g.click('#note-next');g.run("m.phase='live';finishTeamPlay(m,-20,'touchdown')");g.click('#note-next');g.click('#note-next');g.run("while(m.roleIntro)advancePositionIntro(m);m.phase='live';finishTeamPlay(m,20,'touchdown')");g.click('#note-next');g.frame();assert.equal(g.hidden('#training'),false);
 g.click('#train-speed');g.frame();g.click('#try-growth');g.frame();assert.equal(g.read('m.trial'),true);assert.equal(g.read('m.receiving'),null);
 g.run("m.phase='live';finishTeamPlay(m,-2,'tackle','rival')");g.click('#note-next');g.frame();assert.equal(g.hidden('#trial-result'),false);assert.equal(g.hidden('#trial-next'),false);
 g.click('#trial-next');g.frame();assert.equal(g.read('m.receiving.attempt'),1);assert.equal(g.read('attackArrow.visible'),false);assert.equal(g.read('openRing.visible'),false);assert.match(g.elements.get('#live-cue').textContent,/오른쪽 앞/);
});
test('failed pass draws its recorded path and coverage snapshot, then reveals retry hint',()=>{
 const g=harness();g.run("startReceiving(m);const h=getActor(m,'hodu');h.x=m.ready.x;h.z=m.ready.z;for(let i=0;i<300&&m.phase!=='live';i++)stepTeamMatch(m,{x:0,z:0},1/60);stepTeamMatch(m,{x:0,z:0},1/60);for(let i=0;i<1000&&m.phase==='live';i++)stepTeamMatch(m,{x:0,z:-1},1/60);");g.frame();
 assert.equal(g.hidden('#pass-review'),false);assert.equal(g.hidden('#note-next'),true);assert.match(g.elements.get('#review-route').attrs.d,/^M.+L/);assert.match(g.elements.get('#review-players').innerHTML,/>54</);
 assert.equal(g.elements.get('#review-blocked').attrs.visibility,'visible');g.run('m.clock=1.1');g.frame();assert.equal(g.hidden('#note-next'),false);g.click('#note-next');g.frame();assert.equal(g.read('openRing.visible'),true);assert.equal(g.read('attackArrow.visible'),false);
 assert.equal(g.read('openRing.position.x'),6);assert.equal(g.read('openRing.position.z'),-13);
});
test('team arrival acknowledges real evasion results and retains only experienced rule lessons',()=>{
 const data={version:18,stage:'team',learning:{seen:{stopped_play:true,first_down:false}},introSeconds:20,juke:{outcome:'finish',jukes:2,bestCombo:2,attempts:2,seconds:11}};
 const url=S.handoffURL(data),g=harness(1360,900,url.slice(url.indexOf('#')));g.frame();assert.match(g.elements.get('#intro-greeting').textContent,/2번/);assert.match(g.elements.get('#intro-greeting').textContent,/몬드/);assert.equal(g.read('m.learning.seen.stopped_play'),true);assert.equal(g.read('m.learning.seen.first_down'),undefined);assert.equal(g.read('m.stats.speed'),T.BASE.speed);
});

test('each arrival card connects greeting, position and demo without a second card sequence',()=>{
 const g=harness();g.frame();
 for(const [number,actor] of [['72','block'],['7','qb'],['13','hodu']]){
  assert.equal(g.hidden('#position-intro'),false);assert.equal(g.hidden('#story'),true);
  assert.equal(g.read('currentPositionIntro(m).actor'),actor);assert.match(g.elements.get('#intro-greeting').textContent,new RegExp(actor==='hodu'?'호두':actor==='block'?'몬드':'보리'));
  assert.match(g.elements.get('#experience-stage').textContent,/연습 · 동료와 함께/);g.click('#intro-next');g.frame();
 }
 assert.equal(g.hidden('#story'),false);assert.match(g.elements.get('#story-copy').textContent,/54번/);
 g.click('#story-next');g.frame();assert.equal(g.read('m.phase'),'formation');assert.equal(g.hidden('#position-intro'),true);
});
test('defense shows an interception target ahead of the visible ball carrier',()=>{
 const g=harness();g.run("m.drive=1;m.newDrive=true;formation(m);m.roleIntro=null;m.phase='live';m.needsRelease=false");g.frame();
 assert.equal(g.read('interceptRing.visible'),true);
 assert.ok(g.read('interceptRing.position.z>runner(m).z'));
 assert.match(g.elements.get('#live-cue').textContent,/파란 삼각형/);
 g.run("m.phase='result'");g.frame();assert.equal(g.read('interceptRing.visible'),false);
});
for(const width of [390,1360])test(`rival portrait remains above the dialogue at ${width}px`,()=>{
 const g=harness(width,844);g.run('while(m.roleIntro)advancePositionIntro(m)');g.frame();
 g.run('camera.updateMatrixWorld();models.rival.root.updateMatrixWorld(true)');
 const points=g.read("(()=>{const b=new THREE.Box3().setFromObject(models.rival.body);return [b.min.y,b.max.y].map(y=>{const a=getActor(m,'rival'),p=new THREE.Vector3(a.x,y,a.z).project(camera);return {x:(p.x+1)*innerWidth/2,y:(1-p.y)*innerHeight/2};})})()");
 for(const point of points){assert.ok(point.y>145&&point.y<450);assert.ok(point.x>20&&point.x<width-20);}
});

test('common pause freezes the whole team and the player ring stays on Hodu during defense',()=>{
 const g=harness();g.run("m.drive=1;m.newDrive=true;formation(m);m.roleIntro=null;m.phase='live';m.needsRelease=false;beginTeamRun(m)");g.frame();
 assert.equal(g.read('controlRing.position.x'),g.read("getActor(m,'hodu').x"));
 g.click('#experience-pause');const before=g.read('JSON.stringify(m.actors)');for(let i=0;i<120;i++)g.frame();assert.equal(g.read('JSON.stringify(m.actors)'),before);
 g.click('#experience-resume');g.frame();assert.notEqual(g.read('JSON.stringify(m.actors)'),before);
});

// [A5] Render every defender and its tag inside the clear formation area.
for(const [width,height] of [[1280,800],[900,640],[390,844]])test(`[A5] complete formation is framed at ${width}x${height}`,()=>{
 const g=harness(width,height);g.run('while(m.roleIntro)advancePositionIntro(m);continueTeamMatch(m);');g.frame();
 for(const id of ['rival','edge','safety']){
  const p=g.read(`(()=>{const a=getActor(m,'${id}'),v=new THREE.Vector3(a.x,2.8,a.z).project(camera);return {x:(v.x+1)*innerWidth/2,y:(1-v.y)*innerHeight/2};})()`);
  assert.ok(p.y>=(width<600?261:210)&&p.y<height-135,`${id}: ${JSON.stringify(p)}`); // [A5] 24px mobile tag plus clearance below the 241px situation banner.
  assert.equal(g.read(`tags.get('${id}').classList.contains('hidden')`),false);
 }
});

// [U10] A stopped ball and the next snap share a visible field reference.
for(const [width,height] of [[1280,800],[900,640],[390,844]])test(`[U10] retained progress stays visible between attempts at ${width}px`,()=>{
 const g=harness(width,height);g.run('while(m.roleIntro)advancePositionIntro(m);continueTeamMatch(m)');g.frame();
 for(const spot of [-1.2,-5.2,-6]){
  g.run(`m.phase='live';finishTeamPlay(m,${spot},'tackle','rival');m.clock=.6`);g.frame();
  assert.equal(g.read('centerLine.visible'),true);
  assert.equal(g.read('centerLine.position.z'),spot);
  const label=g.elements.get('#mini-position').textContent,line=g.elements.get('#mini-spot').attrs.d;
  assert.match(label,new RegExp(`\\n${Math.round((20+spot)/YARD)}야드`));
  g.click('#note-next');g.frame();
  assert.equal(g.read('m.rules.playStartZ'),spot);
  assert.equal(g.read("getActor(m,'block').z"),spot);
  assert.equal(g.read('centerLine.position.z'),spot);
  assert.equal(g.elements.get('#mini-position').textContent,label);
  assert.equal(g.elements.get('#mini-spot').attrs.d,line);
  assert.match(g.elements.get('#live-cue').textContent,/공은 파란 선/);
 }
 g.run('startGrowthTrial(m)');g.frame();assert.equal(g.hidden('#mini-position'),true);
});

// [C1-C3] Practice display does not consume extra rule-engine attempts.
test('[C1-C3] practice keeps four chips with one used at the attack result',()=>{
 const g=harness();g.run('while(m.roleIntro)advancePositionIntro(m);continueTeamMatch(m)');g.frame();
 assert.equal(g.elements.get('#down-distance').textContent,'1번째 기회 · 목표까지 10야드');
 g.run("m.phase='live';finishTeamPlay(m,-1,'tackle','rival');m.clock=.6");g.frame();
 assert.equal(g.hidden('#team-chances'),false);assert.equal((g.elements.get('#team-chances').innerHTML.match(/class="used"/g)||[]).length,1);
 assert.match(g.elements.get('#note-detail').textContent,/남은 기회 3번/);assert.match(g.elements.get('#note-copy').textContent,/파란 출발선을 옮겼어/);
 assert.equal(g.read('m.rules.chances'),3);assert.equal(g.read('m.rules.history.length'),1);
 // [U8-U9] Continuing really starts the next attempt, and a new first down refills the chips.
 g.click('#note-next');g.frame();assert.equal(g.read('m.drive'),0);assert.match(g.elements.get('#down-distance').textContent,/2번째 기회/);
 g.run("m.phase='live';finishTeamPlay(m,-5);m.clock=.6");g.frame();
 assert.match(g.elements.get('#down-distance').textContent,/기회 다시 4번/);assert.equal((g.elements.get('#team-chances').innerHTML.match(/class="used"/g)||[]).length,0);
});

// [E3-E7] Reintroductions and the recap use the existing match and replay paths.
test('[E3,E4,E6,E7] named teammates lead into a reachable recap',()=>{
 const g=harness();g.frame();assert.match(g.elements.get('#intro-copy').textContent,/보리\(쿼터백\)에게/);
 g.click('#intro-next');g.frame();assert.equal(g.elements.get('#intro-greeting').textContent,'루키 훈련에서 같이 뛴 보리야! 나는 쿼터백. 몬드가 보낸 공을 너한테 건네줄게.');assert.match(g.elements.get('#intro-cue').textContent,/^보리 ·/);
 g.click('#intro-next');g.click('#intro-next');g.frame();assert.match(g.elements.get('#story-copy').textContent,/또 만났네, 호두! 나 54번/);assert.match(g.elements.get('#story-copy').textContent,/잡혀도 기회가 남으면 계속/);
 g.run('startReceiving(m)');g.frame();assert.match(g.elements.get('#pass-heading').textContent,/엔드존 가까이 왔어. 이번엔 패스로 끝내자!/);
 g.run("m.receiving.caught=true;m.receiving.catchZ=-12;m.phase='receiving_done'");g.frame();assert.equal(g.hidden('#pass-result'),false);g.click('#day-recap-open');g.frame();assert.equal(g.hidden('#day-recap'),false);assert.equal(g.hidden('#pass-result'),true);assert.equal(g.read('m.phase'),'receiving_done');
 const html=readFileSync(new URL('../dist/team.html',import.meta.url),'utf8');for(const text of ['터치다운 = 엔드존 + 6점','태클로 전진이 멈추면 기회 끝','4번 안에 10야드','스냅 → 핸드오프','공격·수비 교대','핸드오프 vs 패스','응. 이번엔 우리 팀이랑.','처음부터 다시'])assert.ok(html.includes(text),text);
 assert.ok(html.includes('id="pass-again"'));assert.ok(html.includes('id="pass-replay"'));assert.ok(html.includes('id="recap-home" class="primary" href="./"'));
});

// [F4-F9] These messages depend on the actual side and ball holder.
test('[F4-F9] defense handoff, interception hint, result lesson and caught-pass goal',()=>{
 const g=harness();g.run("m.drive=1;m.newDrive=true;formation(m);m.roleIntro=null;m.phase='handoff'");g.frame();assert.equal(g.elements.get('#note-copy').textContent,'91번이 54번에게 건네는 중 · 받자마자 막으러 출발!');
 g.run("m.phase='live';m.awaitingRun=false;m.ballOwner='rival'");g.frame();assert.match(g.elements.get('#live-cue').textContent,/54번이 달려가는 방향 앞, 파란 삼각형으로 먼저 가서 몸을 부딪쳐봐./);assert.equal(g.elements.get('#experience-ball').textContent,'공 · 54번');assert.equal(g.read("tags.get('rival').innerHTML"),'<b>54번(공 든 상대)</b>');
 g.run("finishTeamPlay(m,20,'touchdown')");g.frame();assert.match(g.elements.get('#note-copy').textContent,/54번 옆으로 가면 늦어. 진행 방향 앞을 먼저 막아야 해./);
 g.run("m.phase='change'");g.frame();assert.equal(g.elements.get('#experience-ball').textContent,'공 · 상대 팀');
 g.run("startReceiving(m);m.phase='live';m.awaitingRun=false;m.receiving.caught=true");g.frame();assert.equal(g.elements.get('#experience-goal').textContent,'공을 받았어 · ↑ 엔드존까지!');
 g.run("m.receiving=null;m.phase='story';m.story=3");g.frame();assert.equal(g.elements.get('#experience-goal').textContent,'상대 팀을 만나봐');assert.equal(g.elements.get('#experience-control').textContent,'Enter · 공격 준비');
});

// [U7] The mobile demo gets the former blank header area without changing actors or rules.
test('[U7] mobile role demonstration fills the space between caption and card',()=>{
 const g=harness(390,844);g.frame();g.elements.get('#position-intro').getBoundingClientRect=()=>({top:368,left:12,width:366,height:464,bottom:832});g.frame();
 const view=g.read('renderer.viewport');assert.equal(view.height,246);assert.equal(view.y,488);
 assert.equal(g.read('m.rules.history.length'),0);assert.equal(g.read('m.matchSeconds'),0);
});
