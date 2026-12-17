// [U3,U6] Names identify teammates; jersey numbers do not define positions.
// Presentation-only lessons. Opening a lesson never advances a football play.
export const POSITION_INTROS = {
  offense: [
    {
      role: '몬드 · 센터(C)',
      title: '플레이를 시작하고 러너가 달릴 길을 열어.',
      copy: '센터는 쿼터백에게 공을 뒤로 보낸 뒤(스냅), 수비를 막아 러너가 앞으로 나아가게 해.',
      detail: '',
      actor: 'block', demo: 'snap_block', cue: '스냅 → 블로킹', number: '72'
    },
    {
      role: '보리 · 쿼터백(QB)',
      title: '공격을 이끌고 플레이를 지휘해.',
      copy: '쿼터백은 스냅을 받은 뒤, 러너에게 공을 건네거나(핸드오프) 동료에게 던져(패스).',
      detail: '',
      actor: 'qb', demo: 'handoff', cue: '몬드에게 받은 공 → 호두', number: '7'
    },
    {
      role: '호두 · 러닝백(RB)',
      title: '공을 들고 달려 야드를 얻어.',
      copy: '러닝백은 핸드오프를 받아 블로커를 따라가고, 수비를 피해 엔드존 쪽으로 공을 옮겨.',
      detail: '',
      actor: 'hodu', demo: 'run', cue: '화살표 방향 · 상대 엔드존으로', number: '13'
    }
  ],
  defense: [
    { role: '몬드 · 수비 라인(DL)', title: '앞에서 달릴 길을 막아.', copy: '공격 라인과 맞서며 공을 든 선수에게 접근해. 상대가 쉽게 지나가지 못하도록 길을 지켜.', detail: '이번에는 몬드가 앞줄 수비를 연습해.', actor: 'block', demo: 'defensive_line', cue: '앞줄에서 길 막기', number: '72' },
    { role: '라인배커 · LB', title: '공을 든 선수를 따라가!', copy: '앞줄 뒤에서 움직임을 읽고 달리는 선수를 막아. 이번에는 호두가 이 역할을 연습해.', detail: '방향키 또는 화면 버튼으로 움직여. 공 든 상대의 전진을 막으면 이번 시도가 끝나.', actor: 'hodu', demo: 'tackle', cue: '호두 · 이번에는 수비 연습', number: '13' },
    { role: '보리 · 세이프티(S)', title: '뒤쪽 공간까지 지켜줄게.', copy: '앞의 수비를 지나온 선수를 막고 넓은 뒷공간을 지켜. 실제 경기에서는 긴 패스도 경계해.', detail: '이번에는 보리가 뒤쪽 수비를 연습해.', actor: 'qb', demo: 'safety', cue: '뒤에서 돌파 막기', number: '7' }
  ]
};

export function currentPositionIntro(match) {
  const intro = match.roleIntro;
  return intro ? POSITION_INTROS[intro.side][intro.index] : null;
}

export function openPositionIntro(match, {arrival=false}={}) {
  if ((!arrival && match.phase !== 'formation') || match.roleIntro) return false;
  match.selected = null;
  match.prepared = 0;
  match.needsRelease = true;
  match.roleIntro = { side: match.rules.direction < 0 ? 'offense' : 'defense', index: 0, elapsed: 0, arrival };
  return true;
}

export function advancePositionIntro(match, direction = 1) {
  const intro = match.roleIntro;
  if (!intro) return false;
  const next = intro.index + direction;
  if (next < 0) return false;
  if (next >= POSITION_INTROS[intro.side].length) {
    match.learning.seen[`${intro.side}_positions`] = true;
    match.roleIntro = null;
    if(intro.arrival)match.story=3;
    match.needsRelease = true;
    match.prepared = 0;
  } else {
    intro.index = next;
    if(intro.arrival)match.story=next;
    intro.elapsed = 0;
  }
  return true;
}

export function replayPositionDemo(match) {
  if (!match.roleIntro) return false;
  match.roleIntro.elapsed = 0;
  return true;
}
