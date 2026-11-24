// [U3,U6] Names identify teammates; jersey numbers do not define positions.
// Presentation-only lessons. Opening a lesson never advances a football play.
export const POSITION_INTROS = {
  offense: [
    {
      role: '몬드 · 센터(C) / 공격 라인',
      title: '공을 보내고, 달릴 길을 열어!',
      copy: '몬드는 오늘 센터를 맡았어. 플레이 시작 때 보리(쿼터백)에게 공을 뒤로 보내고(스냅), 곧바로 수비를 막아.',
      detail: '센터는 공격 라인의 한 명이야. 동료를 위해 수비의 길을 몸으로 막는 행동을 블로킹이라고 해.',
      actor: 'block', demo: 'snap_block', cue: '스냅 → 블로킹', number: '72'
    },
    {
      role: '보리 · 쿼터백(QB)',
      title: '이번엔 호두에게 건네줄게.',
      copy: '센터에게서 공을 받아 동료에게 건네거나 던져. 이번 달리기 작전에서는 호두에게 직접 건네줘.',
      detail: '직접 건네는 건 핸드오프야. 실제 경기에서는 QB가 직접 달리거나 동료가 패스를 받아 달리기도 해. 지금은 러닝 작전 연습이야.',
      actor: 'qb', demo: 'handoff', cue: '몬드에게 받은 공 → 호두', number: '7'
    },
    {
      role: '러닝백 호두 · RB',
      title: '공을 들고 달리는 건, 너야!',
      copy: '동료가 수비를 막아준 길로 달려. 화살표 방향의 끝 구역(엔드존)에 공을 들고 도착하면 터치다운!',
      detail: '태클로 전진이 멈추면 이번 플레이가 끝나. 시도가 남아 있으면 그 자리에서 우리 공격을 이어가.\n방향키 또는 화면 버튼으로 움직여봐.',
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
