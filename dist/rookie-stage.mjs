// Rookie Training stage: draws trainingView() with the game's existing field,
// characters and camera, and owns the training HUD. All rules live in
// rookie-training.mjs; this module only reads its view.
import {ko, fill} from './rookie-copy.mjs';
import {ACTORS, LINEMEN, JERSEYS, GOAL, HOME_GOAL, TEAM} from './rookie-training.mjs';
import {SLOTS, GROUPS, CARDS, ELEVEN, diagram, tvClock, lookAround} from './rookie-eleven.mjs';
import {YARD} from './rules.mjs';
import {barFraction, POST_HALF, REAL} from './rookie-fourth.mjs';
import {downLabel, ordinal} from './rookie-team.mjs';
import {BLOCK, blockDrive, pairSeed, legAngles, stillDown} from './play-motion.mjs';
export {downLabel};

export const COLORS = Object.freeze({hodu: '#73ded0', ball: '#ffcf68', start: '#3b7fd9', firstDown: '#f2c230', gain: '#73ded0', missing: '#ef946c', last: '#8ed46f'});
const BUTTONS = {watch: 'btn_watch', replay: 'btn_replay', continue: 'btn_continue', retry: 'btn_try_again', retry_series: 'retry_series',
  to_defense: 'to_defense', replay_live: 'btn_watch_replay', save_exit: 'btn_save_exit', skip_stand: 'btn_skip_stand',
  fourth: 'btn_f_start', go: 'btn_f_go', punt: 'btn_f_punt', fg: 'btn_f_fg', kick: 'btn_f_kick', again: 'btn_f_again', skip: 'btn_f_skip', other: 'btn_f_other',
  l2_start: 'btn_l2_start', l2_again: 'btn_l2_again', l2_run: 'btn_l2_run', l2_pass: 'btn_l2_pass', coin_heads: 'btn_coin_heads', coin_tails: 'btn_coin_tails', l2_last_again: 'btn_l2_last_again', l2_to_locker: 'btn_l2_to_locker',
  l2_kick_again: 'btn_l2_kick_again', l2_stop_again: 'btn_l2_stop_again',
  l3_start: 'btn_l3_start', l3_again: 'btn_l3_again', l3_retry: 'btn_l3_retry', l3_skip: 'btn_f_skip', tv_skip: 'btn_tv_skip', card_next: 'btn_card_next', card_flip: 'btn_card_flip'};
const CARD_ROWS = ['where', 'job', 'ball', 'tv', 'skill'];
export const LOCKER = {x: 40, z: 0};
const FIELD_HALF = 6.6;
const touch = !!globalThis.matchMedia?.('(pointer: coarse)')?.matches;

export function downAria(hud) {
  if (!hud) return '';
  return hud.goalToGo ? fill('down_aria_goal', {down: ordinal(hud.down)}) : fill('down_aria', {down: ordinal(hud.down), n: hud.toGo});
}
// Arrow from the camera's point of view: sideline shows attack left→right for us.
export function possessionArrow(dir, mode) {
  if (mode === 'sideline' || mode === 'ballcut') return dir < 0 ? '→' : '←';
  return dir < 0 ? '↑' : '↓';
}

export function createStage({doc, THREE, scene, setView, chars, animate, ring, diamond, practiceBall, labelTexture, setNumber, project, reduced, onAction, celebrate = null, celebration = () => 'jump', portrait = () => null, television = () => null}) {
  const $ = s => doc.querySelector(s);
  const root = $('#training');
  const el = {
    hud: $('#tr-hud'), poss: $('#tr-poss'), arrow: $('#tr-arrow'), downs: $('#tr-downs'), pips: [1, 2, 3, 4].map(i => $('#tr-pip-' + i)), togo: $('#tr-togo'), tries: $('#tr-tries-label'), score: $('#tr-score'),
    level: $('#tr-level'), levelWon: $('#tr-level-won'), levelTitle: $('#tr-level-title'), knowTitle: $('#tr-know-title'), know: [1, 2, 3, 4].map(i => $('#tr-know-' + i)),
    chapter: $('#tr-chapter'), goal: $('#tr-goal'), status: $('#tr-status'),
    line: $('#tr-line'), speaker: $('#tr-speaker'), text: $('#tr-text'), next: $('#tr-next'), prev: $('#tr-prev'), review: $('#tr-review'), coin: $('#tr-coin'),
    question: $('#tr-question'), prompt: $('#tr-prompt'), choices: [1, 2, 3].map(i => $('#tr-choice-' + i)),
    judge: $('#tr-judge'), teams: {our: $('#tr-team-our'), their: $('#tr-team-their')},
    reasons: {downs: $('#tr-reason-downs'), reached: $('#tr-reason-reached'), fourth: $('#tr-reason-fourth')}, check: $('#tr-check'), judgeNote: $('#tr-judge-note'),
    buttons: [1, 2, 3].map(i => $('#tr-btn-' + i)), hint: $('#tr-hint'),
    transition: $('#tr-transition'), count: $('#tr-count'), title: $('#tr-title'), sub: $('#tr-sub'),
    jersey: $('#tr-jersey'), numbers: Object.fromEntries(JERSEYS.map(n => [n, $('#tr-num-' + n)])), turn: $('#tr-turn'), keep: $('#tr-keep'),
    photo: $('#tr-photo'), save: $('#tr-save'),
    kick: $('#tr-kick'), kickLabel: $('#tr-kick-label'), kickZone: $('#tr-kick-zone'), kickMark: $('#tr-kick-mark'),
    pos: $('#tr-pos'), posUs: $('#tr-pos-us'), posThem: $('#tr-pos-them'), posYellow: $('#tr-pos-yellow'), posBall: $('#tr-pos-ball'), posYl: $('#tr-pos-yl'),
    posWindow: $('#tr-pos-window'), posTrail: $('#tr-pos-trail'), posNote: $('#tr-pos-note'),
    labels: Object.fromEntries(['start', 'yellow', 'old', 'gain', 'togo', 'end', 'last', 'missing', 'you', 'highlight', 'rush', 'block', 'lane', 'catch', 'now', 'open'].map(k => [k, $('#tr-lab-' + k)])),
    team: $('#tr-team'), teamTitle: $('#tr-team-title'), teamFront: $('#tr-team-front'), teamFace: $('#tr-team-face'),
    seats: Object.fromEntries(SLOTS.map(s => [s.slot, $('#tr-seat-' + s.slot)])), chips: Object.fromEntries(GROUPS.map(g => [g, $('#tr-chip-' + g)])),
    card: $('#tr-card'), cardBody: $('#tr-card-body'), cardGot: $('#tr-card-got'), cardFront: $('#tr-card-front'), cardBack: $('#tr-card-back'), cardPhoto: $('#tr-card-photo'), cardNumber: $('#tr-card-number'), cardGold: $('#tr-card-gold'),
    cardName: $('#tr-card-name'), cardPlace: $('#tr-card-place'), cardHint: $('#tr-card-hint'), cardTitle: $('#tr-card-title'), cardNote: $('#tr-card-note'),
    cardRows: Object.fromEntries([...CARD_ROWS, 'sign', 'best'].map(k => [k, [$(`#tr-card-${k}-t`), $('#tr-card-' + k)]])),
    pocket: $('#tr-pocket'), pocketLabel: $('#tr-pocket-label'), pocketFill: $('#tr-pocket-fill'),
  };
  // The whole card turns over, not only its button.
  if (el.cardBody) el.cardBody.onclick = () => onAction({type: 'press', value: 'card_flip'});
  // Wire controls once; each just reports an intent to the game.
  el.next.onclick = () => onAction({type: 'advance'});
  if (el.prev) { el.prev.onclick = () => onAction({type: 'review', value: -1}); el.prev.setAttribute?.('aria-label', ko('line_prev')); }
  el.choices.forEach(b => { b.onclick = () => b.getAttribute('data-choice') && onAction({type: 'choose', value: b.getAttribute('data-choice')}); });
  for (const [v, b] of Object.entries(el.teams)) b.onclick = () => onAction({type: 'judge', part: 'team', value: v});
  for (const [v, b] of Object.entries(el.reasons)) b.onclick = () => onAction({type: 'judge', part: 'reason', value: v});
  // One button: check the call, then continue once both parts are right.
  el.check.onclick = () => onAction({type: 'judge', part: last.judge?.checked === true ? 'next' : 'check'});
  el.buttons.forEach(b => { b.onclick = () => b.getAttribute('data-id') && onAction({type: 'press', value: b.getAttribute('data-id')}); });
  for (const [n, b] of Object.entries(el.numbers)) b.onclick = () => onAction({type: 'jersey', value: n});
  el.turn.onclick = () => onAction({type: 'turn'});
  el.keep.onclick = () => onAction({type: 'keep'});

  // ---------- Field marks ----------
  const group = new THREE.Group(); group.visible = false; scene.add(group);
  const basic = (color, opacity = 1) => new THREE.MeshBasicMaterial({color, transparent: opacity < 1, opacity, depthWrite: opacity >= 1, toneMapped: false});
  const flat = (w, d, mat, parent = group) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat); m.rotation.x = -Math.PI / 2; m.renderOrder = 2; parent.add(m); return m; };
  const blue = flat(FIELD_HALF * 2, .13, basic(COLORS.start));
  const dashes = (color, opacity) => { const g = new THREE.Group(); group.add(g); const mat = basic(color, opacity); for (let i = 0; i < 9; i++) { const d = flat(.95, .15, mat, g); d.position.x = -FIELD_HALF + .7 + i * 1.5; } return g; };
  const yellow = dashes(COLORS.firstDown, 1), oldYellow = dashes(COLORS.firstDown, .35);
  const band = (color, opacity) => flat(FIELD_HALF * 2, 1, basic(color, opacity));
  const gainBand = band(COLORS.gain, .28), missingBand = band(COLORS.missing, .36), highlightBand = band(COLORS.ball, .32), lastBand = band(COLORS.last, .45);
  const ticks = []; const tickMat = basic('#fffaf0', .9);
  for (let i = 0; i < 11; i++) { const t = flat(.55, .07, tickMat); t.position.x = FIELD_HALF - .5; ticks.push(t); }
  const endShade = flat(FIELD_HALF * 2, 2.4, basic('#ef9c88', .5));
  // When the far end of the 3D field is only midfield (fourth-try scene 1), grass covers the painted end zone.
  const farCover = new THREE.Group(); farCover.visible = false; group.add(farCover);
  // Lit like the practice turf itself, so the cover reads as more grass, not as a painted block.
  { const strip = flat(FIELD_HALF * 2 + .5, 3.5, new THREE.MeshStandardMaterial({color: '#b7c78f', roughness: .8}), farCover); strip.receiveShadow = true; strip.position.set(0, .3, GOAL - 1.6); }
  const pathDots = []; const dotMat = basic(COLORS.missing, .8);
  for (let i = 0; i < 12; i++) { const d = new THREE.Mesh(new THREE.CircleGeometry(.09, 10), dotMat); d.rotation.x = -Math.PI / 2; group.add(d); pathDots.push(d); }
  for (const m of [blue, gainBand, missingBand, highlightBand, lastBand, endShade]) m.position.y = .31;
  for (const g of [yellow, oldYellow]) g.position.y = .32;

  // Level 2: the open lane beside Mond's block glows softly, and a yellow ring shows where a pass comes down.
  const lane = flat(1, 1, basic('#8ed46f', .34)); lane.visible = false; lane.position.y = .315;
  const spotMat = basic(COLORS.firstDown, .95), spotFill = basic(COLORS.firstDown, .3);
  const landing = new THREE.Group(); landing.visible = false; landing.position.y = .34; group.add(landing);
  { const edge = new THREE.Mesh(new THREE.RingGeometry(.86, 1, 40), spotMat), fillIn = new THREE.Mesh(new THREE.CircleGeometry(.86, 40), spotFill); for (const m of [edge, fillIn]) { m.rotation.x = -Math.PI / 2; m.renderOrder = 3; landing.add(m); } }

  // Level 3: a white ring under the teammate nobody covers. The word "open" floats over the same player.
  const openRing = new THREE.Mesh(new THREE.RingGeometry(1, 1.24, 40), basic('#ffffff', .98)); openRing.rotation.x = -Math.PI / 2; openRing.position.y = .36; openRing.renderOrder = 4; openRing.visible = false; group.add(openRing);

  // Goal posts for the field goal scenes, at the back of the end zone.
  const posts = new THREE.Group(); posts.visible = false; group.add(posts);
  const postMat = basic('#f2c230'), bar = (w, h, x, y) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, .14), postMat); m.position.set(x, y, 0); posts.add(m); };
  bar(POST_HALF * 2 + .14, .14, 0, 1.9); bar(.14, 1.9, 0, .95);
  for (const s of [-1, 1]) bar(.14, 3.1, s * POST_HALF, 1.9 + 1.55);
  posts.position.z = GOAL - .9;

  // ---------- Locker ----------
  const locker = new THREE.Group(); locker.position.set(LOCKER.x, 0, LOCKER.z); locker.visible = false; scene.add(locker);
  const std = c => new THREE.MeshStandardMaterial({color: c, roughness: .9});
  const box = (w, h, d, c, x, y, z, parent = locker) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), std(c)); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
  box(14, .2, 9, '#c9b28f', 0, .15, 0);
  box(14, 7, .3, '#e9dcc3', 0, 3.6, -3.4);
  for (const x of [-4.2, 0, 4.2]) { box(3.6, 6, .5, '#b9cfc4', x, 3.2, -3.0); box(.12, .5, .5, '#8a6a4a', x, 5.3, -2.6); }
  box(10, .35, 1.1, '#a07850', 0, 1, 1.6); for (const x of [-4.4, 4.4]) box(.3, .9, .9, '#7d5b3d', x, .5, 1.6);
  const jerseyMesh = (color, number) => {
    const g = new THREE.Group();
    const cloth = std(color);
    const torso = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.7, .32), cloth); g.add(torso);
    for (const s of [-1, 1]) { const sleeve = new THREE.Mesh(new THREE.BoxGeometry(.6, .5, .3), cloth); sleeve.position.set(s * .95, .5, 0); sleeve.rotation.z = s * -.5; g.add(sleeve); }
    const planes = [1, -1].map(s => { const p = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({map: labelTexture(number, '#fff1d6', null, 256, 256, 170), transparent: true, depthWrite: false})); p.position.z = s * .17; if (s < 0) p.rotation.y = Math.PI; g.add(p); return p; });
    g.userData.setNumber = n => planes.forEach(p => { p.material.map?.dispose?.(); p.material.map = labelTexture(n, '#fff1d6', null, 256, 256, 170); p.material.needsUpdate = true; });
    return g;
  };
  const boriJersey = jerseyMesh('#a84335', '7'); boriJersey.position.set(-4.2, 4.3, -2.5); boriJersey.rotation.y = Math.PI; locker.add(boriJersey);
  const mondJersey = jerseyMesh('#bc5948', '72'); mondJersey.position.set(4.2, 4.3, -2.5); mondJersey.rotation.y = Math.PI; locker.add(mondJersey);
  const preview = jerseyMesh('#a84335', '13'); preview.position.set(0, 4.3, -2.3); locker.add(preview);
  const tagTexture = text => labelTexture(text, '#30483e', '#fffaf1', 512, 128, 70);
  const nameTag = (text, x) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.4, .6), new THREE.MeshBasicMaterial({map: tagTexture(text)})); m.position.set(x, 6.4, -2.74); locker.add(m); return m; };
  nameTag('BORI 7', -4.2); nameTag('MOND 72', 4.2);
  const heroTag = nameTag('HODU', 0); let heroTagText = 'HODU';

  // Level 3 starts in front of a TV: the opening's own stadium, drawn onto a screen on the wall.
  const tvSet = new THREE.Group(); tvSet.position.set(0, 5.72, -2.2); tvSet.visible = false; locker.add(tvSet);
  box(5.3, 3.1, .25, '#2c3532', 0, 0, 0, tvSet);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(4.96, 2.79), new THREE.MeshBasicMaterial({color: '#73a481'})); screen.position.z = .14; tvSet.add(screen);

  // ---------- State ----------
  let open = false, noticeAt = -1, last = {}, previewNumber = '13', worn = null, flashAt = -1, clock = 0;
  const prevPos = {}, eased = {}, drop = {}, downFor = {};
  const v3 = new THREE.Vector3();
  const show = (node, yes) => { if (node) node.hidden = !yes; };
  const setText = (node, text) => { if (node && node.textContent !== text) node.textContent = text; };
  function placeLabel(node, text, x, y, z, yes = true) {
    if (!node) return;
    if (!yes || !text) { node.hidden = true; return; }
    const p = project(v3.set(x, y, z));
    node.hidden = !p.visible;
    setText(node, text);
    node.style.left = p.x + 'px'; node.style.top = p.y + 'px';
  }
  function setBand(mesh, from, to, yes) {
    mesh.visible = !!yes && from !== undefined && to !== undefined && Math.abs(to - from) > .01;
    if (!mesh.visible) return;
    mesh.scale.z = Math.abs(to - from); mesh.position.z = (from + to) / 2;
  }

  function drawMarks(v) {
    const m = v.marks ?? {}, field = v.scene === 'field';
    group.visible = field;
    if (!field) return;
    posts.visible = !!m.posts;
    blue.visible = m.blue !== null && m.blue !== undefined; if (blue.visible) blue.position.z = m.blue;
    yellow.visible = m.yellow !== null && m.yellow !== undefined; if (yellow.visible) yellow.position.z = m.yellow;
    oldYellow.visible = m.oldYellow !== null && m.oldYellow !== undefined; if (oldYellow.visible) oldYellow.position.z = m.oldYellow;
    setBand(gainBand, m.gain?.from, m.gain?.to, m.gain);
    setBand(missingBand, m.missing?.from, m.missing?.to, m.missing);
    setBand(highlightBand, m.highlight?.from, m.highlight?.to, m.highlight);
    setBand(lastBand, m.lastYard?.from, m.lastYard?.to, m.lastYard);
    // Ten yard ticks between the start and first-down lines.
    const ticking = blue.visible && yellow.visible;
    ticks.forEach((t, i) => {
      t.visible = ticking && i <= Math.round(Math.abs(m.yellow - m.blue) / YARD);
      if (t.visible) t.position.z = m.blue + Math.sign(m.yellow - m.blue) * i * YARD;
    });
    const cue = v.cues, open = cue?.lane, spot = cue?.target;
    lane.visible = !!open; if (open) { lane.position.x = open.x; lane.position.z = (open.from + open.to) / 2; lane.scale.set(open.width, Math.max(.01, Math.abs(open.from - open.to)), 1); lane.material.opacity = reduced ? .34 : .3 + .1 * Math.sin(clock * 4); }
    landing.visible = !!spot; if (spot) { landing.position.x = spot.x; landing.position.z = spot.z; landing.scale.setScalar(spot.radius * (reduced ? 1 : 1 + .05 * Math.sin(clock * 9))); }
    const free = v.actors?.[cue?.open]; openRing.visible = !!free; if (free) { openRing.position.x = free.x; openRing.position.z = free.z; openRing.scale.setScalar(reduced ? 1 : 1 + .06 * Math.sin(clock * 9)); }
    // The end zone the ball is moving toward.
    const dir = m.arrow ?? v.hud?.dir ?? -1;
    farCover.visible = !!m.far;
    endShade.visible = !(m.far && dir < 0) && !(m.mid && dir > 0); endShade.position.z = dir < 0 ? GOAL - 1.2 : HOME_GOAL + 1.2;
    // Control drill: the runner's straight line to yellow.
    const runner = v.actors?.r54;
    pathDots.forEach((d, i) => {
      d.visible = !!m.path && !!runner && !runner.hidden && !v.live?.started && yellow.visible;
      if (d.visible) { d.position.set(runner.x, .33, runner.z + (m.yellow - runner.z) * (i + 1) / pathDots.length); }
    });
  }
  function drawLabels(v) {
    const m = v.marks ?? {}, field = v.scene === 'field', x = FIELD_HALF - .2;
    const moving = v.controllable && v.live?.started;
    placeLabel(el.labels.start, ko('label_start'), x, .4, m.blue ?? 0, field && m.blue !== null && m.blue !== undefined && !moving);
    placeLabel(el.labels.yellow, ko('label_first_down'), x, .4, m.yellow ?? 0, field && m.yellow !== null && m.yellow !== undefined && !moving);
    placeLabel(el.labels.old, ko('label_old_line'), x, .4, m.oldYellow ?? 0, field && m.oldYellow !== null && m.oldYellow !== undefined);
    const gain = m.gain, gainText = gain ? (gain.them && gain.yards ? fill(gain.yards > 0 ? 'gain_them' : 'loss_them', {n: Math.abs(gain.yards)}) : gain.yards === 1 ? ko('gain_one') : gain.yards === -1 ? ko('loss_one') : gain.yards > 0 ? fill('gain_yards', {n: gain.yards}) : gain.yards < 0 ? fill('loss_yards', {n: Math.abs(gain.yards)}) : ko('no_gain')) : '';
    placeLabel(el.labels.gain, gainText, -2.5, .4, gain ? (gain.from + gain.to) / 2 : 0, field && gain);
    const togoYards = v.hud && m.blue !== null && m.yellow !== null && m.blue !== undefined && m.yellow !== undefined ? Math.round(Math.abs(m.yellow - m.blue) / YARD) : 0;
    placeLabel(el.labels.togo, togoYards === 1 ? ko('to_go_one') : fill('to_go', {n: togoYards}), -2.5, .4, ((m.blue ?? 0) + (m.yellow ?? 0)) / 2, field && m.togo && togoYards && !m.gain);
    const dir = m.arrow ?? v.hud?.dir ?? -1;
    placeLabel(el.labels.end, ko('label_end_zone'), 0, .4, dir < 0 ? GOAL - 1 : HOME_GOAL + 1, field && !moving && !v.celebrate && !v.levelCard && !(m.far && dir < 0) && !(m.mid && dir > 0) && (v.camera?.mode === 'sideline' || !v.controllable) && !(v.tv && v.posbar)); // the map names the end zone itself
    placeLabel(el.labels.last, ko('label_last_yard'), -2.5, .4, m.lastYard ? (m.lastYard.from + m.lastYard.to) / 2 : 0, field && m.lastYard);
    placeLabel(el.labels.missing, m.missing ? fill('to_go_short', {n: m.missing.yards}) : '', -2.5, .4, m.missing ? (m.missing.from + m.missing.to) / 2 : 0, field && m.missing);
    placeLabel(el.labels.highlight, m.highlight?.label ? fill('to_go_short', {n: m.highlight.label}) : '', -2.5, .4, m.highlight ? (m.highlight.from + m.highlight.to) / 2 : 0, field && m.highlight?.label);
    const h = v.actors?.hodu;
    // The signal to dodge: a mark over the defender who is about to dive.
    const rush = field && v.controllable ? Object.values(v.actors ?? {}).find(a => a.pose === 'windup' && !a.hidden) : null;
    // A crouch tips the head forward, so the signal sits over the head and not over the feet.
    const tip = rush ? {x: Math.sin(rush.facing ?? 0) * 1.25, z: Math.cos(rush.facing ?? 0) * 1.25} : null;
    placeLabel(el.labels.rush, '!', rush ? rush.x + tip.x : 0, 3.9, rush ? rush.z + tip.z : 0, !!rush);
    // Level 2 names what is happening right where it happens.
    const cue = v.cues, mond = v.actors?.mond;
    placeLabel(el.labels.block, ko('label_block'), mond?.x ?? 0, 4.2, mond?.z ?? 0, field && !!cue?.block && !!mond && !mond.hidden);
    placeLabel(el.labels.lane, ko('label_lane'), cue?.lane?.x ?? 0, .4, cue?.lane ? (cue.lane.from + cue.lane.to * 2) / 3 : 0, field && !!cue?.lane && !v.live?.started);
    placeLabel(el.labels.catch, ko(cue?.target?.loose ? 'label_pick' : 'label_catch'), cue?.target?.x ?? 0, .4, (cue?.target?.z ?? 0) - (cue?.target?.radius ?? 0), field && !!cue?.target);
    const near = v.actors?.[cue?.now], free = v.actors?.[cue?.open];
    placeLabel(el.labels.now, ko('label_l3_now'), near?.x ?? 0, 3.7, near?.z ?? 0, field && !!near);
    placeLabel(el.labels.open, ko('label_l3_open'), free?.x ?? 0, 3.5, free?.z ?? 0, field && !!free);
    placeLabel(el.labels.you, ko('you_label'), h?.x ?? 0, v.eleven ? 3.7 : 4.2, h?.z ?? 0, field && v.controllable && !v.live?.started && h && !h.hidden);
  }

  function drawHud(v) {
    const hud = v.hud, field = v.scene === 'field';
    show(el.hud, field && !!hud && !v.transition);
    if (hud) {
      const changed = !!hud.changed;
      const side = hud.side;
      setText(el.poss, ko(side === 'us' ? 'poss_us' : 'poss_them'));
      setText(el.arrow, possessionArrow(hud.dir, v.camera?.mode));
      el.poss.setAttribute('data-side', side); el.arrow?.setAttribute('data-side', side);
      // Plain words first; the broadcast notation rides along in small type.
      const n = v.toGoLive ?? hud.toGo, to = hud.goalToGo ? 'togo_goal' : 'togo_yellow';
      const plain = n <= 0 ? ko('togo_past') : n === 1 ? ko(to + '_one') : fill(to, {n});
      // From Level 2 on the TV notation leads, with the plain words small underneath.
      setText(el.togo, changed ? '' : v.tv ? downLabel(hud) : plain);
      setText(el.tries, ko('tries_label'));
      setText(el.downs, changed ? '' : !v.tv ? fill('tv_label', {s: downLabel(hud)}) : v.toGoLive !== null && v.toGoLive !== undefined ? plain : fill(hud.goalToGo ? 'tv_down_goal' : 'tv_down', {d: 'ord_' + hud.down, n: hud.toGo}));
      el.hud.classList.toggle('tv', !!v.tv);
      el.hud.setAttribute('aria-label', downAria(hud));
      const spent = Math.max(0, hud.down - 1) + (hud.spent ? 1 : 0);
      el.pips.forEach((p, i) => { p.classList.toggle('spent', i < spent); p.classList.toggle('now', i === spent && !changed); });
      el.hud.classList.toggle('renewed', !!v.renewed);
      el.hud.classList.toggle('last', !changed && spent === 3);
      el.hud.classList.toggle('changed', changed);
    }
    show(el.score, !!v.scoreboard && !v.transition);
    if (v.scoreboard) setText(el.score, fill('score_line', {a: v.score ?? 0, b: v.scoreThem ?? 0}));
    setText(el.chapter, v.chapter === 7 ? ko('l3_pill_' + (v.l3part ?? 0)) : v.chapter === 6 && v.part ? fill('l2_part_pill', {n: v.part}) : v.chapter <= 4 || v.chapter === 6 ? ko('chapter_' + v.chapter + '_kicker') : ko(v.level >= 2 && v.photo === 'team' ? 'level_two' : 'level_one'));
    // The coin toss: it spins, then shows the side that came up.
    if (el.coin) { show(el.coin, !!v.coin && !v.transition); if (v.coin) { el.coin.setAttribute('data-state', v.coin.state); setText(el.coin, v.coin.state === 'spin' ? '' : ko('coin_' + v.coin.state)); } }
    const goal = v.goal === 'goal_drive' && hud?.goalToGo ? 'goal_endzone' : v.goal;
    setText(el.goal, goal ? ko(goal) : '');
    const status = v.levelCard ? '' : v.status;
    setText(el.status, status ? fill(status, v.statusVars ?? {}) : '');
    el.status.setAttribute('data-key', status || '');
    show(el.status, !!status);
    // Level 1: what the player can now say about a drive.
    show(el.level, !!v.levelCard);
    if (v.levelCard) {
      const fourth = v.cardKind === 'fourth', two = v.cardKind === 'two';
      setText(el.levelTitle, ko(two ? 'level_two' : fourth ? 'fourth_title' : 'level_one')); setText(el.knowTitle, ko(two ? 'l2_know_title' : 'know_title'));
      // Level 2 has four things to read on TV; the other cards have three.
      el.know.forEach((li, i) => { if (!li) return; const on = i < 3 || two; show(li, on); if (on) setText(li, ko((two ? 'l2_know_' : fourth ? 'f_know_' : 'know_') + (i + 1))); });
      setText(el.levelWon, two ? fill('l2_card_score', {a: v.score ?? 0, b: v.scoreThem ?? 0}) : fourth ? '' : v.won ? fill('level_won', {a: v.score ?? 0, b: 0}) : v.stopped ? ko('level_stopped') : ''); show(el.levelWon, two || !fourth && (!!v.won || !!v.stopped));
    }
  }
  function drawDialog(v) {
    show(el.line, !!v.line);
    if (v.line) {
      setText(el.speaker, v.line.who === 'hodu' ? fill('speaker_hodu', {n: v.jersey}) : ko(v.line.who === 'mond' ? 'speaker_mond' : v.plainBori ? 'speaker_bori_plain' : 'speaker_bori'));
      el.line.setAttribute('data-who', v.line.who);
      setText(el.text, fill(v.line.key, v.line.vars ?? {}));
      show(el.next, v.canAdvance);
      if (el.prev) show(el.prev, !!v.canBack);
      if (el.review) { show(el.review, !!v.reviewing); if (v.reviewing) setText(el.review, ko('line_review')); }
    }
    const q = v.question;
    show(el.question, !!q);
    if (q) {
      setText(el.prompt, ko(q.prompt));
      el.choices.forEach((b, i) => {
        const o = q.options[i];
        show(b, !!o);
        if (o) { setText(b, o.label ?? ko(o.key)); b.setAttribute('data-choice', o.id); }
      });
    }
    const j = v.judge;
    show(el.judge, !!j);
    if (j) {
      for (const [k, b] of Object.entries(el.teams)) b.setAttribute('aria-pressed', String(j.team === k));
      for (const [k, b] of Object.entries(el.reasons)) b.setAttribute('aria-pressed', String(j.reason === k));
      el.check.disabled = !(j.team && j.reason);
      setText(el.check, ko(j.checked === true ? 'btn_continue' : 'btn_check'));
      el.check.classList.toggle('primary', true);
      setText(el.judgeNote, j.checked === true ? ko('judge_right') : j.checked === false ? ko('judge_wrong') : '');
      show(el.judgeNote, j.checked === true || j.checked === false);
      el.judgeNote?.setAttribute('data-ok', String(j.checked === true));
    }
    el.buttons.forEach((b, i) => {
      const id = v.buttons[i];
      show(b, !!id);
      if (id) { setText(b, ko(BUTTONS[id] ?? id)); b.setAttribute('data-id', id); b.classList.toggle('primary', i === 0 && id !== 'tv_skip'); }
      else b.setAttribute('data-id', '');
      // A play call can also be made with the number keys.
      if (id && !touch && v.buttons.includes('l2_run')) b.setAttribute('data-key', String(i + 1)); else b.removeAttribute?.('data-key');
    });
    // How to kick is written on the timing bar, so it never covers the kicker.
    const hint = v.kick?.phase === 'aim' ? '' : v.controllable ? (v.needsRelease ? 'release_ready' : v.waitingReady ? 'press_ready' : '') : '';
    setText(el.hint, hint ? ko(hint) : ''); show(el.hint, !!hint);
    // The kick timing bar: the marker sweeps, the green zone is where a press is a good kick.
    const k = v.kick, aiming = !!k && k.phase === 'aim';
    show(el.kick, aiming);
    if (aiming) {
      setText(el.kickLabel, ko(touch ? 'kick_hint_touch' : 'kick_hint'));
      el.kickZone.style.left = (.5 - k.zone) * 100 + '%'; el.kickZone.style.width = k.zone * 200 + '%';
      el.kickMark.style.left = k.pos * 100 + '%';
    }
    // Where the ball is on the whole field, since every choice depends on it.
    // Hidden while Hodu is running or lining up a field goal: the player needs the field and the posts then, not the map.
    const pb = v.posbar, fgView = v.camera?.mode === 'kick' && pb?.who === 'us';
    const showPos = !!pb && v.scene === 'field' && !v.levelCard && !v.transition && !(v.controllable && !v.kick) && !fgView;
    show(el.pos, showPos);
    if (showPos) {
      // The whole real field, goal line to goal line. The 3D field is a window onto part of it.
      const pct = yard => barFraction(yard) * 100 + '%', them = pb.who === 'them', n = Math.round(pb.ball);
      setText(el.posUs, ko('pos_us')); setText(el.posThem, ko('pos_them'));
      el.posBall.style.left = pct(pb.ball); el.posBall.setAttribute('data-side', pb.who);
      el.pos.classList.toggle('flying', !!pb.flying);
      el.posYellow.hidden = pb.yellow === null || pb.yellow === undefined;
      if (!el.posYellow.hidden) el.posYellow.style.left = pct(pb.yellow);
      el.pos.setAttribute('aria-label', fill('pos_aria', {n}));
      setText(el.posYl, el.posYellow.hidden ? '' : ko('pos_yellow'));
      if (!el.posYellow.hidden) el.posYl.style.left = pct(pb.yellow);
      if (el.posWindow) { const w = pb.window; el.posWindow.hidden = !w; if (w) { el.posWindow.style.left = pct(w[0]); el.posWindow.style.width = (barFraction(w[1]) - barFraction(w[0])) * 100 + '%'; if (!el.posWindow.getAttribute?.('data-label')) el.posWindow.setAttribute('data-label', ko('pos_window')); } }
      if (el.posTrail) { const trail = pb.from !== null && pb.from !== undefined; el.posTrail.hidden = !trail; if (trail) { el.posTrail.style.left = pct(Math.min(pb.from, pb.ball)); el.posTrail.style.width = Math.abs(barFraction(pb.ball) - barFraction(pb.from)) * 100 + '%'; } }
      // One plain sentence under the map: whose ball, and how far from the end zone that matters.
      setText(el.posNote, pb.note ? ko(pb.note) : pb.flying ? ko('map_fly') : them ? fill('map_them', {n}) : fill('map_us', {n: Math.round(REAL - pb.ball)}));
      el.posNote?.setAttribute('data-tone', pb.flying ? '' : pb.tone ?? ''); el.posNote?.setAttribute('data-side', pb.who);
    }
    show(el.transition, !!v.transition);
    if (v.transition) {
      // Level 2 comes in five parts: the card says which one, and what is new in it.
      const part = v.transition === 6 ? v.cardPart : null;
      setText(el.count, part ? fill('l2_part_count', {n: part}) : ko(v.transition === 6 ? 'level_2' : 'chapter_' + v.transition + '_kicker'));
      setText(el.title, ko(part ? 'l2_part_' + part : 'chapter_' + v.transition));
      setText(el.sub, ko(part ? `l2_part_${part}_sub` : 'chapter_' + v.transition + '_sub'));
    }
    show(el.jersey, !!v.jerseyOpen);
    if (v.jerseyOpen) {
      for (const [n, b] of Object.entries(el.numbers)) { setText(b, fill('jersey_option', {n})); b.setAttribute('aria-pressed', String(v.jersey === n)); }
      setText(el.turn, ko(v.jerseyView === 'back' ? 'turn_front' : 'turn_jersey'));
      setText(el.keep, ko('keep_number'));
    }
    const photo = v.scene === 'locker' && v.pose === 'photo';
    show(el.photo, photo);
    if (photo) setText(el.photo, v.photo === 'team' ? fill('team_photo_two', {a: v.score ?? 0, b: v.scoreThem ?? 0}) : fill('team_photo', {n: v.jersey}));
  }

  // ---------- Level 3 overlays ----------
  // The team diagram: large while a place is being named, small in the corner until the snap, gone during play.
  let faceOf = '';
  function drawTeam(v) {
    const T = v.team, on = !!T && v.scene === 'field' && !v.transition;
    show(el.team, on); if (!on || !el.team) return;
    el.team.setAttribute('data-mode', T.mode);
    setText(el.teamTitle, ko('team_title')); setText(el.teamFront, ko('team_front'));
    const spots = diagram(T.lineup), of = g => spots.filter(s => s.group === g), mean = (list, k) => list.reduce((n, s) => n + s[k], 0) / list.length;
    for (const s of spots) {
      const seat = el.seats[s.slot]; if (!seat) continue;
      seat.style.left = s.left + '%'; seat.style.top = s.top + '%';
      seat.classList.toggle('lit', T.lit.includes(s.group)); seat.classList.toggle('focus', T.focus === s.group);
    }
    for (const g of GROUPS) {
      const chip = el.chips[g], list = of(g); if (!chip) continue;
      show(chip, T.lit.includes(g) || T.focus === g); setText(chip, ko('chip_' + g)); chip.classList.toggle('focus', T.focus === g);
      const at = g === 'wr' ? of('wr').find(s => s.slot === 'wr') : null; // four places on both sides: the name sits by the widest one
      chip.style.left = Math.min(88, at ? at.left - 3 : mean(list, 'left')) + '%'; const low = (at ?? list[0]).top;
      // A name goes on top when its seat is low, and when the other back stands right next to it.
      const above = low > 72 || g === 'qb' && T.lineup === 'run' && (T.lit.includes('rb') || T.focus === 'rb');
      chip.style.top = (g === 'ol' ? mean(list, 'top') - 17 : above ? low - (T.mode === 'small' ? 34 : 21) : low + (T.mode === 'small' ? 13 : 9)) + '%';
    }
    // Hodu's own face stands in the place Hodu plays.
    const mine = spots.find(s => s.slot === T.face), photo = mine ? portrait('hodu', v.jersey) : null;
    show(el.teamFace, !!mine && !!photo);
    if (mine && photo && el.teamFace) { if (faceOf !== photo) { faceOf = photo; el.teamFace.src = photo; } el.teamFace.style.left = mine.left + '%'; el.teamFace.style.top = mine.top + '%'; }
    const names = T.lit.map(g => ko('chip_' + g)).join(', ');
    el.team.setAttribute('aria-label', names && mine ? fill('team_aria', {s: names, p: ko('chip_' + mine.group)}) : ko('team_aria_none'));
  }
  let photoOf = '';
  function drawCard(v) {
    const c = v.card; show(el.card, !!c); if (!c || !el.card) return;
    const info = CARDS[c.id], number = info.number ?? v.jersey, side = c.flipped ? 'back' : 'front';
    el.card.setAttribute('data-side', side); show(el.cardFront, !c.flipped); show(el.cardBack, c.flipped);
    setText(el.cardGot, ko('card_got')); setText(el.cardNumber, number); setText(el.cardName, ko(info.name)); setText(el.cardPlace, ko('chip_' + info.group)); setText(el.cardHint, ko('card_flip_hint'));
    show(el.cardGold, !!c.gold); setText(el.cardGold, '★ ' + ko('card_gold'));
    const photo = portrait(info.who, number) ?? ''; if (photo && photoOf !== photo) { photoOf = photo; el.cardPhoto.src = photo; }
    setText(el.cardTitle, ko('chip_' + info.group)); setText(el.cardNote, ko('card_note'));
    const row = (k, value) => { const [name, text] = el.cardRows[k]; setText(name, ko('card_' + k)); setText(text, value); };
    for (const k of CARD_ROWS) row(k, ko(`card_${c.id}_${k}`));
    row('sign', info.tv); row('best', c.best === null || c.best === undefined ? ko('card_best_none') : fill(info.best, {n: c.best}));
  }
  function drawPocket(v) {
    const left = v.cues?.pocket, on = left !== null && left !== undefined; show(el.pocket, on); if (!on || !el.pocket) return;
    setText(el.pocketLabel, ko('label_l3_pocket')); el.pocketFill.style.width = left * 100 + '%'; el.pocket.classList.toggle('low', left < .35);
  }

  // ---------- Actors ----------
  const TEAM_SCALE = .86;
  function drawActors(v, dt) {
    const field = v.scene === 'field';
    for (const id of ACTORS) {
      const c = chars[id], a = v.actors?.[id];
      if (!c) continue;
      if (!field) { c.root.visible = false; continue; }
      c.root.visible = !!a && !a.hidden;
      if (!c.root.visible) { delete prevPos[id]; delete eased[id]; continue; }
      const prev = prevPos[id] ?? {x: a.x, z: a.z};
      const moved = Math.hypot(a.x - prev.x, a.z - prev.z), raw = dt > 0 ? Math.min(9, moved / dt) : 0;
      prevPos[id] = {x: a.x, z: a.z};
      c.root.position.set(a.x, .25, a.z);
      // Ten players share the field in Level 2, so each is drawn a little smaller and fewer stand in front of each other.
      c.size ??= c.root.scale.x; c.root.scale.setScalar(c.size * (v.eleven ? ELEVEN.scale : v.chapter === 6 ? TEAM_SCALE : 1));
      // Ease the stride and the turn, so a player who is nudged, stopped or
      // re-aimed for a frame does not twitch. A jump to a new spot snaps.
      // The stride follows the eased velocity, not the eased speed: a player who is pushed back as fast as they
      // push forward gets nowhere, and must not run on the spot.
      const e = eased[id] ??= {vx: 0, vz: 0, speed: 0, face: a.facing ?? 0, fight: 0};
      if (dt <= 0 || moved > 3) { e.vx = e.vz = e.speed = 0; e.face = a.facing ?? 0; }
      else {
        const k = 1 - Math.exp(-dt * 12);
        e.vx += ((a.x - prev.x) / dt - e.vx) * k; e.vz += ((a.z - prev.z) / dt - e.vz) * k;
        e.speed = Math.min(9, Math.hypot(e.vx, e.vz));
        const turn = ((((a.facing ?? 0) - e.face + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
        e.face += turn * (1 - Math.exp(-dt * 18));
      }
      const speed = e.speed < .05 ? 0 : e.speed;
      c.face = c.root.rotation.y = e.face;
      const celebrating = v.celebrate && ((v.celebrate.side === 'us') === (TEAM[id] === 'us')) && !a.fall && speed < .3;
      c.body.rotation.z = 0;
      animate(c, dt, reduced ? Math.min(speed, 2) : speed, !!celebrating);
      // A touchdown in the practice game gets the celebration the player picked on the first run.
      if (celebrating && v.celebrate.touchdown && celebrate && (id === 'hodu' || id === 'bori')) celebrate(c, celebration(), v.celebrate.time ?? 0, id === 'bori');
      const pose = a.pose, down = pose === 'tackled' || pose === 'tackling';
      // A live tackle carries no fall amount, so the stage eases one in.
      drop[id] = down ? Math.min(1, (drop[id] ?? 0) + dt / .35) : 0;
      // Both lie where they went down for a moment, then get up: nobody stays tilted through the talk that follows.
      downFor[id] = down ? (downFor[id] ?? 0) + dt : 0;
      const fall = down ? Math.max(a.fall ?? 0, drop[id] * drop[id] * (3 - 2 * drop[id])) * stillDown(downFor[id]) : 0;
      // A block is a fight only while the ball is live: set before the snap, still after the whistle.
      e.fight += ((pose === 'block' && v.fighting ? 1 : 0) - e.fight) * (dt > 0 ? 1 - Math.exp(-dt * 9) : 1);
      // On this rig a positive body tilt leans forward. These were negative once, and the owner saw
      // defenders run in lying on their backs.
      // The carrier goes down away from the tackler: falling toward each other put one body through the other.
      if (pose === 'tackled') {
        const by = Object.values(v.actors).find(o => o.pose === 'tackling' && !o.hidden), wx = by ? a.x - by.x : Math.sin(e.face), wz = by ? a.z - by.z : Math.cos(e.face), n = Math.hypot(wx, wz) || 1;
        const ahead = (wx * Math.sin(e.face) + wz * Math.cos(e.face)) / n, side = (wx * Math.cos(e.face) - wz * Math.sin(e.face)) / n;
        c.body.rotation.x = .85 * fall * ahead; c.body.rotation.z = -.85 * fall * side; c.body.position.y = -.45 * fall;
      }
      else if (pose === 'tackling') {
        // Drawn half a step back: the reach ends at the carrier's legs, not inside them.
        c.root.position.x -= Math.sin(e.face) * .6 * fall; c.root.position.z -= Math.cos(e.face) * .6 * fall;
        c.body.rotation.x = .8 * fall; c.body.position.y = -.35 * fall; c.arms.forEach(arm => { arm.rotation.x += (-1.4 - arm.rotation.x) * Math.min(1, fall * 3); }); }
      else if (pose === 'windup') { c.body.rotation.x = .48; c.body.position.y = -.45; c.legs.forEach(leg => { leg.rotation.x = -.35; leg.userData.knee.rotation.x = .8; }); c.arms.forEach(arm => { arm.rotation.x = -.65; }); }
      else if (pose === 'lunge') { c.body.rotation.x = 1.05; c.body.position.y = -.2; c.arms.forEach(arm => { arm.rotation.x = -1.7; arm.userData.elbow.rotation.x = 0; }); }
      else if (pose === 'block') block(c, id, a, v, e.fight, speed);
      // Bori's throwing arm comes over the top; Hodu reaches up with both hands.
      else if (pose === 'throw') { c.body.rotation.x = .16; c.arms[1].rotation.x = -2.5; c.arms[1].userData.elbow.rotation.x = -.2; c.arms[0].rotation.x = -.9; }
      // A kick: the leg swings back, then through the ball, then down.
      else if (pose === 'kick') {
        const s = a.swing ?? 0, back = Math.min(1, s), through = Math.max(0, Math.min(1, (s - 1) * 2.5)), down = Math.max(0, Math.min(1, (s - 1.5) * 1.6)), leg = c.legs[1];
        leg.rotation.x = s < 1 ? .75 * back : (.75 - 2.05 * through) * (1 - down); leg.userData.knee.rotation.x = s < 1 ? .9 * back : 0; c.body.rotation.x = s < 1 ? .1 : -.12 * (1 - down);
      }
      else if (pose === 'reach') c.arms.forEach(arm => { arm.rotation.x = -2.55; arm.userData.elbow.rotation.x = -.1; });
      c.root.rotation.z = 0;
    }
    if (field) {
      const ball = v.ball ?? {};
      for (const id of ACTORS) if (chars[id]) chars[id].football.visible = !ball.hidden && ball.holder === id && !v.actors?.[id]?.hidden;
      if (v.celebrate?.touchdown && celebration() === 'spike' && (v.celebrate.time ?? 0) > .62 && chars.hodu) chars.hodu.football.visible = false;
      const loose = !ball.hidden && !ball.holder && ball.x !== undefined;
      practiceBall.visible = loose;
      if (loose) practiceBall.position.set(ball.x, ball.y ?? .7, ball.z);
      const holder = ball.holder && chars[ball.holder]?.root;
      diamond.visible = !ball.hidden && (!!holder || loose);
      if (holder) diamond.position.set(holder.position.x, 4.6 * holder.scale.y, holder.position.z);
      else if (loose) diamond.position.set(ball.x, (ball.y ?? .7) + .9 + (ball.y ? 1.2 : 0), ball.z);
      const h = v.actors?.hodu;
      // No ring while the team celebrates: half of it would hide under the end zone paint.
      ring.visible = !!h && !h.hidden && !v.celebrate;
      if (ring.visible) ring.position.set(h.x, .33, h.z);
    }
  }
  // A block. Before the snap it is a low, set stance. While the ball is live the pair shoves back and forth as
  // one, feet chopping and arms punching: `w` is how much of that fight is showing, 0 to 1.
  function block(c, id, a, v, w, speed) {
    const ours = TEAM[id] === 'us';
    let mate = null, mateId = id, near = 2.4;
    for (const o of ACTORS) {
      const b = v.actors[o]; if (o === id || !b || b.hidden || (TEAM[o] === 'us') === ours) continue;
      const d = Math.hypot(b.x - a.x, b.z - a.z); if (d < near && d > .05) { near = d; mate = b; mateId = o; }
    }
    const d = blockDrive(clock, pairSeed(id, mateId)), size = (reduced ? .3 : 1) * w, side = ours ? 1 : -1;
    // The line from our player to theirs. Both of a pair work it out the same way, so both get the same push.
    const ux = mate ? (mate.x - a.x) / near * side : Math.sin(c.face), uz = mate ? (mate.z - a.z) / near * side : Math.cos(c.face);
    const along = mate ? BLOCK.push * d.push * size : 0, across = (mate ? BLOCK.sway : BLOCK.alone) * d.sway * size;
    c.root.position.x += ux * along - uz * across; c.root.position.z += uz * along + ux * across;
    // Whoever is winning the push leans into it with straight arms; the other gives ground on bent ones.
    const gain = mate ? d.push * side * w : 0, punch = reduced ? 0 : .09 * d.step * w;
    c.body.rotation.x = .2 + (BLOCK.lean - .2 + .1 * gain) * w; c.body.position.y = -.12 + (BLOCK.sink + .12) * w;
    c.arms.forEach((arm, i) => { arm.rotation.x = -1.05 - .22 * gain + (i ? punch : -punch); arm.userData.elbow.rotation.x = -.15 - .5 * Math.max(0, -gain); });
    // The knees bend under the lowered hips, so the feet stay on the grass. A pair that is really being driven
    // across the field keeps its stride.
    if (speed < 1.2) c.legs.forEach((leg, i) => {
      const up = reduced ? 0 : Math.max(0, i ? -d.step : d.step) * w, {thigh, knee} = legAngles((i ? -.2 : .16) * (.4 + .6 * w) - .1 * gain, .11 * up, c.body.position.y);
      leg.rotation.x = thigh; leg.userData.knee.rotation.x = knee; leg.userData.foot.rotation.x = -thigh - knee - c.body.rotation.x;
    });
  }
  // Locker scene: the three teammates in front of their hooks.
  function drawLocker(v, dt) {
    locker.visible = v.scene === 'locker';
    if (!locker.visible) return;
    // Around the TV, and all through Level 3, the three stand closer together, so a phone shows who is talking.
    const watching = v.tvTime !== null && v.tvTime !== undefined, spots = watching || v.chapter === 7 ? {bori: [-2.2, 1.4], hodu: [0, 2.6], mond: [2.2, 1.4]} : {bori: [-4.2, 1.9], hodu: [0, 2.6], mond: [4.2, 1.9]};
    tvSet.visible = watching;
    if (watching) { const picture = television(tvClock(v.tvTime, reduced), dt); if (picture && screen.material.map !== picture) { screen.material.map = picture; screen.material.color.set('#ffffff'); screen.material.needsUpdate = true; } }
    for (const id of ACTORS) {
      const c = chars[id]; if (!c) continue;
      const s = spots[id];
      c.root.visible = !!s;
      if (!s) continue;
      c.root.position.set(LOCKER.x + s[0], .25, LOCKER.z + s[1]); if (c.size) c.root.scale.setScalar(c.size);
      c.face = c.root.rotation.y = 0;
      c.football.visible = false;
      c.body.rotation.z = 0; drop[id] = 0; // a tackle just before this scene must not leave anyone leaning
      animate(c, dt, 0, v.pose === 'photo' || v.pose === 'highfive');
      if (c.head) c.head.rotation.y = watching && id === 'hodu' ? lookAround(v.tvTime, reduced) : 0;
      if (v.pose === 'highfive' && id !== 'mond') { c.arms[id === 'hodu' ? 0 : 1].rotation.x = -2.7; }
    }
    ring.visible = false; diamond.visible = false; practiceBall.visible = false;
    if (v.jersey !== previewNumber) { previewNumber = v.jersey; preview.userData.setNumber(previewNumber); }
    preview.visible = !!v.jerseyOpen;
    // Once the number is kept, Hodu's locker is labelled like the others.
    const tag = v.jerseyConfirmed ? 'HODU ' + v.jersey : 'HODU';
    if (tag !== heroTagText) { heroTagText = tag; heroTag.material.map?.dispose?.(); heroTag.material.map = tagTexture(tag); heroTag.material.needsUpdate = true; }
    const targetTurn = v.jerseyView === 'back' ? Math.PI : 0;
    preview.rotation.y += (targetTurn - preview.rotation.y) * (reduced ? 1 : Math.min(1, dt * 8));
    if (v.pose === 'photo' && flashAt < 0) flashAt = clock;
    root.classList?.toggle?.('flash', flashAt >= 0 && clock - flashAt < .35);
  }
  function wear(number) { if (worn !== number) { worn = number; setNumber(chars.hodu, number); } }

  // ---------- Camera ----------
  function frameCamera(v, dt, snap) {
    const c = v.camera ?? {mode: 'sideline', z: 0, size: 14}, h = v.actors?.hodu ?? {x: 0, z: 0};
    const portrait = (globalThis.innerWidth ?? 1360) < (globalThis.innerHeight ?? 900);
    const aspect = (globalThis.innerWidth ?? 1360) / (globalThis.innerHeight ?? 900);
    if (v.scene === 'locker' && v.tvTime !== null && v.tvTime !== undefined) { setView([LOCKER.x, 5.25, LOCKER.z + 30], [LOCKER.x, 4.25, LOCKER.z], portrait ? 13.2 : 8.7, snap, dt); return; }
    if (v.scene === 'locker') { setView([LOCKER.x, 4.2, LOCKER.z + 30], [LOCKER.x, 3.2, LOCKER.z], portrait ? 15 : 9.5, snap, dt); return; }
    if (c.mode === 'sideline' || c.mode === 'ballcut') {
      const z = c.z ?? 0, size = c.mode === 'ballcut' ? 5 : (c.size ?? 14);
      const fit = portrait ? Math.pow(Math.max(1, 1.2 / aspect), .75) : 1;
      setView([34, 11, z], [0, .9, z], size * 1.35 * fit, snap, dt);
      return;
    }
    // kick: behind the kicker, looking at the goal posts.
    if (c.mode === 'kick') { setView([0, 15, h.z + 21], [0, 1.6, c.z - 7], portrait ? 31 : 20, snap, dt); return; }
    if (c.mode === 'behind') { setView([h.x * .3, 11, h.z + 15], [h.x * .3, .8, h.z - 2.8], portrait ? 15 : 12, snap, dt); return; }
    // follow: our attack is up the screen; keep the runner and yellow in view.
    const r = v.actors?.r54, control = ['control', 'l2_cover'].includes(v.live?.kind) && r && !r.hidden;
    let z = control ? (h.z + r.z) / 2 + 1 : Math.min(h.z - 2.2, ((v.marks?.yellow ?? h.z) + h.z) / 2 + 1);
    // A kick nobody has yet: when Hodu runs the wrong way, the place it comes down stays in the picture.
    const kick = v.live?.kick; if (kick !== undefined && kick !== null) z = Math.max(z, Math.min(kick - 4.7, h.z + 7));
    // Looked at from higher up (about 60 degrees), so players standing in a line or one behind the other are seen
    // apart, not on top of each other. On a tall screen the picture looks a little farther ahead: the top of it
    // is under the scoreboard and the field map.
    const ahead = portrait ? 2.6 : .8;
    // Eleven a side: the whole width before the snap and for a throw, closer once Hodu runs.
    if (v.eleven) {
      const still = ['l3_give', 'l3_throw'].includes(v.live?.kind), wide = still || !v.live?.started, x = wide ? 0 : h.x * .3;
      if (still) z = v.live.spotZ - (v.live.kind === 'l3_throw' ? .8 : .2);
      setView([x, 23.6, z - ahead + 13.4], [x, .6, z - ahead], portrait ? (wide ? 30 : 23) : wide ? 16.5 : 15.5, snap, dt); return;
    }
    setView([h.x * .3, 23.6, z - ahead + 13.4], [h.x * .3, .6, z - ahead], portrait ? 21 : 15.5, snap, dt);
  }

  return {
    get open() { return open; },
    show(v) { open = true; root.hidden = false; last = {}; for (const id of ACTORS) { delete prevPos[id]; delete eased[id]; delete downFor[id]; } this.update(v, 0, true); },
    hide() {
      open = false; root.hidden = true; group.visible = false; locker.visible = false;
      for (const id of ACTORS) { const c = chars[id]; if (c?.size) c.root.scale.setScalar(c.size); if (c?.head?.rotation) c.head.rotation.y = 0; if (c && LINEMEN.includes(id)) c.root.visible = false; }
      for (const node of Object.values(el.labels)) if (node) node.hidden = true;
    },
    wear,
    update(v, dt, snap = false) {
      if (!open) return;
      clock += dt;
      // The picture jumped to another part of the real field: nobody slides there.
      if (last.cuts !== undefined && v.cuts !== last.cuts) { snap = true; for (const id of ACTORS) { delete prevPos[id]; delete eased[id]; } }
      if (noticeAt >= 0 && clock - noticeAt > 3.5 && el.save) { el.save.hidden = true; noticeAt = -1; }
      if (v.pose !== 'photo') flashAt = -1;
      root.setAttribute('data-scene', v.scene);
      root.setAttribute('data-beat', v.beat ?? '');
      if (v.eleven) root.setAttribute('data-eleven', ''); else root.removeAttribute?.('data-eleven');
      if (v.tvTime !== null && v.tvTime !== undefined) root.setAttribute('data-tv', ''); else root.removeAttribute?.('data-tv');
      drawActors(v, dt);
      drawLocker(v, dt);
      drawMarks(v);
      frameCamera(v, dt, snap);
      drawHud(v);
      drawDialog(v);
      drawTeam(v); drawCard(v); drawPocket(v);
      drawLabels(v);
      last = v;
    },
    saveNotice(ok) { if (!el.save) return; setText(el.save, ko(ok ? 'saved' : 'not_saved')); el.save.hidden = false; el.save.setAttribute('data-ok', String(ok)); noticeAt = clock; },
    clearNotice() { if (el.save) el.save.hidden = true; },
  };
}
