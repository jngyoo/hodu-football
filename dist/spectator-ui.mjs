import {tr} from './i18n.mjs';
import {CHOICES, SCENE_COUNT, fieldYards, spectatorSession} from './spectator.mjs';
import {createSpectatorField} from './spectator-field.mjs';

const ordinal = ['1st', '2nd', '3rd', '4th'];
const distance = s => ordinal[s.down - 1] + ' & ' + s.toGo;
const gain = p => Math.round(fieldYards(p, p.stoppedZ));
// Translate complete templates before inserting the measured values.
export function spectatorWords(t = tr) {
  const teams = {hodu: t('호두 팀 공격'), opponent: t('상대 팀 공격')};
  const down = s => t('{down}번째 공격 · {yards}야드 남음')
    .replace('{down}', s.down).replace('{ordinal}', ordinal[s.down - 1]).replace('{yards}', s.toGo);
  return {
    title: t('관전 연습'), scene: t('장면'), start: t('플레이 보기'), exit: t('나가기'),
    replay: t('다시 보기'), next: t('다음 장면'), finish: t('마치기'), teams, down,
    startLine: t('출발선'), target: t('목표선'), oldTarget: t('이전 목표선'), newTarget: t('새 목표선'), nextSpot: t('다음 출발점'),
    tackle: p => t('태클 · {yards}야드 전진').replace('{yards}', gain(p)),
    setup: t('공과 노란 목표선을 눈여겨봐.'), playing: t('플레이 진행 중'), question: t('다음에는 어떻게 될까?'),
    choices: {continue: t('호두 팀이 같은 목표선을 향해 다시 공격해.'), first_down: t('호두 팀이 새 목표선을 향해 공격해.'), turnover: t('상대 팀이 공이 멈춘 자리에서 공격해.')},
    correct: t('맞았어!'), incorrect: t('실제 다음 상황'), before: t('시작 상황'), after: t('다음 상황'),
    reason: {
      continue: p => t('태클로 이번 플레이는 끝났지만 {yards}야드가 남아서 호두 팀이 멈춘 자리에서 다시 공격해.').replace('{yards}', p.after.toGo),
      first_down: p => t('{gain}야드를 전진해 노란 선을 넘었으니 호두 팀은 멈춘 자리에서 새 목표를 향해 첫 공격을 해.').replace('{gain}', gain(p)),
      turnover: p => t('마지막 기회에 목표까지 {yards}야드가 모자라서 상대 팀이 멈춘 자리에서 반대쪽으로 공격해.').replace('{yards}', p.before.toGo - gain(p)),
    },
    fieldDescription: (p, phase) => phase === 'feedback'
      ? t('공이 멈춘 자리와 다음 목표선. {team}, {down}.').replace('{team}', teams[p.after.team]).replace('{down}', down(p.after))
      : phase === 'question' ? t('태클로 공이 {yards}야드 전진한 자리에서 멈췄어.').replace('{yards}', gain(p))
      : t('측면 경기장. 호두 팀은 오른쪽 노란 목표선으로 공격해.'),
  };
}

export function createSpectatorDialog(doc, track, onClose) {
  const w = spectatorWords();
  const dialog = doc.createElement('dialog');
  dialog.id = 'spectator-dialog'; dialog.dataset.i18nSkip = '';
  dialog.setAttribute('aria-labelledby', 'spectator-title');
  dialog.innerHTML = [
    '<div class="sp-sheet"><div class="sp-head"><h2 id="spectator-title"></h2><div class="sp-navigation"><a class="sp-home story-home-link" href="./"></a><button type="button" class="sp-exit"></button></div></div>',
    '<div class="sp-status"><div><span class="sp-scene"></span><h3 class="sp-situation"></h3></div><span class="sp-distance"></span></div>',
    '<figure class="sp-field" role="img"><div class="sp-turf"></div><div class="sp-gain"></div><i class="sp-mark sp-start"><b></b></i><i class="sp-mark sp-old-target"><b></b></i><i class="sp-mark sp-target"><b></b></i><i class="sp-mark sp-spot"><b></b></i><span class="sp-direction"></span><canvas aria-hidden="true"></canvas><b class="sp-token" hidden>13</b><b class="sp-token" hidden>54</b></figure>',
    '<section class="sp-controls"><h3 class="sp-prompt" tabindex="-1" aria-live="polite"></h3><p class="sp-reason"></p><div class="sp-choices"></div><div class="sp-actions"><button type="button" class="sp-replay"></button><button type="button" class="sp-primary"></button></div></section></div>',
  ].join('');
  doc.body.appendChild(dialog);
  const get = name => dialog.querySelector('.sp-' + name);
  const prompt = get('prompt'), reason = get('reason'), replay = get('replay'), primary = get('primary'), choices = get('choices');
  dialog.querySelector('h2').textContent = w.title;
  get('home').textContent = tr('게임 처음으로');
  get('home').href = doc.querySelector('#experience-home').href;
  get('exit').textContent = w.exit; replay.textContent = w.replay;
  for (const id of CHOICES) {
    const button = doc.createElement('button');
    button.type = 'button'; button.dataset.choice = id; button.textContent = w.choices[id];
    button.onclick = () => { session.answer(id); render(); prompt.focus(); };
    choices.appendChild(button);
  }
  let session, field, raf = 0, previous = null;
  const win = doc.defaultView;
  function draw() { field.draw(session.play, session.elapsed); }
  function render() {
    const {phase, play, index, selection} = session;
    const feedback = phase === 'feedback', question = phase === 'question';
    const situation = feedback ? play.after : play.before;
    dialog.dataset.phase = phase;
    get('scene').textContent = w.scene + ' ' + (index + 1) + ' / ' + SCENE_COUNT + ' · ' + (feedback ? w.after : w.before);
    get('situation').textContent = w.teams[situation.team];
    get('distance').textContent = distance(situation);
    get('distance').setAttribute('aria-label', w.down(situation));
    prompt.textContent = feedback ? (selection === play.outcome ? w.correct : w.incorrect) : w[phase];
    if (phase === 'setup') prompt.textContent = w.down(situation);
    reason.hidden = !feedback && phase !== 'setup';
    reason.textContent = feedback ? w.reason[play.outcome](play) : phase === 'setup' ? w.setup : '';
    choices.hidden = !question;
    primary.hidden = phase !== 'setup' && !feedback;
    primary.textContent = feedback ? (index + 1 === SCENE_COUNT ? w.finish : w.next) : w.start;
    replay.hidden = !feedback && !question;
    field.annotate(play, phase); draw();
  }
  function tick(now) {
    raf = 0;
    if (!dialog.open || doc.hidden || session.phase !== 'playing') return;
    if (previous !== null) session.step((now - previous) / 1000);
    previous = now;
    if (session.phase === 'question') { render(); prompt.focus(); return; }
    draw(); raf = win.requestAnimationFrame(tick);
  }
  function schedule() {
    previous = null;
    if (!raf && !doc.hidden) raf = win.requestAnimationFrame(tick);
  }
  function close(reason) {
    if (!dialog.open) return;
    session.exit(reason);
    win.cancelAnimationFrame(raf); raf = 0; previous = null;
    dialog.close(); onClose();
  }
  primary.onclick = () => {
    if (session.phase === 'feedback') {
      session.next();
      if (session.phase === 'closed') { close('finish'); return; }
      render(); primary.focus(); return;
    }
    session.start(); render(); prompt.focus(); schedule();
  };
  replay.onclick = () => { session.replay(); render(); prompt.focus(); schedule(); };
  get('exit').onclick = () => close('exit');
  dialog.addEventListener('cancel', e => { e.preventDefault(); close('escape'); });
  // A held key can keep repeating after Exit. Require its release before the
  // underlying field or menu sees it again.
  const pressed = new Set();
  dialog.addEventListener('keydown', e => { pressed.add(e.code); e.stopPropagation(); });
  dialog.addEventListener('keyup', e => e.stopPropagation());
  win.addEventListener('keyup', e => pressed.delete(e.code), true);
  win.addEventListener('keydown', e => {
    if (!dialog.open && e.repeat && pressed.has(e.code)) { e.preventDefault(); e.stopImmediatePropagation(); }
    if (!e.repeat) pressed.delete(e.code);
  }, true);
  win.addEventListener('blur', () => pressed.clear());
  win.addEventListener('pagehide', () => close('pagehide'));
  doc.addEventListener('visibilitychange', () => {
    if (!dialog.open || session.phase !== 'playing') return;
    if (doc.hidden) { win.cancelAnimationFrame(raf); raf = 0; previous = null; } else schedule();
  });
  win.addEventListener('resize', () => { if (dialog.open) draw(); });
  return source => {
    dialog.showModal();
    field ??= createSpectatorField(get('field'), w);
    session = spectatorSession(source, track);
    render(); primary.focus();
  };
}
