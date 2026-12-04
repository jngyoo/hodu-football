const {chromium} = require('playwright-core');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const dir = 'browser-evidence';
fs.mkdirSync(dir,{recursive:true});
const cases = [
  ['opening',1280,720,'en','menu'], ['opening',390,844,'ko','menu'],
  ['evasion',1280,720,'ko','pause'], ['team',390,844,'en','recap'],
  ['team',844,390,'ko','menu'],
];
const [host,width,height,lang,source] = cases[Number(process.env.CASE)];
const mobile=width<900;
const probe = {
  opening: 'window.readHost=()=>({model:onboarding,state,paused,absolute,camera:camera.position.toArray(),keys:[...keys],pad:padInput.toArray(),viewSize});',
  evasion: 'window.readHost=()=>({model:m,paused,tuning,session,absolute,keys:[...keys],touch:touch.size,camera:camera.position.toArray()});',
  team: 'window.readHost=()=>({model:m,paused:teamPaused,dayRecap,keys:[...keys],held:[...held],touch:touch.size,absolute,camera:camera.position.toArray()});',
};
const recapFixture = `
 window.prepareCompletedReception=async()=>{
   const {startReceiving,finishTeamPlay}=await import('./team-match.mjs');
   startReceiving(m);m.phase='live';m.receiving.caught=true;m.receiving.catchZ=-12;
   finishTeamPlay(m,m.rules.goalZ,'touchdown');continueTeamMatch(m);ui();
 };`;
const script = {opening:'game.js',evasion:'juke.js',team:'journey.js'}[host];
const entry = {opening:'/',evasion:'/juke.html',team:'/team.html'}[host];
const shots=[],geometry=[],errors=[];
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:'/usr/bin/google-chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--disable-dev-shm-usage']});
 const ctx=await b.newContext({viewport:{width,height},hasTouch:mobile,isMobile:mobile,deviceScaleFactor:1});
 const page=await ctx.newPage();page.setDefaultTimeout(55000);
 const loc=s=>page.locator(s);
 const tap=async s=>mobile?loc(s).tap({force:true}):loc(s).click({force:true});
 const step=ms=>page.clock.fastForward(ms);
 const shot=async name=>{await page.screenshot({path:path.join(dir,name+'.png')});shots.push(name);};
 const hostState=()=>page.evaluate(()=>JSON.stringify(window.readHost()));
 const storage=()=>page.evaluate(()=>JSON.stringify({progress:localStorage.getItem('hodu-progress'),chapters:Object.entries(sessionStorage).filter(([key])=>key.startsWith('hodu-')&&!key.includes('events')),mainEvents:JSON.parse(localStorage.getItem('hodu-events')||'[]').filter(e=>!e.name.startsWith('spectator_'))}));
 async function stage(wanted) {assert.equal(await loc('#spectator-dialog').getAttribute('data-phase'),wanted);}
 async function layout(phase) {
   const result=await page.evaluate(()=>{
    const dlg=document.querySelector('#spectator-dialog');
    const rect=el=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y,r:r.right,b:r.bottom};};
    const all=[...dlg.querySelectorAll('h2,.sp-exit,.sp-distance,.sp-field,.sp-prompt,.sp-reason,.sp-choices button,.sp-replay,.sp-primary')].filter(el=>el.getClientRects().length).map(el=>[el.className||el.tagName,rect(el)]);
    const labels=[...dlg.querySelectorAll('.sp-mark:not([hidden]) b,.sp-direction')].filter(el=>el.getClientRects().length).map(el=>[el.textContent,rect(el)]);
    return {all,labels,field:rect(dlg.querySelector('.sp-field')),size:[dlg.clientHeight,dlg.scrollHeight],gl:!!dlg.querySelector('canvas').getContext('webgl2')};
   });
   const overlaps=(a,b)=>Math.min(a.r,b.r)-Math.max(a.x,b.x)>1&&Math.min(a.b,b.b)-Math.max(a.y,b.y)>1;
   for(const [k,a] of result.all){assert(a.x>=-1&&a.r<=width+1&&a.y>=-1&&a.b<=height+1,'viewport '+k+' '+JSON.stringify(a));}
   for(let i=0;i<result.all.length;i++)for(let j=0;j<i;j++)assert(!overlaps(result.all[i][1],result.all[j][1]),'overlap '+result.all[i][0]+' / '+result.all[j][0]);
   for(const [txt,r] of result.labels)assert(r.x>=result.field.x-1&&r.r<=result.field.r+1&&r.y>=result.field.y-1&&r.b<=result.field.b+1,'field label '+txt);
   for(let i=0;i<result.labels.length;i++)for(let j=0;j<i;j++)assert(!overlaps(result.labels[i][1],result.labels[j][1]),'label collision '+result.labels[i][0]+' / '+result.labels[j][0]);
   assert(result.gl,'actual WebGL characters');geometry.push({phase,...result});
 }
 async function playAndFreeze() {
   const scene=(await loc('.sp-scene').innerText()).match(/\d/)[0];await step(32);
   if(process.env.CASE==='0'&&scene==='1'){
     for(let i=1;i<=7;i++){await step(280);await shot('motion-'+i);}
     await step(350);
   }else{await step(950);await shot('scene-'+scene+'-running');await step(1400);}
   await stage('question');
 }
 async function checkStart(i) {
   await stage('setup');
   assert.equal(await loc('.sp-distance').innerText(),['1st & 10','3rd & 2','4th & 2'][i]);
   assert(await loc('.sp-old-target').isHidden()&&await loc('.sp-spot').isHidden());
 }
 try{
   page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource/.test(m.text()))errors.push(m.text());});
   await page.clock.install({time:new Date('2026-01-01T00:00:00Z')});await page.clock.pauseAt(new Date('2026-01-01T00:00:01Z'));
   await page.route('https://fonts.**/**',r=>r.abort());
   // Test-only read observers and one completed-reception fixture. No hook ships in dist.
   await page.route('**/'+script,async r=>{const response=await r.fetch();await r.fulfill({response,body:(await response.text())+'\n'+probe[host]+(source==='recap'?recapFixture:'')});});
   await page.goto('http://127.0.0.1:8764'+entry+'?lang='+lang,{waitUntil:'load'});
   await page.waitForFunction(()=>typeof window.readHost==='function',null,{polling:100});
   await step(35);
   if(host==='opening') {
     await tap('#overview-skip');for(let k=0;k<23;k++)await step(40);
     assert.equal((JSON.parse(await hostState())).model.phase,'greeting');
   }
   if(host==='evasion'){await tap('#start');await step(35);assert.equal((JSON.parse(await hostState())).model.phase,'running');}
   if(source==='recap'){await page.evaluate(()=>window.prepareCompletedReception());await step(32);await tap('#day-recap-open');assert(await loc('#day-recap').isVisible());}
   if(source==='menu')await tap('#experience-info');
   if(source==='pause')await tap('#experience-pause');
   const prior=await hostState(),priorStorage=await storage(),priorPaused=JSON.parse(prior).paused;
   const trigger='[data-spectator-entry="'+source+'"]';
   if(host==='team'&&source==='recap')await shot('recap-entry');
   await tap(trigger);await checkStart(0);await shot('A-start');await layout('setup');
   assert.deepEqual(JSON.parse(await hostState()),JSON.parse(prior));
   await page.keyboard.press('ArrowUp');await page.keyboard.press('KeyW');await page.keyboard.press('KeyM');
   const outcomes=['continue','first_down','turnover'],next=['2nd & 6','1st & 10','1st & 10'];
   for(let i=0;i<3;i++){
     await checkStart(i);const letter='ABC'[i];if(!mobile&&i===0)await page.keyboard.press('Enter');else await tap('.sp-primary');
     await playAndFreeze();await layout(letter+' question');
     assert.equal(await loc('.sp-distance').innerText(),['1st & 10','3rd & 2','4th & 2'][i]);
     assert.equal(await loc('.sp-choices button:visible').count(),3);
     assert(await loc('.sp-spot').isVisible());assert.match(await loc('.sp-spot').innerText(), /Tackled|태클/);assert(await loc('.sp-reason').isHidden());
     assert(await loc('.sp-old-target').isHidden());await shot(letter+'-question');
     const original=await loc('.sp-field').screenshot();
     const pick=i===0?'turnover':i===1?'continue':'turnover';
     await tap('[data-choice="'+pick+'"]');await stage('feedback');
     assert.equal(await loc('.sp-distance').innerText(),next[i]);assert(await loc('.sp-spot').isVisible());
     assert.equal(await loc('.sp-old-target').isVisible(),i>0);
     assert.equal(await loc('.sp-direction').getAttribute('data-side'),i===2?'opponent':'hodu');
     const marks=await page.evaluate(()=>Object.fromEntries(['target','old-target','spot'].map(k=>[k,parseFloat(document.querySelector('.sp-'+k).style.left)])));
     const yard=p=>Math.round(p*28/100-12);
     assert.deepEqual([yard(marks.target),yard(marks['old-target']),yard(marks.spot)],[[10,10,4],[13,2,3],[-9,2,1]][i]);
     const text=await loc('#spectator-dialog').innerText();
     assert.equal(/[가-힣]/.test(text),lang==='ko');assert(!/[{}]/.test(text));if(lang==='en')assert.match(text,[/6 yards still to go/,/3-yard run/,/1 yard short/][i]);
     await shot(letter+'-feedback');await layout(letter+' feedback');
     if(i===0){
       await tap('.sp-replay');await step(32);await step(2500);await stage('question');
       assert.deepEqual(await loc('.sp-field').screenshot(),original,'replayed final pixels');
       await tap('[data-choice="continue"]');await stage('feedback');
     }
     assert.equal(await hostState(),prior,'frozen host model, camera and input');assert.equal(await storage(),priorStorage,'score, progress and main events');
     await tap('.sp-primary');
   }
   assert(await loc('#spectator-dialog').isHidden());assert.equal(await hostState(),prior);assert.equal(await storage(),priorStorage);
   assert.equal(await page.evaluate(()=>document.activeElement.dataset.spectatorEntry),source);
   assert.equal(JSON.parse(await hostState()).paused,priorPaused);
   const events=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('hodu-events')).filter(e=>e.name.startsWith('spectator_')));
   const first=await events();assert.deepEqual(first.map(e=>e.name.replace('spectator_','')),['start','first_answer','replay','retry_answer','next','first_answer','next','first_answer','next','exit']);
   assert.deepEqual(first.filter(e=>e.name.endsWith('answer')).map(e=>[e.scene,e.attempt,e.correct]),[['A',1,false],['A',2,true],['B',1,false],['C',1,true]]);
   assert.equal(first.at(-1).completed,true);assert.equal(first.at(-1).reason,'finish');
   // Reopen, leave midway using Escape. A held key must never move the main game.
   await tap(trigger);await tap('.sp-primary');await step(32);await step(700);await page.keyboard.down('ArrowRight');
   await page.keyboard.press('Escape');await page.keyboard.down('ArrowRight');await page.keyboard.up('ArrowRight');
   assert(await loc('#spectator-dialog').isHidden());assert.equal(await hostState(),prior);assert.equal(await storage(),priorStorage);
   const second=(await events()).slice(first.length);assert.deepEqual(second.map(e=>e.name),['spectator_start','spectator_exit']);assert.equal(second.at(-1).completed,false);
   await tap(trigger);await tap('.sp-exit');assert(await loc('#spectator-dialog').isHidden());assert.equal(await hostState(),prior);
   if(source==='menu')await tap('#experience-close');
   if(source==='pause'){assert(await loc('#experience-paused').isVisible());await tap('#experience-resume');}
   if(host==='opening'){
     const before=JSON.parse(await hostState()).model.hero.x;
     await page.keyboard.down('ArrowRight');for(let k=0;k<10;k++)await step(40);await page.keyboard.up('ArrowRight');
     assert(JSON.parse(await hostState()).model.hero.x>before+.1,'fresh game input after exit');
   }else if(host==='evasion'){const before=JSON.parse(await hostState()).model.time;await step(40);assert(JSON.parse(await hostState()).model.time>before);}
   else if(source==='recap'){assert(await loc('#day-recap').isVisible());await shot('recap-restored');}
   else {const before=JSON.parse(await hostState()).model.roleIntro.index;await tap('#intro-next');await step(32);assert.notEqual(JSON.parse(await hostState()).model.roleIntro.index,before);}
   assert.deepEqual(errors,[]);console.log('PASS',host,source,width,height,lang);
 }catch(e){errors.push(String(e.message).slice(0,3000));console.log('FAIL',e.message);await page.screenshot({path:path.join(dir,'failure.png')}).catch(()=>{});throw e;}
 finally{fs.writeFileSync(path.join(dir,'results.json'),JSON.stringify({host,source,width,height,lang,shots,geometry,errors},null,2));await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
