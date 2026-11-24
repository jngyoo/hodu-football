// All levels are linear gains. No samples, network requests or copyrighted audio.
// To use a licensed/local sample, add src: './sounds/name.ogg' to a definition
// (or each variant). Its layers remain the immediate fallback while loading.
const tone = (hz, end, duration, gain, delay = 0, wave = 'sine') => ({type:'tone', hz, end, duration, gain, delay, wave});
const noise = (hz, duration, gain, delay = 0, end = hz) => ({type:'noise', hz, end, duration, gain, delay});
const crowd = (happy, gain = .07) => [
  {...noise(happy ? 650 : 310, happy ? .8 : .55, gain), bus:'crowd', q:.55},
  ...[0, 1, 2].map(i => ({...tone(155 + i * 31, (happy ? 220 : 115) + i * 22, .52, gain * .21, i * .035), bus:'crowd'})),
];
const impact = [0, 1, 2].map(i => ({layers:[noise(180 + i * 35, .15, .2), tone(100 + i * 9, 48, .17, .16)]}));
const whistle = [tone(780, 880, .13, .065), {...noise(1150, .12, .025), q:2}];
const fanfare = [0, 4, 7, 12].map((n, i) => tone(261.63 * 2 ** (n / 12), 261.63 * 2 ** (n / 12), .35, .048, i * .105, 'triangle'));

export const SOUND_MIX = Object.freeze({master:.62, sfx:.78, crowd:.48, ui:.6, music:.38, background:.22, pausedCrowd:.22});
export const SOUND_CONFIG = {
  windup: {bus:'sfx', gain:.8, cooldown:.1, limit:3, duck:.18, variants:[0,1,2].map(i => ({layers:[noise(270 + i * 30, .17, .11), tone(95 + i * 7, 78, .11, .035)]})),
    defenders:{'54':{variants:[0,1,2].map(i => ({layers:[noise(165 + i * 15, .32, .12), tone(76 + i * 4, 58, .28, .04)]}))}}},
  // Commit and the beginning of the lunge are one instant: one unambiguous cue.
  commit: {bus:'sfx', gain:.9, cooldown:.025, limit:3, duck:.26, layers:[tone(125, 52, .14, .2), noise(230, .1, .13)]},
  recover: {bus:'sfx', gain:.4, cooldown:.12, limit:2, layers:[noise(320, .13, .09)]},
  safe: {bus:'sfx', gain:.8, cooldown:.12, limit:2, layers:[noise(400, .17, .1), ...crowd(true, .045)]},
  juke: {bus:'sfx', gain:.9, cooldown:.12, limit:2, slow:true, layers:[noise(380, .2, .13), ...crowd(true, .1)]},
  tackle: {bus:'sfx', gain:.9, cooldown:.14, limit:2, variants:impact.map(v => ({layers:[...v.layers, ...crowd(false)]}))},
  snap: {bus:'sfx', gain:.85, cooldown:.18, limit:1, duck:.25, layers:[tone(190, 120, .12, .1), noise(480, .1, .08)]},
  down_end: {bus:'sfx', gain:.8, cooldown:.16, limit:1, duck:.28, layers:whistle},
  first_down: {bus:'sfx', gain:.8, cooldown:.25, limit:1, layers:[tone(440, 440, .23, .065), tone(660, 660, .3, .06, .12)]},
  touchdown: {bus:'sfx', gain:.9, cooldown:.5, limit:1, layers:[...crowd(true, .16), ...fanfare]},
  turnover: {bus:'sfx', gain:.8, cooldown:.4, limit:1, layers:[tone(310, 190, .32, .075), tone(245, 145, .32, .06, .17), ...crowd(false, .04)]},
  pass_throw: {bus:'sfx', gain:.7, cooldown:.15, limit:1, layers:[noise(450, .3, .1, 0, 1000)]},
  pass_catch: {bus:'sfx', gain:.8, cooldown:.12, limit:2, variants:[0,1,2].map(i => ({layers:[noise(600 + i * 65, .07, .14), tone(180 + i * 9, 110, .09, .065)]}))},
  pass_drop: {bus:'sfx', gain:.8, cooldown:.2, limit:1, layers:[tone(160, 65, .12, .12), tone(180, 85, .09, .075, .16), noise(400, .1, .05, .16)]},
  footstep: {bus:'sfx', gain:.6, cooldown:.2, limit:2, variants:[0,1,2,3].map(i => ({layers:[noise(140 + i * 35, .065, .055), tone(70 + i * 7, 44, .07, .045)]}))},
  dialogue: {bus:'ui', gain:.55, cooldown:.12, limit:1, voices:{hodu:270, bori:345, rival:175, mond:215}, variants:[0,1,2].map(i => ({layers:[tone(270 + i * 12, 245 + i * 10, .065, .065), tone(280 + i * 12, 260 + i * 10, .06, .045, .09)]}))},
  ui: {bus:'ui', gain:.7, cooldown:.08, limit:2, layers:[tone(360, 420, .07, .07)]},
  result: {bus:'ui', gain:.7, cooldown:.25, limit:1, layers:[tone(320, 380, .17, .06)]},
  chapter: {bus:'music', gain:.8, cooldown:.5, limit:1, layers:[tone(220, 220, .55, .055), tone(330, 330, .45, .045, .12), tone(440, 440, .45, .045, .25)]},
  menu: {bus:'music', gain:.7, cooldown:2, limit:1, layers:[tone(220, 220, .6, .055), tone(277, 277, .55, .04, .16), tone(330, 330, .55, .04, .32)]},
  finish: {bus:'sfx', gain:.8, cooldown:.3, limit:1, layers:crowd(true, .1)},
  start: {alias:'snap'},
};
