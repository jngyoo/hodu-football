import {SOUND_CONFIG, SOUND_MIX} from './sound-config.mjs';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const storageKey = 'hodu-sound-enabled';
const clock = () => globalThis.performance?.now?.() ?? Date.now();

// Audio owns its randomness, clocks and resources. It never writes game state.
export class SoundManager {
  constructor({contextFactory, storage, config = SOUND_CONFIG, now = clock, debug = false} = {}) {
    this.config = config; this.now = now; this.debug = debug;
    this.contextFactory = contextFactory ?? (() => {const C = globalThis.AudioContext || globalThis.webkitAudioContext; return C ? new C({latencyHint:'interactive'}) : null;});
    this.context = null; this.enabled = false; this.failed = false;
    try {this.storage = storage ?? globalThis.localStorage; this.enabled = this.storage?.getItem(storageKey) === 'true';} catch {}
    this.seed = 0x7a2e9b31; this.voices = new Set(); this.lastPlayed = new Map();
    this.assets = new Map(); this.pendingAssets = new Set(); this.logs = []; this.counts = {};
    this.frame = 0; this.playing = false; this.paused = false; this.hidden = false;
    this.slowUntil = 0; this.slowPitch = 1; this.duckUntil = 0; this.activity = 0; this.progress = 0;
    this.lastStep = null; this.lastMix = ''; this.menuPlayed = false;
  }
  random() {this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0; return this.seed / 4294967296;}
  isEnabled() {return this.enabled;}
  setEnabled(value) {
    this.enabled = !!value;
    try {this.storage?.setItem(storageKey, String(this.enabled));} catch {}
    if (!this.enabled) this.stopVoices();
    this.syncButton(); this.mix();
    if (this.enabled) this.unlock();
  }
  unlock() {
    try {
      if (this.failed) return;
      if (!this.context) {
        this.context = this.contextFactory();
        if (!this.context) return;
        this.buildGraph(); this.preload();
      }
      const ready = () => {
        this.mix(true);
        if (this.enabled && !this.playing && !this.menuPlayed) {this.menuPlayed = true; this.play('menu');}
      };
      if (this.context.state === 'suspended' && !this.resuming) {this.resuming = true; Promise.resolve(this.context.resume()).then(() => {this.resuming = false; ready();}).catch(() => {this.resuming = false; this.stopVoices();});}
      else ready();
    } catch {this.failed = true; this.stopVoices();}
  }
  buildGraph() {
    const c = this.context;
    this.master = c.createGain(); this.master.gain.value = 0;
    this.filter = c.createBiquadFilter(); this.filter.type = 'lowpass'; this.filter.frequency.value = 7000; this.filter.Q.value = .4;
    this.compressor = c.createDynamicsCompressor();
    this.compressor.threshold.value = -15; this.compressor.knee.value = 18; this.compressor.ratio.value = 4;
    this.compressor.attack.value = .006; this.compressor.release.value = .18;
    this.filter.connect(this.compressor).connect(this.master).connect(c.destination);
    this.buses = {};
    for (const name of ['sfx', 'crowd', 'ui', 'music']) {const bus = c.createGain(); bus.gain.value = SOUND_MIX[name]; bus.connect(this.filter); this.buses[name] = bus;}
    this.noise = c.createBuffer(1, c.sampleRate * 4, c.sampleRate);
    const data = this.noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (this.random() * 2 - 1) * .7;
    const bed = c.createBufferSource(), filter = c.createBiquadFilter(), gain = c.createGain();
    bed.buffer = this.noise; bed.loop = true; filter.type = 'bandpass'; filter.frequency.value = 420; filter.Q.value = .45;
    gain.gain.value = .09; bed.connect(filter).connect(gain).connect(this.buses.crowd); bed.start();
    this.bed = bed; this.bedNodes = [bed, filter, gain];
  }
  bind({document: doc = globalThis.document, button, project} = {}) {
    // Called once per page. Keep existing button markup and layout intact.
    this.doc = doc; this.button = button ?? doc?.querySelector?.('#sound'); this.project = project;
    // The card makes its sibling header inert. Keep the existing toggle usable.
    if (this.button) doc?.querySelector?.('#experience-actions')?.prepend?.(this.button);
    this.syncButton();
    if (this.button) this.button.onclick = () => {this.setEnabled(!this.enabled); if (this.enabled) this.play('ui');};
    let lastEnter = -Infinity;
    doc?.addEventListener?.('pointerdown', () => this.unlock(), true);
    doc?.addEventListener?.('keydown', event => {
      this.unlock();
      if (/INPUT|TEXTAREA|SELECT/.test(event.target?.tagName) || event.target?.isContentEditable || event.repeat) return;
      if (event.code === 'KeyM') {event.preventDefault(); this.setEnabled(!this.enabled);}
      else if (event.code === 'Enter') {lastEnter = this.now(); this.play('ui');}
    }, true);
    doc?.addEventListener?.('click', event => {
      const target = event.target?.closest?.('button,a');
      if (!target || target === this.button || target.dataset?.dir || target.disabled) return;
      if (event.detail === 0 && this.now() - lastEnter < 150) return;
      this.play('ui');
    }, true);
    doc?.addEventListener?.('visibilitychange', () => {this.hidden = !!doc.hidden; this.mix();});
    this.hidden = !!doc?.hidden;
    try {
      const flag = new URLSearchParams(globalThis.location?.search).get('soundDebug');
      if (flag !== null) globalThis.sessionStorage?.setItem('hodu-sound-debug', flag === '1' ? '1' : '0');
      if (flag === '1' || globalThis.sessionStorage?.getItem('hodu-sound-debug') === '1') {this.debug = true; this.logToConsole = true; globalThis.hoduSound = this;}
    } catch {}
  }
  syncButton() {
    try {
      if (!this.button) return;
      const label = this.button.querySelector?.('span');
      if (label) label.textContent = this.enabled ? 'ON' : 'OFF';
      else this.button.textContent = this.enabled ? '소리 켜짐' : '소리 꺼짐';
      this.button.setAttribute('aria-pressed', String(this.enabled));
      this.button.setAttribute('aria-label', this.enabled ? '소리 끄기 (M)' : '소리 켜기 (M)');
      this.button.setAttribute('title', this.enabled ? '소리 끄기 (M)' : '소리 켜기 (M)');
    } catch {}
  }
  setFrame(frame) {this.frame = frame;}
  setScene({playing = false, paused = false, activity = 0, progress = 0, speed = 0, time = 0, point} = {}) {
    try {
      if (paused && !this.paused) {this.stopVoices(); this.restore();}
      if (playing && !this.playing) this.stopVoices('music');
      this.paused = paused; this.playing = playing;
      this.activity = clamp(activity, 0, 1); this.progress = clamp(progress, 0, 1);
      this.mix();
      if (!playing || paused || speed < .5) this.lastStep = null;
      else if (this.lastStep === null || time < this.lastStep || time - this.lastStep >= .32) {this.lastStep = time; this.play('footstep', {point, intensity:clamp(speed / 6, .35, 1)});}
    } catch {}
  }
  mix(force = false) {
    try {
      if (!this.buses) return;
      const c = this.context, duck = c.currentTime < this.duckUntil ? .28 : 1;
      const master = this.enabled ? SOUND_MIX.master * (this.hidden ? SOUND_MIX.background : 1) : 0;
      const crowd = SOUND_MIX.crowd * (this.paused ? SOUND_MIX.pausedCrowd : .45 + this.activity * .3 + this.progress * .35) * duck;
      const key = `${master}:${crowd.toFixed(2)}:${this.paused}:${this.playing}`;
      if (!force && key === this.lastMix) return;
      this.lastMix = key;
      this.master.gain.setTargetAtTime(master, c.currentTime, .04);
      this.buses.crowd.gain.setTargetAtTime(crowd, c.currentTime, .055);
      this.buses.sfx.gain.setTargetAtTime(this.paused ? 0 : SOUND_MIX.sfx, c.currentTime, .015);
      this.buses.music.gain.setTargetAtTime(this.paused || this.playing ? 0 : SOUND_MIX.music, c.currentTime, .03);
    } catch {}
  }
  record(name, params, status, extra = {}) {
    if (!this.debug) return;
    const count = this.counts[name] ??= {calls:0}; count.calls++; count[status] = (count[status] ?? 0) + 1;
    this.logs.push({event:name, status, frame:this.frame, requestedAt:this.now(), audioTime:this.context?.currentTime ?? null, sim:params.sim, wall:params.wall, sequence:params.id, defender:params.defender, ...extra});
    if (this.logToConsole) console.debug('[Hodu sound]', JSON.stringify(this.logs.at(-1)));
    if (this.logs.length > 6000) this.logs.shift();
  }
  getDiagnostics() {return {counts:structuredClone(this.counts), events:structuredClone(this.logs), activeVoices:this.voices.size, enabled:this.enabled, context:this.context?.state ?? 'unavailable'};}
  resetDiagnostics() {this.logs.length = 0; this.counts = {};}
  play(name, params = {}) {
    if (!name || !this.config[name]) return;
    try {
      const requestedName = name, base = this.config[this.config[name].alias ?? name];
      const def = {...base, ...base.defenders?.[params.defender]};
      const c = this.context;
      if (!this.enabled || !c || (c.state !== 'running' && !this.resuming) || this.failed) {this.record(requestedName, params, !this.enabled ? 'muted' : this.failed ? 'failed' : 'locked'); return;}
      if (this.paused || (def.bus === 'music' && this.playing)) {this.record(requestedName, params, 'paused'); return;}
      const key = `${requestedName}:${params.defender ?? ''}`, now = c.currentTime;
      if (now - (this.lastPlayed.get(key) ?? -Infinity) < (def.cooldown ?? .08)) {this.record(requestedName, params, 'cooldown'); return;}
      if ([...this.voices].filter(v => v.name === requestedName).length >= (def.limit ?? 2)) {this.record(requestedName, params, 'limited'); return;}
      const variantIndex = def.variants ? Math.floor(this.random() * def.variants.length) : 0;
      const variant = def.variants?.[variantIndex] ?? def;
      let pitch = 1 + (this.random() * 2 - 1) * .065;
      if (def.voices) {const speaker = params.speaker ?? 'hodu'; const id = /보리|bori|7|qb|쿼터백/.test(speaker) ? 'bori' : /54|rival|상대/.test(speaker) ? 'rival' : /몬드|mond|72|block|센터/.test(speaker) ? 'mond' : 'hodu'; pitch *= def.voices[id] / 270;}
      const volume = (def.gain ?? 1) * (variant !== def ? variant.gain ?? 1 : 1) * (1 + (this.random() * 2 - 1) * .1) * clamp(Number.isFinite(params.intensity) ? params.intensity : 1, .2, 1.2);
      const projected = params.point && this.project ? this.project(params.point) : params.pan ?? 0;
      const pan = clamp(Number.isFinite(projected) ? projected * .55 : 0, -.55, .55);
      const voice = {name:requestedName, bus:def.bus, sources:[], nodes:[], pitches:[], remaining:0};
      this.voices.add(voice); this.lastPlayed.set(key, now);
      if (def.slow) this.slowMotion(params.slowDuration ?? .3, params.slowScale ?? .35);
      if (def.duck) {this.duckUntil = Math.max(this.duckUntil, now + def.duck); this.mix(true);}
      const src = variant.src ?? def.src, buffer = src && this.assets.get(src);
      const layers = buffer ? [{type:'sample', buffer, duration:buffer.duration, gain:1}] : variant.layers ?? def.layers;
      for (const layer of layers ?? []) this.layer(voice, layer, {now, pitch, volume, pan, bus:def.bus});
      if (!voice.remaining) this.dispose(voice);
      this.record(requestedName, params, 'played', {scheduledAt:now, eventAt:params.eventAt, variant:variantIndex, pitch, volume, pan, sample:!!buffer});
    } catch {this.record(name, params, 'failed'); this.stopVoices();}
  }
  layer(voice, layer, {now, pitch, volume, pan, bus}) {
    const c = this.context, start = now + (layer.delay ?? 0), duration = layer.duration;
    const source = layer.type === 'tone' ? c.createOscillator() : c.createBufferSource();
    const gain = c.createGain(), filter = c.createBiquadFilter();
    const panner = c.createStereoPanner?.() ?? c.createGain();
    if (panner.pan) panner.pan.value = pan;
    filter.type = layer.type === 'noise' ? 'bandpass' : 'lowpass'; filter.Q.value = layer.q ?? .6;
    filter.frequency.setValueAtTime(layer.type === 'noise' ? layer.hz : 4500, start);
    if (layer.type === 'noise') filter.frequency.exponentialRampToValueAtTime(layer.end ?? layer.hz, start + duration);
    if (layer.type === 'tone') {source.type = layer.wave ?? 'sine'; source.frequency.setValueAtTime(layer.hz * pitch, start);}
    else {source.buffer = layer.buffer ?? this.noise; source.playbackRate.value = pitch;}
    const param = layer.type === 'tone' ? source.frequency : source.playbackRate;
    const from = layer.type === 'tone' ? layer.hz * pitch : pitch;
    const to = layer.type === 'tone' ? (layer.end ?? layer.hz) * pitch : pitch;
    const slow = start < this.slowUntil ? this.slowPitch : 1;
    param.setValueAtTime(from * slow, start);
    if (slow !== 1 && this.slowUntil < start + duration) {param.exponentialRampToValueAtTime(to * slow, this.slowUntil); param.exponentialRampToValueAtTime(to, Math.min(start + duration, this.slowUntil + .08));}
    else param.exponentialRampToValueAtTime(to * slow, start + duration);
    voice.pitches.push({param, base:to, end:start + duration});
    gain.gain.setValueAtTime(.0001, start);
    gain.gain.exponentialRampToValueAtTime(Math.max(.0002, layer.gain * volume), start + Math.min(.025, duration * .22));
    gain.gain.exponentialRampToValueAtTime(.0001, start + duration);
    source.connect(filter).connect(gain).connect(panner).connect(this.buses[layer.bus ?? bus]);
    voice.nodes.push(source, filter, gain, panner); voice.sources.push(source); voice.remaining++;
    source.onended = () => {if (--voice.remaining <= 0) this.dispose(voice);};
    if (layer.type === 'noise') source.start(start, this.random() * 2); else source.start(start);
    source.stop(start + duration + .02);
  }
  slowMotion(duration, scale) {
    const c = this.context, now = c.currentTime;
    this.slowUntil = now + clamp(duration, .05, .5); this.slowPitch = .72 + clamp(scale, 0, 1) * .12;
    this.filter.frequency.cancelScheduledValues(now);
    this.filter.frequency.setTargetAtTime(1050, now, .015);
    this.filter.frequency.setTargetAtTime(7000, this.slowUntil, .04);
    for (const v of this.voices) for (const p of v.pitches) if (p.end > now) {p.param.cancelScheduledValues(now); p.param.setTargetAtTime(p.base * this.slowPitch, now, .015); p.param.setTargetAtTime(p.base, this.slowUntil, .03);}
    this.bed.playbackRate.cancelScheduledValues(now);
    this.bed.playbackRate.setTargetAtTime(this.slowPitch, now, .015);
    this.bed.playbackRate.setTargetAtTime(1, this.slowUntil, .03);
  }
  restore() {
    try {const now = this.context.currentTime; this.slowUntil = this.duckUntil = 0; this.filter.frequency.cancelScheduledValues(now); this.filter.frequency.setTargetAtTime(7000, now, .025); this.bed.playbackRate.cancelScheduledValues(now); this.bed.playbackRate.setTargetAtTime(1, now, .025);} catch {}
  }
  dispose(voice) {for (const node of voice.nodes) {try {node.disconnect();} catch {}} this.voices.delete(voice);}
  stopVoices(bus) {for (const voice of [...this.voices]) if (!bus || voice.bus === bus) {for (const source of voice.sources) {try {source.stop();} catch {}} this.dispose(voice);}}
  preload() {
    const visit = def => {
      if (def.src && !this.pendingAssets.has(def.src)) {
        this.pendingAssets.add(def.src);
        Promise.resolve().then(() => fetch(def.src)).then(r => {if (!r.ok) throw Error('sample unavailable'); return r.arrayBuffer();}).then(data => this.context.decodeAudioData(data)).then(buffer => this.assets.set(def.src, buffer)).catch(() => {});
      }
      for (const variant of def.variants ?? []) visit(variant);
      for (const override of Object.values(def.defenders ?? {})) visit(override);
    };
    for (const def of Object.values(this.config)) visit(def);
  }
  destroy() {this.stopVoices(); try {this.bed?.stop(); for (const n of this.bedNodes ?? []) n.disconnect(); Promise.resolve(this.context?.close()).catch(() => {});} catch {} this.context = null;}
}

export const sound = new SoundManager();
