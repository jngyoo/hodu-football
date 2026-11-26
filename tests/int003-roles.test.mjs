import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {CAST,createTeamMatch,formation,startReceiving} from '../dist/team-match.mjs';
import {createJuke} from '../dist/juke-model.mjs';
import {waitAssignments,experienceView,openingExperience,evasionExperience,teamExperience,experienceRole,renderExperience} from '../dist/experience.mjs';
import {translate} from '../dist/i18n.mjs';
import en from '../dist/locales/en.mjs';
import {inputCueHarness,teamSnap} from './helpers/int003-harness.mjs';
const ids=['hodu','qb','block','rival','edge','safety'];
const situations=[
 ['offense',{offense:true,receiving:false},['공 들고 달리기','길 비켜주기','콩 막기','공 든 호두 쫓기','몬드와 맞붙기','뒤쪽 지키기'],['Running with the ball','Clearing the way','Blocking Kong','Chasing Hodu','Taking on Mond','Guarding deep']],
 ['defense',{offense:false,receiving:false},['공 든 피칸 막기','뒤쪽 지키기','앞쪽 길 막기','공 들고 달리기','피칸에게 건네기','몬드 막기'],['Stopping Pecan','Guarding deep','Blocking lanes up front','Running with the ball','Handing off to Pecan','Blocking Mond']],
 ['receiving',{offense:true,receiving:true},['빈 곳으로 달리기','패스 던지기','쿼터백 보호','호두 따라가기','보리에게 달려가기','뒤쪽 지키기'],['Running to open space','Throwing a pass','Protecting the quarterback','Following Hodu','Rushing Bori','Guarding deep']]
];
for(const [id,name,number,english] of [['rival','피칸','54','Pecan'],['edge','콩','91','Kong'],['safety','밤','21','Bam']])test(`[I3-B1] ${id} keeps its number and has a translated name`,()=>{
 const c=CAST.find(c=>c.id===id);assert.equal(c.name,name);assert.equal(c.number,number);assert.equal(translate(name,en),english);
 assert.equal(translate(`${name} ${number}`,en),`${english} ${number}`);
 assert.equal(translate(`${name} #${number} · 달려들 준비`,en),`${english} #${number} · getting ready to charge`);
 assert.equal(translate(`${name} #${number} · 곧 달려든다!`,en),`${english} #${number} · about to charge!`);
 assert.equal(translate(`${name}이 몸을 낮췄어 · 곧 달려와! 옆 빈 곳을 봐`,en),`${english} is crouching · a charge is coming! Find space to the side`);
 assert.equal(translate(`↑ 앞으로 계속 · 다음 수비는 ${name}(${number}번)이야.`,en),`↑ Keep going · next defender: ${english} (#${number})`);
});
for(const [scene,args,korean,english] of situations)test(`[I3-B2] all six ${scene} assignments and translations match the requested table`,()=>{
 const assignments=waitAssignments(args);assert.deepEqual(Object.keys(assignments),ids);assert.deepEqual(Object.values(assignments),korean);
 assert.deepEqual(Object.values(assignments).map(s=>translate(s,en)),english);
 if(args.receiving)assert.deepEqual(waitAssignments({...args,offense:false}),assignments);
});
for(const [scene,args,korean] of situations)test(`[I3-B2] actual ${scene} snap waits with six tag targets, then restores live focus`,()=>{
 const g=inputCueHarness();
 if(scene==='defense')g.run('m.drive=1;m.newDrive=true;formation(m);m.ready.z=m.rules.playStartZ+m.rules.direction*4');
 if(scene==='receiving')g.run('startReceiving(m)');
 teamSnap(g);g.frame(2.6);assert.equal(g.read('m.awaitingRun'),true);
 // Observe requested visibility before the unchanged viewport-culling function.
 g.run("const tagTargets=[];const originalPosition=position;position=(el,x,y,z,visible,...rest)=>{if([...tags.values()].includes(el))tagTargets.push({id:[...tags].find(([,tag])=>tag===el)[0],visible});return originalPosition(el,x,y,z,visible,...rest);};");
 g.frame();assert.deepEqual(JSON.parse(g.read('JSON.stringify(tagTargets.filter(t=>t.visible).map(t=>t.id))')),ids);
 for(const [i,id] of ids.entries()){
  const c=CAST.find(c=>c.id===id),name=c.team==='home'?c.name:`${c.name} ${c.number}`;
  assert.equal(g.read(`tags.get('${id}').innerHTML`),`<b>${name}</b>${korean[i]}`);
 }
 const actors=g.read('JSON.stringify(m.actors)');g.frame(.4);assert.equal(g.read('JSON.stringify(m.actors)'),actors,'DOM layout never moves actors');
 g.run('tagTargets.length=0');g.click('#run-start');g.frame();assert.equal(g.read('m.awaitingRun'),false);
 const expected=args.offense?['hodu',g.read('m.blockEngaged')?'block':'rival']:['hodu','rival'];
 assert.deepEqual(JSON.parse(g.read('JSON.stringify(tagTargets.filter(t=>t.visible).map(t=>t.id))')),expected);
 assert.equal(g.read("tags.get('hodu').innerHTML"),'<b>호두</b>');
 if(!args.offense)assert.equal(g.read("tags.get('rival').innerHTML"),'<b>피칸 54</b>공 든 상대');
});
test('[I3-B2] wait-only collision layout separates visible boxes and ignores culled tags',()=>{
 const g=inputCueHarness();teamSnap(g);g.frame(2.6);
 g.run(`let n=0;for(const el of tags.values()){el.classList.remove('hidden');el.style.top=(300+n++*5)+'px';el.getBoundingClientRect=()=>({top:parseFloat(el.style.top)-40,bottom:parseFloat(el.style.top),height:40,left:100,right:220,width:120});}tags.get('safety').classList.add('hidden');const hiddenTop=tags.get('safety').style.top;separateWaitTags();`);
 const boxes=JSON.parse(g.read("JSON.stringify([...tags.values()].filter(el=>!el.classList.contains('hidden')).map(el=>el.getBoundingClientRect()))"));
 for(let i=1;i<boxes.length;i++)assert.ok(boxes[i].top>=boxes[i-1].bottom+4);
 assert.equal(g.read("tags.get('safety').style.top"),g.read('hiddenTop'));
});
test('[I3-B1] exact introduction, handoff and carrier accessibility copy translates',()=>{
 const strings=[
 ["저 피칸(54번)은 상대 팀 수비야. 공 든 나를 잡으러 올 거야. 다시 해볼까?","That's Pecan (#54), on the other team's defense. Pecan will try to catch me with the ball. Want to try again?"],
 ["또 만났네, 호두! 나 피칸이야. 오늘 너희 셋 상대는 우리 셋 — 나 피칸, 콩(91번), 밤(21번)이야.","Hi again, Hodu! It's me, Pecan. Today your three face our three: me, Kong (#91) and Bam (#21)."],
 ['콩이 피칸에게 건네는 중 · 받자마자 막으러 출발!','Kong is handing off to Pecan · go stop them as soon as Pecan has it!'],
 ['피칸(공 든 상대) 라인배커 · LB 보기','View Pecan (ball carrier) · Linebacker · LB']
 ];
 for(const [ko,english] of strings)assert.equal(translate(ko,en),english);
 for(const [ko,english] of Object.entries(en.text))if(ko.includes('피칸(공 든 상대)')){assert.ok(english.includes('Pecan (ball carrier)'),ko);assert.ok(!english.includes('(the ball carrier)'),ko);}
});
test('[I3-B1] short names match complete name positions, not Korean word fragments',()=>{
 for(const word of ['밤하늘','한밤중','콩나물','땅콩','알콩달콩']){
  for(const suffix of ['',' 54',' 라인배커 · LB 보기','이 몸을 낮췄어 · 곧 달려와! 옆 빈 곳을 봐'])assert.equal(translate(word+suffix,en),word+suffix);
 }
 assert.equal(translate('콩 수비 라인 · DL 보기',en),'View Kong · Defensive line · DL');
 assert.equal(translate('밤 세이프티 · S 보기',en),'View Bam · Safety · S');
});
const roles=[['공격','Offense','공격','OFF'],['수비','Defense','수비','DEF'],['공격 · 러닝백','Offense · RB','공격 RB','OFF RB'],['수비 · 라인배커','Defense · LB','수비 LB','DEF LB'],['공격 · 패스 받기','Offense · Receiver','공격 패스','OFF REC']];
for(const [role,english,short,shortEnglish] of roles)test(`[I3-B3] ${role} follows the inclusive 650px breakpoint in both languages`,()=>{
 assert.equal(translate(role,en),english);
 for(const width of [390,650,651,900,1280]){
  assert.equal(experienceRole(role,width),width<=650?short:role);
  assert.equal(experienceRole(role,width,'en'),width<=650?shortEnglish:english);
 }
});
test('[I3-B3] opening, evasion and each team scene provide the specified role',()=>{
 assert.equal(experienceView(0,'goal').role,'');
 for(const hasBall of [false,true])assert.equal(openingExperience({round:0,phase:'solo',hasBall},{controllable:true}).role,'공격');
 assert.equal(openingExperience({round:1,phase:'defense',defenseLesson:true},{controllable:true}).role,'수비');
 assert.equal(evasionExperience(createJuke()).role,'공격');assert.equal(evasionExperience({...createJuke(),context:'lab'}).role,'');
 const m=createTeamMatch();assert.equal(teamExperience(m).role,'');m.roleIntro=null;assert.equal(teamExperience(m).role,'');
 formation(m);assert.equal(teamExperience(m).role,'공격 · 러닝백');m.trial=true;assert.equal(teamExperience(m).role,'공격 · 러닝백');
 m.drive=1;m.newDrive=true;formation(m);assert.equal(teamExperience(m).role,'수비 · 라인배커');
 startReceiving(m);assert.equal(teamExperience(m).role,'공격 · 패스 받기');m.roleIntro={side:'offense',index:0};assert.equal(teamExperience(m).role,'');
});
function documentStub(width,language){
 const elements=new Map();return {defaultView:{innerWidth:width},documentElement:{lang:language},querySelector(id){if(!elements.has(id))elements.set(id,{textContent:'',hidden:false,attrs:{},setAttribute(k,v){this.attrs[k]=v;}});return elements.get(id);}};
}
for(const language of ['ko','en'])test(`[I3-B3] ${language} rendering resizes and switches between play badge, review heading and no role`,()=>{
 const doc=documentStub(900,language),view=experienceView(4,'goal',{role:'공격 · 러닝백'});
 renderExperience(doc,view);const badge=doc.querySelector('#experience-role');assert.equal(badge.hidden,false);assert.equal(badge.textContent,language==='en'?'Offense · RB':'공격 · 러닝백');assert.equal(badge.attrs['data-side'],'offense');
 doc.defaultView.innerWidth=390;renderExperience(doc,view);assert.equal(badge.textContent,language==='en'?'OFF RB':'공격 RB');
 doc.defaultView.innerWidth=900;renderExperience(doc,{...view,role:'수비 · 라인배커',state:'review'});assert.equal(badge.hidden,true);assert.equal(badge.attrs['data-side'],'defense');assert.equal(doc.querySelector('#experience-stage').textContent,view.heading+' · '+(language==='en'?'Defense · LB':'수비 · 라인배커'));
 renderExperience(doc,{...view,role:''});assert.equal(badge.hidden,true);assert.equal(doc.querySelector('#experience-stage').textContent,view.heading);
 for(const phase of ['snap','handoff','result']){const m=createTeamMatch();m.roleIntro=null;m.phase=phase;renderExperience(doc,teamExperience(m));assert.equal(doc.querySelector('#experience').hidden,true);}
});
test('[I3-B3] all four pages contain one role span immediately before the goal',()=>{
 for(const file of ['index','juke','team','practice']){const html=readFileSync(new URL(`../dist/${file}.html`,import.meta.url),'utf8');assert.equal((html.match(/id="experience-role"/g)||[]).length,1);assert.ok(html.includes('<span id="experience-role"></span><strong id="experience-goal">'));}
});
test('[I3-B1,B3] lab retains numbered warnings, original cue and no role',()=>{
 const g=inputCueHarness('juke',{search:'?lab=1'});g.click('#start');
 g.run("m.active=2;m.defenders[2].phase='windup';m.defenders[2].clock=.3;m.hero.z=m.defenders[2].z+3;updateUI();render(0)");
 assert.equal(g.elements.get('#defender-cue').textContent,'#54 · 아직…');assert.equal(g.elements.get('#cue').textContent,'54번은 한 박자 더 기다려. 발을 봐!');assert.equal(g.elements.get('#experience-role').hidden,true);
 g.run("m.active=0;m.defenders[0].phase='windup';m.defenders[0].clock=.3;updateUI();render(0)");assert.equal(g.elements.get('#defender-cue').textContent,'#91 · 달려들 준비');
});
test('[I3-B1] connected controller strings contain no obsolete opponent names',()=>{
 // Locale aliases keep historical/lab regression inputs translatable; they are not emitted by connected pages.
 const root=new URL('../dist/',import.meta.url);
 function files(dir){return readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?(e.name==='vendor'||e.name==='sounds'||e.name==='locales'?[]:files(new URL(e.name+'/',dir))):/\.(?:m?js|html)$/.test(e.name)?[new URL(e.name,dir)]:[]);}
 for(const file of files(root)){
  const s=readFileSync(file,'utf8').replaceAll('피칸(54번)','').replaceAll('54번은 한 박자 더 기다려. 발을 봐!','');
  assert.doesNotMatch(s,/54번|#54|상대 라인|마지막 수비/,file.pathname);
 }
});
