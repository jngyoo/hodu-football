// Small procedural crowd/impact cues, unlocked only by an explicit user gesture.
export function createJukeAudio(){
 let context=null,enabled=false,noise=null;
 try{enabled=localStorage.getItem('hodu-sound-enabled')==='true';}catch{} // [F12]
 function unlock(){try{if(!context){const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;if(!Audio)return;context=new Audio();noise=context.createBuffer(1,context.sampleRate,context.sampleRate);const data=noise.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;}if(context.state==='suspended')context.resume().catch(()=>{});}catch{context=null;}}
 function play(kind,combo=1){if(!enabled||!context||context.state!=='running')return;const now=context.currentTime,impact=kind==='tackle',duration=impact?.2:kind==='safe'?.18:.65;
  const source=context.createBufferSource(),filter=context.createBiquadFilter(),gain=context.createGain();source.buffer=noise;filter.type='bandpass';filter.frequency.value=impact?150:700;filter.Q.value=impact?.7:.4;gain.gain.setValueAtTime(.001,now);gain.gain.exponentialRampToValueAtTime(impact?.35:kind==='safe'?.1:.18+Math.min(combo,3)*.025,now+.025);gain.gain.exponentialRampToValueAtTime(.001,now+duration);source.connect(filter).connect(gain).connect(context.destination);source.start(now);source.stop(now+duration);source.onended=()=>{source.disconnect();filter.disconnect();gain.disconnect();};
  if(kind==='juke'||kind==='finish'){for(const offset of [0,4,7]){const tone=context.createOscillator(),g=context.createGain();tone.type='sine';tone.frequency.setValueAtTime(220*2**((offset+combo)/12),now);tone.frequency.exponentialRampToValueAtTime(440*2**((offset+combo)/12),now+.2);g.gain.setValueAtTime(.001,now);g.gain.exponentialRampToValueAtTime(.025,now+.04);g.gain.exponentialRampToValueAtTime(.001,now+.4);tone.connect(g).connect(context.destination);tone.start(now);tone.stop(now+.42);tone.onended=()=>{tone.disconnect();g.disconnect();};}}
 }
 return {unlock,play,setEnabled(value){enabled=!!value;try{localStorage.setItem('hodu-sound-enabled',String(enabled));}catch{}if(value)unlock();},isEnabled:()=>enabled};
}
