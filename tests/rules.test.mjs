import test from 'node:test';
import assert from 'node:assert/strict';
import {createPossession,resolvePlay,resumePossession,renewTarget} from '../dist/rules.mjs';
for(const direction of [-1,1]){
 const create=()=>createPossession({team:direction===-1?'hodu':'opponent',direction,spotZ:0,goalZ:direction*10,ownGoalZ:-direction*10});
 test(`same rules in direction ${direction}: short gains, unchanged target, then a new series`,()=>{
  const s=create();assert.equal(s.targetZ,4*direction);
  assert.equal(resolvePlay(s,direction),'continue');assert.equal(s.gain,2.5);assert.equal(s.chances,3);
  assert.equal(resolvePlay(s,9*direction),'continue');assert.equal(s.history.length,1);
  assert.equal(resumePossession(s),true);assert.equal(s.playStartZ,direction);assert.equal(s.targetZ,4*direction);
  assert.equal(resolvePlay(s,4*direction),'first_down');assert.equal(s.chances,4);assert.equal(s.targetZ,4*direction);
  renewTarget(s);assert.equal(s.targetZ,8*direction);assert.equal(resumePossession(s),true);
 });
 test(`same rules in direction ${direction}: four unsuccessful stops end possession`,()=>{
  const s=create();for(let i=0;i<4;i++){assert.equal(resolvePlay(s,0),i===3?'turnover':'continue');assert.equal(s.chances,3-i);if(i<3)resumePossession(s);}
  assert.equal(resumePossession(s),false);assert.equal(s.history.length,4);assert.equal(s.spotZ,0);
 });
 test(`same rules in direction ${direction}: negative yards keep the target fixed`,()=>{
  const s=create();resolvePlay(s,-2*direction);assert.equal(s.gain,-5);assert.equal(s.chances,3);
  resumePossession(s);assert.equal((s.targetZ-s.playStartZ)*direction/.4,15);
 });
 test(`same rules in direction ${direction}: touchdown has priority and awards six`,()=>{
  const s=create();s.chances=1;assert.equal(resolvePlay(s,10*direction),'touchdown');assert.equal(s.points,6);
  assert.equal(s.scoringTeam,s.team);assert.equal(s.chances,1);assert.equal(resumePossession(s),false);
 });
 test(`same rules in direction ${direction}: goal-to-go ends at the goal`,()=>{
  const s=create();resolvePlay(s,8*direction);resumePossession(s);assert.equal(s.targetZ,10*direction);
 });
 test(`same rules in direction ${direction}: caught in own end zone awards a safety`,()=>{
  const s=create();assert.equal(resolvePlay(s,-10*direction),'safety');assert.equal(s.points,2);
  assert.notEqual(s.scoringTeam,s.team);assert.equal(resumePossession(s),false);
 });
}
