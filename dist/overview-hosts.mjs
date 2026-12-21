import * as THREE from './vendor/three.module.js';

// Hodu and Bori as the hosts of the opening: a redesign that lives only on the
// hosts' stage, so the playable Hodu and its running poses stay untouched.
// Two proposals share one rig:
//   'a' soft doll: rounded hair, oval eyes, soft shading.
//   'b' mascot: a walnut cap for Hodu ("hodu" is Korean for walnut), barley
//       braids and a barley ear for Bori ("bori" is barley), toon shading and
//       an ink outline.
// Both are about 2.2 heads tall and face +z. Their faces change with the mood:
// happy, wide and blinking eyes, and a mouth that smiles, opens or rounds.

const INK = '#4a3326';
const LOOK = {
  hodu: {skin: '#f6c9a4', hair: '#6b4530', jersey: '#a84335', pants: '#efe2c6', shoe: '#7a4a2f', number: '13'},
  bori: {skin: '#fbdcbd', hair: '#e8bf62', jersey: '#a84335', pants: '#efe2c6', shoe: '#7a4a2f', number: '7'},
};
const BALL = new THREE.SphereGeometry(1, 28, 20);
const arc = (radius, tube, sweep = Math.PI) => new THREE.TorusGeometry(radius, tube, 8, 20, sweep);

// Arm angles are [raise, forward]: raise swings the arm out and up from hanging,
// forward brings it in front of the body. `near` is the arm beside the other host.
const MOODS = {
  listen: {far: [.16, 0], near: [.16, 0], turn: .34, tilt: .06, eyes: 'open', mouth: 'smile'},
  idle: {far: [.16, 0], near: [.16, 0], turn: .1, eyes: 'open', mouth: 'smile'},
  ask: {far: [2.75, .1], near: [.16, 0], turn: .22, tilt: .2, hop: .05, rate: 3, eyes: 'open', mouth: 'round'},
  explain: {far: [1.25, .5], near: [.3, .2], turn: .12, wag: [3.1, .14], eyes: 'open', mouth: 'talk'},
  wave: {far: [2.5, 0], near: [.16, 0], tilt: .1, wag: [8, .3], eyes: 'happy', mouth: 'open'},
  wow: {far: [2.6, 0], near: [2.6, 0], nod: -.12, hop: .22, rate: 7, eyes: 'wide', mouth: 'open'},
  cheer: {far: [2.7, 0], near: [2.7, 0], nod: -.08, hop: .18, rate: 5.5, wag: [5.5, .14], eyes: 'happy', mouth: 'open'},
  pump: {far: [2.5, .5], near: [.5, .6], nod: -.06, hop: .1, rate: 6, wag: [6, .2], eyes: 'happy', mouth: 'open'},
};

export function buildHost(who, style, labelTexture) {
  const look = LOOK[who], mascot = style === 'b', side = who === 'hodu' ? -1 : 1; // which side of the stage they stand on
  const mat = color => mascot ? new THREE.MeshToonMaterial({color}) : new THREE.MeshStandardMaterial({color, roughness: .9});
  const flat = color => new THREE.MeshBasicMaterial({color});
  const ink = new THREE.MeshBasicMaterial({color: INK, side: THREE.BackSide});
  const skin = mat(look.skin), hair = mat(look.hair), jersey = mat(look.jersey), pants = mat(look.pants), shoe = mat(look.shoe), trim = mat('#fff1d6');
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  // Every solid part gets an ink shell in the mascot style.
  const part = (geo, material, parent, [x, y, z], [sx, sy = sx, sz = sx], outline = mascot) => {
    const m = new THREE.Mesh(geo, material); m.position.set(x, y, z); m.scale.set(sx, sy, sz); parent.add(m);
    if (outline) {const shell = new THREE.Mesh(geo, ink); const t = .045; shell.scale.set(1 + t / sx, 1 + t / sy, 1 + t / sz); m.add(shell);}
    return m;
  };

  // ---------- Body ----------
  part(BALL, pants, body, [0, .86, 0], [.5, .34, .42]);
  for (const s of [-1, 1]) {
    part(new THREE.CapsuleGeometry(.17, .26, 6, 14), skin, body, [s * .24, .42, 0], [1]);
    part(BALL, shoe, body, [s * .25, .13, .09], [.22, .15, .31]);
  }
  part(new THREE.CapsuleGeometry(.5, .42, 8, 20), jersey, body, [0, 1.36, 0], [1, 1, .86]);
  part(arc(.27, .05, Math.PI * 2), trim, body, [0, 1.93, .02], [1, 1, 1], false).rotation.x = Math.PI / 2;
  const number = new THREE.Mesh(new THREE.PlaneGeometry(.56, .56), new THREE.MeshBasicMaterial({map: labelTexture(look.number, '#fff1d6', null, 256, 256, 170), transparent: true, depthWrite: false}));
  number.position.set(0, 1.34, .445); body.add(number);
  const arms = {};
  for (const s of [-1, 1]) {
    const arm = new THREE.Group(); arm.position.set(s * .56, 1.72, 0); body.add(arm);
    part(BALL, jersey, arm, [0, -.06, 0], [.22, .24, .22]);
    part(new THREE.CapsuleGeometry(.13, .4, 6, 12), skin, arm, [0, -.4, 0], [1]);
    part(BALL, skin, arm, [0, -.76, 0], [.165]);
    arms[s === side ? 'far' : 'near'] = arm; arm.userData.side = s;
  }
  // Bori carries the ball in the hand beside Hodu.
  if (who === 'bori') {
    const ball = part(BALL, mat('#8a4f2f'), arms.near, [0, -.84, .2], [.2, .2, .32]);
    part(arc(.2, .018, Math.PI * 2), trim, ball, [0, 0, 0], [1, 1, 1], false).rotation.y = Math.PI / 2;
  }

  // ---------- Head ----------
  const head = new THREE.Group(); head.position.y = 2.02; body.add(head);
  const R = mascot ? [.98, .9, .9] : [.93, .85, .86], cy = .82; // half sizes of the head, and its centre above the neck
  part(BALL, skin, head, [0, cy, 0], R);
  // Places something on the face: z follows the head's curve.
  const onFace = (x, y, lift = .01) => [x, cy + y, R[2] * Math.sqrt(Math.max(0, 1 - (x / R[0]) ** 2 - (y / R[1]) ** 2)) + lift];
  for (const s of [-1, 1]) part(BALL, skin, head, [s * R[0] * .98, cy - .08, 0], [.13, .16, .1]);
  const dark = flat('#3a2a22'), white = flat('#ffffff');
  const eyeX = mascot ? .39 : .36, eyeY = -.14;
  const eyes = [-1, 1].map(s => {
    const eye = new THREE.Group(); eye.position.set(...onFace(s * eyeX, eyeY)); head.add(eye);
    const open = new THREE.Group(); eye.add(open);
    part(BALL, dark, open, [0, 0, 0], mascot ? [.15, .16, .045] : [.125, .175, .045], false);
    part(BALL, white, open, [-.04, .065, .04], [.052, .052, .015], false);
    part(BALL, white, open, [.045, -.06, .04], [.025, .025, .01], false);
    const happy = part(arc(.125, .034), dark, eye, [0, -.06, .03], [1, 1, 1], false);
    eye.rotation.y = s * .28;
    return {eye, open, happy};
  });
  const blush = flat(mascot ? '#f29c8e' : '#f4ab9c');
  for (const s of [-1, 1]) {const b = part(BALL, blush, head, onFace(s * .58, -.36, -.012), [.16, .085, .03], false); b.rotation.y = s * .6;}
  const mouthAt = onFace(0, -.38, .012);
  const smile = part(arc(.1, .027), dark, head, mouthAt, [1, 1, 1], false); smile.rotation.z = Math.PI;
  const open = part(BALL, flat('#8c3b32'), head, mouthAt, [.13, .12, .03], false);
  part(BALL, flat('#f08a80'), open, [0, -.5, .5], [.62, .45, .6], false);
  const round = part(BALL, flat('#8c3b32'), head, mouthAt, [.065, .075, .03], false);

  // ---------- Hair ----------
  const cap = (radius, depth, lean, material = hair) => {
    const m = part(new THREE.SphereGeometry(1, 28, 18, 0, Math.PI * 2, 0, Math.PI * depth), material, head, [0, cy + .02, -.02], [R[0] * radius, R[1] * radius, R[2] * radius]);
    m.rotation.x = lean; return m;
  };
  if (who === 'hodu') {
    cap(1.07, .56, -.5);
    for (const [x, y, rz, w] of [[-.42, .47, .35, .3], [-.06, .52, .05, .34], [.36, .47, -.4, .3]]) part(BALL, hair, head, onFace(x, y, -.06), [w, .2, .2]).rotation.z = rz;
    if (mascot) {
      // A walnut-shell cap with its seam, two grooves and a leaf.
      const shell = mat('#c49a66'), groove = flat('#9a7446');
      cap(1.13, .42, -.3, shell);
      const seam = part(arc(R[1] * 1.14, .05, Math.PI * .8), groove, head, [0, cy + .02, -.02], [1, 1, 1], false); seam.rotation.y = Math.PI / 2;
      for (const s of [-1, 1]) {const g = part(arc(.5, .03, Math.PI * .6), groove, head, [s * .52, cy + .52, -.05], [1, 1, 1], false); g.rotation.set(-.3, s * 1.1, Math.PI * .2);}
      const leaf = part(BALL, mat('#7fae5c'), head, [.16, cy + R[1] * 1.13 + .1, 0], [.24, .06, .13]); leaf.rotation.z = .5;
      part(new THREE.CapsuleGeometry(.03, .14, 4, 8), mat('#6b4530'), head, [0, cy + R[1] * 1.13 + .04, 0], [1], false);
    } else {
      // A cowlick on top.
      const tuft = part(BALL, hair, head, [.06, cy + R[1] * 1.1, .02], [.11, .3, .11]); tuft.rotation.z = -.45;
      part(BALL, hair, head, [-.1, cy + R[1] * 1.08, .02], [.09, .2, .09]).rotation.z = .5;
    }
  } else {
    cap(1.07, .58, -.42);
    for (const s of [-1, 1]) part(BALL, hair, head, onFace(s * .4, .46, -.07), [.44, .24, .22]).rotation.z = -s * .38;
    if (mascot) {
      // Braids like ears of barley, and one ear standing on top.
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) part(BALL, hair, head, [s * (R[0] * 1.02 + i * .03), cy - .34 - i * .3, -.12], [.21 - i * .03, .2 - i * .02, .2 - i * .03]);
      for (const s of [-1, 1]) part(BALL, mat('#7fae5c'), head, [s * R[0] * 1.02, cy - .2, -.12], [.1, .05, .1], false);
      const ear = new THREE.Group(); ear.position.set(0, cy + R[1] * 1.05, 0); ear.rotation.z = -.22; head.add(ear);
      part(new THREE.CapsuleGeometry(.025, .3, 4, 8), mat('#b8963c'), ear, [0, .14, 0], [1], false);
      for (let i = 0; i < 4; i++) part(BALL, mat('#f0cd6e'), ear, [(i % 2 ? 1 : -1) * .07, .28 + i * .1, 0], [.07, .11, .07]).rotation.z = (i % 2 ? -1 : 1) * .5;
      root.userData.sprout = ear;
    } else {
      // Two low buns and a ribbon.
      for (const s of [-1, 1]) part(BALL, hair, head, [s * R[0] * .98, cy - .32, -.2], [.3, .3, .28]);
      const bow = mat('#73c7bd');
      for (const s of [-1, 1]) part(BALL, bow, head, [.52 + s * .13, cy + R[1] * .9, .25], [.14, .1, .07]).rotation.z = s * .5;
    }
  }

  let breath = 0;
  // Moves toward the mood's pose; faces switch at once so a reaction reads on the first frame.
  function pose(state, T, dt, reduced) {
    const m = MOODS[state.mood] ?? MOODS.idle, live = reduced ? 0 : 1, k = reduced || dt <= 0 ? 1 : 1 - Math.exp(-dt * 12);
    const ease = (object, key, value) => {object[key] += (value - object[key]) * k;};
    const wag = live && m.wag ? Math.sin(T * m.wag[0]) * m.wag[1] : 0;
    for (const which of ['far', 'near']) {
      const arm = arms[which], s = arm.userData.side, [raise, forward] = m[which];
      ease(arm.rotation, 'z', s * (raise + (which === 'far' || m.far[0] === m.near[0] ? wag : 0)));
      ease(arm.rotation, 'x', -forward);
    }
    const talking = live && state.talk > 0;
    const hop = live * (m.hop ? Math.abs(Math.sin(T * m.rate - side)) * m.hop : 0);
    breath = live ? Math.sin(T * 2.1 - side) : 0;
    ease(body.position, 'y', hop);
    // Squash on landing and stretch in the air; a slow breath otherwise.
    const stretch = m.hop ? 1 + (hop / m.hop - .5) * .07 * live : 1 + breath * .012;
    body.scale.set(1 / Math.sqrt(stretch), stretch, 1 / Math.sqrt(stretch));
    ease(head.rotation, 'x', (m.nod ?? 0) + (talking ? Math.sin(T * 9) * .035 : 0));
    ease(head.rotation, 'y', -(m.turn ?? 0) * side);
    ease(head.rotation, 'z', (m.tilt ?? 0) * side + live * Math.sin(T * .8 - side) * .025);
    ease(root.rotation, 'y', -(m.turn ?? 0) * side * .45);
    if (root.userData.sprout) root.userData.sprout.rotation.z = -.22 + live * Math.sin(T * 2.6) * .12 + hop * .8;
    const blinkAt = (T + (side > 0 ? 1.7 : 0)) % 4.3, blink = live && blinkAt < .15 ? Math.sin(blinkAt / .15 * Math.PI) : 0;
    for (const {eye, open: ball, happy} of eyes) {
      happy.visible = m.eyes === 'happy'; ball.visible = !happy.visible;
      const wide = m.eyes === 'wide' ? 1.18 : 1;
      ball.scale.set(wide, wide * (1 - blink * .9), 1);
    }
    const shape = m.mouth === 'talk' ? (talking && Math.sin(T * 13) > -.2 ? 'open' : 'smile') : m.mouth === 'smile' && talking ? (Math.sin(T * 13) > 0 ? 'open' : 'smile') : m.mouth;
    smile.visible = shape === 'smile'; open.visible = shape === 'open'; round.visible = shape === 'round';
    open.scale.set(.13, m.eyes === 'wide' ? .16 : .12, .03);
  }
  return {root, pose, face: () => ({mouth: open.visible ? 'open' : round.visible ? 'round' : 'smile', eyes: eyes[0].happy.visible ? 'happy' : eyes[0].open.scale.x > 1 ? 'wide' : 'open'})};
}
