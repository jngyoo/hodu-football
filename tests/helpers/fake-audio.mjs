// Schedules and lifecycle only; this does not claim human listening validation.
export class FakeParam {
  constructor(value = 0) {this.value = value; this.events = [];}
  setValueAtTime(value, time) {this.value = value; this.events.push(['set', value, time]);}
  exponentialRampToValueAtTime(value, time) {this.events.push(['ramp', value, time]);}
  setTargetAtTime(value, time, constant) {this.events.push(['target', value, time, constant]);}
  cancelScheduledValues(time) {this.events.push(['cancel', time]);}
}
class FakeNode {
  constructor(context, kind) {
    this.context = context; this.kind = kind; this.connections = []; this.disconnected = false;
    for (const name of ['gain','frequency','Q','pan','playbackRate','threshold','knee','ratio','attack','release']) this[name] = new FakeParam(name === 'playbackRate' ? 1 : 0);
    context.nodes.push(this);
  }
  connect(node) {this.connections.push(node); return node;}
  disconnect() {this.disconnected = true;}
  start(time = this.context.currentTime, offset = 0) {this.startedAt = time; this.offset = offset;}
  stop(time = this.context.currentTime) {this.stoppedAt = time; if (time <= this.context.currentTime) this.end();}
  end() {if (!this.ended) {this.ended = true; this.onended?.();}}
}
export class FakeAudioContext {
  constructor() {this.state = 'running'; this.currentTime = 0; this.sampleRate = 8000; this.nodes = []; this.buffers = 0; this.destination = {};}
  createGain() {return new FakeNode(this, 'gain');}
  createBiquadFilter() {return new FakeNode(this, 'filter');}
  createDynamicsCompressor() {return new FakeNode(this, 'compressor');}
  createBufferSource() {return new FakeNode(this, 'buffer');}
  createOscillator() {return new FakeNode(this, 'oscillator');}
  createStereoPanner() {return new FakeNode(this, 'panner');}
  createBuffer(channels, length, rate) {this.buffers++; const data = new Float32Array(length); return {duration:length/rate, getChannelData:()=>data};}
  resume() {this.state = 'running'; return Promise.resolve();}
  close() {this.state = 'closed'; return Promise.resolve();}
  advance(seconds) {this.currentTime += seconds; for (const n of this.nodes) if (n.stoppedAt <= this.currentTime) n.end();}
}
