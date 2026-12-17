// All levels are linear gains. Recordings live in ./sounds (CC0, see sounds/CREDITS.md).
// Organic sounds (steps, impacts, crowd) are recordings; timing cues stay synthesized.
// To swap a recording: change the path in sample(...). To add one: put a sample layer in
// `layers` and keep a synthesized `fallback`, which plays until the file has loaded or if it fails.
// Level targets (measured after the limiter with an OfflineAudioContext render):
//   touchdown/tackle peak about -3 dBFS, commit/whistle/snap about -6,
//   footsteps about -18, crowd bed about -30 RMS while a play is live.
// Layer options: attack (s), hold (s at peak), filter ('bandpass'|'highpass'|'lowpass'),
// cut (tone low-pass Hz), q, bus (route one layer elsewhere, e.g. crowd).
// Sample options: src (path or list, one picked at random), gain, delay, duration, fade, rate, bus.
const sample = (src, gain, extra = {}) => ({type:'sample', src, gain, ...extra});
const clips = (name, n) => Array.from({length:n}, (_, i) => `./sounds/${name}-${i + 1}.m4a`);
const ROARS = clips('roar', 2);
const tone = (hz, end, duration, gain, delay = 0, wave = 'sine', extra = {}) => ({type:'tone', hz, end, duration, gain, delay, wave, ...extra});
const noise = (hz, duration, gain, delay = 0, end = hz, extra = {}) => ({type:'noise', hz, end, duration, gain, delay, ...extra});
// Sharp high transient: what makes a hit read as a hit on laptop speakers and earbuds.
const click = (hz, duration, gain, delay = 0) => noise(hz, duration, gain, delay, hz * .7, {filter:'highpass', attack:.002, q:.7});
// Low body plus 2nd/3rd harmonics so the weight survives small speakers (they drop < ~200 Hz).
const thump = (hz, end, duration, gain, delay = 0) => [
  tone(hz, end, duration, gain, delay, 'sine', {attack:.004}),
  tone(hz * 2, end * 2, duration * .7, gain * .6, delay, 'triangle', {attack:.004}),
  tone(hz * 3, end * 3, duration * .45, gain * .35, delay, 'sine', {attack:.003}),
];
// Crowd voices: noise through vowel-like bands with a swell instead of a click.
const cheer = (gain, duration = 1.1, hold = 0) => [
  {...noise(560, duration, gain, 0, 760, {attack:.1, hold, q:.9}), bus:'crowd'},
  {...noise(1250, duration * .92, gain * .8, .03, 1550, {attack:.12, hold, q:1.1}), bus:'crowd'},
  {...noise(2700, duration * .8, gain * .45, .05, 3100, {attack:.14, hold, q:1.3}), bus:'crowd'},
];
const groan = (gain, duration = .85) => [
  {...noise(520, duration, gain, 0, 300, {attack:.07, q:1}), bus:'crowd'},
  {...noise(980, duration * .85, gain * .6, .02, 560, {attack:.09, q:1.1}), bus:'crowd'},
];
const impact = [0, 1, 2].map(i => ({layers:[click(2400 + i * 300, .045, 2.1), ...thump(92 + i * 8, 50, .2, 1.25), noise(260 + i * 40, .16, 2)]}));
const whistle = [tone(1900, 1980, .2, .17, 0, 'sine', {attack:.01, hold:.11}), tone(1960, 2040, .2, .07, 0, 'sine', {attack:.01, hold:.11}), {...noise(2400, .2, .12), q:3}];
const fanfare = [0, 4, 7, 12].map((n, i) => tone(523.25 * 2 ** (n / 12), 523.25 * 2 ** (n / 12), i === 3 ? .7 : .26, .32, i * .11, 'sawtooth', {cut:2600, attack:.01, hold:i === 3 ? .3 : .08}));

// Looping music made with Suno by the project owner. Loop points (seconds) are bar-aligned and the
// seam has a baked-in crossfade; re-cut the files if you replace them (see the PR notes).
export const MUSIC = Object.freeze({
  menu: {src:'./sounds/music-menu.m4a', loopStart:.5, loopEnd:8.357, gain:1},
  play: {src:'./sounds/music-play.m4a', loopStart:.5, loopEnd:54.2021, gain:.8},
  // Same beat as `play` (48 vs 128 beats, both loops start on a beat); runs beat-locked to it.
  endzone: {src:'./sounds/music-endzone.m4a', loopStart:.5, loopEnd:20.63821, gain:.8, sync:'play', syncOffset:.5},
});
// Progress (0 start .. 1 goal line): the endzone loop fades in at .7 and only fades out below .6,
// so it does not flip back and forth around the threshold or between plays.
export const ENDZONE_PROGRESS = .7, ENDZONE_RELEASE = .6;
export const SOUND_MIX = Object.freeze({master:.9, sfx:1, crowd:.85, ui:.65, music:.45, background:.22, pausedCrowd:.22,
  // Continuous crowd bed. 0 = off (players heard it as static). Raise only with a real crowd sample.
  bed:0});
export const SOUND_CONFIG = {
  // windup ducks the crowd until the commit lands, so the timing cue stays clear.
  windup: {bus:'sfx', gain:1, cooldown:.1, limit:3, duck:.7, variants:[0,1,2].map(i => ({layers:[noise(520 + i * 40, .2, .9, 0, 300), tone(150 + i * 8, 110, .14, .55, 0, 'triangle')]})),
    defenders:{'54':{variants:[0,1,2].map(i => ({layers:[noise(360 + i * 25, .36, .95, 0, 200), tone(118 + i * 5, 82, .32, .6, 0, 'triangle')]}))}}},
  // Commit and the beginning of the lunge are one instant: one unambiguous cue.
  commit: {bus:'sfx', gain:1, cooldown:.025, limit:3, duck:.26, layers:[click(3000, .035, 1.3), ...thump(130, 60, .17, 1.1), noise(420, .09, .8)]},
  recover: {bus:'sfx', gain:.7, cooldown:.12, limit:2, layers:[noise(700, .14, .7, 0, 420)]},
  // Missed tackle: the defender's whiff plus a crowd "ooh".
  safe: {bus:'sfx', gain:1, cooldown:.12, limit:2, layers:[noise(900, .18, .6, 0, 450), sample('./sounds/ooh.m4a', .45, {bus:'crowd', duration:1.6, fade:.6})],
    fallback:[noise(900, .18, .6, 0, 450), ...cheer(.9, .8)]},
  juke: {bus:'sfx', gain:1, cooldown:.12, limit:2, slow:true, layers:[noise(800, .22, .8, 0, 380), click(2200, .05, .7), sample(ROARS, 1, {bus:'crowd'})],
    fallback:[noise(800, .22, .8, 0, 380), click(2200, .05, .7), ...cheer(1.7, 1.5, .25)]},
  // A tackle is not always bad news (it also ends good runs and the player's own defensive stops): impact only.
  tackle: {bus:'sfx', gain:1, cooldown:.14, limit:2, variants:impact.map((v, i) => ({layers:[sample(`./sounds/tackle-${i + 1}.m4a`, 1), ...thump(92 + i * 8, 50, .18, .6)],
    fallback:v.layers}))},
  // Suno stings. musicDuck (s) pulls the music loop down while a sting plays so the two never clash.
  oops: {bus:'sfx', gain:.9, cooldown:1, limit:1, musicDuck:5.6, layers:[sample('./sounds/sting-oops.m4a', 1)],
    fallback:[tone(440, 300, .32, .45, 0, 'triangle'), tone(350, 230, .42, .42, .18, 'triangle')]},
  oops_short: {bus:'sfx', gain:.9, cooldown:1, limit:1, musicDuck:2.5, layers:[sample('./sounds/sting-oops-short.m4a', 1, {delay:.12})],
    fallback:[tone(440, 300, .25, .4, .12, 'triangle'), tone(350, 230, .32, .36, .28, 'triangle')]},
  snap: {bus:'sfx', gain:1, cooldown:.18, limit:1, duck:.25, layers:[click(2600, .03, 1.1), tone(240, 170, .12, 1, 0, 'triangle', {attack:.004}), tone(480, 340, .1, .5, 0, 'sine', {attack:.004}), noise(900, .08, .5)]},
  down_end: {bus:'sfx', gain:.9, cooldown:.16, limit:1, duck:.28, layers:whistle},
  first_down: {bus:'sfx', gain:1, cooldown:.25, limit:1, layers:[tone(880, 880, .28, .45, 0, 'triangle', {attack:.004}), tone(1318.5, 1318.5, .42, .42, .11, 'triangle', {attack:.004}), sample(ROARS, .5, {bus:'crowd', duration:1.5, fade:.7})],
    fallback:[tone(880, 880, .28, .45, 0, 'triangle', {attack:.004}), tone(1318.5, 1318.5, .42, .42, .11, 'triangle', {attack:.004}), ...cheer(.8, .9)]},
  touchdown: {bus:'sfx', gain:1, cooldown:.5, limit:1, musicDuck:9.6, layers:[sample('./sounds/sting-touchdown.m4a', 1), sample('./sounds/roar-big.m4a', .45, {bus:'crowd'})],
    fallback:[...cheer(2.2, 2.8, .9), ...fanfare, ...thump(110, 55, .35, 1)]},
  // MI01 possession cues: the crowd reacts; Hodu being tackled never plays a failure sting.
  away_first_down: {bus:'sfx', gain:.8, cooldown:.25, limit:1, layers:groan(.45, .8)},
  home_cheer: {bus:'sfx', gain:1, cooldown:.4, limit:1, layers:[sample(ROARS, .6, {bus:'crowd', duration:1.6, fade:.7})], fallback:cheer(1, 1.1)},
  possession_lost: {bus:'sfx', gain:.8, cooldown:.4, limit:1, layers:[tone(392, 330, .3, .28, 0, 'triangle'), ...groan(.55, .9)]},
  away_touchdown: {bus:'sfx', gain:.9, cooldown:.5, limit:1, layers:groan(.9, 1.2)},
  turnover: {bus:'sfx', gain:.9, cooldown:.4, limit:1, musicDuck:5.6, layers:[sample('./sounds/sting-oops.m4a', 1)],
    fallback:[tone(440, 300, .32, .45, 0, 'triangle'), tone(350, 230, .42, .42, .18, 'triangle'), ...groan(1, 1.1)]},
  pass_throw: {bus:'sfx', gain:1, cooldown:.15, limit:1, layers:[noise(700, .32, .9, 0, 2200, {attack:.06}), noise(1400, .26, .4, .04, 3200)]},
  pass_catch: {bus:'sfx', gain:1, cooldown:.12, limit:2, variants:[0,1,2].map(i => ({layers:[sample(`./sounds/catch-${i + 1}.m4a`, .55)],
    fallback:[click(2200 + i * 200, .04, 1.3), noise(900 + i * 80, .07, 1), tone(230 + i * 10, 150, .09, .5, 0, 'triangle', {attack:.003})]}))},
  pass_drop: {bus:'sfx', gain:1, cooldown:.2, limit:1, layers:[sample('./sounds/drop-1.m4a', 1), sample('./sounds/drop-2.m4a', .55, {delay:.17})],
    fallback:[click(1800, .03, .8), tone(200, 120, .12, .7, 0, 'triangle', {attack:.003}), click(1600, .025, .45, .17), tone(230, 140, .09, .4, .17, 'triangle', {attack:.003})]},
  // Grass footsteps; the 4th variant alternates two takes so no step repeats predictably.
  footstep: {bus:'sfx', gain:.6, cooldown:.2, limit:2, variants:[[1],[2],[3],[4,5]].map(takes => ({layers:[sample(takes.map(n => `./sounds/step-grass-${n}.m4a`), 1.4)],
    fallback:[noise(1800, .07, .35, 0, 900, {attack:.003, q:1}), tone(120, 80, .04, .15)]}))},
  dialogue: {bus:'ui', gain:.8, cooldown:.12, limit:1, voices:{hodu:270, bori:345, rival:175, mond:215}, variants:[0,1,2].map(i => ({layers:[tone(540 + i * 24, 490 + i * 20, .065, .35, 0, 'triangle'), tone(560 + i * 24, 520 + i * 20, .06, .25, .09, 'triangle')]}))},
  ui: {bus:'ui', gain:.8, cooldown:.08, limit:2, layers:[tone(720, 860, .07, .4, 0, 'triangle', {attack:.003})]},
  result: {bus:'ui', gain:.8, cooldown:.25, limit:1, layers:[tone(520, 620, .2, .4, 0, 'triangle'), tone(780, 930, .22, .25, .08, 'triangle')]},
  chapter: {bus:'music', gain:.9, cooldown:.5, limit:1, layers:[tone(392, 392, .5, .3, 0, 'sawtooth', {cut:2200}), tone(523.25, 523.25, .5, .28, .12, 'sawtooth', {cut:2200}), tone(659.25, 659.25, .7, .28, .24, 'sawtooth', {cut:2400, hold:.2})]},
  menu: {bus:'music', gain:.8, cooldown:2, limit:1, layers:[tone(440, 440, .55, .28, 0, 'sawtooth', {cut:2000}), tone(554.37, 554.37, .55, .24, .16, 'sawtooth', {cut:2000}), tone(659.25, 659.25, .8, .24, .32, 'sawtooth', {cut:2200, hold:.2})]},
  finish: {bus:'sfx', gain:1, cooldown:.3, limit:1, musicDuck:9.6, layers:[sample('./sounds/sting-touchdown.m4a', 1), sample('./sounds/roar-big.m4a', .45, {bus:'crowd'})], fallback:cheer(1.8, 1.6, .3)},
  start: {alias:'snap'},
};
