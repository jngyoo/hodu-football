const {chromium} = require('playwright-core');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const dir = process.env.QA_OUTPUT || 'browser-evidence';
fs.mkdirSync(dir, {recursive:true});
const origin = process.env.QA_ORIGIN || 'http://127.0.0.1:8764';
const runs = [];
const errors = [];

async function run(browser, width, height, lang, skip, mobile, throughRival=true) {
  const ctx = await browser.newContext({viewport:{width,height},hasTouch:mobile,isMobile:mobile,deviceScaleFactor:1,reducedMotion:'no-preference'});
  const page = await ctx.newPage();
  const name = [width,height,lang,skip?'skip':'watch'].join('-');
  const report = {name,beats:[],start:null};
  const shot = async id => page.screenshot({path:path.join(dir,name+'-'+id+'.png'),timeout:30000});
  const press = key => page.keyboard.press(key);
  async function step(ms) {
    for(let t=0;t<ms;t+=40)await page.clock.fastForward(Math.min(40,ms-t));
  }
  const phase = () => page.evaluate(()=>JSON.parse(sessionStorage.getItem('hodu-onboarding-v16') || '{}').phase);
  const phases = () => page.evaluate(()=>JSON.parse(localStorage.getItem('hodu-events') || '[]').filter(e=>e.name==='phase'||e.name==='milestone'));
  const rects = selectors => page.evaluate(selectors=>Object.fromEntries(selectors.map(sel=>{
    const el=document.querySelector(sel);
    if(!el||el.hidden||getComputedStyle(el).visibility==='hidden'||!el.getClientRects().length)return [sel,null];
    const {left,right,top,bottom}=el.getBoundingClientRect();
    return [sel,{left,right,top,bottom}];
  })),selectors);
  const separate=(a,b,msg)=>assert(!a||!b||a.bottom<=b.top+1||b.bottom<=a.top+1||a.right<=b.left+1||b.right<=a.left+1,msg);
  const input = await ctx.newCDPSession(page);
  const hold = async (key,pad,ms) => {
    if(mobile){
      const box=await page.locator(pad).boundingBox();
      assert(box,'visible touch control '+pad);
      await input.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width/2,y:box.y+box.height/2}]});
      await step(ms);
      await input.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    }else{
      await page.keyboard.down(key);await step(ms);await page.keyboard.up(key);
    }
  };
  try {
    page.on('pageerror',e=>errors.push(name+': '+e.message));
    await page.clock.install({time:new Date('2026-01-01T10:00:00Z')});
    await page.clock.pauseAt(new Date('2026-01-01T10:00:01Z'));
    page.setDefaultTimeout(12000);
    await page.route('https://fonts.googleapis.com/**',route=>route.abort());
    await page.goto(origin+'/?lang='+lang,{waitUntil:'load',timeout:25000});
    await page.locator('#game-overview[data-beat=teams]').waitFor({state:'visible'});
    await step(40);
    for(const [i,beat] of ['teams','offense','defense','practice'].entries()){
      assert.equal(await page.locator('#game-overview').getAttribute('data-beat'),beat);
      const r=await rects(['#overview-score','#overview-field','#overview-tag','#overview-runner-tag','#overview-caption','#overview-skip','#language-menu','#experience-actions','#resume-story']);
      const cap=r['#overview-caption'],field=r['#overview-field'];
      assert(cap&&field&&field.bottom<=cap.top+1,'field above caption '+beat+' '+name);
      assert(cap.left>=0&&cap.right<=width+1&&cap.bottom<=height,'caption fits');
      for(const sel of ['#overview-tag','#overview-runner-tag']){
        const tag=r[sel];
        if(tag){assert(tag.left>=0&&tag.right<=width+1&&tag.top>=field.top-1&&tag.bottom<=field.bottom+1,'tag inside field '+name+' '+beat+' '+sel);separate(tag,cap,'tag/caption');}
      }
      separate(r['#overview-tag'],r['#overview-runner-tag'],'two field labels');
      separate(r['#overview-score'],field,'score/field');
      separate(r['#overview-score'],r['#language-menu'],'score/language');
      separate(r['#overview-score'],r['#experience-actions'],'score/menu');
      separate(cap,r['#overview-skip'],'caption/skip');
      if(lang==='en')assert(!/[가-힣]/.test(await page.locator('#game-overview').innerText()),'English overview');
      assert.equal((await phases()).length,0);
      report.beats.push({beat,caption:await page.locator('#overview-caption').innerText(),rects:r});
      await shot(beat);console.log('Captured',name,beat);
      if(skip&&i===1){await page.locator('#overview-skip').click({force:true});break;}
      // Advance the presentation clock in foreground frames, without skipping a beat.
      for(let ticks=0;ticks<18;ticks++){
        await page.clock.fastForward(350);
        if(await page.locator('#game-overview').isHidden()||await page.locator('#game-overview').getAttribute('data-beat')!==beat)break;
      }
    }
    await page.locator('#game-overview').waitFor({state:'hidden'});
    const initial=await page.evaluate(()=>JSON.parse(sessionStorage.getItem('hodu-onboarding-v16')));
    assert.equal(initial.phase,'tying');assert.equal(initial.metrics.totalSeconds,0);assert.deepEqual(initial.practiceLog,[]);assert.deepEqual(initial.learning.seen,{});
    report.start=initial;
    await step(820);assert.equal(await phase(),'greeting');
    await shot('greeting');console.log('Playable greeting',name);
    if(!throughRival){runs.push(report);return;}
    await hold('ArrowRight','#dir-right',320);await hold('ArrowUp','#dir-up',1850);
    assert.equal(await phase(),'ready');
    await hold('ArrowUp','#dir-up',1750);
    assert.equal(await phase(),'touchdown');
    await step(400);
    assert.equal(await page.locator('#touchdown-banner').innerText(),lang==='en'?'Touchdown!\nOur team +6':'터치다운!\n우리 팀 +6점');
    const score=await rects(['#touchdown-banner','#language-menu','#experience-actions']);
    separate(score['#touchdown-banner'],score['#language-menu'],'score/language');separate(score['#touchdown-banner'],score['#experience-actions'],'score/menu');
    await shot('score');console.log('One score',name);
    await step(1700);assert.equal(await phase(),'memory');await press('Enter');await step(32);
    assert.match(await page.locator('#onboard-line').innerText(),lang==='en'?/six points/:/우리 팀이 6점/);
    await press('Enter');await step(1500);assert.equal(await phase(),'opponent_arrival');
    const rival=await rects(['#opponent-label','#onboard-dialogue','#experience','#language-menu']);
    separate(rival['#experience'],rival['#language-menu'],'rival HUD/language selector');
    separate(rival['#opponent-label'],rival['#onboard-dialogue'],'rival label/dialogue');
    separate(rival['#opponent-label'],rival['#experience'],'rival label/HUD');
    assert.equal((await phases()).filter(e=>e.milestone==='first_touchdown').length,1);
    await shot('rival');console.log('Rival arrived',name);
    report.solo='pickup, touchdown, six-point reaction and opponent';report.rivalRects=rival;
    if(!mobile&&lang==='en'){
      await page.locator('#begin').click({force:true});await step(3150);
      for(let i=0;i<3;i++){await press('Enter');await step(32);}
      assert.equal(await phase(),'drive');await hold('ArrowRight','#dir-right',816);await hold('ArrowUp','#dir-up',2850);await step(3100);
      assert.equal(await phase(),'complete');await press('Enter');await step(200);assert.equal(await phase(),'team_join');
      await press('Enter');await page.waitForURL('**/juke.html#story=*',{waitUntil:'commit',timeout:15000});
      await page.locator('#start').waitFor({state:'visible'});
      report.next='juke.html';await shot('next');
    }
    runs.push(report);
  } finally { await ctx.close(); }
}
(async()=>{
 const options={headless:true,executablePath:process.env.QA_CHROME || '/usr/bin/google-chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--disable-dev-shm-usage']};
 const browser=await chromium.launch(options);
 try {
   const cases=[[1280,720,'en',false,false],[390,844,'ko',false,true],[390,844,'en',true,true],[1280,720,'ko',true,false,false],[844,390,'en',false,true,false]];
   for(const spec of [cases[Number(process.env.VIEWPORT_CASE)]] ){
     await run(browser,...spec);
     console.log('PASS',runs.at(-1).name,runs.at(-1).next||runs.at(-1).solo||'normal greeting');
   }
   assert.deepEqual(errors,[]);for(const run of runs)assert.deepEqual(run.start,runs[0].start);
 }finally{
   fs.writeFileSync(path.join(dir,'results.json'),JSON.stringify({runs,errors},null,2));await browser.close();
 }
})().catch(err=>{console.error(err);process.exitCode=1;});