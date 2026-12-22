import test from 'node:test';
import assert from 'node:assert/strict';
import {CHAPTERS,teamExperience,evasionExperience,EVASION,renderExperience,wireExperience} from '../dist/experience.mjs';
import {RELEASE} from '../dist/release.mjs';
import * as T from '../dist/team-match.mjs';
import * as P from '../dist/position-intro.mjs';
import * as S from '../dist/story-flow.mjs';
import * as J from '../dist/juke-model.mjs';
import {ready,attack,defense} from '../scripts/team-choice-benchmark.mjs';
import {readFileSync} from 'node:fs';
const idle={x:0,z:0};
function waiting({defending=false,receiving=false}={}){
 const m=T.createTeamMatch();if(receiving)T.startReceiving(m);else{m.drive=defending?1:0;m.newDrive=true;T.formation(m);}
 const h=T.getActor(m,'hodu');h.x=m.ready.x;h.z=defending?4:m.ready.z;
 for(let i=0;i<400&&m.phase!=='live';i++)T.stepTeamMatch(m,idle,1/60);
 return m;
}
test('arrival greeting and all three required cards share a chapter; a card never claims growth',()=>{
 const m=T.createTeamMatch();assert.equal(m.learning.seen.offense_positions,undefined);
 for(const actor of ['block','qb','hodu']){
  assert.equal(P.currentPositionIntro(m).actor,actor);assert.equal(teamExperience(m).chapter,3);
  const actors=structuredClone(m.actors);T.stepTeamMatch(m,{x:1,z:-1},.1);assert.deepEqual(m.actors,actors);
  P.advancePositionIntro(m);
 }
 assert.equal(m.story,3);assert.equal(m.phase,'story');assert.equal(m.learning.seen.offense_positions,true);
 T.continueTeamMatch(m);assert.equal(m.phase,'formation');assert.equal(m.roleIntro,null);assert.equal(teamExperience(m).chapter,4);
 m.phase='training';assert.equal(teamExperience(m).chapter,5);
 T.startReceiving(m);assert.equal(teamExperience(m).chapter,6);assert.equal(CHAPTERS.length,7);
});
for(const mode of [{},{defending:true},{receiving:true}])test(`ball transfer pauses for readiness: ${JSON.stringify(mode)}`,()=>{
 const m=waiting(mode);assert.equal(m.awaitingRun,true);const actors=structuredClone(m.actors),before=m.playTime;
 for(let i=0;i<600;i++)T.stepTeamMatch(m,idle,1/60);
 assert.deepEqual(m.actors,actors);assert.equal(m.playTime,before);assert.equal(m.phase,'live');assert.match(teamExperience(m).control,/잠깐 멈춤/);
 T.stepTeamMatch(m,{x:1,z:0},1/60);assert.equal(m.awaitingRun,false);assert.notDeepEqual(m.actors,actors);
});
test('held direction during transfer cannot trigger an unintended start',()=>{
 const m=waiting();m.needsRelease=true;const z=T.getActor(m,'hodu').z;
 for(let i=0;i<240;i++)T.stepTeamMatch(m,{x:0,z:-1},1/120);
 assert.equal(m.awaitingRun,true);assert.equal(T.getActor(m,'hodu').z,z);
 T.stepTeamMatch(m,idle,1/120);T.stepTeamMatch(m,{x:0,z:-1},1/120);assert.equal(m.awaitingRun,false);
});
test('the same visual windup and near-miss slowdown contract applies to evasion and team practice',()=>{
 assert.equal(J.DEFAULTS.windup,T.PRACTICE_DEFENSE.windup);assert.equal(J.DEFAULTS.slowDuration,EVASION.slowDuration);
 const m=attack('read',{fps:15});const juke=m.evasion.events.find(e=>e.type==='juke');assert.ok(juke);assert.ok(juke.minDistance>T.BODY_DIAMETER);assert.ok(juke.minDistance<=T.BODY_DIAMETER+EVASION.nearMargin);
 const ids=m.evasion.events.map(e=>e.defender+':'+e.time);assert.equal(new Set(ids).size,ids.length);
 assert.equal(attack('straight').evasion.events.some(e=>e.defender==='rival'&&e.type==='juke'),false);
 assert.equal(defense('chase').history.at(-1).tackler,'hodu');
});
test('a near-miss slows every actor while the slow timer uses real time',()=>{
 const m=T.createTeamMatch();T.formation(m);ready(m);for(const a of m.actors)if(a.id!=='hodu'){a.x=9;a.z=-19;}
 m.evasion.slow=.3;const t=m.playTime;T.stepTeamMatch(m,{x:0,z:-1},.1);
 assert.ok(Math.abs(m.playTime-t-.1*EVASION.slowScale)<.001);assert.ok(Math.abs(m.evasion.slow-.2)<.001);
});
test('handoff schema is independent from product releases and migrates old links and storage',()=>{
 const legacy={version:18,stage:'team',introSeconds:20,learning:{seen:{first_down:true}},juke:{outcome:'tackle',jukes:0,bestCombo:0,attempts:1,seconds:7}};
 const data=S.loadHandoff(key=>key===S.LEGACY_STORY_KEY?JSON.stringify(legacy):null);
 assert.equal(data.schemaVersion,1);assert.equal(data.version,undefined);assert.equal(data.learning.seen.first_down,true);
 const url=S.handoffURL(legacy);assert.match(decodeURIComponent(url),/schemaVersion/);assert.doesNotMatch(decodeURIComponent(url),/"version":18/);
 assert.equal(S.readHandoff({...legacy,schemaVersion:999}),null);assert.equal(RELEASE.version,null);
});
test('all playable pages contain the same goal, controls, legend and information menu',()=>{
 for(const file of ['index.html','juke.html','team.html','practice.html']){
  const html=readFileSync(new URL('../dist/'+file,import.meta.url),'utf8');
  for(const id of ['experience','experience-stage','experience-goal','experience-ball','experience-control','experience-pause','experience-close','experience-build'])assert.equal([...html.matchAll(new RegExp(`id="${id}"`,'g'))].length,1,`${file}: ${id}`);
  assert.match(html,/experience.css/);assert.doesNotMatch(html,/\bv26\b/);
 }
});
test('information menu pauses and restores the prior pause state without resuming accidentally',()=>{
 const nodes=new Map();const doc={querySelector:id=>{if(!nodes.has(id))nodes.set(id,{hidden:true,textContent:'',setAttribute(){},addEventListener(){},focus(){}});return nodes.get(id);}};let paused=false;
 wireExperience(doc,{isPaused:()=>paused,setPaused:v=>paused=v,release:'preview'});
 doc.querySelector('#experience-info').onclick();assert.equal(paused,true);assert.equal(doc.querySelector('#experience-details').hidden,false);
 doc.querySelector('#experience-close').onclick();assert.equal(paused,false);
 paused=true;doc.querySelector('#experience-info').onclick();doc.querySelector('#experience-close').onclick();assert.equal(paused,true);
 renderExperience(doc,evasionExperience(J.createJuke()));assert.match(doc.querySelector('#experience-stage').textContent,/^연습 · 피하는 순간$/);
});

test('restart always opens the story introduction and drops chapter and lab settings', () => {
 for (const page of ['index', 'practice', 'juke', 'team']) {
  const html = readFileSync(new URL(`../dist/${page}.html`, import.meta.url), 'utf8');
  assert.match(html, /id="experience-home" href="\.\/" data-story-home>.*게임 처음으로/, page);
  for (const id of ['experience-paused', 'experience-details']) {
   const surface = html.match(new RegExp(`id="${id}"[^>]*>(.*?)</(?:nav|section)>`, 's'));
   assert.match(surface[1], /<a [^>]*href="\.\/"[^>]*data-story-home[^>]*>.*?게임 처음으로/s, `${page} ${id}`);
  }
  const current = new URL(`https://example.test/game/${page}.html?lab=1&legacy=1&record=1&events=0#story=fixture`);
  const opening = new URL(S.storyStartURL('ko', current.search), current);
  assert.equal(opening.href, 'https://example.test/game/?lang=ko&record=1&events=0');
 }
 assert.equal(S.storyStartURL('en'), './?lang=en');
 assert.equal(new URL(S.storyStartURL('en', '', ''), 'file:///game/demo.html').href, 'file:///game/demo.html?lang=en');
});

test('deployment metadata records only a validated commit and does not invent a release',async()=>{
 const {mkdtempSync,mkdirSync,copyFileSync,rmSync}=await import('node:fs');const {tmpdir}=await import('node:os');const {join}=await import('node:path');const {execFileSync}=await import('node:child_process');
 const dir=mkdtempSync(join(tmpdir(),'hodu-build-'));
 try{mkdirSync(join(dir,'scripts'));mkdirSync(join(dir,'dist'));copyFileSync(new URL('../scripts/write-build-info.mjs',import.meta.url),join(dir,'scripts/write-build-info.mjs'));
  for(const [value,expected] of [['a'.repeat(40),'a'.repeat(40)],['invalid; javascript',null]]){
   execFileSync(process.execPath,[join(dir,'scripts/write-build-info.mjs')],{env:{...process.env,VERCEL_GIT_COMMIT_SHA:value}});
   const output=readFileSync(join(dir,'dist/build-info.mjs'),'utf8');assert.equal(JSON.parse(output.replace('export const BUILD = ','').trim().replace(/;$/,'')).commit,expected);
  }
 }finally{rmSync(dir,{recursive:true,force:true});}
});

test('review screens describe the current decision rather than continuing to instruct running',()=>{
 const m=T.createTeamMatch();T.formation(m);m.drive=1;m.newDrive=true;T.formation(m);
 m.phase='training';assert.match(teamExperience(m).goal,/강점/);assert.doesNotMatch(teamExperience(m).goal,/막아/);
 m.phase='trained';assert.match(teamExperience(m).goal,/같은 배치/);
 m.phase='trial_done';assert.match(teamExperience(m).goal,/비교/);
 m.phase='result';assert.match(teamExperience(m).goal,/결과/);
 const j=J.createJuke();j.context='lab';j.phase='result';assert.match(evasionExperience(j).control,/한 번 더/);assert.doesNotMatch(evasionExperience(j).control,/동료/);
});

// [A1,A4] Results/modals leave the action visible, while ordinary review keeps its card.
test('[A1,A4] goal visibility follows the actual scene and encounter',()=>{
 const j=J.createJuke();assert.equal(evasionExperience(j).hidden,true);J.startJuke(j);
 assert.equal(evasionExperience(j).hidden,false);j.defenders[0].phase='windup';assert.equal(evasionExperience(j).hidden,true);
 j.phase='result';assert.equal(evasionExperience(j).hidden,true);
 const m=T.createTeamMatch();assert.equal(teamExperience(m).hidden,true);
 while(m.roleIntro)P.advancePositionIntro(m);assert.equal(teamExperience(m).hidden,false);
 T.continueTeamMatch(m);assert.equal(teamExperience(m).hidden,false);m.phase='result';assert.equal(teamExperience(m).hidden,true);
});
