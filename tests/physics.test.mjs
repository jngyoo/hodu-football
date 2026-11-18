import test from 'node:test';
import assert from 'node:assert/strict';
import {createMatch,stepMatch,demoInput,sweepHit,separate} from '../dist/physics.mjs';
test('continuous contacts detect bodies crossing between frames',()=>{
 assert.equal(sweepHit({x:-5,z:0},{x:5,z:0},{x:0,z:0},{x:0,z:0},2),.3);
 assert.equal(sweepHit({x:-5,z:0},{x:5,z:0},{x:5,z:0},{x:-5,z:0},2),.4);
 assert.equal(sweepHit({x:-5,z:3},{x:5,z:3},{x:0,z:0},{x:0,z:0},2),null);
});
test('teammates block movement',()=>{const m=createMatch(),b=m.blocker,h=m.hero;h.x=b.x;h.z=b.z+.3;const before={x:b.x,z:b.z};assert.equal(separate(b,h,0),true);assert.deepEqual({x:b.x,z:b.z},before);assert.ok(Math.hypot(h.x-b.x,h.z-b.z)>=h.radius+b.radius);});
for(const fps of [15,30,60,120]){
 test(`demo earns touchdown under shared collision rules at ${fps} FPS`,()=>{const m=createMatch();for(let i=0;i<fps*20&&!m.outcome;i++){stepMatch(m,demoInput(m),1/fps);if(!m.outcome)for(const d of m.defenders)assert.ok(Math.hypot(m.hero.x-d.x,m.hero.z-d.z)>=m.hero.radius+d.radius-1e-6);}assert.equal(m.outcome,'touchdown');assert.ok(m.blocks>0);assert.ok(m.dodges>0);});
 for(const boost of [false,true])test(`head-on contact stops the runner at ${fps} FPS, boost=${boost}`,()=>{const m=createMatch();m.blocker.x=-5;m.blocker.z=9;m.defenders[0].x=5;m.defenders[0].z=-8;m.defenders[1].x=0;m.defenders[1].z=4.5;for(let i=0;i<fps*10&&!m.outcome;i++)stepMatch(m,{x:0,z:-1,boost},1/fps);assert.equal(m.outcome,'tackle');assert.equal(m.contact,'21');const d=m.defenders[1];assert.ok(Math.hypot(m.hero.x-d.x,m.hero.z-d.z)>=m.hero.radius+d.radius-1e-6);const stopped=JSON.stringify(m);stepMatch(m,{x:1,z:-1,boost:true},.1);assert.equal(JSON.stringify(m),stopped);});
}
test('contact before the goal prevents a score',()=>{const m=createMatch();m.hero.z=-10.1;m.defenders[1].x=0;m.defenders[1].z=-10.2;stepMatch(m,{x:0,z:-1,boost:true},.1);assert.equal(m.outcome,'tackle');});
test('crossing the goal ends play',()=>{const m=createMatch();m.hero.x=-4;m.hero.z=-10.29;stepMatch(m,{x:0,z:-1,boost:true},.1);assert.equal(m.outcome,'touchdown');});
