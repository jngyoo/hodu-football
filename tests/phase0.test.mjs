// Phase 0 foundation: display language, saved chapter progress and funnel events.
// These tests cover text coverage and data handling, not translation quality.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {pickLanguage, translate} from '../dist/i18n.mjs';
import en from '../dist/locales/en.mjs';
import {extract} from '../scripts/i18n-extract.mjs';
import {createProgress, readProgress, resumeTarget} from '../dist/progress.mjs';
import {createTracker, funnelReport, dropOffs, readEvents, FUNNEL, MAX_EVENTS} from '../dist/analytics.mjs';
import * as O from '../dist/onboarding.mjs';
import * as S from '../dist/story-flow.mjs';
import * as J from '../dist/juke-model.mjs';
import * as T from '../dist/team-match.mjs';
import * as E from '../dist/experience.mjs';
import {advancePositionIntro, currentPositionIntro} from '../dist/position-intro.mjs';

const HANGUL = /[가-힣]/;
const memory = () => { const m = new Map(); return {getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), map: m}; };

test('[LANG] language choice: URL, then saved choice, otherwise English in every browser', () => {
  assert.equal(pickLanguage({search: '?lang=ko', stored: 'en', languages: ['en-US']}), 'ko');
  assert.equal(pickLanguage({search: '?lang=xx', stored: 'en', languages: ['ko-KR']}), 'en');
  assert.equal(pickLanguage({languages: ['ko-KR']}), 'en');
  assert.equal(pickLanguage({languages: ['fr-FR', 'ko-KR']}), 'en');
  assert.equal(pickLanguage({languages: ['ja-JP']}), 'en');
  assert.equal(pickLanguage({stored: 'ko', languages: ['en-US']}), 'ko');
  assert.equal(pickLanguage({stored: 'xx', languages: ['ko-KR']}), 'en');
  assert.equal(pickLanguage(), 'en');
});

test('[LANG] every page hides Korean source on an English first visit, even with blocked storage', () => {
  for (const file of ['index.html', 'juke.html', 'team.html', 'practice.html']) {
    const html = readFileSync(new URL('../dist/' + file, import.meta.url), 'utf8');
    const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
    for (const options of [{}, {blocked: true}, {stored: 'ko'}, {stored: 'en'}, {search: '?lang=ko', stored: 'en'}, {search: '?lang=en', stored: 'ko'}, {search: '?lang=xx', stored: 'xx'}]) {
      const classes = new Set(), timers = [];
      runInNewContext(script, {
        URLSearchParams, location: {search: options.search ?? ''}, navigator: {language: 'ko-KR'},
        localStorage: {getItem() {if (options.blocked) throw Error('storage blocked'); return options.stored ?? null;}},
        document: {documentElement: {classList: {add: c => classes.add(c), remove: c => classes.delete(c)}}},
        setTimeout: fn => timers.push(fn)
      });
      assert.equal(classes.has('i18n-pending'), pickLanguage(options) === 'en', `${file}: ${JSON.stringify(options)}`);
      timers.forEach(fn => fn());
      assert.equal(classes.has('i18n-pending'), false, 'the existing load-failure timeout remains available');
    }
  }
});

test('translation keeps whitespace, composes numbers and leaves non-Korean text alone', () => {
  assert.equal(translate('  계속하기 →\n', en), '  Continue →\n');
  assert.equal(translate('HODU', en), 'HODU');
  assert.equal(translate('우리 공격 계속 · 남은 기회 1번', en), 'Our offense continues · 1 try left');
  assert.equal(translate('상대 3야드 전진 · 7야드 남음', en), 'Them: 3 yards gained · 7 yards to go');
  assert.equal(translate('첫 팀 경기부터 이어하기 →', en), 'Continue First Team Game →');
  assert.equal(translate('원래 소개한 포지션: 러닝백 · RB. 지금은 같은 6명이 공수를 바꾸는 3대3 연습이야.', en),
    'Position introduced earlier: Running back · RB. Right now it’s 3-on-3 practice where the same six players switch sides.');
  assert.equal(translate('미번역 문장', null), '미번역 문장');
});

test('every fixed Korean string in the connected game has an English entry', () => {
  const missing = [];
  for (const [text, files] of extract()) {
    if (text.includes('${…}') || [...files].every(f => f === 'practice.html')) continue;
    if (['한국어', 'Language / 언어'].includes(text)) continue; // language names stay native
    const html = text.includes('<');
    const pieces = html ? text.split(/<[^>]+>/).map(s => s.trim()).filter(s => HANGUL.test(s)) : [text];
    for (const piece of pieces) if (HANGUL.test(translate(piece, en))) missing.push(`${[...files].join(',')}: ${piece}`);
  }
  assert.deepEqual(missing, []);
});

function strings(value, out = new Set(), depth = 0) {
  if (depth > 4 || value == null) return out;
  if (typeof value === 'string') { if (HANGUL.test(value)) out.add(value); return out; }
  if (Array.isArray(value)) { for (const v of value) strings(v, out, depth + 1); return out; }
  if (typeof value === 'object') for (const v of Object.values(value)) strings(v, out, depth + 1);
  return out;
}

test('text generated during a full simulated journey translates completely', () => {
  const seen = new Set(), idle = {x: 0, z: 0};
  const toward = (a, b) => { const x = b.x - a.x, z = b.z - a.z, n = Math.hypot(x, z); return n > .15 ? {x: x / n, z: z / n} : idle; };
  const o = O.createOnboarding({connected: true});
  for (let i = 0; i < 6000 && o.phase !== 'training'; i++) {
    const v = O.onboardingView(o); strings(v, seen); strings(E.openingExperience(o, v), seen);
    if (v.choices) O.chooseCelebration(o, v.choices[0]);
    if (v.button || v.canAdvance) O.advanceOnboarding(o);
    const input = !o.needsRelease && v.controllable ? ['greeting', 'move'].includes(o.phase) ? toward(o.hero, O.PRACTICE_BALL) : {x: 0, z: -1} : idle;
    O.stepOnboarding(o, input, 1 / 60);
  }
  assert.equal(o.phase, 'training', 'the connected opening continues into Rookie Training');
  for (const outcome of ['tackle', 'finish']) {
    const j = J.createJuke(); J.startJuke(j);
    for (let i = 0; i < 1800 && j.phase === 'running'; i++) {
      strings(E.evasionExperience(j), seen);
      const d = j.defenders[j.active], commit = d?.encounter?.commit;
      const x = outcome === 'tackle' ? 0 : commit && j.time - commit.sim >= .15 ? (j.active % 2 === 0 ? 1 : -1) : !d?.encounter && Math.abs(j.hero.x) > .15 ? -Math.sign(j.hero.x) : 0;
      J.stepJuke(j, {x, z: -1}, 1 / 60);
    }
    strings(E.evasionExperience(j), seen); strings(J.failureCopy(j), seen);
  }
  const m = T.createTeamMatch({learning: S.readStory(null)});
  let released = false, lastPhase = m.phase;
  for (let i = 0; i < 60 * 300 && m.phase !== 'receiving_done'; i++) {
    strings(E.teamExperience(m), seen); strings(T.teamSituation(m), seen); if (m.roleIntro) strings(currentPositionIntro(m), seen);
    for (const c of T.CAST) strings(T.roleLesson(m, c.id), seen);
    if (m.phase === 'result') strings(T.resultCopy(m), seen);
    if (m.phase === 'story') { T.continueTeamMatch(m); continue; }
    if (m.roleIntro) { advancePositionIntro(m); continue; }
    if (m.phase === 'training') { T.train(m, 'speed'); continue; }
    if (['result', 'change', 'trained', 'trial_done', 'summary'].includes(m.phase)) { if (m.receiving && !m.receiving.caught && m.phase === 'result') T.stepTeamMatch(m, idle, 1 / 60); T.continueTeamMatch(m); continue; }
    if (lastPhase !== m.phase) { released = false; lastPhase = m.phase; }
    let input = idle;
    if (released) {
      const h = T.getActor(m, 'hodu'), off = m.rules.direction < 0;
      const target = m.phase === 'formation' ? {x: m.ready.x, z: off ? m.ready.z : m.rules.playStartZ + 4} : m.receiving ? (m.receiving.stage === 'flight' ? m.receiving.target : m.receiving.caught ? {x: h.x, z: -21} : T.receivingHintTarget(m)) : off ? {x: h.x + 2, z: h.z - 5} : T.defenseHintTarget(m);
      input = toward(h, target ?? h);
    }
    T.stepTeamMatch(m, input, 1 / 60); released = true;
  }
  strings(T.resultCopy(m), seen);
  assert.ok(seen.size > 60, `collected ${seen.size} strings`);
  const missing = [...seen].filter(s => HANGUL.test(translate(s, en)));
  assert.deepEqual(missing, []);
});

test('page-script text composed with numbers translates (game.js, juke.js, journey.js)', () => {
  // Rendered examples of the template literals in the page scripts, which the model simulation does not produce.
  const samples = [
    '엔드존까지 12야드', '2번째 기회 끝 / 최대 4번', '상대 공격 계속, 새로운 기회 4번', '우리 공격, 3번째 기회, 최대 4번', '목표까지 4.5야드', '3.5야드 후퇴 · 7야드 남음',
    '2번째 기회 끝 · 여기서 이어 달리기', '다음 출발 → 목표\n8야드 ≈ 7.3m\n엔드존이 10야드보다 가까우면, 이제 목표는 엔드존!',
    '호두 러닝백 · RB 보기', '54번(공 든 상대) 라인배커 · LB 보기', '방금 2번 아슬아슬하게 피했네!\n', '지금 주력 10.8야드/초 · 좌우 전환 약 0.2초', '선수 2 / 3',
    '3대3 연습 · 2/2 수비', '공격권 2/2 · 양 팀 두 차례씩', '엔드존까지\n38야드', '2번째 기회 · 목표까지 6야드', '남은 기회 1번', '준비 중… 스냅까지 0.3초',
    '보리와 첫 패스 · 2번째 연습\n보리: “엔드존 가까이 왔어. 이번엔 패스로 끝내자!”', '3번째 기회 준비 →', '우리 7 : 6 상대 · 양 팀 공격권 두 차례 종료 · 2분 5초',
    '공격 · 23.4야드 이동. 몬드가 수비를 막아줬어.\n수비 · 팀과 함께 상대의 공격을 막아봤어.\n어떤 강점을 키워 다시 달릴까?',
    '1분 30초의 실제 달리기에서 4번 달려 31야드 전진했어. 1번 공격 기회를 이어갔고. 다음에는 어떤 강점을 키울까?',
    '주력 +20%를 적용한 호두로 뛰었어. 실제 달린 시간 3.1초 → 2.6초. 경로에 따라 달라져.',
    '보리: “네가 빈 곳으로 뛰어줘서 던질 수 있었어.”\n공을 받은 뒤 6.5야드 전진했어. 다음엔 다른 길로도 뛰어보자.', 'HODU · 우리 7 : 0 상대',
    '3.2야드 전진 · 수비 2/3명 통과', 'JUKE 3 · 최고 2콤보 · 게임 9.4초', '2번째 달리기 · 재시작 1회', '도전 3회', '수비 1 / 3', '↑ 앞으로 계속 · 다음 수비는 54번이야.',
    '#54 · 곧!', '개발 버전 · 첫 팀 경기 · local',
  ];
  const missing = samples.filter(s => HANGUL.test(translate(s, en)));
  assert.deepEqual(missing, []);
  assert.equal(translate('우리 7 : 6 상대 · 양 팀 공격권 두 차례 종료 · 2분 5초', en), 'Us 7 : 6 Them · Both teams had two possessions · 2m 5s');
});

test('saved progress keeps the furthest chapter and validates stored data', () => {
  const storage = memory(); let t = 1000; const p = createProgress(storage, () => t++);
  assert.equal(resumeTarget(p.load()), null);
  const juke = {schemaVersion: S.STORY_SCHEMA, stage: 'juke', learning: {seen: {first_down: true}}, introSeconds: 50};
  const team = {...juke, stage: 'team', juke: {outcome: 'finish', jukes: 2, bestCombo: 2, attempts: 1, seconds: 12}};
  p.saveChapter(juke); assert.deepEqual(resumeTarget(p.load()), {stage: 'training', checkpoint: 'L1-2', label: '루키 훈련부터'}, 'the dodging and team pages left the story: a save that only knows them starts the training');
  p.saveChapter(team); p.saveChapter(juke);
  assert.equal(p.load().handoff.stage, 'team', 'an earlier chapter never overwrites a later one');
  assert.equal(resumeTarget(p.load()).stage, 'training');
  p.mark('first_touchdown'); const first = p.load().milestones.first_touchdown; p.mark('first_touchdown');
  assert.equal(p.load().milestones.first_touchdown, first, 'milestones keep the first time');
  p.mark('not_a_milestone'); assert.deepEqual(Object.keys(p.load().milestones), ['first_touchdown']);
  assert.equal(readProgress('{bad json'), null); assert.equal(readProgress({schemaVersion: 99}), null);
  assert.equal(readProgress({schemaVersion: 1, handoff: {stage: 'evil'}}).handoff, null);
  const blocked = createProgress({getItem() { throw Error('blocked'); }, setItem() { throw Error('blocked'); }});
  assert.doesNotThrow(() => blocked.saveChapter(team)); assert.equal(blocked.load().handoff, null);
});

test('tracker dedupes phases, records exits and caps stored events', () => {
  const storage = memory(), session = memory(); let t = 0; const sunk = [];
  const tr = createTracker({page: 'opening', storage, session, now: () => (t += 500), sink: () => e => sunk.push(e)});
  tr.track('page_open'); tr.phase('tying'); assert.equal(tr.phase('tying'), null); tr.phase('greeting');
  tr.milestone('first_touchdown'); tr.exit(); tr.exit();
  const events = readEvents(storage);
  assert.deepEqual(events.map(e => e.name), ['page_open', 'phase', 'phase', 'milestone', 'page_exit']);
  assert.equal(events[2].previous, 'tying'); assert.equal(events.at(-1).phase, 'greeting');
  assert.equal(sunk.length, 5); assert.ok(events.every(e => e.player && e.session && !('email' in e)));
  for (let i = 0; i < MAX_EVENTS + 20; i++) tr.track('noise');
  assert.equal(readEvents(storage).length, MAX_EVENTS);
});

test('funnel counts a player only after every earlier step', () => {
  const ev = (player, name, extra) => ({player, name, ...extra});
  const events = [
    ev('a', 'page_open', {page: 'opening'}), ev('a', 'phase', {page: 'opening', phase: 'greeting'}), ev('a', 'milestone', {milestone: 'first_touchdown'}),
    ev('b', 'page_open', {page: 'opening'}),
    ev('c', 'milestone', {milestone: 'first_touchdown'}), // skipped earlier steps
    ev('a', 'page_exit', {page: 'opening', phase: 'opponent_arrival'}), ev('b', 'page_exit', {page: 'opening', phase: 'tying'}), ev('d', 'page_exit', {page: 'opening', phase: 'tying'}),
  ];
  const rows = funnelReport(events);
  assert.equal(rows.length, FUNNEL.length);
  assert.deepEqual(rows.slice(0, 4).map(r => [r.step, r.players]), [['open', 2], ['start_play', 1], ['first_touchdown', 1], ['first_control', 0]]);
  assert.equal(rows[1].fromPrevious, 50);
  assert.deepEqual(dropOffs(events)[0], {where: 'opening:tying', exits: 2});
});
