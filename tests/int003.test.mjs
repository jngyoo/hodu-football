import test from 'node:test';
import assert from 'node:assert/strict';
import * as Three from '../dist/vendor/three.module.js';
import {awaitingRunCue,awaitingRunScale,sidestepDirection,sidestepCue,createSidestepArrow,renderSidestepArrow,createContactDebug} from '../dist/experience.mjs';
import {translate} from '../dist/i18n.mjs';
import en from '../dist/locales/en.mjs';
import {inputCueHarness,teamSnap} from './helpers/int003-harness.mjs';
const waits=[
 [{offense:true},'공을 받았어! 방향키를 누르면 출발','You have the ball! Press an arrow key to run'],
 [{offense:false},'피칸이 공을 받았어! 방향키를 누르면 막으러 출발','Pecan has the ball! Press an arrow key to go stop them'],
 [{offense:true,receiving:true},'방향키를 누르면 빈 곳으로 출발','Press an arrow key to run to open space']];
for(const [args,ko,english] of waits)test('[I3-A1] readiness copy and English: '+JSON.stringify(args),()=>{
 assert.equal(awaitingRunCue({...args,held:false}),ko);assert.equal(translate(ko,en),english);
 assert.equal(awaitingRunCue({...args,held:true}),'손을 뗐다가 방향키를 다시 눌러 출발!');
});
test('[I3-A1] receiving takes precedence over side; held takes precedence over all contexts',()=>{
 assert.equal(awaitingRunCue({offense:false,receiving:true}),waits[2][1]);
 assert.equal(translate(awaitingRunCue({held:true}),en),'Release, then press an arrow key again to go!');
});
for(const code of ['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyA','KeyS','KeyD'])test('[I3-A1] '+code+' hold survives clearing and repeated keydown without becoming movement',()=>{
 const g=inputCueHarness();g.key(code);g.run('clearInput()');g.key(code,'keydown',true);
 assert.equal(g.read('held.has('+JSON.stringify(code)+')'),true);assert.equal(g.read('keys.size'),0);assert.equal(g.read('Math.hypot(input().x,input().z)'),0);
 g.key(code,'keyup');assert.equal(g.read('held.size'),0);
});
for(const release of ['pointerup','pointercancel','lostpointercapture'])test('[I3-A1] pointer hold survives clearing and ends on '+release,()=>{
 const g=inputCueHarness();g.pointer('up');g.run('clearInput()');assert.equal(g.read('held.size'),1);assert.equal(g.read('input().z'),0);
 g.pointer('up',release);assert.equal(g.read('held.size'),0);
});
for(const event of ['blur','hide'])test('[I3-A1] '+event+' releases keyboard and pointer holds',()=>{
 const g=inputCueHarness();g.key('ArrowUp');g.pointer('right');g[event]();assert.equal(g.read('held.size'),0);assert.equal(g.read('keys.size+touch.size'),0);
});
for(const control of ['key','pointer'])test('[I3-A1] real transfer retains '+control+' hold cue and requires a fresh direction',()=>{
 const g=inputCueHarness();teamSnap(g);if(control==='key')g.key('ArrowUp');else g.pointer('up');g.frame(2.6);
 assert.equal(g.read('m.awaitingRun'),true);assert.equal(g.elements.get('#live-cue').textContent,'손을 뗐다가 방향키를 다시 눌러 출발!');
 const before=g.read('JSON.stringify(m.actors)');if(control==='key')g.key('ArrowUp','keydown',true);g.frame(.3);assert.equal(g.read('JSON.stringify(m.actors)'),before);
 if(control==='key')g.key('ArrowUp','keyup');else g.pointer('up','pointerup');g.frame();assert.equal(g.elements.get('#live-cue').textContent,waits[0][1]);
 if(control==='key')g.key('ArrowUp');else g.pointer('up');g.frame();assert.equal(g.read('m.awaitingRun'),false);
 const events=g.events.filter(e=>e.name==='run_start');assert.equal(events.length,1);assert.equal(events[0].via,'key');assert.equal(events[0].heldDuringWait,true);assert.ok(events[0].waitSeconds>=.3);assert.equal(events[0].waitSeconds*10,Math.round(events[0].waitSeconds*10));
 g.frame();assert.equal(g.events.filter(e=>e.name==='run_start').length,1);assert.equal(g.read('controlRing.scale.x'),1);
});
for(const via of ['button','enter'])test('[I3-A1] '+via+' starts once and records its input source',()=>{
 const g=inputCueHarness();teamSnap(g);g.frame(2.6);assert.equal(g.read('m.awaitingRun'),true);
 if(via==='button')g.click('#run-start');else g.key('Enter');g.frame();
 assert.equal(g.read('m.awaitingRun'),false);const events=g.events.filter(e=>e.name==='run_start');assert.equal(events.length,1);assert.equal(events[0].via,via);assert.equal(events[0].heldDuringWait,false);
});
test('[I3-A1] attack-only snap copy leaves the defense instruction intact',()=>{
 const g=inputCueHarness();g.run("m.roleIntro=null;m.phase='snap';m.rules.direction=-1;ui()");assert.equal(g.elements.get('#note-copy').textContent,'센터가 쿼터백에게 공을 보냈어. 공이 호두에게 오면 출발할 수 있어.');
 g.run('m.rules.direction=1;ui()');assert.equal(g.elements.get('#note-copy').textContent,'센터가 뒤로 공을 보내고 수비를 막으러 가.');
});
test('[I3-A1] readiness ring has a 0.8-second cycle and a fixed reduced-motion scale',()=>{
 assert.equal(awaitingRunScale(0),1);assert.equal(awaitingRunScale(.4),1.25);assert.equal(awaitingRunScale(.8),1);
 for(const t of [0,.1,.4,.8,4])assert.equal(awaitingRunScale(t,true),1.15);
 const g=inputCueHarness('team',{reduced:true});teamSnap(g);g.frame(2.6);assert.equal(g.read('controlRing.scale.x'),1.15);g.frame(.4);assert.equal(g.read('controlRing.scale.x'),1.15);
});
for(const [h,d,expected] of [[1,0,1],[-1,0,-1],[0,0,1],[6.4,6.3,-1],[-6.4,-6.3,1]])test('[I3-A3] sidestep direction '+h+','+d,()=>assert.equal(sidestepDirection(h,d,-6.5,6.5),expected));
const chance={chapter:'juke',hero:{x:0,z:5},defenders:[{id:'91',x:-1,phase:'windup'}],left:-6.5,right:6.5};
for(const [label,args] of [['second attempt',{attempt:2}],['lab',{connected:false}],['later defender',{defenders:[{id:'21',x:-1,phase:'windup'}]}],['trial',{chapter:'team',trial:true}],['receiving',{chapter:'team',receiving:true}],['later play',{chapter:'team',plays:1}],['defense',{chapter:'team',offense:false}]])test('[I3-A3] no first-chance arrow for '+label,()=>assert.equal(sidestepCue(null,{...chance,...args}).visible,false));
for(const chapter of ['juke','team'])test('[I3-A3] '+chapter+' arrow persists through its first lunge, then stays consumed',()=>{
 const args={...chance,chapter};let cue=sidestepCue(null,args);assert.equal(cue.visible,true);assert.equal(cue.direction,1);
 cue=sidestepCue(cue,{...args,hero:{x:-2,z:4},defenders:[{id:'91',x:0,phase:'lunge'}]});assert.equal(cue.visible,true);assert.equal(cue.direction,1);
 cue=sidestepCue(cue,{...args,defenders:[{id:'91',x:0,phase:'recover'}]});assert.equal(cue.visible,false);assert.equal(sidestepCue(cue,args).visible,false);
 assert.equal(sidestepCue(null,args).visible,true);
});
test('[I3-A3] arrow uses a 1.6-unit static teal box and cone at the requested offset',()=>{
 const scene=new Three.Scene(),arrow=createSidestepArrow(Three,scene),cue=sidestepCue(null,chance);renderSidestepArrow(arrow,cue,chance.hero);
 assert.equal(arrow.children.length,2);assert.equal(arrow.position.x,1);assert.equal(arrow.position.y,.16);assert.equal(arrow.children[0].material.color.getHexString(),'73ded0');
 assert.ok(Math.abs(new Three.Box3().setFromObject(arrow).getSize(new Three.Vector3()).x-1.6)<1e-6);
});
test('[I3-A2] numbered warnings translate for every existing opponent',()=>{
 for(const n of [54,91,21])assert.equal(translate(`${n}번이 몸을 낮췄어 · 곧 달려와! 옆 빈 곳을 봐`,en),`#${n} is crouching · a charge is coming! Find space to the side`);
});
for(const blockedStorage of [false,true])test('[I3-A4] optional hint uses the existing toggle, storage blocked='+blockedStorage,()=>{
 const g=inputCueHarness('juke',{blockedStorage});assert.equal(g.elements.get('#sound-hint').hidden,false);
 if(!blockedStorage)assert.equal(g.storage.get('hodu-sound-hint-seen'),'1');
 g.click('#sound-hint-enable');assert.equal(g.soundEnabled(),true);assert.equal(g.toggles(),1);assert.equal(g.elements.get('#sound-hint').hidden,true);
 g.click('#sound');g.frame();assert.equal(g.elements.get('#sound-hint').hidden,true);
});
for(const options of [{savedHint:true},{soundOn:true}])test('[I3-A4] no sound prompt '+JSON.stringify(options),()=>{
 const g=inputCueHarness('juke',options);assert.equal(g.elements.get('#sound-hint').hidden,true);
});
test('[I3-A6] absent debug flag creates no geometry; enabled circles use supplied radii',()=>{
 const scene=new Three.Scene();assert.equal(createContactDebug(Three,scene,''),null);assert.equal(scene.children.length,0);
 const debug=createContactDebug(Three,scene,'?debug=contact');debug.update([{id:'hodu',x:2,z:4,radius:.5},{id:'54',x:3,z:4,radius:.75}]);
 assert.equal(debug.group.children[0].scale.x,.5);assert.equal(debug.group.children[1].scale.x,.75);assert.equal(debug.group.children[0].position.x,2);
 debug.update([{id:'hodu',x:4,z:4,radius:1.1}]);assert.equal(debug.group.children[0].scale.x,1.1);assert.equal(debug.group.children[1].visible,false);
});

test('[I3-A1] paused pointer still captures release without supplying movement',()=>{
 const g=inputCueHarness();g.run('teamPaused=true');g.pointer('up');
 assert.equal(g.directions[0].captured,1);assert.equal(g.read('held.size'),1);assert.equal(g.read('touch.size'),0);
 g.pointer('up','lostpointercapture');assert.equal(g.read('held.size'),0);
});

test('[I3-A3] outlined arrow adds a wider dark body and tip below the unchanged teal geometry',()=>{
 const arrow=createSidestepArrow(Three,new Three.Scene(),{outline:true});
 assert.equal(arrow.children.length,4);
 const [body,tip,bodyBorder,tipBorder]=arrow.children;
 assert.equal(body.geometry.parameters.width,.18);assert.equal(tip.geometry.parameters.radius,.3);
 assert.equal(body.material.color.getHexString(),'73ded0');assert.equal(tip.material.color.getHexString(),'73ded0');
 assert.equal(bodyBorder.geometry.parameters.width,.34);assert.equal(tipBorder.geometry.parameters.radius,.42);
 for(const [border,fill] of [[bodyBorder,body],[tipBorder,tip]]){
  assert.equal(border.material.color.getHexString(),'1f3b33');assert.equal(border.position.y,fill.position.y-.01);assert.equal(border.position.z,fill.position.z);
 }
 assert.equal(bodyBorder.geometry.parameters.depth,body.geometry.parameters.depth);
 assert.equal(tipBorder.geometry.parameters.height,tip.geometry.parameters.height);
});
for(const direction of [-1,1])test('[I3-A3] team arrow scales to 1.4 with matching '+direction+' offset',()=>{
 const arrow=createSidestepArrow(Three,new Three.Scene(),{outline:true}),hero={x:2,z:5};
 renderSidestepArrow(arrow,{visible:true,direction},hero,true,1.4);
 assert.deepEqual(arrow.scale.toArray(),[1.4,1.4,1.4]);assert.equal(arrow.position.x,hero.x+direction*1.4);assert.equal(arrow.position.z,hero.z);
 assert.ok(Math.abs(new Three.Box3().setFromObject(arrow).getSize(new Three.Vector3()).x-1.6*1.4)<1e-6);
});
