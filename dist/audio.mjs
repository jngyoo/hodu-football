import {SOUND_CONFIG, SOUND_MIX, MUSIC, ENDZONE_PROGRESS, ENDZONE_RELEASE} from './sound-config.mjs';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const storageKey = 'hodu-sound-enabled';
const OPEN = 16000; // master low-pass at rest; only slow motion closes it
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
    this.lastStep = null; this.lastMix = ''; this.menuPlayed = false; this.started = false; this.tracks = {}; this.musicDuckUntil = 0; this.endzone = false; this.musicTarget = 0; this.lastScene = null;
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
        if (this.enabled && !this.playing && !this.menuPlayed && !MUSIC.menu) {this.menuPlayed = true; this.play('menu');}
      };
      if (this.context.state === 'suspended' && !this.resuming) {this.resuming = true; Promise.resolve(this.context.resume()).then(() => {this.resuming = false; ready();}).catch(() => {this.resuming = false; this.stopVoices();});}
      else ready();
    } catch {this.failed = true; this.stopVoices();}
  }
  buildGraph() {
    const c = this.context;
    // buses -> slow-motion filter -> master -> glue compressor -> limiter -> out
    this.master = c.createGain(); this.master.gain.value = 0;
    this.filter = c.createBiquadFilter(); this.filter.type = 'lowpass'; this.filter.frequency.value = OPEN; this.filter.Q.value = .4;
    this.compressor = c.createDynamicsCompressor();
    this.compressor.threshold.value = -12; this.compressor.knee.value = 8; this.compressor.ratio.value = 2.5;
    this.compressor.attack.value = .004; this.compressor.release.value = .2;
    this.limiter = c.createDynamicsCompressor();
    this.limiter.threshold.value = -3; this.limiter.knee.value = 0; this.limiter.ratio.value = 20;
    this.limiter.attack.value = .001; this.limiter.release.value = .1;
    this.filter.connect(this.master).connect(this.compressor).connect(this.limiter).connect(c.destination);
    this.buses = {};
    for (const name of ['sfx', 'crowd', 'ui', 'music']) {const bus = c.createGain(); bus.gain.value = SOUND_MIX[name]; bus.connect(this.filter); this.buses[name] = bus;}
    this.noise = c.createBuffer(1, c.sampleRate * 4, c.sampleRate);
    const data = this.noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (this.random() * 2 - 1) * .7;
    // Crowd bed: three vowel-like bands from the shared noise buffer, level set by mix().
    this.bedGain = c.createGain(); this.bedGain.gain.value = 0; this.bedGain.connect(this.buses.crowd);
    this.bedSources = []; this.bedNodes = [this.bedGain];
    for (const [hz, q, level, rate] of [[420, .7, .16, 1], [950, .9, .07, .97]]) {
      const bed = c.createBufferSource(), filter = c.createBiquadFilter(), gain = c.createGain();
      bed.buffer = this.noise; bed.loop = true; bed.playbackRate.value = rate; bed.baseRate = rate;
      filter.type = 'bandpass'; filter.frequency.value = hz; filter.Q.value = q; gain.gain.value = level;
      bed.connect(filter).connect(gain).connect(this.bedGain); bed.start(0, this.random() * 3);
      this.bedSources.push(bed); this.bedNodes.push(bed, filter, gain);
    }
    this.bed = this.bedSources[0];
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
      if (event.target?.closest?.('#spectator-dialog')) return;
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
  setScene({playing = false, paused = false, activity = 0, progress = 0, speed = 0, time = 0, point, theme = null, musicLevel = 1} = {}) {
    try {
      if (paused && !this.paused) {this.stopVoices(); this.restore();}
      if (playing && !this.playing) this.stopVoices('music');
      this.paused = paused; this.playing = playing;
      this.activity = clamp(activity, 0, 1); this.progress = clamp(progress, 0, 1);
      // MI01: a scene may ask for the menu loop (locker) or a lower music level (questions).
      this.theme = theme; this.musicLevel = clamp(musicLevel, 0, 1);
      this.mix();
      if (!playing || paused || speed < .5) this.lastStep = null;
      else if (this.lastStep === null || time < this.lastStep || time - this.lastStep >= clamp(.62 - speed * .06, .27, .5)) {this.lastStep = time; this.play('footstep', {point, intensity:clamp(speed / 6, .35, 1)});}
    } catch {}
  }
  mix(force = false) {
    try {
      if (!this.buses) return;
      const c = this.context, duck = c.currentTime < this.duckUntil ? .28 : 1;
      const master = this.enabled ? SOUND_MIX.master * (this.hidden ? SOUND_MIX.background : 1) : 0;
      const crowd = SOUND_MIX.crowd * (this.paused ? SOUND_MIX.pausedCrowd : 1) * duck;
      const bed = SOUND_MIX.bed * (!this.playing ? 0 : this.paused ? .3 : .3 + this.activity * .3 + this.progress * .6);
      // Music: the menu loop until the first play starts, then the play loop for the rest of the page.
      // It sits under dialogue and pause, and ducks with the crowd whenever a timing cue sounds.
      this.ensureTracks();
      if (this.playing) this.started = true;
      if (this.progress >= ENDZONE_PROGRESS) this.endzone = true; else if (this.progress < ENDZONE_RELEASE) this.endzone = false;
      const scene = !this.started || this.theme === 'menu' ? 'menu' : this.endzone && this.tracks.endzone ? 'endzone' : 'play';
      const level = (this.paused ? .35 : scene === 'menu' || this.playing ? 1 : .85) * (this.musicLevel ?? 1);
      const stinging = c.currentTime < this.musicDuckUntil;
      const music = SOUND_MIX.music * (stinging ? .3 : duck < 1 ? .6 : 1);
      const key = `${master}:${crowd.toFixed(2)}:${bed.toFixed(2)}:${this.paused}:${this.playing}:${scene}:${level.toFixed(2)}:${stinging}:${Object.keys(this.tracks).length}`;
      if (!force && key === this.lastMix) return;
      this.lastMix = key;
      this.master.gain.setTargetAtTime(master, c.currentTime, .04);
      this.buses.crowd.gain.setTargetAtTime(crowd, c.currentTime, .055);
      this.bedGain.gain.setTargetAtTime(bed, c.currentTime, .3);
      this.buses.sfx.gain.setTargetAtTime(this.paused ? 0 : SOUND_MIX.sfx, c.currentTime, .015);
      // Dip quickly, recover slowly: a fast return after every cue sounds like pumping.
      this.buses.music.gain.setTargetAtTime(music, c.currentTime, music < this.musicTarget ? .06 : .4); this.musicTarget = music;
      // Menu -> play is a different song and tempo: no overlap. Fade the menu out fast and start the
      // play loop from its first beat a moment later (the snap). Play <-> endzone share a beat and crossfade.
      const cut = this.lastScene === 'menu' && scene !== 'menu' && this.tracks.play;
      if (cut) this.restartTrack('play', c.currentTime + .3);
      this.lastScene = scene;
      for (const [name, track] of Object.entries(this.tracks)) {
        const target = name === scene ? (MUSIC[name].gain ?? 1) * level : 0;
        if (cut && name === 'menu') track.gain.gain.setTargetAtTime(0, c.currentTime, .08);
        else if (cut && name === scene) {track.gain.gain.cancelScheduledValues(c.currentTime); track.gain.gain.setValueAtTime(0, c.currentTime); track.gain.gain.setTargetAtTime(target, track.startedAt, .05);}
        else track.gain.gain.setTargetAtTime(target, c.currentTime, .7);
      }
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
      if (def.musicDuck) {this.musicDuckUntil = Math.max(this.musicDuckUntil, now + def.musicDuck); this.mix(true);}
      const src = variant.src ?? def.src, buffer = src && this.assets.get(src);
      let layers = buffer ? [{type:'sample', buffer, gain:1}] : variant.layers ?? def.layers;
      // A recording that has not loaded (or failed) falls back to the synthesized layers.
      if (layers?.some(l => l.type === 'sample' && !l.buffer && ![].concat(l.src ?? []).some(s => this.assets.has(s)))) layers = variant.fallback ?? def.fallback ?? layers;
      for (const layer of layers ?? []) this.layer(voice, layer, {now, pitch, volume, pan, bus:def.bus});
      if (!voice.remaining) this.dispose(voice);
      this.record(requestedName, params, 'played', {scheduledAt:now, eventAt:params.eventAt, variant:variantIndex, pitch, volume, pan, sample:!!buffer});
    } catch {this.record(name, params, 'failed'); this.stopVoices();}
  }
  layer(voice, layer, {now, pitch, volume, pan, bus}) {
    if (layer.type === 'sample') return this.sampleLayer(voice, layer, {now, pitch, volume, pan, bus});
    const c = this.context, start = now + (layer.delay ?? 0), duration = layer.duration;
    const source = layer.type === 'tone' ? c.createOscillator() : c.createBufferSource();
    const gain = c.createGain(), filter = c.createBiquadFilter();
    const panner = c.createStereoPanner?.() ?? c.createGain();
    if (panner.pan) panner.pan.value = pan;
    filter.type = layer.filter ?? (layer.type === 'noise' ? 'bandpass' : 'lowpass'); filter.Q.value = layer.q ?? .6;
    filter.frequency.setValueAtTime(layer.type === 'noise' ? layer.hz : layer.cut ?? 4500, start);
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
    const attack = layer.attack ?? Math.min(.025, duration * .22), peak = Math.max(.0002, layer.gain * volume);
    gain.gain.setValueAtTime(.0001, start);
    gain.gain.exponentialRampToValueAtTime(peak, start + attack);
    if (layer.hold) gain.gain.setValueAtTime(peak, start + Math.min(attack + layer.hold, duration * .8));
    gain.gain.exponentialRampToValueAtTime(.0001, start + duration);
    source.connect(filter).connect(gain).connect(panner).connect(this.buses[layer.bus ?? bus]);
    voice.nodes.push(source, filter, gain, panner); voice.sources.push(source); voice.remaining++;
    source.onended = () => {if (--voice.remaining <= 0) this.dispose(voice);};
    if (layer.type === 'noise') source.start(start, this.random() * 2); else source.start(start);
    source.stop(start + duration + .02);
  }
  sampleLayer(voice, layer, {now, pitch, volume, pan, bus}) {
    const c = this.context, loaded = [].concat(layer.src ?? []).filter(s => this.assets.has(s));
    const buffer = layer.buffer ?? (loaded.length ? this.assets.get(loaded[Math.floor(this.random() * loaded.length)]) : null);
    if (!buffer) return;
    const start = now + (layer.delay ?? 0), rate = pitch * (layer.rate ?? 1);
    const duration = Math.min(layer.duration ?? Infinity, buffer.duration / rate), fade = layer.fade ?? Math.min(.25, duration * .3);
    const source = c.createBufferSource(), gain = c.createGain(), panner = c.createStereoPanner?.() ?? c.createGain();
    source.buffer = buffer; if (panner.pan) panner.pan.value = pan;
    const slow = start < this.slowUntil ? this.slowPitch : 1;
    source.playbackRate.setValueAtTime(rate * slow, start);
    if (slow !== 1) source.playbackRate.setTargetAtTime(rate, this.slowUntil, .03);
    voice.pitches.push({param:source.playbackRate, base:rate, end:start + duration});
    const peak = Math.max(.0002, layer.gain * volume);
    gain.gain.setValueAtTime(peak, start); gain.gain.setValueAtTime(peak, start + Math.max(0, duration - fade));
    gain.gain.linearRampToValueAtTime(0, start + duration);
    source.connect(gain).connect(panner).connect(this.buses[layer.bus ?? bus]);
    voice.nodes.push(source, gain, panner); voice.sources.push(source); voice.remaining++;
    source.onended = () => {if (--voice.remaining <= 0) this.dispose(voice);};
    source.start(start); source.stop(start + duration + .02);
  }
  slowMotion(duration, scale) {
    const c = this.context, now = c.currentTime;
    this.slowUntil = now + clamp(duration, .05, .5); this.slowPitch = .72 + clamp(scale, 0, 1) * .12;
    this.filter.frequency.cancelScheduledValues(now);
    this.filter.frequency.setTargetAtTime(1050, now, .015);
    this.filter.frequency.setTargetAtTime(OPEN, this.slowUntil, .04);
    for (const v of this.voices) for (const p of v.pitches) if (p.end > now) {p.param.cancelScheduledValues(now); p.param.setTargetAtTime(p.base * this.slowPitch, now, .015); p.param.setTargetAtTime(p.base, this.slowUntil, .03);}
    for (const bed of this.bedSources) {bed.playbackRate.cancelScheduledValues(now); bed.playbackRate.setTargetAtTime(bed.baseRate * this.slowPitch, now, .015); bed.playbackRate.setTargetAtTime(bed.baseRate, this.slowUntil, .03);}
  }
  restore() {
    try {const now = this.context.currentTime; this.slowUntil = this.duckUntil = 0; this.filter.frequency.cancelScheduledValues(now); this.filter.frequency.setTargetAtTime(OPEN, now, .025); for (const bed of this.bedSources) {bed.playbackRate.cancelScheduledValues(now); bed.playbackRate.setTargetAtTime(bed.baseRate, now, .025);}} catch {}
  }
  dispose(voice) {for (const node of voice.nodes) {try {node.disconnect();} catch {}} this.voices.delete(voice);}
  stopVoices(bus) {for (const voice of [...this.voices]) if (!bus || voice.bus === bus) {for (const source of voice.sources) {try {source.stop();} catch {}} this.dispose(voice);}}
  preload() {
    const visit = def => {
      if (def.src && !this.pendingAssets.has(def.src)) {
        this.pendingAssets.add(def.src);
        Promise.resolve().then(() => fetch(def.src)).then(r => {if (!r.ok) throw Error('sample unavailable'); return r.arrayBuffer();}).then(data => this.context.decodeAudioData(data)).then(buffer => this.assets.set(def.src, buffer)).catch(() => {});
      }
      for (const layer of def.layers ?? []) for (const src of layer.type === 'sample' ? [].concat(layer.src ?? []) : []) visit({src});
      for (const variant of def.variants ?? []) visit(variant);
      for (const override of Object.values(def.defenders ?? {})) visit(override);
    };
    for (const def of Object.values(this.config)) visit(def);
    for (const def of Object.values(MUSIC)) visit(def);
  }
  restartTrack(name, at) {
    // Replace a loop's source so it begins at its first beat at `at`; loops locked to it are restarted too.
    const old = this.tracks[name]; if (!old) return;
    const c = this.context, def = MUSIC[name], source = c.createBufferSource();
    source.buffer = old.source.buffer; source.loop = true; source.loopStart = def.loopStart ?? 0; source.loopEnd = def.loopEnd ?? source.buffer.duration;
    source.connect(old.gain); source.start(at, source.loopStart);
    try {old.source.stop(at); } catch {}
    this.tracks[name] = {source, gain:old.gain, startedAt:at};
    for (const [other, d] of Object.entries(MUSIC)) if (d.sync === name && this.tracks[other]) {
      const t = this.tracks[other]; try {t.source.stop(at);} catch {}
      try {t.source.disconnect(); t.gain.disconnect();} catch {}
      delete this.tracks[other];
    }
    this.ensureTracks();
  }
  ensureTracks() {
    // Start each loop once its file has decoded; crossfades happen by gain only, so positions are kept.
    for (const [name, def] of Object.entries(MUSIC)) {
      if (this.tracks[name] || !this.assets.has(def.src)) continue;
      const lead = def.sync && this.tracks[def.sync];
      if (def.sync && !lead) continue; // a beat-locked loop waits for the loop it follows
      const c = this.context, source = c.createBufferSource(), gain = c.createGain();
      source.buffer = this.assets.get(def.src); source.loop = true;
      source.loopStart = def.loopStart ?? 0; source.loopEnd = def.loopEnd ?? source.buffer.duration;
      // Both loops are whole numbers of the same beat, so matching elapsed time keeps the beats together.
      const len = source.loopEnd - source.loopStart, at = Math.max(c.currentTime, lead?.startedAt ?? 0);
      const offset = lead ? source.loopStart + ((def.syncOffset - source.loopStart) + (at - lead.startedAt)) % len : source.loopStart;
      gain.gain.value = 0; source.connect(gain).connect(this.buses.music); source.start(at, offset);
      this.tracks[name] = {source, gain, startedAt:at};
    }
  }
  destroy() {this.stopVoices(); try {for (const t of Object.values(this.tracks)) {t.source.stop(); t.source.disconnect(); t.gain.disconnect();} this.tracks = {}; for (const bed of this.bedSources ?? []) bed.stop(); for (const n of this.bedNodes ?? []) n.disconnect(); Promise.resolve(this.context?.close()).catch(() => {});} catch {} this.context = null;}
}

export const sound = new SoundManager();
