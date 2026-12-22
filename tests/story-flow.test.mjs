import test from 'node:test';
import assert from 'node:assert/strict';
import {createOnboarding,beginOnboarding,onboardingView} from '../dist/onboarding.mjs';
import {storyHandoff,readStory} from '../dist/story-flow.mjs';
import {createTeamMatch,pursue} from '../dist/team-match.mjs';
import {readFileSync} from 'node:fs';
test('main starts with the original tying scene and only connects after the 1:1 possession',()=>{
 const html=readFileSync(new URL('../dist/index.html',import.meta.url),'utf8');assert.match(html,/data-story="connected"/);assert.match(html,/src=".\/game.js"/);
 const o=createOnboarding({connected:true});assert.equal(o.phase,'tying');assert.equal(storyHandoff(o),null);
 for(const phase of ['complete','exhausted','safety']){o.phase=phase;o.time=.8;assert.equal(beginOnboarding(o),false);o.time=1.3;beginOnboarding(o);assert.equal(o.phase,'team_join');assert.equal(onboardingView(o).buttonLabel,'팀 동료 만나러 가기');beginOnboarding(o);assert.equal(o.phase,'team_departure');assert.equal(storyHandoff(o).stage,'team');}
});
test('first downs continue the 1:1 rather than jumping to the team',()=>{const o=createOnboarding({connected:true});o.phase='earned';o.time=2;o.rules.direction=-1;o.spotZ=0;beginOnboarding(o);assert.equal(o.phase,'measure');assert.equal(storyHandoff(o),null);});
test('only experienced lessons transfer into the team match',()=>{const o=createOnboarding({connected:true});o.phase='team_departure';o.learning.seen={first_down:true,stopped_play:false,unknown:true};const data=storyHandoff(o);const m=createTeamMatch({learning:readStory(JSON.stringify(data))});assert.deepEqual(m.learning.seen,{first_down:true});for(const raw of ['bad',null,'{"version":17,"stage":"team"}'])assert.deepEqual(readStory(raw).seen,{});});
test('standalone practice still changes to defense after scoring',()=>{const o=createOnboarding();o.phase='complete';o.time=2;beginOnboarding(o);assert.equal(o.phase,'role_switch');});
test('a blocker arriving at its contact position settles without oscillation',()=>{for(const fps of [15,60,120]){const a={x:0,z:0,vx:0,vz:0,facing:0},target={x:0,z:.65};for(let i=0;i<fps*2;i++)pursue(a,target,3.4,1/fps);const z=a.z,f=a.facing;for(let i=0;i<fps;i++)pursue(a,target,3.4,1/fps);assert.ok(Math.abs(a.z-target.z)<.06);assert.equal(a.z,z);assert.equal(a.facing,f);assert.equal(a.vz,0);}});
