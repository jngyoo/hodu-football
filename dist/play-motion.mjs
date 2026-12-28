// How players move when they are not simply running: a block that is a real fight, a cheer that leaves the grass
// and comes back to it, and getting up after a tackle. Pure math: no DOM, no Three.js. The character rig and the
// training stage put these numbers on the joints.
const clamp01 = v => Math.max(0, Math.min(1, v));
const smooth = v => { v = clamp01(v); return v * v * (3 - 2 * v); };
const acos = v => Math.acos(Math.max(-1, Math.min(1, v)));

// ---------- Legs ----------
// The rig's leg in body units, the same numbers as RIG in game.js: hip height, thigh, shin, and the ankle above the sole.
export const LEG = Object.freeze({hip: 1.30, thigh: .62, shin: .56, ankle: .12});
// The hip and knee angles that put a foot `ahead` of the hip and `lift` above the grass while the hips are `sink`
// lower (negative) or higher (positive) than standing. Lower hips bend the knees: the feet stay where they are.
export function legAngles(ahead, lift, sink = 0) {
  const down = LEG.hip + sink - LEG.ankle - lift, reach = Math.max(.2, Math.min(LEG.thigh + LEG.shin - .001, Math.hypot(ahead, down)));
  const thigh = -Math.atan2(ahead, down) - acos((LEG.thigh ** 2 + reach * reach - LEG.shin ** 2) / (2 * LEG.thigh * reach));
  const knee = Math.PI - acos((LEG.thigh ** 2 + LEG.shin ** 2 - reach * reach) / (2 * LEG.thigh * LEG.shin));
  return {thigh, knee};
}

// ---------- A cheer ----------
// Two real jumps: bend, push off, tuck in the air, land on bent knees. After that both feet stay down, and a
// little later the arms come down too. A body that keeps bobbing on straight legs through a whole conversation
// looks like it is floating.
export const CHEER = Object.freeze({hop: .66, hops: 2, height: .3, rest: 3.2, lower: .7});
// `y`: how far the hips are from standing height. `lift`: how far the feet are off the grass.
export function cheerJump(time) {
  if (!(time >= 0) || time >= CHEER.hop * CHEER.hops) return {y: 0, lift: 0};
  const u = time % CHEER.hop / CHEER.hop;
  if (u < .24) return {y: -.16 * smooth(u / .24), lift: 0};
  if (u < .36) return {y: -.16 * (1 - smooth((u - .24) / .12)), lift: 0};
  if (u < .84) { const k = (u - .36) / .48, y = CHEER.height * 4 * k * (1 - k); return {y, lift: y + .1 * Math.sin(k * Math.PI)}; }
  return {y: -.1 * Math.sin((u - .84) / .16 * Math.PI), lift: 0};
}
// 1 while the arms are up, 0 once the cheer has gone on long enough.
export const cheerArms = time => 1 - smooth((time - CHEER.rest) / CHEER.lower);

// ---------- A block ----------
// Two players locked together. Both get the same push along the line between them, so they move as one pair and
// never pass through each other, and who is winning swings back and forth. Their feet never stop: short, quick steps.
// `seed` keeps the pairs out of step with each other.
export const BLOCK = Object.freeze({push: .36, sway: .1, sink: -.2, lean: .26, alone: .22});
export function pairSeed(a, b) {
  let h = 0;
  for (const ch of [a, b].sort().join()) h = (h * 31 + ch.charCodeAt(0)) % 997;
  return h / 997 * Math.PI * 2;
}
// `push` and `sway` run from -1 to 1 (positive push: toward the second team), `step` from -1 to 1 (which foot is up).
export function blockDrive(clock, seed = 0) {
  return {
    push: .62 * Math.sin(clock * 2.1 + seed) + .38 * Math.sin(clock * 4.7 + seed * 2.3),
    sway: Math.sin(clock * 1.3 + seed * 1.7),
    step: Math.sin(clock * 9.5 + seed * 3.1),
  };
}

// ---------- After a tackle ----------
// Both players lie where they went down for a moment, then get back on their feet: nobody stays tilted through
// the talk that follows. How far down the body still is, 1 to 0, `since` seconds after it started to fall.
export const GET_UP = Object.freeze({after: 1.6, takes: .7});
export const stillDown = since => 1 - smooth((since - GET_UP.after) / GET_UP.takes);
