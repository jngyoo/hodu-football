import {sound} from '../dist/audio.mjs';
import * as Experience from '../dist/experience.mjs';
import {releaseLabel} from '../dist/release.mjs';
// Headless integration checks: real Three.js geometry + game loop, stubbed GPU/DOM.
// This verifies runtime/state wiring, not visual quality or browser rendering.
import {foundationStub} from './helpers/foundation-stub.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import * as S from '../dist/story-flow.mjs';
import * as Three from '../dist/vendor/three.module.js';
import {createMatch,stepMatch,demoInput} from '../dist/physics.mjs';
import {createGameOverview} from '../dist/game-overview.mjs';
import * as Training from '../dist/rookie-training.mjs';
import {createStage,LOCKER} from '../dist/rookie-stage.mjs';
import {ko,fill} from '../dist/rookie-copy.mjs';
import {createOnboarding,beginOnboarding,advanceOnboarding,stepOnboarding,onboardingView,attemptNumber,canSkipResult,PRACTICE_BALL,YARD,KICKOFF,kickoffBall,chooseCelebration} from '../dist/onboarding.mjs';
function harness({blockedStorage=false,connected=false,reduced=false,judge=false,saved=null}={}){
 const elements=new Map(),listeners=new Map();let callback,now=0;
 const ctx={fillRect(){},fillText(){},createRadialGradient(){return {addColorStop(){}};}};
 const element=key=>{if(!elements.has(key)){const set=new Set(),events=new Map();elements.set(key,{events,style:{},textContent:'',classList:{add:x=>set.add(x),remove:x=>set.delete(x),toggle(x,force){if(force===undefined? !set.has(x):force)set.add(x);else set.delete(x);},contains:x=>set.has(x)},appendChild(){},attrs:{},setAttribute(k,v){this.attrs[k]=v;},removeAttribute(k){delete this.attrs[k];},setPointerCapture(){},addEventListener(name,fn){events.set(name,fn);},getContext:()=>ctx});}return elements.get(key);};
 class Renderer{constructor(){this.shadowMap={};this.domElement={};}setPixelRatio(){}setSize(){}render(){} }
 const navigation=[],storage=new Map();
 const sandbox={...foundationStub(),sound,...Experience,releaseLabel,...S,...Training,createStage,LOCKER,ko,copyFill:fill,localStorage:{getItem:key=>key==='hodu-judge'&&judge?'1':null,setItem(){},removeItem(){}},location:{search:'',assign:url=>navigation.push(url)},sessionStorage:{getItem:key=>storage.get(key)??null,setItem(key,value){if(blockedStorage)throw Error('storage blocked');storage.set(key,value);}},THREE:{...Three,WebGLRenderer:Renderer},createMatch,stepMatch,demoInput,createOnboarding,beginOnboarding,advanceOnboarding,stepOnboarding,onboardingView,attemptNumber,canSkipResult,PRACTICE_BALL,YARD,KICKOFF,kickoffBall,chooseCelebration,document:{querySelector:element,createElement:()=>({getContext:()=>ctx})},matchMedia:()=>({matches:false}),devicePixelRatio:1,innerWidth:1360,innerHeight:900,performance:{now:()=>now},requestAnimationFrame:fn=>callback=fn,addEventListener:(name,fn)=>listeners.set(name,fn),window:{addEventListener(){}},setTimeout:()=>{},console};
 if(saved){const start=sandbox.startFoundation;sandbox.startFoundation=()=>{const f=start();f.progress.load=()=>({handoff:null,training:saved,milestones:{},updatedAt:1});return f;};sandbox.resumeButton=()=>element('#resume-story');element('#resume-story').hidden=false;}
 if(connected){
   sandbox.document.body={dataset:{story:'connected'}};
   sandbox.document.documentElement={clientWidth:1360,clientHeight:900};
   sandbox.matchMedia=()=>({matches:reduced});
   sandbox.createGameOverview=createGameOverview;
   element('#game-overview').dataset={};
   element('#overview-field').getBoundingClientRect=()=>({left:12,top:120,width:1336,height:620});
 }
 sandbox.introRecorder=()=>()=>{};vm.createContext(sandbox);const code=readFileSync(new URL('../dist/game.js',import.meta.url),'utf8').replace(/^import .*;\n/gm,'');vm.runInContext(code,sandbox);
 return {read:s=>vm.runInContext(s,sandbox),run:s=>vm.runInContext(s,sandbox),click:id=>element(id).onclick(),advance(seconds){for(let i=0;i<Math.ceil(seconds*60);i++){now+=1000/60;callback(now);}},elements,listeners,navigation,storage};
}
function startPractice(g){g.advance(4);g.click('#begin');g.advance(2);}
const press=(g,code)=>g.listeners.get('keydown')({code,preventDefault(){}});
const release=(g,code)=>g.listeners.get('keyup')({code});
function until(g,condition,seconds){
 for(let i=0;i<seconds*60&&!g.read(condition);i++)g.advance(1/60);
 assert.ok(g.read(condition),condition);
}
const SCENE_IDS=['hello','field','goal','kickoff','return','score','turn'],PART2_IDS=['aim','snap','down','renew'];
const scene=g=>g.elements.get('#game-overview').dataset.beat;
test('the opening never turns its own page, and leaving at any scene begins the identical unplayed story',()=>{
 let expected;
 for(const skipAt of [0,1,2,3,4,5,6,null]){
   const g=harness({connected:true}),observed=[];
   for(let i=0;i<SCENE_IDS.length;i++){
     observed.push(scene(g));
     press(g,'ArrowUp');g.advance(i===skipAt?.4:9);
     assert.equal(g.read('state'),'overview');
     assert.equal(scene(g),SCENE_IDS[i],'nine idle seconds stay on the same scene');
     assert.equal(g.storage.size,0);
     if(i===skipAt){g.click('#overview-skip');break;}
     g.click('#overview-next');
   }
   if(skipAt===null)assert.deepEqual(observed,SCENE_IDS);
   assert.equal(g.read('state'),'onboarding');
   assert.equal(g.read('onboarding.phase'),'tying');
   assert.equal(g.read('onboarding.metrics.totalSeconds'),0);
   assert.equal(g.read('keys.size+directionPointers.size'),0);
   assert.equal(g.read('hodu.root.visible&&teammate.root.visible&&!defenders[0].root.visible'),true,'Hodu and Bori, no defender');
   const events=g.read('foundationLog'),at=events.findIndex(e=>e.name==='overview_done'),done=events[at];
   assert.ok(events.slice(0,at).every(e=>e.name==='overview_scene'&&e.part===1),'the opening reports only its own scenes');
   assert.deepEqual([done.name,done.how,done.index,done.part],['overview_done',skipAt===null?'watched':'skipped',(skipAt??6)+1,1]);
   const snapshot=g.read('JSON.stringify([onboarding,camera.position,viewSize])');
   if(expected===undefined)expected=snapshot;
   else assert.equal(snapshot,expected);
   g.advance(1);
   assert.equal(g.read('onboarding.phase'),'greeting');
   assert.equal(g.read('onboarding.movedFor'),0);
 }
});
test('opening pages turn by key, tap and button, both ways, without leaking into play',()=>{
 const g=harness({connected:true}),key=(code,repeat=false,target)=>g.listeners.get('keydown')({code,repeat,target,preventDefault(){}});
 assert.equal(g.elements.get('#overview-next-label').textContent,'경기 보러 가기','the title card says what Next will show');
 assert.equal(g.elements.get('#overview-count').textContent,'1 / 7');
 key('ArrowRight');assert.equal(scene(g),'field');
 for(let i=0;i<20;i++)key('ArrowRight',true);
 assert.equal(scene(g),'field','a held key turns one page');
 key('Enter');assert.equal(scene(g),'goal');
 key('Space');assert.equal(scene(g),'kickoff');
 g.click('#overview-field');assert.equal(scene(g),'return');
 key('ArrowLeft');assert.equal(scene(g),'kickoff');
 g.click('#overview-back');assert.equal(scene(g),'goal');
 // A focused button keeps its own Enter; the page handler must not act twice.
 key('Enter',false,{closest:q=>q.includes('button')?{}:null});assert.equal(scene(g),'goal');
 for(let i=0;i<12;i++)g.click('#overview-back');
 assert.equal(scene(g),'hello');
 for(let i=0;i<6;i++)key('ArrowRight');
 assert.equal(scene(g),'turn');assert.equal(g.elements.get('#overview-next-label').textContent,'직접 해 보기');
 key('ArrowRight');assert.equal(g.read('state'),'onboarding');
 assert.equal(g.read('keys.size'),0);key('ArrowRight',true);assert.equal(g.read('keys.size'),0,'the page-turning key does not start Hodu running');
 assert.equal(g.read("foundationLog.find(e=>e.name==='overview_done').backs"),4);
});
test('each opening scene answers a question: Hodu asks first, then Bori answers and both react',()=>{
 const g=harness({connected:true}),text=id=>g.elements.get(id).textContent,el=id=>g.elements.get(id),shown=n=>el('#overview-line-'+n).classList.contains('shown');
 assert.equal(el('#overview-more').hidden,true,'the title card has no extra question');
 for(let i=0;i<3;i++)g.click('#overview-next');
 assert.equal(scene(g),'kickoff');
 assert.deepEqual([text('#overview-who-1'),text('#overview-text-1'),shown(1),shown(2)],['호두',ko('l0_kickoff_1'),true,false],'the question lands alone');
 assert.equal(text('#overview-emote-hodu'),'?');assert.equal(g.read("overview.mood('hodu')"),'ask');
 g.advance(.9);
 assert.deepEqual([text('#overview-who-2'),text('#overview-text-2'),shown(2)],['보리',ko('l0_kickoff_2'),true]);
 assert.match(ko('l0_kickoff_2'),/동전/,'Bori says who decides the kick');
 assert.equal(g.read("overview.mood('bori')"),'explain');
 assert.equal(el('#overview-pop').hidden,true,'the coin is tossed before anyone kicks');
 g.advance(2);
 assert.equal(text('#overview-pop'),'뻥!','the kick pops a word out of the action');
 assert.deepEqual([g.read("overview.mood('hodu')"),text('#overview-emote-hodu')],['wow','!'],'Hodu reacts to the kick');
 g.advance(2.3);assert.equal(text('#overview-pop'),'잡았다!');
 // The optional extra question replaces the pair on the same card and never turns the page.
 assert.equal(el('#overview-more').hidden,false);
 g.click('#overview-more');
 assert.deepEqual([scene(g),text('#overview-who-1'),text('#overview-text-1'),shown(1),shown(2),el('#overview-more').hidden],['kickoff','호두',ko('l0_kickoff_q'),true,false,true]);
 g.advance(.9);
 assert.deepEqual([text('#overview-who-2'),text('#overview-text-2'),shown(2)],['보리',ko('l0_kickoff_a'),true]);
 assert.equal(g.read("JSON.stringify(foundationLog.filter(e=>e.name==='overview_more').map(e=>[e.scene,e.part]))"),'[["kickoff",1]]');
 g.click('#overview-more');assert.equal(g.read("foundationLog.filter(e=>e.name==='overview_more').length"),1,'one extra question per scene');
 g.click('#overview-next');
 assert.deepEqual([scene(g),text('#overview-text-1'),el('#overview-more').hidden],['return',ko('l0_return_1'),true],'the next scene starts with its own question');
 g.click('#overview-back');
 assert.deepEqual([g.read("overview.mood('hodu')"),text('#overview-text-1'),shown(2),el('#overview-pop').hidden,el('#overview-more').hidden],['ask',ko('l0_kickoff_1'),false,true,false],'going back restarts the conversation');
 assert.ok(g.read('overview.fans')>200,'the stands are full');
});
test('part 1 leaves the four-try rule for later and scores only on the touchdown',()=>{
 const g=harness({connected:true}),text=id=>g.elements.get(id).textContent,el=id=>g.elements.get(id);
 for(let i=0;i<4;i++)g.click('#overview-next');
 assert.equal(scene(g),'return');g.advance(4);
 assert.equal(text('#overview-pop'),'태클!');
 assert.equal(el('#overview-pips').hidden,true,'no tries are counted before the rule exists');
 g.click('#overview-next');assert.equal(scene(g),'score');g.advance(.5);assert.equal(text('#overview-home'),'0');
 assert.deepEqual([el('#overview-note').hidden,text('#overview-tries'),el('#overview-pips').hidden],[false,ko('l0_later'),true],'the scene admits it skipped ahead');
 g.advance(6);assert.equal(text('#overview-home'),'6');
 assert.deepEqual([g.read("overview.mood('hodu')"),g.read("overview.mood('bori')")],['wow','cheer'],'both hosts celebrate the touchdown');
 g.click('#overview-back');g.advance(.1);assert.deepEqual([scene(g),text('#overview-home')],['return','0']);
 g.click('#overview-next');g.advance(.1);assert.equal(text('#overview-home'),'0','coming back replays the scoring scene from its start');
 g.click('#overview-next');assert.equal(scene(g),'turn');
 assert.match(text('#overview-text-1'),/뛰어 본 다음에 알려 줄게/,'Bori promises the rest for after the first run');
});
test('part 2 follows one series: the goal first, then one play uses one try, then both outcomes',()=>{
 const g=harness({connected:true}),text=id=>g.elements.get(id).textContent,el=id=>g.elements.get(id);
 const used=()=>[1,2,3,4].map(i=>el('#overview-pip-'+i).classList.contains('used')?'x':'o').join('');
 g.click('#overview-skip');g.run('openOverview(2)');
 assert.deepEqual([g.read('state'),scene(g),el('#game-overview').dataset.part,text('#overview-count'),text('#overview-next-label'),text('#overview-skip')],['overview','aim','2','1 / 4','다음','설명 건너뛰기']);
 assert.deepEqual([4,5].map(i=>el('#overview-dot-'+i).hidden),[false,true],'four dots for four scenes');
 assert.equal(el('#overview-pips').hidden,true);
 g.advance(3);
 assert.deepEqual([el('#overview-note').hidden,used(),text('#overview-tries'),el('#overview-rule').hidden],[false,'oooo',ko('l0_note_4'),true],'the goal is shown before any try is used');
 g.click('#overview-next');assert.equal(scene(g),'snap');
 g.advance(.6);assert.equal(text('#overview-pop'),'준비…');
 g.advance(1.2);assert.equal(text('#overview-pop'),'스냅!','the word arrives with the motion');
 g.advance(9);assert.equal(used(),'oooo');
 const held=g.read('overview.ball');
 g.click('#overview-next');assert.equal(scene(g),'down');
 assert.deepEqual(g.read('overview.ball'),held,'the play carries on from the moment the snap scene stopped');
 g.advance(2.1);assert.deepEqual([text('#overview-pop'),used(),text('#overview-tries')],['태클!','oooo',ko('l0_note_4')]);
 g.advance(.8);assert.deepEqual([text('#overview-pop'),used(),text('#overview-tries')],['기회 한 번 씀','xooo',ko('l0_note_3')],'the end of the play is what uses the try');
 g.click('#overview-next');assert.equal(scene(g),'renew');g.advance(2);
 assert.deepEqual([used(),text('#overview-tries'),el('#overview-rule').hidden],['xooo',ko('l0_note_3'),false],'both outcomes stay on screen while the second try runs');
 g.advance(3);
 assert.deepEqual([used(),text('#overview-tries'),text('#overview-pop')],['oooo',ko('l0_renewed'),'기회 네 번 새로!'],'crossing the line refills the four tries');
 assert.equal(text('#overview-next-label'),'훈련 시작');
 g.click('#overview-next');
 assert.deepEqual([g.read('state'),g.read('training.beat'),el('#game-overview').hidden],['training','offense',true]);
 const done=g.read("foundationLog.filter(e=>e.name==='overview_done').at(-1)");
 assert.deepEqual([done.part,done.how,done.index],[2,'watched',4]);
});
test('every opening scene has both of its lines in both languages, and no broadcast shorthand',async()=>{
 const {COPY}=await import('../dist/rookie-copy.mjs'),{SCENES,PARTS}=await import('../dist/game-overview.mjs');
 assert.deepEqual(PARTS.map(part=>part.map(s=>s.id)),[SCENE_IDS,PART2_IDS]);
 for(const s of SCENES)for(const n of [1,2,...(s.more?['q','a']:[])]){const [en,korean]=COPY[`l0_${s.id}_${n}`];assert.ok(en&&/[가-힣]/.test(korean),s.id+n);assert.doesNotMatch(en,/\b(1st|2nd|3rd|4th) & \d|quarterback/i,s.id+n);}
 assert.equal(Object.keys(COPY).filter(k=>/^l0_c_/.test(k)).length,0);
});
test('overview pause and reduced motion hold each scene still',()=>{
 const g=harness({connected:true,reduced:true});
 g.advance(1);
 const camera=g.read('overview.camera.position.toArray().join()');
 g.advance(3);
 assert.equal(g.read('overview.camera.position.toArray().join()'),camera,'reduced motion holds each scene still');
 g.click('#experience-pause');const paused=g.read('overview.elapsed');g.advance(15);
 assert.equal(g.read('overview.elapsed'),paused);
 g.click('#overview-next');g.click('#overview-skip');
 assert.equal(scene(g),'hello');assert.equal(g.read('state'),'overview');
 g.click('#experience-resume');press(g,'Enter');assert.equal(scene(g),'field');
 g.click('#overview-skip');
 assert.equal(g.read('onboarding.phase'),'tying');
 assert.equal(g.elements.get('#game-overview').hidden,true);
});
// Plays Rookie Training from the current state to its exit, answering correctly.
const JUDGED={1:[['our','downs'],['our','reached']],2:[['their','fourth'],['our','reached']]};
function playTraining(g,{exit='team',limit=20000}={}){
 const seen=new Set();
 for(let i=0;i<limit&&!g.navigation.length;i++){
   const v=g.read('trainingView(training)');seen.add(v.beat);
   if(v.judge){const [team,reason]=JUDGED[v.judge.mission][g.read('training.judgeIndex')];g.run(`trainingAction({type:'judge',part:'team',value:'${team}'});trainingAction({type:'judge',part:'reason',value:'${reason}'});trainingAction({type:'judge',part:'check'});trainingAction({type:'judge',part:'next'})`);}
   else if(v.jerseyOpen)g.run("trainingAction({type:'jersey',value:'23'});trainingAction({type:'keep'})");
   else if(v.buttons.includes('team'))g.run(`trainingAction({type:'press',value:'${exit==='team'?'team':'save_exit'}'})`);
   else if(v.buttons.includes('fourth'))g.run("trainingAction({type:'press',value:'fourth'})");
   else if(v.buttons.includes('go'))g.run(`trainingAction({type:'press',value:'${v.buttons.at(-1)}'})`);
   else if(v.canAdvance)press(g,'Enter');
   else if(!v.kick&&v.buttons.some(b=>!b.startsWith('replay')))g.run(`trainingAction({type:'press',value:'${v.buttons.includes('continue')?'continue':v.buttons.find(b=>!b.startsWith('replay'))}'})`);
   if(v.controllable&&!v.needsRelease&&!v.kick)press(g,'ArrowUp');else release(g,'ArrowUp');
   g.advance(1/60);
 }
 return seen;
}
test('connected first run awards once, then Rookie Training hands off with the chosen jersey',()=>{
 const g=harness({connected:true,judge:true}),line=()=>g.elements.get('#onboard-line').textContent,who=()=>g.elements.get('#onboard-dialogue').attrs['data-who'];
 g.click('#overview-skip');
 assert.equal(g.read('teammate.root.visible&&practiceBall.visible'),true,'Bori waits at the kick spot with the ball');
 assert.deepEqual(JSON.parse(g.read('JSON.stringify([teammate.root.position.x,teammate.root.position.z])')),[KICKOFF.spot.x,KICKOFF.spot.z],'the figure stands where the rules place Bori');
 assert.deepEqual([line(),who()],['좋아, 준비됐어! 뭐부터 하면 돼?','hodu']);
 assert.ok(g.read('hodu.body.position.y')>-.2&&Math.abs(g.read('hodu.body.rotation.x'))<.2,'Hodu starts standing, not kneeling');
 g.advance(.8);assert.equal(g.read('onboarding.phase'),'greeting','the hello does not delay the first move');
 g.advance(1.4);assert.deepEqual([line(),who()],['내가 공을 차 줄게. 빛나는 원으로 와서 받아!','bori']);
 g.advance(1.2);assert.equal(g.read('kickoffBall(onboarding).state'),'tee','the kick waits for the player');
 press(g,'ArrowRight');g.advance(.32);release(g,'ArrowRight');
 press(g,'ArrowUp');until(g,"kickoffBall(onboarding)?.state==='air'",2);
 assert.equal(line(),'간다! 원 안에서 받아!');assert.equal(g.read('practiceBall.visible&&pickupRing.visible'),true);
 assert.ok(g.read('Math.hypot(onboarding.hero.x-PRACTICE_BALL.x,onboarding.hero.z-PRACTICE_BALL.z)<=KICKOFF.trigger+.2'),'Bori kicks once Hodu is close enough to arrive with the ball');
 until(g,"onboarding.phase==='ready'",3);
 assert.equal(g.read('onboarding.caught'),'caught');assert.equal(line(),'잡았다! 이제 상대 엔드존으로 달려!');
 assert.equal(g.read('hodu.football.visible'),true);
 assert.equal(g.read('yardMarks.visible'),true);
 until(g,"onboarding.phase==='touchdown'",4);release(g,'ArrowUp');
 assert.equal(g.elements.get('#gain-note').classList.contains('hidden'),true,'the first run counts no yards');
 assert.ok(g.read('Math.abs(Math.abs(onboarding.buddy.x-onboarding.hero.x)-KICKOFF.beside)<.2&&Math.abs(onboarding.buddy.z-onboarding.hero.z)<2.5'),'Bori ran alongside Hodu');
 assert.match(g.elements.get('#touchdown-banner').textContent,/우리 팀 \+6점/);
 assert.ok(g.read('endGlow.material.opacity')>0);
 until(g,"onboarding.phase==='celebrate'",2);g.advance(.5);
 assert.equal(line(),'첫 터치다운이야!! 세리머니 하나 골라!');
 assert.equal(g.elements.get('#celebration-pick').classList.contains('hidden'),false);
 press(g,'Enter');g.advance(3.5);assert.equal(g.read('onboarding.phase'),'celebrate','the celebration waits for a choice');
 g.click('#celebrate-dance');
 assert.equal(g.elements.get('#celebration-pick').classList.contains('hidden'),true);
 until(g,"onboarding.phase==='keepsake'",4);
 assert.ok(g.read('Math.hypot(onboarding.buddy.x-onboarding.hero.x,onboarding.buddy.z-onboarding.celebrationZ)<2.2'),'Bori joins the celebration');
 assert.equal(g.elements.get('#keepsake').classList.contains('hidden'),false);
 assert.match(g.elements.get('#keepsake-note').textContent,/^춤추기 · 보리와 함께/);
 assert.equal(g.read("foundationLog.filter(e=>e.name==='first_celebration'&&e.kind==='dance').length"),1);
 assert.ok(g.read('hodu.root.position.z') < -10.2,'the celebration finishes inside the end zone');
 g.advance(.6);press(g,'Enter');
 assert.deepEqual([g.read('onboarding.phase'),line(),who()],['memory','생각보다 쉬운데?','hodu']);
 assert.equal(g.elements.get('#keepsake').classList.contains('hidden'),true);
 press(g,'Enter');assert.deepEqual([line(),who()],['막는 사람이 없었으니까! 진짜 경기는 달라.','bori']);
 press(g,'Enter');g.advance(.1);
 assert.deepEqual([g.read('state'),g.read('overview.part'),g.read('overview.id')],['overview',2,'aim'],'part 2 of the opening plays before training');
 g.click('#overview-skip');
 assert.equal(g.read('state'),'training');
 assert.equal(g.read('training.beat'),'offense');
 assert.equal(g.read('yardMarks.visible'),false);
 g.advance(.05);assert.equal(g.elements.get('#tr-keepsake').hidden,true,'the keepsake waits for the locker room');
 g.run("keepsake={kind:'dance',photo:'data:image/jpeg;base64,AA',date:''}");
 assert.equal(g.elements.get('#tr-match').hidden,true,'the practice game photo waits for the locker room too');
 g.run("matchPhoto={photo:'data:image/jpeg;base64,BB',score:6}");
 assert.equal(g.read('onboarding.scoreCount'),1);
 assert.equal(g.read("foundationLog.filter(e=>e.milestone==='first_touchdown').length"),1);
 const beats=playTraining(g);
 for(const beat of ['offense','judge1','defense','judge2','level','locker','invite','fourth','f_scene','f_kick','f_end','f_locker'])assert.ok(beats.has(beat),beat+' in '+[...beats]);
 assert.equal(g.elements.get('#tr-keepsake-photo').src,'data:image/jpeg;base64,AA','the first-touchdown card hangs in the locker room');
 assert.equal(g.elements.get('#tr-match-photo').src,'data:image/jpeg;base64,BB','the practice game photo hangs beside it');
 assert.equal(g.elements.get('#tr-match-cap').textContent,'첫 연습 경기 6 : 0');
 assert.equal(g.navigation.length,1);
 assert.match(g.navigation[0],/team\.html#story=/,'the fourth-try chapter hands off to the team intro');
 const handoff=JSON.parse(decodeURIComponent(g.navigation[0].split('#story=')[1]));
 assert.equal(handoff.jersey,'23');assert.equal(handoff.stage,'team');
 assert.deepEqual(handoff.learning.seen,{stopped_play:true,first_down:true,turnover_on_downs:true});
 assert.equal(g.read("foundationLog.filter(e=>e.milestone==='level_earned').length"),1);
 assert.equal(g.read("foundationLog.filter(e=>e.milestone==='jersey_confirmed').length"),1);
 assert.equal(g.read("foundationLog.filter(e=>e.name==='prediction').length"),0,'training asks nothing: the player plays or judges');
 assert.equal(g.read("foundationLog.filter(e=>e.name==='judge_answer'&&e.first).length"),4);
 assert.equal(g.read('hodu.helmet.visible'),false,'Hodu keeps his hair whatever the number');
});
test('practice game on screen: the diving defender is marked, players turn smoothly, the card has no hanger line',()=>{
 const g=harness({connected:true});
 g.run("startTraining('offense')");g.advance(.2);
 assert.equal(g.elements.has('#tr-hook')&&g.elements.get('#tr-hook').textContent!=='',false,'the chapter card no longer mentions an empty hanger');
 for(let i=0;i<400&&!g.read('trainingView(training).controllable');i++){press(g,'Enter');release(g,'Enter');g.advance(.05);}
 for(let i=0;i<40&&g.read('trainingView(training).needsRelease');i++)g.advance(.05);
 const label=g.elements.get('#tr-lab-rush');
 assert.equal(label.hidden,true,'nothing to dodge before the play starts');
 press(g,'ArrowUp');g.advance(.05);
 assert.equal(g.read("trainingView(training).actors.r54.pose"),'windup');
 assert.deepEqual([label.hidden,label.textContent],[false,'!'],'the crouching defender carries the dodge signal');
 // A sudden change of direction turns Hodu over several frames, not in one.
 const before=g.read('hodu.root.rotation.y');
 release(g,'ArrowUp');press(g,'ArrowRight');g.advance(1/60);
 const after=g.read('hodu.root.rotation.y'),want=g.read('trainingView(training).actors.hodu.facing');
 assert.ok(Math.abs(after-before)<.6&&Math.abs(after-before)>0,`one frame turns a little (${(after-before).toFixed(2)})`);
 g.advance(.4);
 if(g.read('trainingView(training).controllable'))assert.ok(Math.abs(g.read('hodu.root.rotation.y')-g.read('trainingView(training).actors.hodu.facing'))<.1,'and the turn completes');
 assert.ok(Math.abs(want)>1,'the wanted facing really did change');
});
test('a kick nobody catches never blocks the first run, and Bori points the way back',()=>{
 const g=harness({connected:true}),line=()=>g.elements.get('#onboard-line').textContent;
 g.click('#overview-skip');g.advance(.8);
 // Moving about far from the ring never starts the kick: there is no hurry.
 press(g,'ArrowLeft');g.advance(.2);release(g,'ArrowLeft');g.advance(6);
 assert.equal(g.read('kickoffBall(onboarding).state'),'tee');
 // Hodu heads for the ring, then stops short and lets the ball drop.
 press(g,'ArrowUp');until(g,"kickoffBall(onboarding)?.state==='air'",3);release(g,'ArrowUp');
 until(g,"kickoffBall(onboarding)?.state==='ground'",5);g.advance(1);
 assert.equal(g.read('onboarding.phase'),'move');assert.equal(g.read('onboarding.hasBall'),false);
 assert.equal(line(),'괜찮아, 주워서 달리면 돼!');
 assert.equal(g.read('practiceBall.visible&&pickupRing.visible'),true,'the ball waits on the grass');
 g.advance(20);assert.equal(g.read('kickoffBall(onboarding).state'),'ground','it waits as long as the player needs');
 g.run("onboarding.hero.x=PRACTICE_BALL.x-3;onboarding.hero.z=PRACTICE_BALL.z");
 press(g,'ArrowRight');until(g,"onboarding.phase==='ready'",3);release(g,'ArrowRight');
 assert.equal(g.read('onboarding.caught'),'picked');assert.equal(line(),'좋아! 이제 상대 엔드존으로 달려!');
 press(g,'ArrowDown');g.advance(.8);release(g,'ArrowDown');
 assert.equal(line(),'엔드존은 이쪽이야 ↑');assert.equal(g.elements.get('#onboard-dialogue').attrs['data-who'],'bori');
 press(g,'ArrowUp');until(g,"onboarding.phase==='touchdown'",6);release(g,'ArrowUp');
 assert.equal(g.read('defenders[0].root.visible'),false,'nobody defends the first run');
 until(g,"onboarding.phase==='celebrate'",2);g.advance(.5);
 press(g,'Digit3');assert.equal(g.read('onboarding.celebration'),'jump');
 press(g,'Digit1');assert.equal(g.read('onboarding.celebration'),'jump','the first choice stands');
});
test('the kick is caught by a runner who is early, on time or a little late',()=>{
 for(const pause of [0,.35]){
   const g=harness({connected:true});
   g.click('#overview-skip');g.advance(.8);
   press(g,'ArrowRight');g.advance(.32);release(g,'ArrowRight');
   press(g,'ArrowUp');until(g,"kickoffBall(onboarding)?.state==='air'",3);
   if(pause){release(g,'ArrowUp');g.advance(pause);press(g,'ArrowUp');}
   until(g,"onboarding.phase==='ready'",3);
   assert.equal(g.read('onboarding.caught'),'caught',`pause ${pause}`);
 }
 // Already standing in the ring: the ball comes to Hodu's hands.
 const g=harness({connected:true});
 g.click('#overview-skip');g.advance(.8);
 g.run("onboarding.hero.x=PRACTICE_BALL.x+.6;onboarding.hero.z=PRACTICE_BALL.z+.9");
 press(g,'ArrowLeft');g.advance(.15);release(g,'ArrowLeft');
 until(g,"kickoffBall(onboarding)?.state==='air'&&kickoffBall(onboarding).k>.85",3);
 const ball=JSON.parse(g.read('JSON.stringify(kickoffBall(onboarding))')),hero=JSON.parse(g.read('JSON.stringify(onboarding.hero)'));
 assert.ok(Math.hypot(ball.x-hero.x,ball.z-hero.z)<.35&&ball.y<3,'the ball bends to where Hodu stands');
 assert.ok(g.read('hodu.arms[1].rotation.z')>1.5,'Hodu reaches up for it');
 until(g,"onboarding.phase==='ready'",2);assert.equal(g.read('onboarding.caught'),'caught');
});
test('each celebration poses Hodu and Bori, and a spiked ball leaves the hand',()=>{
 for(const [kind,key] of [['spike','Digit1'],['dance','Digit2'],['jump','Digit3']]){
   const g=harness({connected:true});
   g.click('#overview-skip');g.advance(.8);
   press(g,'ArrowRight');g.advance(.32);release(g,'ArrowRight');
   press(g,'ArrowUp');until(g,"onboarding.phase==='touchdown'",12);release(g,'ArrowUp');
   until(g,"onboarding.phase==='celebrate'",2);g.advance(.5);press(g,key);release(g,key);
   assert.equal(g.read('onboarding.celebration'),kind);
   g.advance(1.4);
   assert.equal(g.read('hodu.football.visible'),kind!=='spike');
   assert.equal(g.read('practiceBall.visible'),kind==='spike');
   assert.equal(g.read('keepsake?.kind'),kind,'the photo is taken during the pose');
   until(g,"onboarding.phase==='keepsake'",3);
   assert.equal(g.elements.get('#begin').textContent,'간직하기');
   g.advance(.6);g.click('#begin');assert.equal(g.read('onboarding.phase'),'memory');
 }
});
test('demo reaches results within eight seconds and replays with real geometry',()=>{const g=harness();g.click('#watch');g.advance(8);assert.equal(g.read('state'),'result');assert.equal(g.read('won'),true);assert.equal(g.elements.get('#result-title').textContent,'Touchdown!');g.click('#rewatch');assert.equal(g.read('state'),'running');assert.equal(g.read('won'),false);assert.equal(g.read('match.outcome'),null);g.advance(8);assert.equal(g.read('won'),true);});
test('play contact holds at the hit, shows a tackle, and restarts cleanly',()=>{const g=harness();g.click('#play');g.run("match.blocker.x=-5;match.blocker.z=9;match.defenders[0].x=5;match.defenders[0].z=-8;match.defenders[1].x=0;match.defenders[1].z=4.5;keys.add('ArrowUp');");g.advance(1.3);assert.equal(g.read('state'),'tackled');const z=g.read('match.hero.z');g.advance(2);assert.equal(g.read('state'),'result');assert.equal(g.read('won'),false);assert.equal(g.read('match.hero.z'),z);g.click('#again');assert.equal(g.read('state'),'running');assert.equal(g.read('hodu.body.rotation.x'),0);assert.equal(g.read('match.outcome'),null);});
test('pause freezes the match and touch input is cleared on restart',()=>{const g=harness();g.click('#play');g.advance(1);g.click('#pause');const before=g.read('time');g.advance(2);assert.equal(g.read('time'),before);g.click('#pause');g.advance(.2);assert.ok(g.read('time')>before);g.run('touchBoost=true;padInput.set(1,1)');g.click('#back');g.click('#play');assert.equal(g.read('touchBoost'),false);assert.equal(g.read('padInput.length()'),0);});
test('opening movement and pickup do not require a dialogue confirmation',()=>{
 const g=harness();g.advance(.8);assert.equal(g.read('onboarding.phase'),'greeting');
 assert.equal(g.elements.get('#controls').classList.contains('hidden'),false);
 g.listeners.get('keydown')({code:'ArrowUp',preventDefault(){}});const z=g.read('onboarding.hero.z');g.advance(.2);assert.ok(g.read('onboarding.hero.z')<z);
 g.run('onboarding.hero.x=PRACTICE_BALL.x;onboarding.hero.z=PRACTICE_BALL.z');g.advance(.2);
 assert.equal(g.read('onboarding.phase'),'ready');assert.equal(g.read('hodu.football.visible'),true);
 assert.equal(g.elements.get('#controls').classList.contains('hidden'),false);assert.equal(g.read('practiceBall.visible'),false);
 assert.equal(g.read("keys.has('ArrowUp')"),true,'held input survives pickup');
});
test('direction buttons hold, combine diagonally, release and clear on focus loss',()=>{
 const g=harness(),ev=id=>({pointerId:id,preventDefault(){}});
 startPractice(g);
 const up=g.elements.get('#dir-up'),right=g.elements.get('#dir-right');
 up.events.get('pointerdown')(ev(1));const before=g.read('onboarding.hero.z');g.advance(.4);
 assert.ok(g.read('onboarding.hero.z')<before-1);
 right.events.get('pointerdown')(ev(2));assert.ok(Math.abs(g.read('padInput.length()')-1)<1e-9);
 up.events.get('pointerup')(ev(1));assert.equal(g.read('padInput.y'),0);assert.equal(g.read('padInput.x'),1);
 right.events.get('pointercancel')(ev(2));assert.equal(g.read('padInput.length()'),0);
 up.events.get('pointerdown')(ev(3));g.listeners.get('blur')();assert.equal(g.read('directionPointers.size'),0);assert.equal(g.read('padInput.length()'),0);
});
test('arrow keys drive the same motion and release without scrolling',()=>{
 const g=harness();startPractice(g);
 let prevented=false;g.listeners.get('keydown')({code:'ArrowLeft',preventDefault(){prevented=true;}});
 g.advance(.4);assert.equal(prevented,true);assert.ok(g.read('onboarding.hero.x')<-1);
 g.listeners.get('keyup')({code:'ArrowLeft'});g.advance(.3);assert.equal(g.read('onboarding.hero.vx'),0);
});
test('first touchdown shows one label, recall dialogue and a working next challenge',()=>{
 const g=harness();g.run("onboarding.phase='ready';onboarding.hasBall=true;onboarding.hero.z=-9;onboarding.hero.facing=Math.PI");g.advance(.05);g.run("keys.add('ArrowUp')");g.advance(.3);
 assert.equal(g.read('onboarding.phase'),'touchdown');assert.equal(g.elements.get('#touchdown-banner').classList.contains('hidden'),false);assert.equal(g.elements.get('#controls').classList.contains('hidden'),true);
 g.advance(2);assert.match(g.elements.get('#touchdown-banner').textContent,/6점/);assert.match(g.elements.get('#onboard-line').textContent,/해낸 거야/);g.advance(6);assert.equal(g.read('onboarding.phase'),'memory');g.click('#dialogue-next');g.advance(.1);assert.equal(g.elements.get('#onboard-line').textContent,"공을 들고 엔드존에 들어가면 '터치다운'. 6점이래!");g.click('#dialogue-next');g.advance(1.5);assert.equal(g.read('onboarding.phase'),'opponent_arrival');g.click('#begin');g.advance(3.1);g.click('#dialogue-next');g.click('#dialogue-next');
 assert.equal(g.elements.get('#begin').textContent,'첫 번째 기회 시작');assert.equal(g.read('defenders[0].root.visible'),true);assert.equal(g.read('defenders[1].root.visible'),false);
 g.click('#begin');g.advance(1.3);assert.equal(g.read('onboarding.phase'),'drive');assert.equal(g.elements.get('#controls').classList.contains('hidden'),false);
});

test('Enter advances one dialogue only and does not skip lines on key repeat',()=>{
 const g=harness();g.advance(4);assert.equal(g.read('onboarding.phase'),'greeting');
 const press=repeat=>g.listeners.get('keydown')({code:'Enter',repeat,preventDefault(){}});
 press(false);assert.equal(g.read('onboarding.phase'),'move');g.advance(.5);press(true);assert.equal(g.read('onboarding.phase'),'move');
 g.advance(2);assert.equal(g.read('onboarding.phase'),'move');press(false);assert.equal(g.read('onboarding.phase'),'move');
});
test('victory camera keeps the entire foreground opponent head beyond the near plane',()=>{
 const g=harness();g.run("onboarding.phase='complete';onboarding.round=1;onboarding.hasBall=true;onboarding.hero.x=0;onboarding.hero.z=-9.5;onboarding.defender.x=0;onboarding.defender.z=-1");g.advance(4);
 g.run('scene.updateMatrixWorld(true);camera.updateMatrixWorld(true)');
 const depth=g.read('-defenders[0].head.getWorldPosition(new THREE.Vector3()).applyMatrix4(camera.matrixWorldInverse).z');
 assert.ok(depth>2,`head depth ${depth} must allow the full head and helmet, not slice through them`);
 assert.ok(depth<g.read('camera.far')-2);
});
test('the play camera maps the field forward axis straight up on screen',()=>{
 const g=harness();startPractice(g);g.advance(4);g.run('camera.updateMatrixWorld(true)');
 const horizontalDrift=g.read('new THREE.Vector3(0,0,-1).project(camera).x-new THREE.Vector3(0,0,0).project(camera).x');
 assert.ok(Math.abs(horizontalDrift)<1e-6);
});

function startDrive(g){g.run("onboarding.phase='memory';advanceOnboarding(onboarding);advanceOnboarding(onboarding)");g.advance(1.5);g.click('#begin');g.advance(3.1);g.click('#dialogue-next');g.click('#dialogue-next');g.click('#begin');}
function forceShortStop(g){g.run("onboarding.defender.x=onboarding.hero.x;onboarding.defender.z=onboarding.hero.z-1.5");g.advance(.05);}
test('first tackle keeps its start and target visible; one button resumes at the stop',()=>{
 const g=harness();startDrive(g);const start=g.read('onboarding.playStartZ'),target=g.read('onboarding.targetZ');
 g.run("keys.add('ArrowUp')");g.advance(1);assert.equal(g.read('onboarding.phase'),'drive_caught');
 const spot=g.read('onboarding.spotZ');g.advance(10);
 assert.equal(g.read('gainArea.visible'),true);assert.equal(g.read('startMark.position.z'),start);
 assert.equal(g.read('targetMark.position.z'),target);assert.match(g.elements.get('#chance-count').textContent,/1번째 기회 끝/);
 assert.match(g.elements.get('#gain-note').textContent,/야드 전진 · .*야드 남음/);
 g.click('#begin');g.advance(1.1);assert.equal(g.read('onboarding.phase'),'drive');
 assert.equal(g.read('onboarding.spotZ'),spot);assert.equal(g.read('startMark.position.z'),spot);
 assert.match(g.elements.get('#chance-count').textContent,/2번째 기회/);
 assert.equal(g.elements.get('#controls').classList.contains('hidden'),false);
 assert.equal(g.read('gainArea.visible'),false);
});
test('attempt UI counts completed attempts and shows an explicit exhausted state',()=>{
 const g=harness();startDrive(g);
 for(let i=0;i<4;i++){
  forceShortStop(g);g.advance(.7);
  assert.match(g.elements.get('#chance-count').textContent,new RegExp(`${i+1}번째 기회 끝`));
  for(let j=0;j<4;j++)assert.equal(g.elements.get('#chance-'+j).classList.contains('used'),j<=i);
  if(i<3){if(i===0)g.click('#begin');g.advance(3);}
 }
 g.advance(.6);assert.equal(g.read('onboarding.phase'),'exhausted');assert.equal(g.elements.get('#begin').textContent,'공 넘기기');
});
test('yard segment appears with the first counted play and carries a metric reference',()=>{
 const g=harness();startPractice(g);assert.equal(g.read('lessonMarks.visible'),false);
 g.run("onboarding.phase='memory';advanceOnboarding(onboarding);advanceOnboarding(onboarding)");g.advance(1.5);g.click('#begin');g.advance(3.1);g.click('#dialogue-next');g.click('#dialogue-next');
 assert.equal(g.read('targetMark.visible'),true);assert.equal(g.read('distanceGuide.visible'),true);
 assert.equal(g.elements.get('#measure-label').textContent,'출발 → 목표\n10야드 ≈ 9.1m');
 assert.equal(g.elements.get('#lesson-status').textContent,'');
 assert.equal(g.elements.get('#onboard-line').textContent,'');
});
test('[L1] renewal retires the old target before measuring from the new starting line',()=>{
 const g=harness();g.run("onboarding.round=2;onboarding.rules.direction=-1;onboarding.rules.goalZ=-10.2;onboarding.rules.outcome='first_down';onboarding.rules.playEnded=true;onboarding.phase='earned';onboarding.time=2;onboarding.firstDowns=1;onboarding.playStartZ=5;onboarding.spotZ=0;onboarding.targetZ=1;onboarding.hero.z=.91;onboarding.seriesCameraZ=2;updateOnboarding(0)");
 assert.equal(g.read('targetMark.visible'),false);assert.equal(g.read('startMark.position.z'),0);
 g.advance(.05);assert.equal(g.elements.get('#start-label').textContent,'다음 출발선');
 g.click('#begin');assert.equal(g.read('onboarding.phase'),'measure');assert.equal(g.read('targetMark.visible'),false);
 g.advance(.7);assert.equal(g.read('targetMark.visible'),false);assert.equal(g.read('distanceGuide.visible'),true);
 g.advance(1.1);assert.equal(g.read('targetMark.visible'),true);assert.equal(g.read('targetMark.position.z'),-4);assert.equal(g.read('startMark.position.z'),0);
 g.advance(1.8);assert.equal(g.read('onboarding.phase'),'drive');
 assert.equal(g.elements.get('#controls').classList.contains('hidden'),false);assert.equal(g.elements.get('#training-transition').classList.contains('hidden'),true);assert.equal(g.read('onboarding.playStartZ'),0);
});
test('[L1] a first down at the target cannot leave yellow and blue lines on the same spot',()=>{
 const g=harness();g.run("onboarding.round=2;onboarding.rules.direction=-1;onboarding.rules.goalZ=-10.2;onboarding.rules.outcome='first_down';onboarding.rules.playEnded=true;onboarding.phase='earned';onboarding.time=2;onboarding.playStartZ=1.04;onboarding.spotZ=1;onboarding.targetZ=1;onboarding.hero.z=1.91;updateOnboarding(0)");
 assert.equal(g.read('startMark.position.z'),1);
 assert.equal(g.read('targetMark.visible'),false);
 assert.equal(g.elements.get('#target-label').classList.contains('hidden'),true);
 assert.equal(g.read('onboarding.playStartZ'),1.04,'presentation must not rewrite the actual previous starting spot');
 assert.equal(g.read('onboarding.targetZ'),1,'rule target stays unchanged until renewal');
 g.click('#begin');g.advance(1.8);
 assert.equal(g.read('targetMark.visible'),true);
 assert.equal(g.read('startMark.position.z-targetMark.position.z'),4,'new target remains exactly 10 yards ahead');
});
test('near the end zone the new objective is coral, without an extra yellow line',()=>{
 const g=harness();g.run("onboarding.round=2;onboarding.rules.direction=-1;onboarding.rules.goalZ=-10.2;onboarding.rules.outcome='first_down';onboarding.rules.playEnded=true;onboarding.phase='earned';onboarding.time=2;onboarding.firstDowns=2;onboarding.playStartZ=-3;onboarding.spotZ=-8;onboarding.targetZ=-7;onboarding.hero.z=-7.09;onboarding.seriesCameraZ=-4;updateOnboarding(0)");
 g.click('#begin');g.advance(3.6);assert.equal(g.read('onboarding.phase'),'drive');assert.equal(g.read('targetMark.visible'),false);assert.match(g.elements.get('#distance-label').textContent,/엔드존/);
});


test('turnover transfers the ball at the same spot and shows opponent chances',()=>{
 const g=harness();startDrive(g);
 for(let i=0;i<4;i++){
  g.run("onboarding.defender.x=onboarding.hero.x;onboarding.defender.z=onboarding.hero.z-1.5");g.advance(2);
  if(i<3){g.click('#begin');g.advance(1.1);}
 }
 assert.equal(g.read('onboarding.phase'),'exhausted');const spot=g.read('onboarding.spotZ');
 g.click('#begin');g.advance(.5);assert.equal(g.read('practiceBall.visible'),true);assert.equal(g.read('hodu.football.visible'),false);
 assert.match(g.elements.get('#lesson-status').textContent,/기회 끝 → 상대 공격/);
 assert.equal(g.elements.get('#training-transition').classList.contains('hidden'),true);
 g.advance(3);assert.equal(g.read('onboarding.phase'),'defense_intro');assert.equal(g.read('onboarding.defenseStart'),spot);
 assert.equal(g.read('defenders[0].football.visible'),true);assert.equal(g.read('targetMark.visible'),true);assert.equal(g.read('lessonMarks.visible'),true);
 assert.equal(g.elements.get('#chance-owner').textContent,'상대 공격');assert.equal(g.elements.get('#target-label').textContent,'상대 공격 유지');
 assert.equal(g.read('homeZone.visible'),true);assert.equal(g.elements.get('#end-label').textContent,'우리 엔드존 · 상대 득점');
 g.click('#dialogue-next');g.run("keys.add('ArrowUp')");g.advance(.8);
 assert.equal(g.read('onboarding.phase'),'defense_caught');assert.match(g.elements.get('#lesson-status').textContent,/상대 공격 계속/);
 assert.equal(g.read('hodu.football.visible'),false);assert.equal(g.read('defenders[0].football.visible'),true);
 g.click('#begin');g.advance(1.1);assert.equal(g.read('onboarding.phase'),'defend');assert.equal(g.read('onboarding.chances'),3);
});
test('a successful offense shows a training transition rather than a false turnover',()=>{
 const g=harness();g.run("onboarding.phase='complete';onboarding.round=2;onboarding.time=2;updateOnboarding(0)");
 g.click('#begin');assert.equal(g.read('onboarding.phase'),'role_switch');
 assert.equal(g.elements.get('#training-transition').classList.contains('hidden'),false);
 assert.equal(g.elements.get('#training-transition strong').textContent,'연습: 역할 바꾸기');
 assert.equal(g.elements.get('#lesson-status').classList.contains('hidden'),true);
 g.advance(4);assert.equal(g.read('onboarding.phase'),'defense_intro');
 assert.equal(g.elements.get('#training-transition').classList.contains('hidden'),true);
});

test('key repeat after a result boundary never resurrects held movement',()=>{
 const g=harness();startDrive(g);
 const press=repeat=>g.listeners.get('keydown')({code:'ArrowUp',repeat,preventDefault(){}});
 press(false);g.advance(1);assert.equal(g.read('onboarding.phase'),'drive_caught');
 g.advance(1);g.click('#begin');g.advance(1.1);const spot=g.read('onboarding.hero.z');
 press(true);g.advance(2);assert.equal(g.read('onboarding.hero.z'),spot);assert.equal(g.read('onboarding.chances'),3);
 g.listeners.get('keyup')({code:'ArrowUp'});press(false);g.advance(.1);assert.ok(g.read('onboarding.hero.z')<spot);
});
test('held touch direction is cleared at a result and needs a new press',()=>{
 const g=harness();startDrive(g);const up=g.elements.get('#dir-up'),ev={pointerId:1,preventDefault(){}};
 up.events.get('pointerdown')(ev);g.advance(1);assert.equal(g.read('onboarding.phase'),'drive_caught');
 assert.equal(g.read('padInput.length()'),0);g.advance(1);g.click('#begin');g.advance(3);
 assert.equal(g.read('onboarding.challengeStarted'),false);up.events.get('pointerup')(ev);
 up.events.get('pointerdown')({...ev,pointerId:2});g.advance(.1);assert.equal(g.read('onboarding.challengeStarted'),true);
});

test('moving greeting does not cover play with the static rookie card',()=>{
 const g=harness();g.advance(.8);assert.equal(g.elements.get('#rookie-card').classList.contains('hidden'),true);
 assert.equal(g.elements.get('#onboard-dialogue').classList.contains('moving-dialogue'),true);
});
test('measurement details are visible before play and hidden while moving',()=>{
 const g=harness();g.run("onboarding.phase='memory';advanceOnboarding(onboarding);advanceOnboarding(onboarding)");g.advance(1.5);g.click('#begin');g.advance(3.1);g.click('#dialogue-next');g.click('#dialogue-next');
 assert.equal(g.read('distanceBand.visible'),true);g.click('#begin');g.advance(.1);
 assert.equal(g.read('distanceBand.visible'),false);assert.equal(g.elements.get('#start-label').classList.contains('hidden'),true);
 assert.equal(g.elements.get('#measure-label').classList.contains('hidden'),true);
});
test('first contact gives both players half a second free of labels and result overlays',()=>{
 const g=harness();startDrive(g);forceShortStop(g);
 for(const id of ['#onboard-dialogue','#gain-note','#lesson-status','#chances-hud','#carrier-label','#start-label'])assert.equal(g.elements.get(id).classList.contains('hidden'),true,id);
 assert.equal(g.read('defenders[0].root.visible'),true);g.advance(.6);assert.equal(g.elements.get('#gain-note').classList.contains('hidden'),false);
});
test('the invitation has QB 7 as the speaker and a visible waving teammate',()=>{
 const g=harness();g.run("onboarding.phase='team_join'");g.advance(.5);
 assert.equal(g.elements.get('#onboard-dialogue .speaker').textContent,'보리 · 우리 팀 쿼터백 #7');assert.equal(g.read('teammate.root.visible'),true);
 assert.ok(g.read('teammate.arms[0].rotation.z')<-1.5);
});
test('the first short result explicitly defines one attempt',()=>{
 const g=harness();startDrive(g);forceShortStop(g);g.advance(1);
 assert.match(g.elements.get('#lesson-status').textContent,/붙잡아 멈추거나 넘어뜨리는.*이번 기회는 끝나도 우리 공격은 계속/);
 assert.match(g.elements.get('#chance-count').textContent,/1번째 기회 끝/);
});

test('Hodu marker stays on Hodu and a separate diamond follows opponent possession',()=>{
 const g=harness();startDrive(g);
 assert.match(g.elements.get('#field-orientation').textContent,/↑ 우리 공격/);
 assert.equal(g.elements.get('#carrier-label').textContent,'공 · 호두');
 g.run("onboarding.phase='complete';onboarding.time=2;updateOnboarding(0)");g.click('#begin');g.advance(4);
 assert.match(g.elements.get('#field-orientation').textContent,/↓ 상대 공격/);
 assert.equal(g.elements.get('#carrier-label').textContent,'공 · 상대');
 assert.equal(g.read('ring.position.z'),g.read('hodu.root.position.z'));assert.equal(g.read('carrierDiamond.position.z'),g.read('defenders[0].root.position.z'));
 assert.equal(g.read('ring.visible'),true);
});

test('first-down explanation uses one status surface without a duplicate banner',()=>{
 const g=harness();startDrive(g);
 g.run("onboarding.hero.z=onboarding.targetZ+.8;onboarding.defender.x=onboarding.hero.x;onboarding.defender.z=onboarding.hero.z-1.5");g.advance(2);
 assert.equal(g.read('onboarding.phase'),'earned');
 assert.match(g.elements.get('#lesson-status').textContent,/기회 다시 4번.*우리 공격/);
 assert.equal(g.elements.get('#line-feedback').classList.contains('hidden'),true);
 assert.equal(g.elements.get('#contribution-note').classList.contains('hidden'),true);
 assert.equal(g.elements.get('#begin').classList.contains('hidden'),false);
});
for(const blockedStorage of [false,true])test(`opening enters the team chapter with progress, storage blocked=${blockedStorage}`,()=>{
 const g=harness({blockedStorage});g.run("onboarding.connected=true;onboarding.phase='team_join';onboarding.learning.seen={stopped_play:true};onboarding.metrics.totalSeconds=25;");g.click('#begin');g.advance(.1);
 assert.equal(g.navigation.length,1);assert.match(g.navigation[0],/^\.\/team\.html#story=/);
 const hash=g.navigation[0].slice(g.navigation[0].indexOf('#')),data=S.loadHandoff(()=>null,hash);assert.equal(data.stage,'team');assert.equal(data.learning.seen.stopped_play,true);
 g.listeners.get('pageshow')({persisted:true});assert.equal(g.read('onboarding.phase'),'team_join');g.click('#begin');g.advance(.05);assert.equal(g.navigation.length,2);
});

test('shared pause freezes the opening and Enter cannot skip its dialogue behind the overlay',()=>{
 const g=harness();g.advance(1);g.click('#experience-pause');const before=g.read('onboarding.phase'),seconds=g.read('onboarding.time');
 g.listeners.get('keydown')({code:'Enter',preventDefault(){}});g.advance(3);
 assert.equal(g.read('onboarding.phase'),before);assert.equal(g.read('onboarding.time'),seconds);
 g.click('#experience-resume');g.advance(.1);assert.ok(g.read('onboarding.time')>seconds);
});

test('before pickup the player ring identifies Hodu and the diamond identifies the separate field ball',()=>{
 const g=harness();g.advance(.8);assert.equal(g.read('onboarding.hasBall'),false);assert.equal(g.read('ring.visible'),true);
 assert.equal(g.read('ring.position.x'),g.read('hodu.root.position.x'));assert.equal(g.read('carrierDiamond.visible'),true);
 assert.equal(g.read('carrierDiamond.position.x'),g.read('practiceBall.position.x'));assert.notEqual(g.read('carrierDiamond.position.x'),g.read('ring.position.x'));
});

// [E1,E2] Identify returning players without replacing their models or poses.
test('[E1,E2] first defender label and the teammate facing the camera',()=>{
 const g=harness();g.run("onboarding.phase='opponent_arrival';onboarding.hasBall=true;onboarding.time=2");g.advance(.1);
 assert.equal(g.elements.get('#opponent-label').textContent,'54 · 상대 수비');assert.equal(g.elements.get('#experience-goal').textContent,'54번을 피해 엔드존으로');assert.equal(g.elements.get('#onboard-line').textContent,'저 54번은 상대 팀 수비야. 공 든 나를 잡으러 올 거야. 다시 해볼까?');
 g.run("onboarding.phase='team_join';onboarding.time=2");g.advance(2);assert.equal(g.elements.get('#onboard-dialogue .speaker').textContent,'보리 · 우리 팀 쿼터백 #7');
 assert.equal(g.elements.get('#onboard-line').textContent,'호두! 난 보리야. 우리 팀 쿼터백이야. 진짜 경기에선 상대 수비가 여러 명 달려들어. 우리 팀이랑 같이 뛰자!');
 assert.ok(Math.abs(g.read('teammate.face-Math.atan2(camera.position.x-teammate.root.position.x,camera.position.z-teammate.root.position.z)'))<.02);
});

// [F1,F3,B6] Field cues match the exact beginner vocabulary.
test('[F1,F3,B6] greeting, controlled-player color and a short end-zone target',()=>{
 const g=harness();g.advance(1);assert.equal(g.elements.get('#onboard-line').textContent,'난 호두야! 방향키로 반짝이는 공까지 가서 주워봐.');
 startDrive(g);assert.equal(g.read('ring.material.color.getHexString()'),'73ded0');
 g.run("onboarding.phase='measure';onboarding.time=1;onboarding.spotZ=-8;onboarding.targetZ=-9;onboarding.nextTargetZ=-10.2");g.advance(.1);
 assert.match(g.elements.get('#measure-label').textContent,/엔드존이 10야드보다 가까우면, 이제 목표는 엔드존!/);
});

test('a returning player wears the saved number from the opening on, and the offer to resume leaves when play starts',()=>{
 const g=harness({connected:true,saved:{checkpoint:'L2-1',level:1,jersey:'28',jerseyConfirmed:true}}),resume=g.elements.get('#resume-story');
 assert.equal(g.read('heroNumber'),'28');assert.equal(resume.hidden,false);
 g.click('#overview-skip');until(g,'onboardingView(onboarding).controllable',8);g.advance(.1);
 assert.equal(resume.hidden,true);
 assert.equal(harness({connected:true}).read('heroNumber'),'13');
});
test('a kick counts the key press itself, even one released before the next frame',()=>{
 for(const code of ['Space','ArrowUp','KeyA']){
  const g=harness({connected:true});g.click('#overview-skip');g.run("startTraining('f_scene',{scene:2});training.f.told[2]=true");
  for(let i=0;i<1200&&!g.read("trainingView(training).buttons.includes('fg')");i++){if(g.read('trainingView(training).canAdvance'))press(g,'Enter');g.advance(1/60);}
  g.run("trainingAction({type:'press',value:'fg'})");until(g,"training.kick?.phase==='aim'",5);g.advance(.2);
  g.listeners.get('keydown')({code,repeat:true,preventDefault(){}});g.advance(1/60);assert.equal(g.read('training.kick.phase'),'aim','a held key does not kick');
  press(g,code);release(g,code);
  assert.equal(g.read('training.kick.phase'),'fly',code);
 }
});
