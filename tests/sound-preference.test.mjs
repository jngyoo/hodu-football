// [F12] One preference follows the player across page-local audio instances.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createJukeAudio} from '../dist/juke-audio.mjs';
test('[F12] sound defaults off and explicit choices survive chapter changes',()=>{
 const previous=globalThis.localStorage,storage=new Map();
 globalThis.localStorage={getItem:key=>storage.get(key)??null,setItem:(key,value)=>storage.set(key,value)};
 try{
  const first=createJukeAudio();assert.equal(first.isEnabled(),false);
  first.setEnabled(true);assert.equal(storage.get('hodu-sound-enabled'),'true');
  const next=createJukeAudio();assert.equal(next.isEnabled(),true);
  next.setEnabled(false);assert.equal(createJukeAudio().isEnabled(),false);
 }finally{if(previous===undefined)delete globalThis.localStorage;else globalThis.localStorage=previous;}
});
test('[F12] blocked preference storage leaves audio safely off and toggles usable',()=>{
 const previous=globalThis.localStorage;
 globalThis.localStorage={getItem(){throw Error('blocked');},setItem(){throw Error('blocked');}};
 try{const audio=createJukeAudio();assert.equal(audio.isEnabled(),false);audio.setEnabled(true);assert.equal(audio.isEnabled(),true);audio.setEnabled(false);assert.equal(audio.isEnabled(),false);}
 finally{if(previous===undefined)delete globalThis.localStorage;else globalThis.localStorage=previous;}
});
