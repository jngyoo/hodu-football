import test from 'node:test';
import assert from 'node:assert/strict';
import {attack,defense,ready} from '../scripts/team-choice-benchmark.mjs';
import * as T from '../dist/team-match.mjs';
for(const fps of [15,60,120])test(`team decisions change outcomes at ${fps} FPS`,()=>{
 const straight=attack('straight',{fps}),lane=attack('lane',{fps}),read=attack('read',{fps});
 assert.ok(straight.rules.gain<10);assert.equal(straight.endReason,'tackle');
 assert.equal(lane.rules.outcome,'first_down');assert.equal(lane.endReason,'tackle');
 assert.equal(read.rules.outcome,'touchdown');
 for(const route of ['left','right'])assert.equal(attack(route,{fps}).endReason,'tackle');
 const prompt=defense('chase',{fps}),late=defense('chase',{fps,delay:1.2});
 assert.equal(prompt.history.at(-1).tackler,'hodu');assert.equal(late.history.at(-1).tackler,'hodu');
 assert.ok(late.rules.gain-prompt.rules.gain>7);assert.equal(defense('idle',{fps}).rules.outcome,'touchdown');
});
test('practice defender tracks during windup but cannot re-aim after committing',()=>{
 const m=T.createTeamMatch();T.formation(m);ready(m);
 const a=T.getActor(m,'rival'),h=T.runner(m);Object.assign(a,{mode:'windup',clock:.25,x:0,z:-5,vx:0,vz:0});
 Object.assign(h,{x:-2,z:1});T.stepTeamMatch(m,{x:0,z:0},1/120);const left=a.aimX;
 h.x=2;T.stepTeamMatch(m,{x:0,z:0},1/120);assert.ok(left<0&&a.aimX>0);
 a.clock=.001;T.stepTeamMatch(m,{x:0,z:0},1/120);assert.equal(a.mode,'lunge');const aim=[a.aimX,a.aimZ];
 h.x=-2;T.stepTeamMatch(m,{x:0,z:0},1/120);assert.deepEqual([a.aimX,a.aimZ],aim);
});
