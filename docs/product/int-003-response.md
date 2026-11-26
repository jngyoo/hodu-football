# INT-003 response — PR-A and PR-B

Updated: 2026-11-26 (America/Los_Angeles)

PR-A historical scope (merged in #17 as `a60ff13`; the dated acceptance notes below are retained): [INT-003](../research/interviews/INT-003.md), owner-approved G2 copy, and I3-A1–I3-A6 only. Base: `main` at `47ae3ed`. The owner approved replacing the three D3 label expectations in the existing combined juke UI test; all other existing test assertions remain unchanged. No opponent renaming, route changes or gameplay tuning.

## Ledger

| ID | Status | Files | Change | Evidence |
| --- | --- | --- | --- | --- |
| [I3-A1] | Fixed | `dist/journey.js`, `dist/experience.mjs`, `dist/locales/en.mjs`, [Phase 0](phase0-foundation.md) | Observe physical holds for readiness copy only; retain fresh-input movement. Pulse the control ring, clarify the offensive snap, and record `run_start`. | New controller tests cover real snap/transfer, held keyboard/pointer release, blur/hidden cleanup, key/button/Enter event source, rounding, single emission and reduced motion. |
| [I3-A2] | Fixed | `dist/juke.js`, `dist/juke.html`, `dist/juke-model.mjs`, `dist/journey.js`, `dist/game.js`, `dist/team-match.mjs`, `dist/locales/en.mjs` | Apply approved labels and linked failure feedback; identify the defender in the two approved extra strings. | Existing D3 test passes with only its three approved expected strings changed; numbered English translations pass. Lab welcome/failure copy, D7, lab #54 “아직…”, story welcome and the existing game windup instruction remain intact. |
| [I3-A3] | Fixed | `dist/experience.mjs`, `dist/juke.js`, `dist/journey.js` | Share a pure first-chance/direction rule and static teal ground arrow, consumed once per page session. | Tests cover alignment/sidelines, first/later attempts, lab, trial, receiving, later plays, defense, windup/lunge lifetime and 1.6-unit geometry. |
| [I3-A4] | Fixed | `dist/juke.html`, `dist/juke.css`, `dist/juke.js`, `dist/locales/en.mjs` | Show the optional sound hint once when ready and sound is off; reuse the existing toggle. | English rendered hint, enable/dismiss, then toggle off/reload with no second hint verified. Korean ready view was visually checked earlier. Automated tests cover blocked storage and default-off behavior. |
| [I3-A5] | Fixed | `dist/team.html`, `dist/locales/en.mjs`, `dist/journey.js` | “이 원에 서면 플레이 시작” / “Stand here to start the play”; clamp this tag horizontally to a 12px viewport margin. | Browser QA found the receiving tag clipped at the right edge at 390px. The follow-up fixes its horizontal placement; DOM bounds fit at widths 1280, 900 and 390. The full-height mobile after-fix screenshot still needs recapture. |
| [I3-A6] | Not reproduced | `dist/experience.mjs`, `dist/game.js`, `dist/juke.js`, `dist/journey.js` | Opt-in contact disks; no collision behavior changes. | Five actual plays per chapter completed. No definite visible-contact/decision mismatch identified in this sample; representative results and contact disks saved. These captures are not frame-by-frame collision proof. |

| [I3-B1] | Implemented; verified | `dist/team-match.mjs`, `dist/onboarding.mjs`, `dist/journey.js`, `dist/juke.js`, `dist/experience.mjs`, `dist/locales/en.mjs` | Name opponents; exact first introductions, carrier copy, tags and English; preserve lab. | 346 passing tests; `roles-intro-{ko,en}-{1280,900,390}.jpg`; copy/test tables below. |
| [I3-B2] | Implemented; verified within stated overlap criterion | `dist/experience.mjs`, `dist/journey.js`, `dist/experience.css`, `dist/locales/en.mjs` | Six wait assignment targets, second lines and ≤3 downward DOM separation passes; restore live focus. | 18 wait frames with 0px tag-to-tag overlap; actual snap harness; recorded HUD/edge limitations. |
| [I3-B3] | Implemented; verified | `dist/experience.mjs`, `dist/experience.css`, `dist/locales/en.mjs`, `dist/{index,juke,team,practice}.html` | Responsive side/role chip; review heading suffix and existing hidden states. | 18 play frames and all role/language/650px/hiding tests. |

“Fixed” records implementation and automated coverage. It does not mark the incomplete browser acceptance checks below as passed.

## Automated verification

- Before: `node --test tests/*.test.mjs` — 275 passed, 0 failed.
- After: the same command — 320 passed, 0 failed (45 new tests).
- `tests/experience.test.mjs` is byte-for-byte unchanged, including `held direction during transfer cannot trigger an unintended start`.
- Existing test edit: only the three expected D3 label strings in `[D1,D3,D4,D5,D6,L3] cue stages, side camera and retry-first zero-evasion result` (`tests/juke-ui.test.mjs`). Reason: owner-approved D3 label replacement.
- Protected files/constants and the entire team model apart from the approved CAST description remain unchanged. `git diff --check` passes.
- `via: key` denotes directional movement input, including the on-screen direction pad; button and Enter use their separate values. `waitSeconds` measures wall time from observed readiness to actual start, rounded to one decimal.

Tests and screenshots do not prove beginner understanding or enjoyment. A beginner pilot is still needed.

## Browser verification

Actual gameplay used the authenticated [branch preview](https://hodu-football-git-fix-int-003-input-cues-ppang.vercel.app/) and then the [immutable preview for `1b74e96`](https://hodu-football-evg5fewx1-ppang.vercel.app/). Early captures came from the branch before the A5 clamp; the latest preview includes it. The [evidence index](int-003-evidence/README.md) identifies files and limitations, and `manifest.json` records actual image dimensions. Seventy browser screenshots are saved; no simulated or reconstructed game screen is substituted.

| State / evidence | Korean | English |
| --- | --- | --- |
| Offense readiness, no held input | 1280×720, 900×640, 390×844 | 1280×720, 900×640, 390×844 |
| Defense readiness, no held input | All three requested sizes | All three requested sizes |
| Receiving readiness, no held input | Not captured | All three requested sizes |
| Offense readiness, held input | Keyboard at 900×640 | Physical direction-pad hold at 390×844 |
| Defense readiness, held input | Not captured | 1280×720 and 390×844; additional 900×506 capture |
| Receiving readiness, held input | Not captured | 1280×720 and 390×844; additional 900×506 capture |
| Evasion windup / imminent / lunge labels | All three states at all three requested sizes | All three states at all three requested sizes |
| First evasion arrow | Visible in label captures | Visible in label captures |
| First team arrow | 900×640 capture | Not separately captured |
| Sound hint | Earlier 900×640 visual observation, no saved Korean file | 1280×720 and 390×844; additional 900×506 capture |
| Team ready-circle tag | 900×640, 390×844 | All three requested sizes |
| Receiving tag after A5 fix | Not captured | 1280×720; partial 900×506 and 390×277 captures, plus measured horizontal bounds |

Rendered input checks:

- **Keyboard:** held Up through snap/transfer into readiness. The release-and-press-again sentence appeared while Hodu stayed waiting. Releasing changed the sentence to the normal start cue; a new direction press started the play. The Korean 900×640 held view is saved. English held defense and receiving states were also captured.
- **Mobile pad:** at 390×844, a physical pointer press began during the final pre-snap countdown and stayed held through transfer. The held sentence appeared. After release, a fresh physical pad press started the play; both the held view and subsequent result are saved. DOM-only `click()` was not used as evidence of pointerdown behavior.
- **Button and Enter:** the visible start button and Enter each started real plays. Exact exported `run_start` props remain unverified in the browser; controller tests verify the event fields and source values.
- **Sound:** the English hint's button enabled the shared sound control and hid the hint. After turning sound off and reloading, the hint stayed hidden.
- **A5 clipping:** before the fix, the English receiving tag extended off the 390px screen. With the fix, its measured bounds were 247.23–377.77px at viewport width 390, 457.41–604.69px at width 900, and 680.44–827.72px at width 1280. Capture dimensions revealed that two after-fix images were taken during viewport resizing; they are explicitly named and marked partial, not counted as full-size visual acceptance.
- No warning/error entries were returned for the three gameplay tabs when console logs were collected (`browser-console.json`). This is limited to captured logs, not a guarantee that no error could occur.

**Browser acceptance is incomplete.** Missing cells above, a full-height mobile after-fix tag image and rendered reduced-motion verification remain. The event export wait stalled and reset the browser connection; subsequent cleanup reported detached tabs. Local HTTP binding and automated Chrome launch had also failed earlier, so neither was substituted for rendered evidence. The static reduced-motion branch is covered by automated tests.

An English growth/result screen also displayed Korean dynamic text. This is outside I3-A1–A6 and was recorded without changing unrelated copy (`existing-growth-mixed-language-en-390.jpg`).

Vercel configuration and authentication were unchanged. Its existing GitHub integration created the preview after the authorized branch update. No manual deployment, production change, main push or merge was performed.

## [I3-A6] Contact investigation

Confirmed source behavior:

| Scene | Actual contact threshold | Debug disks |
| --- | --- | --- |
| Connected opening (`index.html`) | `dist/onboarding.mjs` uses `sweepHit(..., 1.5)` for attack and defense. It does not use the legacy actor radii. | 0.75 per participating player, so touching disks represent 1.5 center separation. |
| Legacy separate opening exercise | `dist/physics.mjs` sums each actor's radius: Hodu 1.1, blocker 1.0, defenders 1.02/1.03. | Each actor's actual radius. |
| Team | `BODY_DIAMETER = 1` is the combined center-distance threshold. | `BODY_DIAMETER / 2` per player. |
| Evasion | `m.config.collisionRadius` (default 1) is the combined swept-contact threshold. | Half that value per player. The additional `nearMargin` (default 0.45) is for JUKE classification, not tackle contact. |

`?debug=contact` creates translucent ground disks. Without it, the debug helper returns before allocating geometry. Disks do not affect input, simulation or contact. Decorative opening characters without a collision actor do not receive an invented radius.

Rendered attempts completed: **opening 5/5, evasion 5/5, team 5/5**. Each used real browser controls with `?debug=contact`.

| Chapter | Observed attempts | Saved evidence |
| --- | --- | --- |
| Opening | Four consecutive straight runs, then a fresh opening run: each ended in a tackle after 2.3 yards. The first drive's target remaining progressed 7.7 → 5.4 → 3.2 → 0.9 yards. | Attempts 1, 4 and 5. Attempts 2 and 3 were observed but not saved separately. Attempt 5 used 1470×724, outside the requested responsive sizes. |
| Evasion | Attempts 1, 2, 4 and 5: straight runs tackled at 15.2 yards. Attempt 3: alternating sideways movement, 137.5 yards and all three defenders passed. | Five result frames at 900×640. |
| Team | First two forward runs gained 6.9 yards each, with the second crossing the first-down target. The next three starts without steering lost 3.7 yards each. | Five result frames, one at 900×640 and four at 390×844. |

Neither reported mismatch was clearly reproduced in these attempts. This is **Not reproduced in this sample**, not a finding that INT-003 was mistaken or that all contacts are correct. Result screenshots and intermittent observation cannot resolve a single-frame swept collision or every pose/perspective combination. No mismatch screenshot is claimed.

Possible causes to investigate: character poses extending beyond the ground collision disk; perspective making bodies appear to overlap; different collision scales between chapters; confusing a near-miss/JUKE event with contact. These are hypotheses, not verified causes.

No physics correction is selected. If a mismatch is reproduced later, options include:

| Option (not selected or implemented) | Tests to review | Validation JSON impact |
| --- | --- | --- |
| Align visual contact cues/poses with the existing threshold. Keep movement and collision unchanged. | `tests/game.test.mjs`, `tests/juke-ui.test.mjs`, `tests/journey.test.mjs`, `tests/experience.test.mjs`, plus rendered desktop/mobile checks. A character-geometry edit would separately need approval because `dist/characters.mjs` is protected. | No expected numeric change to `docs/validation/juke-benchmark.json`, `experience-choices.json`, `v23-playability.json`, `v25-before.json` or `v25-after.json`; compare deterministic results and preserve these historical files. |
| Revisit collision geometry/thresholds to match visible bodies, only after reproducing a mismatch and obtaining separate approval. | `tests/physics.test.mjs`, `tests/onboarding.test.mjs`, `tests/juke.test.mjs`, `tests/team-match.test.mjs`, `tests/team-choice.test.mjs`, `tests/receiving.test.mjs`, `tests/short-team-growth.test.mjs`, `tests/connected-journey.test.mjs`, `tests/experience.test.mjs`, and scene tests. Approved behavior/test changes need another decision. | Evasion changes affect the measurements represented by `juke-benchmark.json`; team changes affect `experience-choices.json` and the historical `v25-before.json`/`v25-after.json` comparisons; opening/team changes affect `v23-playability.json`. Run the corresponding benchmark scripts and retain the historical JSON; any new baseline requires approval. |

## PR-A historical remaining checks

PR #17 has since merged as `a60ff13`. The original recommendation was to keep it in draft. Complete the missing browser cells, recapture the two after-fix tag views at the exact target dimensions, check rendered reduced motion, and export real `run_start` events when the browser connection works. A frame-by-frame contact recording would be needed to diagnose a specific mismatch beyond this sample. No approval question is pending; protected gameplay rules need no change for this PR. Opponent names/routes and broader learning changes remain outside PR-A.

---

## PR-B — I3-B1/B2/B3

Base checked before implementation: `main a60ff13`, unchanged from the requested baseline. Checked again before preparing this draft; still `a60ff13`.

Opponents now have stable names (Pecan, Kong and Bam). During the team wait, all six players are eligible for two-line task tags; after departure the original focused tags return. The status chip adds the current side/role, with short labels at ≤650px. This PR contains only I3-B1/B2/B3 and the requested A3 screenshot replacement.

## Implementation and validation

- Branch: `feat/int-003-roles`, created from `main a60ff13`.
- B1: retain jersey numbers and role structure; use the exact approved introduction, handoff, name/number tags and English copy. Lab wording and developer telemetry stay unchanged.
- B2: pure `waitAssignments({offense,receiving})`; wait-only DOM overlap resolution sorts by top, moves intersecting lower tags by overlap +4px, for at most three passes. No 3D actor position changes; original offscreen culling and post-start tag rules remain.
- B3: `experienceView.role`, four page spans, static pills and clipped single-line goal; preserve panel hiding; append role to the review stage. Width is read when rendering, so resize updates the label.
- Tests: **before 323 → after 346, failed 0** (`node --test tests/*.test.mjs`). The 23 new tests cover names/translations, 3×6 exact assignments, actual snap/start harness flow, DOM separation, name boundaries, role variants/resize/hiding, lab regressions and connected string audit.
- Protected files, team constants/speeds, movement/collision/decisions, dependencies, Vercel configuration/authentication, validation JSON and interviews are unchanged. `git diff --check` passes. No new animation.
- No main push, merge, force push or manual deployment. This PR is intentionally draft.

### B1 static copy (KO/EN before → after)

Only changed sentences are listed; unchanged paragraphs following them stay intact.

| Location | KO before | KO after | EN before | EN after |
| --- | --- | --- | --- | --- |
| `team-match.mjs` CAST.rival / names | 54번 | 피칸 | #54 | Pecan |
| `experience.mjs:10` | 54번이 공을 받았어! 방향키를 누르면 막으러 출발 | 피칸이 공을 받았어! 방향키를 누르면 막으러 출발 | #54 has the ball! Press an arrow key to go stop them | Pecan has the ball! Press an arrow key to go stop them |
| `team-match.mjs:16` | 호두가 고르는 길을 따라오는 수비수. 54번이 몸을 낮추고 발을 딛는 순간을 봐. | 호두가 고르는 길을 따라오는 수비수. 피칸이 몸을 낮추고 발을 딛는 순간을 봐. | A defender who follows the lane Hodu picks. Watch for #54 to crouch and plant. | A defender who follows the lane Hodu picks. Watch for Pecan to crouch and plant. |
| `experience.mjs:66` | 54번을 피해 끝 구역으로 | 피칸을 피해 끝 구역으로 | Get past #54 to the end zone | Get past Pecan to the end zone |
| `experience.mjs:77` | 공 · 쿼터백 → 54번 | 공 · 쿼터백 → 피칸 | Ball · quarterback → #54 | Ball · quarterback → Pecan |
| `experience.mjs:77` | 공 · 54번 | 공 · 피칸 | Ball · #54 | Ball · Pecan |
| `onboarding.mjs:247` | 저 54번은 상대 팀 수비야. 공 든 나를 잡으러 올 거야. 다시 해볼까? | 저 피칸(54번)은 상대 팀 수비야. 공 든 나를 잡으러 올 거야. 다시 해볼까? | That’s #54, a defender on the other team. They’ll come after whoever has the ball. Try again? | That's Pecan (#54), on the other team's defense. Pecan will try to catch me with the ball. Want to try again? |
| `journey.js:74` | 또 만났네, 호두! 나 54번. 오늘 너희 셋 상대는 우리 셋 — 54·91·21번이야. | 또 만났네, 호두! 나 피칸이야. 오늘 너희 셋 상대는 우리 셋 — 나 피칸, 콩(91번), 밤(21번)이야. | We meet again, Hodu! I’m #54. Your three are up against our three — #54, #91 and #21. | Hi again, Hodu! It's me, Pecan. Today your three face our three: me, Kong (#91) and Bam (#21). |
| `journey.js:231` | 54번 옆으로 가면 늦어. 진행 방향 앞을 먼저 막아야 해. | 피칸 옆으로 가면 늦어. 진행 방향 앞을 먼저 막아야 해. | Going beside #54 is too late. Get in front of where they’re headed. | Going beside Pecan is too late. Get in front of where they’re headed. |
| `journey.js:233` | 막는 쪽을 알아야 잘 피하거든. 이번엔 54번(공 든 상대)의 앞길을 막아봐! | 막는 쪽을 알아야 잘 피하거든. 이번엔 피칸(공 든 상대)의 앞길을 막아봐! | Knowing how defense works helps you dodge it. Now get in front of #54 (the ball carrier)! | Knowing how defense works helps you dodge it. Now get in front of Pecan (ball carrier)! |
| `journey.js:235` | 호두가 직접 54번(공 든 상대)을 멈췄어! | 호두가 직접 피칸(공 든 상대)을 멈췄어! | Hodu stopped #54 (the ball carrier) personally! | Hodu stopped Pecan (ball carrier) personally! |
| `journey.js:235` | 54번(공 든 상대)이 끝 구역에 도착했어. 다음엔 앞길을 막아보자. | 피칸(공 든 상대)이 끝 구역에 도착했어. 다음엔 앞길을 막아보자. | #54 (the ball carrier) reached the end zone. Next time, get in front of them. | Pecan (ball carrier) reached the end zone. Next time, get in front of them. |
| `juke.js:94` | 아까 그 54번이야! 한 박자 늦게 와. 발을 봐! | 아까 그 피칸이야! 한 박자 늦게 와. 발을 봐! | It’s #54 from before! They come a beat late. Watch the feet! | It's Pecan from before! They come a beat late. Watch the feet! |
| `experience.mjs:15`, `journey.js:74`, `journey.js:230`, `team-match.mjs:17`, `juke.js:14` | 상대 라인 | 콩 | Their lineman | Kong |
| `journey.js:74`, `team-match.mjs:18`, `juke.js:14` | 마지막 수비 | 밤 | Last defender | Bam |
| `team-match.mjs:38` | 54번(공 든 상대)의 앞길로 이동해. 이 연습에서는 몸으로 부딪쳐 멈추면 태클이야. | 피칸(공 든 상대)의 앞길로 이동해. 이 연습에서는 몸으로 부딪쳐 멈추면 태클이야. | Move in front of #54 (the ball carrier). In this practice, stopping them with contact counts as a tackle. | Move in front of Pecan (ball carrier). In this practice, stopping them with contact counts as a tackle. |
| `team-match.mjs:38` | 지금 맡은 역할의 움직임을 보고, 54번(공 든 상대)을 막으러 가 봐. | 지금 맡은 역할의 움직임을 보고, 피칸(공 든 상대)을 막으러 가 봐. | Watch how your current role moves, then go stop #54 (the ball carrier). | Watch how your current role moves, then go stop Pecan (ball carrier). |

### Additional rows outside the original B1 substitution table

The handoff row was explicitly approved in the follow-up. The other rows follow the requested remaining-string audit.

| Location | KO before | KO after | EN before | EN after |
| --- | --- | --- | --- | --- |
| `journey.js:215`, `journey.js:233` | 54번(공 든 상대)의 앞길을 막아봐! | 피칸(공 든 상대)의 앞길을 막아봐! | Get in front of #54 (the ball carrier)! | Get in front of Pecan (ball carrier)! |
| `journey.js:218` | 공 든 상대를 막아! 54번이 달려가는 방향 앞, 파란 삼각형으로 먼저 가서 몸을 부딪쳐봐. | 공 든 상대를 막아! 피칸이 달려가는 방향 앞, 파란 삼각형으로 먼저 가서 몸을 부딪쳐봐. | Stop the ball carrier! Beat #54 to the blue triangle in front of them and make contact. | Stop the ball carrier! Beat Pecan to the blue triangle in front of them and make contact. |
| `journey.js:230` | 91번이 54번에게 건네는 중 · 받자마자 막으러 출발! | 콩이 피칸에게 건네는 중 · 받자마자 막으러 출발! | #91 is handing off to #54 · go stop them as soon as they have it! | Kong is handing off to Pecan · go stop them as soon as Pecan has it! |
| `team-match.mjs:25` | 54번이 다가오다 발을 딛고 달려들면 옆으로 방향을 바꿔 피해 봐. | 피칸이 다가오다 발을 딛고 달려들면 옆으로 방향을 바꿔 피해 봐. | When #54 closes in, plants and lunges, change direction sideways to dodge. | When Pecan closes in, plants and lunges, change direction sideways to dodge. |

### B1 dynamic labels and markup

`name`/`Name` map 54 → 피칸/Pecan, 91 → 콩/Kong, 21 → 밤/Bam. The standalone `공 든 상대` text node is new and translates to `ball carrier`. Home tag markup remains `<b>{name}</b>{role}`.

| Location | KO before | KO after | EN before | EN after |
| --- | --- | --- | --- | --- |
| `journey.js` windup | ${number}번이 몸을 낮췄어 · 곧 달려와! 옆 빈 곳을 봐 | ${name}이 몸을 낮췄어 · 곧 달려와! 옆 빈 곳을 봐 | #${number} is crouching · a charge is coming! Find space to the side | ${Name} is crouching · a charge is coming! Find space to the side |
| `juke.js` next opponent | ↑ 앞으로 계속 · 다음 수비는 ${id}번이야. | ↑ 앞으로 계속 · 다음 수비는 ${name}(${id}번)이야. | ↑ Keep going · Next defender: #${id}. | ↑ Keep going · next defender: ${Name} (#${id}) |
| `juke.js` head label | #{id} · 달려들 준비 / #{id} · 곧 달려든다! | {name} #{id} · 달려들 준비 / {name} #{id} · 곧 달려든다! | #{id} · getting ready to charge / #{id} · about to charge! | {Name} #{id} · getting ready to charge / {Name} #{id} · about to charge! |
| `journey.js` rival live offense | `<b>54번</b>` | `<b>피칸 54</b>` | `<b>#54</b>` | `<b>Pecan 54</b>` |
| `journey.js` rival live defense | `<b>54번(공 든 상대)</b>` | `<b>피칸 54</b>공 든 상대` | `<b>#54 (ball carrier)</b>` | `<b>Pecan 54</b>ball carrier` |
| `journey.js` other away tags / formation | `<b>{number}</b>{role}` | `<b>{name} {number}</b>{role}` | `<b>{number}</b>{role}` | `<b>{Name} {number}</b>{role}` |
| `journey.js` aria-label | {54번 / 상대 라인 / 마지막 수비} {role name} 보기 | {피칸 / 콩 / 밤} {role name} 보기 | View {#54 / Their lineman / Last defender} · {role name} | View {Pecan / Kong / Bam} · {role name} |
| `journey.js` rival defense aria-label | 54번(공 든 상대) {role name} 보기 | 피칸(공 든 상대) {role name} 보기 | View #54 (ball carrier) · {role name} | View Pecan (ball carrier) · {role name} |
| **Additional:** `team-match.mjs` failed-pass reason, lane | ${number}번이 공이 지나갈 길을 막고 있었어. 오른쪽으로 벌려 거리를 만들어봐. | ${name}이 공이 지나갈 길을 막고 있었어. 오른쪽으로 벌려 거리를 만들어봐. | #${number} was blocking the passing lane. Drift right to make space. | ${Name} was blocking the passing lane. Drift right to make space. |
| **Additional:** `team-match.mjs` failed-pass reason, proximity | ${number}번이 호두에게 너무 가까웠어. 오른쪽으로 벌려 거리를 만들어봐. | ${name}이 호두에게 너무 가까웠어. 오른쪽으로 벌려 거리를 만들어봐. | #${number} was too close to Hodu. Drift right to make space. | ${Name} was too close to Hodu. Drift right to make space. |

`NAMES` now uses `호두|보리|몬드|피칸\(공 든 상대\)|피칸|콩|밤`. Anchored name-position patterns avoid matching inside 콩나물, 땅콩, 알콩달콩, 밤하늘 and 한밤중. Lab numbered copy, developer telemetry, numeric jersey metadata and legacy locale regression aliases are retained; connected controllers emit the new names. The opening jersey label `54 · 상대 수비` is unchanged.

### B2 new waiting assignment lines

Before: no wait-specific six-player assignment display; live focus rules showed Hodu plus the relevant blocker/opponent. The new lines below appear only during `awaitingRun`; existing English entries are reused where available.

| Scene | Player | KO after | EN after |
| --- | --- | --- | --- |
| Offense | Hodu | 공 들고 달리기 | Running with the ball |
| Offense | Bori | 길 비켜주기 | Clearing the way |
| Offense | Mond | 콩 막기 | Blocking Kong |
| Offense | Pecan | 공 든 호두 쫓기 | Chasing Hodu |
| Offense | Kong | 몬드와 맞붙기 | Taking on Mond |
| Offense | Bam | 뒤쪽 지키기 | Guarding deep |
| Defense | Hodu | 공 든 피칸 막기 | Stopping Pecan |
| Defense | Bori | 뒤쪽 지키기 | Guarding deep |
| Defense | Mond | 앞쪽 길 막기 | Blocking lanes up front |
| Defense | Pecan | 공 들고 달리기 | Running with the ball |
| Defense | Kong | 피칸에게 건네기 | Handing off to Pecan |
| Defense | Bam | 몬드 막기 | Blocking Mond |
| Receiving | Hodu | 빈 곳으로 달리기 | Running to open space |
| Receiving | Bori | 패스 던지기 | Throwing a pass |
| Receiving | Mond | 쿼터백 보호 | Protecting the quarterback |
| Receiving | Pecan | 호두 따라가기 | Following Hodu |
| Receiving | Kong | 보리에게 달려가기 | Rushing Bori |
| Receiving | Bam | 뒤쪽 지키기 | Guarding deep |

### B3 new role strings

Before: no role field/badge or review-heading role suffix. Full/short selection is made at render time; ≤650px is short. Review appends ` · {role}` to the existing stage text and hides the badge.

| Scene | KO >650 | EN >650 | KO ≤650 | EN ≤650 |
| --- | --- | --- | --- | --- |
| Opening, approach/carry ball | 공격 | Offense | 공격 | OFF |
| Opening, defenseLesson | 수비 | Defense | 수비 | DEF |
| Connected evasion | 공격 | Offense | 공격 | OFF |
| Evasion lab | — | — | — | — |
| Team offense (including trial) | 공격 · 러닝백 | Offense · RB | 공격 RB | OFF RB |
| Team defense | 수비 · 라인배커 | Defense · LB | 수비 LB | DEF LB |
| Team receiving | 공격 · 패스 받기 | Offense · Receiver | 공격 패스 | OFF REC |
| Team story / roleIntro | — | — | — | — |

## 바꾼 기존 테스트

Only expected name strings and the explicitly approved rival `<b>` boundary changed. Test structure, step order and every other assertion are unchanged. No other test required a markup exception. All 23 new cases are in `tests/int003-roles.test.mjs`; the shared harness is unchanged.

| File | Test | Before | After |
| --- | --- | --- | --- |
| tests/game.test.mjs | [E1,E2] first defender label and the teammate facing the camera | 54번을 피해 끝 구역으로 | 피칸을 피해 끝 구역으로 |
| tests/game.test.mjs | [E1,E2] first defender label and the teammate facing the camera | 저 54번은 상대 팀 수비야. 공 든 나를 잡으러 올 거야. 다시 해볼까? | 저 피칸(54번)은 상대 팀 수비야. 공 든 나를 잡으러 올 거야. 다시 해볼까? |
| tests/int003.test.mjs | [I3-A1] readiness copy and English: {"offense":false} | 54번이 공을 받았어! 방향키를 누르면 막으러 출발 / #54 has the ball! Press an arrow key to go stop them | 피칸이 공을 받았어! 방향키를 누르면 막으러 출발 / Pecan has the ball! Press an arrow key to go stop them |
| tests/journey.test.mjs | each arrival card connects greeting, position and demo without a second card sequence | /54번/ | /피칸/ |
| tests/journey.test.mjs | [E3,E4,E6,E7] named teammates lead into a reachable recap | /또 만났네, 호두! 나 54번/ | /또 만났네, 호두! 나 피칸/ |
| tests/journey.test.mjs | [F4-F9] defense handoff, interception hint, result lesson and caught-pass goal | 91번이 54번에게 건네는 중 · 받자마자 막으러 출발! | 콩이 피칸에게 건네는 중 · 받자마자 막으러 출발! |
| tests/journey.test.mjs | [F4-F9] defense handoff, interception hint, result lesson and caught-pass goal | /54번이 달려가는 방향 앞, 파란 삼각형으로 먼저 가서 몸을 부딪쳐봐./ | /피칸이 달려가는 방향 앞, 파란 삼각형으로 먼저 가서 몸을 부딪쳐봐./ |
| tests/journey.test.mjs | [F4-F9] defense handoff, interception hint, result lesson and caught-pass goal | 공 · 54번 | 공 · 피칸 |
| tests/journey.test.mjs | [F4-F9] defense handoff, interception hint, result lesson and caught-pass goal | `<b>54번(공 든 상대)</b>` | `<b>피칸 54</b>공 든 상대` |
| tests/journey.test.mjs | [F4-F9] defense handoff, interception hint, result lesson and caught-pass goal | /54번 옆으로 가면 늦어. 진행 방향 앞을 먼저 막아야 해./ | /피칸 옆으로 가면 늦어. 진행 방향 앞을 먼저 막아야 해./ |
| tests/juke-ui.test.mjs | [U4] next defender remains discoverable between encounters at ${width}px (390/900/1280) | /↑ 앞으로 계속 · 다음 수비는 21번/ | /↑ 앞으로 계속 · 다음 수비는 밤\(21번\)/ |
| tests/playability.test.mjs | failed forward route records real coverage positions and requires one second to review | /54번\|21번\|91번/ | /피칸\|밤\|콩/ |

## Browser verification — PR-B

Chrome served the actual local branch from `http://127.0.0.1:8093`, with real button/keyboard progression through offense, defense, training and receiving. No state-injected screenshot fixtures were used. **42/42 requested frames captured at the exact requested pixels; missing cells: none; partial captures: none.** Image pixels were checked independently against the DOM viewport.

| Scene | KO 1280×720 | EN 1280×720 | KO 900×640 | EN 900×640 | KO 390×844 | EN 390×844 |
| --- | --- | --- | --- | --- | --- | --- |
| intro | [pass](int-003-evidence/roles-intro-ko-1280.jpg) | [pass](int-003-evidence/roles-intro-en-1280.jpg) | [pass](int-003-evidence/roles-intro-ko-900.jpg) | [pass](int-003-evidence/roles-intro-en-900.jpg) | [pass](int-003-evidence/roles-intro-ko-390.jpg) | [pass](int-003-evidence/roles-intro-en-390.jpg) |
| offense-wait | [pass](int-003-evidence/roles-offense-wait-ko-1280.jpg) | [pass](int-003-evidence/roles-offense-wait-en-1280.jpg) | [pass](int-003-evidence/roles-offense-wait-ko-900.jpg) | [pass](int-003-evidence/roles-offense-wait-en-900.jpg) | [pass](int-003-evidence/roles-offense-wait-ko-390.jpg) | [pass](int-003-evidence/roles-offense-wait-en-390.jpg) |
| defense-wait | [pass](int-003-evidence/roles-defense-wait-ko-1280.jpg) | [pass](int-003-evidence/roles-defense-wait-en-1280.jpg) | [pass](int-003-evidence/roles-defense-wait-ko-900.jpg) | [pass](int-003-evidence/roles-defense-wait-en-900.jpg) | [pass](int-003-evidence/roles-defense-wait-ko-390.jpg) | [pass](int-003-evidence/roles-defense-wait-en-390.jpg) |
| receiving-wait | [pass](int-003-evidence/roles-receiving-wait-ko-1280.jpg) | [pass](int-003-evidence/roles-receiving-wait-en-1280.jpg) | [pass](int-003-evidence/roles-receiving-wait-ko-900.jpg) | [pass](int-003-evidence/roles-receiving-wait-en-900.jpg) | [pass](int-003-evidence/roles-receiving-wait-ko-390.jpg) | [pass](int-003-evidence/roles-receiving-wait-en-390.jpg) |
| offense-play | [pass](int-003-evidence/roles-offense-play-ko-1280.jpg) | [pass](int-003-evidence/roles-offense-play-en-1280.jpg) | [pass](int-003-evidence/roles-offense-play-ko-900.jpg) | [pass](int-003-evidence/roles-offense-play-en-900.jpg) | [pass](int-003-evidence/roles-offense-play-ko-390.jpg) | [pass](int-003-evidence/roles-offense-play-en-390.jpg) |
| defense-play | [pass](int-003-evidence/roles-defense-play-ko-1280.jpg) | [pass](int-003-evidence/roles-defense-play-en-1280.jpg) | [pass](int-003-evidence/roles-defense-play-ko-900.jpg) | [pass](int-003-evidence/roles-defense-play-en-900.jpg) | [pass](int-003-evidence/roles-defense-play-ko-390.jpg) | [pass](int-003-evidence/roles-defense-play-en-390.jpg) |
| receiving-play | [pass](int-003-evidence/roles-receiving-play-ko-1280.jpg) | [pass](int-003-evidence/roles-receiving-play-en-1280.jpg) | [pass](int-003-evidence/roles-receiving-play-ko-900.jpg) | [pass](int-003-evidence/roles-receiving-play-en-900.jpg) | [pass](int-003-evidence/roles-receiving-play-ko-390.jpg) | [pass](int-003-evidence/roles-receiving-play-en-390.jpg) |

All 18 waiting captures have **0px tag-to-tag intersection**. All six tags are display targets, while the original offscreen culling remains in force. Actual visible-tag counts, the same in both languages:

| Scene | 1280×720 | 900×640 | 390×844 |
| --- | --- | --- | --- |
| Offense wait | 5 | 4 | 5 |
| Defense wait | 6 | 6 | 4 |
| Receiving wait | 5 | 5 | 4 |

All 18 play captures show the requested chip, including `OFF RB`, `DEF LB`, `OFF REC` / `공격 RB`, `수비 LB`, `공격 패스` at 390px. The opponent introduction is captured in both languages at all three sizes. Review headings carry the role; the review badge is hidden.

**Visual limits:** existing HUD/score panels obscure parts of some tags (including the 900px defense wait); the English Mond tag is partly clipped at the left edge in the 390px receiving wait. These are distinct from tag-to-tag overlap and remain with the required unchanged projection/culling rules. A visible-tag count is not a claim that every tag is unobscured. The requested overlap criterion passes.

[roles-browser-checks.json](int-003-evidence/roles-browser-checks.json) stores DOM bounds, role text, phase visibility, overlap pairs and returned console entries (empty). Browser screenshots cover the requested team matrix; opening/evasion role variants, exact 650px boundary, hidden states and unchanged lab labels are verified by tests. New presentation is static, with no new animation.

## A3 evidence replacement (documents only)

Replaced `team-first-arrow-ko-900.jpg` and added `team-first-arrow-ko-390.jpg` with the exact corrected captures attached to [PR #17](https://github.com/jngyoo/hodu-football/pull/17), from `f6c000a`: [900×640](https://github.com/user-attachments/assets/961597d6-62e9-4d60-8467-d00196461a86) / [390×844](https://github.com/user-attachments/assets/5b41fc07-2246-4d00-a04a-4ea4eb4327ed). Their dark outline distinguishes the teal arrow from the blue starting line. README and manifest dimensions/bytes/SHA-256 now refer to these captures. No arrow code changed in PR-B.

**첫 기회 = 페이지 세션의 첫 windup.** The `m.plays` behavior is unchanged.

## 제안

없음. 지시한 문구를 그대로 적용했다.

**테스트와 스크린샷은 초보자의 이해나 재미를 증명하지 않는다.**
