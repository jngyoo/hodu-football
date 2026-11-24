import test from 'node:test';
import assert from 'node:assert/strict';
import {SoundManager, sound} from '../dist/audio.mjs';
import {SOUND_CONFIG, SOUND_MIX} from '../dist/sound-config.mjs';
import {FakeAudioContext} from './helpers/fake-audio.mjs';
import {createJuke, startJuke, stepJuke, runRecord} from '../dist/juke-model.mjs';

function setup() {
  const context = new FakeAudioContext();
  const manager = new SoundManager({contextFactory:()=>context, storage:{getItem:()=>null,setItem(){}}, debug:true, now:()=>context.currentTime*1000});
  manager.setScene({playing:true}); manager.setEnabled(true);
  return {manager, context};
}
test('all synthesized definitions schedule, finish and disconnect; noise is allocated once', () => {
  const {manager:m, context:c} = setup();
  for (const event of Object.keys(SOUND_CONFIG)) {
    m.setScene({playing:!['menu','chapter'].includes(event)});
    m.play(event); assert.equal(m.logs.at(-1).status, 'played', event);
    c.advance(3); assert.equal(m.voices.size, 0, event);
  }
  assert.equal(c.buffers, 1);
  const nodes = c.nodes.length;
  for (let i=0;i<1000;i++) m.setScene({playing:true, activity:.6, progress:.5});
  assert.equal(c.nodes.length, nodes, 'mix updates never allocate nodes');
  assert.ok(c.nodes.filter(n=>n.kind==='oscillator').every(n=>n.disconnected));
});
test('cooldown, polyphony, variants, jitter and screen-space panning are bounded', () => {
  const {manager:m, context:c} = setup(); m.project = p => p.x;
  m.play('tackle',{point:{x:5}}); m.play('tackle');
  assert.equal(m.logs.at(-1).status,'cooldown'); c.currentTime+=.15;
  m.play('tackle'); c.currentTime+=.15; m.play('tackle'); assert.equal(m.logs.at(-1).status,'limited');
  c.advance(2);
  for(let i=0;i<40;i++){m.play('footstep',{point:{x:-5}});c.advance(.4);}
  const steps=m.logs.filter(e=>e.event==='footstep');
  assert.equal(new Set(steps.map(e=>e.variant)).size,4);
  assert.ok(steps.every(e=>e.pitch>=.935&&e.pitch<=1.065&&e.volume>=SOUND_CONFIG.footstep.gain*.9-1e-9&&e.volume<=SOUND_CONFIG.footstep.gain*1.1+1e-9&&e.pan===-.55));
  assert.equal(m.logs.find(e=>e.event==='tackle').pan,.55);
});
test('pause stops one-shots, leaves quiet crowd, and playback never starts menu music', () => {
  const {manager:m, context:c}=setup(); m.play('tackle'); m.setScene({playing:true,paused:true});
  assert.equal(m.voices.size,0); assert.equal(m.bed.ended,undefined);
  assert.equal(m.buses.sfx.gain.events.at(-1)[1],0);
  assert.equal(m.buses.crowd.gain.events.at(-1)[1],SOUND_MIX.crowd*SOUND_MIX.pausedCrowd);
  m.play('commit'); assert.equal(m.logs.at(-1).status,'paused');
  m.setScene({playing:true});m.play('menu');assert.equal(m.logs.at(-1).status,'paused');
  m.hidden=true;m.mix();assert.equal(m.master.gain.events.at(-1)[1],SOUND_MIX.master*SOUND_MIX.background);
  m.setEnabled(false);assert.equal(m.master.gain.events.at(-1)[1],0);c.advance(1);
});
test('near-evasion lowers the whole mix and restores all pitches; commit ducks crowd', () => {
  const {manager:m, context:c}=setup(); m.play('pass_throw');m.play('juke',{slowDuration:.3,slowScale:.35});
  assert.equal(m.slowUntil,.3);assert.ok(m.filter.frequency.events.some(e=>e[0]==='target'&&e[1]===16000&&e[2]===.3));
  assert.ok(m.bed.playbackRate.events.some(e=>e[1]===1&&e[2]===.3));
  assert.ok([...m.voices].every(v=>v.pitches.length>0));
  m.play('commit');assert.equal(m.duckUntil,.26);
  const quiet=m.buses.crowd.gain.events.at(-1)[1];c.advance(.5);m.setScene({playing:true});
  assert.ok(m.buses.crowd.gain.events.at(-1)[1]>quiet);
});
test('54 windup is lower and longer; characters have different small voice pitches', () => {
  const {manager:m,context:c}=setup();m.play('windup',{defender:'91'});const first=[...m.voices][0];
  c.advance(1);m.play('windup',{defender:'54'});const rival=[...m.voices][0];
  assert.ok(rival.sources[0].stoppedAt-rival.sources[0].startedAt>first.sources[0].stoppedAt-first.sources[0].startedAt);
  assert.ok(rival.pitches[1].base<first.pitches[1].base);
  const pitches=[];for(const speaker of ['hodu','bori','rival']){c.advance(1);m.play('dialogue',{speaker});pitches.push(m.logs.at(-1).pitch);}
  assert.ok(pitches[1]>pitches[0]&&pitches[0]>pitches[2]);
});
test('unsupported/blocked audio and storage are harmless; M and button preserve one preference', async () => {
  const m=new SoundManager({contextFactory:()=>{throw Error('unsupported');},storage:{getItem(){throw Error('blocked');},setItem(){throw Error('blocked');}}});
  assert.doesNotThrow(()=>{m.unlock();m.setEnabled(true);m.play('commit');m.setScene({paused:true});});
  const handlers=new Map(),attributes={},button={textContent:'',setAttribute:(k,v)=>attributes[k]=v};
  m.bind({document:{querySelector:()=>button,addEventListener:(name,fn)=>handlers.set(name,fn)},button});
  handlers.get('keydown')({code:'KeyM',target:{},preventDefault(){}});assert.equal(m.enabled,false);assert.equal(attributes['aria-pressed'],'false');
  button.onclick();assert.equal(m.enabled,true);assert.match(button.textContent,/켜짐/);
  handlers.get('keydown')({code:'KeyM',repeat:true,target:{},preventDefault(){}});assert.equal(m.enabled,true);
  const rejected=new SoundManager({contextFactory:()=>({state:'suspended',resume:()=>Promise.reject(Error('denied'))})});
  assert.doesNotThrow(()=>rejected.unlock());await Promise.resolve();
});
test('sound on/off keeps the full juke model identical, with commit scheduled in its exact frame', () => {
  const c=new FakeAudioContext();sound.contextFactory=()=>c;sound.debug=true;sound.storage=null;
  for(const route of ['straight','dodge','near'])for(const fps of [15,60]){
    const runs=[];
    for(const enabled of [false,true]){
      sound.stopVoices();sound.lastPlayed.clear();sound.setScene({playing:true});sound.setEnabled(enabled);sound.resetDiagnostics();
      const m=createJuke();m.context='story';startJuke(m);
      for(let frame=0;frame<fps*45&&m.phase==='running';frame++){
        c.advance(1/fps);sound.setFrame(frame);
        const d=m.defenders[m.active],commit=d?.encounter?.commit;
        const x=route==='straight'?0:commit&&m.time-commit.sim>=(route==='near'?.2:.15)?(m.active%2===0?1:-1):!d?.encounter&&Math.abs(m.hero.x)>.15?-Math.sign(m.hero.x):0;
        const before=m.events.length;stepJuke(m,{x,z:-1},1/fps);
        for(const e of m.events.slice(before).filter(e=>e.type==='commit')){
          const log=sound.logs.find(l=>l.event==='commit'&&l.sequence===e.id);
          assert.ok(log);assert.equal(log.frame,frame);assert.equal(log.sim,e.sim);assert.equal(log.wall,e.wall);
          if(enabled){assert.equal(log.status,'played');assert.equal(log.scheduledAt,c.currentTime);}
        }
      }
      runs.push(runRecord(m));
    }
    assert.deepEqual(runs[0],runs[1],`${route} at ${fps} FPS`);
  }
  sound.destroy();sound.setEnabled(false);sound.debug=false;
});
