# Hodu — Development Status

Updated: 2026-11-25 (America/Los_Angeles)

For goals, story and learning gates, see the [Product roadmap](learning-plan.md). **Stage N** refers to the roadmap; **Chapter N** refers to the game UI. See the [mapping](learning-plan.md#roadmap-stages-and-in-game-chapters).

## Current build

Implementation baseline: main `0151da2`, [PR #15](https://github.com/jngyoo/hodu-football/pull/15). This is a development build identified by commit, not a new numbered Alpha release.

| Source | Included in current main | Reference |
| --- | --- | --- |
| Connected journey | Opening, 1:1, evasion, integrated position cards, 3:3 possessions, growth retry and first reception. | [README](../../README.md#current-connected-development-build) |
| PR #11 — A1–F12, U1–U10 | Onboarding and result clarity, retained field position, formation framing, player cues and the first-day recap. | [Onboarding review](onboarding-flow-report.md), [field-position validation](team-field-progress.md) |
| PR #15 — LANG, SOUND, L1–L4, P0 | English-first display, Korean/English choice, saved chapters, local funnel events, latest sound and learning-clarity changes. | [Phase 0](phase0-foundation.md), [sound](sound.md), [L1–L4](learning-clarity.md) |

The existing [production URL](https://project-w6d1t.vercel.app/) is a deployment reference; its live runtime was not re-verified in this documentation pass. No deployment or Vercel authentication changes are part of this update.

The [decisions after INT-003](learning-plan.md#decisions-after-int-003-2026-11-25) are plans for subsequent work. This documentation-only Phase 0 does not implement the new cues, opponent names or route rotation.

## Playable scope

The current journey is **solo opening → 1:1 possession → evasion → meet teammates → one offensive and one defensive 3:3 possession → growth choice → same-formation retry and comparison → first automatic pass → reception and run → teammate feedback and optional first-day recap**.

- Mond (#72, center/OL) → Bori (#7, QB) → Hodu (RB) introductions combine greetings, role cards and demonstrations. Defensive demonstrations explain the same cast's practice roles; cards remain reviewable.
- The center snaps and blocks, the QB clears the runner's path after the handoff, and defenders track and tackle. The earlier frozen-defender lane exercise is removed.
- [U9] Each side keeps one full possession: four chances to reach the target, normally 10 yards, with a fresh set and target after a first down. Scores or turnovers switch sides. A tackle or out-of-bounds result continues the same possession while chances remain. Results wait for acknowledgement; a win or deliberate failure is not required.
- [U10] The next attempt retains the stopped ball position. The blue starting line and minimap show that progress while Hodu prepares behind the line. Growth follows completion of both possessions.
- Growth offers speed (9 → 10.8 yards/second) or lateral reversal (about 0.4 → 0.2 seconds). The chosen parameter changes once. Retry the actual first-snap formation, compare gain and running time, then carry the upgrade into receiving. There is no ghost runner or duplicate reward.
- Bori (#7) invites Hodu to retry and then receive. Hodu runs into right-forward open space; Bori throws automatically when separation and the passing lane allow it. A fixed yellow landing marker and assisted automatic catch guide the reception.
- After the catch, Hodu keeps running. Incompletion, QB pressure or a covered route shows a specific explanation and the actual route, then allows retry after a one-second review. Later attempts add a faint open-space hint; another receiving attempt is also available after success.
- During live play, the shared goal display is a 34px chip; chapter and ball/control metadata are hidden there. The current opponents remain #54, “Their lineman” (#91) and “Last defender” (#21). The new INT-003 names and side/role chip are pending.
- The optional first-day recap follows receiving and reviews six lessons: touchdown = end zone + 6 points, a tackle ends the attempt, four chances for 10 yards, snap → handoff, offense/defense rotation, and handoff versus pass.
- Hodu's tackle count credits Hodu, not a teammate's tackle. Retry preserves the upgrade and acknowledged lessons within the page session; reload behavior is described below.
- This is reduced-team practice with the same six players switching roles, not an 11v11 simulation. Receiving is a near-end-zone exercise. Interceptions, contested catches, pass interference, kicks, penalties, seasons and persistent career saves are not implemented. Roadmap Stage 5 is playable; Stage 6 combined games and Stage 7 remain future work. The original four-possession simulation remains covered by tests.

## Phase 0 foundation

This language/progress/events foundation is already implemented; the INT-003 documentation phase adds no runtime changes. See [Phase 0 foundation](phase0-foundation.md).

- **Language:** Korean and English are available. New visitors start in English; URL overrides and saved language choices take priority.
- **Progress:** The furthest reached chapter and milestones persist in the browser, with a continue option. A chapter restarts from its beginning; mid-chapter scores and growth choices are not restored.
- **Funnel events:** Page opens, phase durations, milestones and exits stay in browser storage. `?events=1` shows a facilitator panel with JSON export. No remote collection is configured.

## Sound and learning clarity

Shared sound includes menu/play/end-zone music, stings and gameplay effects; see [sound implementation and evidence](sound.md).

- **L1:** Retire the completed target line, show the retained starting spot, then measure and reveal the next target.
- **L2:** Describe a tackle as holding the ball carrier to halt advance or bring them down; the simplified contact model is unchanged.
- **L3:** Show net forward yards in story evasion and put growth yardage before secondary timing.
- **L4:** Use three text sizes and two informational text colors in position introductions, ordered name/role → action → explanation.

See [L1–L4 implementation and evidence](learning-clarity.md).

## Current validation

`node --test tests/*.test.mjs`: **275 passed, 0 failed** on the unchanged main runtime and this documentation-only branch. Coverage includes full model journeys, 15/60 FPS play, fresh input after transfer, possession limits, growth, receiving, language, progress and events. Historical test counts below describe their own versions.

Completed **partial browser QA** is recorded in:

| Record | Completed scope and limits |
| --- | --- |
| [Learning clarity](learning-clarity.md#validation) | Opening through renewed targets and evasion to offensive role cards; inspected desktop/mobile cards. Not a new full seven-chapter run at every size. |
| [Phase 0 / English default](phase0-foundation.md#english-default-follow-up-lang) | Fresh English visits, saved Korean, switching languages and an opening touchdown. No new full-journey browser claim. |
| [Onboarding flow](onboarding-flow-report.md#verification) | Sampled layouts and playthroughs to the recap; the complete paths-by-sizes and clock-driven matrix remains incomplete. |

This document update does not rerun browser QA. INT-003 supplies one beginner observation, not a passed learning gate. **Beginner learning validation remains incomplete**, including the roadmap's NFL-footage transfer check.

## Historical builds and feedback

### PR #9 production promotion and experience consistency (historical)

The owner requested promotion of the connected game to the existing production URL. [PR #9](https://github.com/jngyoo/hodu-football/pull/9), main `9d2af2d`, combined the earlier playability, evasion, recovery and consistency work.

It preserved every playable chapter while adding a shared player/ball/goal vocabulary, integrated greetings and required position cards, deliberate readiness after transfer, common pause controls and team evasion feedback. Experienced chapters replaced dialogue-index progress; older links remained compatible through a separate handoff schema.

At that point **231 automated tests passed**, including full model journeys and real-geometry/stubbed-controller checks; rendered browser QA and beginner validation were still outstanding. This was not completion of the Alpha gate or a v26 release. See the [experience contract](experience-contract.md) and [release policy](release-policy.md). Later partial browser evidence is listed above.

### v25 connected candidate (historical)

The PR #9 candidate connected **opening → 1:1 → evasion → role introductions → one team attack and defense → growth retry → first receiving**. The root `/` started the journey; `/juke.html` offered onward progression after any completed attempt, while `/juke.html?lab=1` preserved isolated testing.

**215 automated tests passed**, including movement-driven journeys at 15/60 FPS for evasion success and failure, plus page-controller navigation/progress checks with storage blocked. Production was still v22 during candidate review. See [connected progression](connected-journey.md).

v25 added grounded fall/get-up poses, role-first introductions, responsive lateral movement, committed lunges and recoverable pursuit. Scripted lane running earned 10.28 yards instead of an automatic touchdown; a second dodge could score. See [v25 measurements](v25-playability.md).

### v23 candidate — full expert feedback response (historical)

The [feedback ledger](v23-playability.md) mapped supplied findings to implementation and verification on `feature/v23-playability`; production stayed at v22 during that review.

- Greeting-time movement and automatic pickup; stronger frontal 1:1 defense, fewer live labels, 0.5-second contact focus, and a visible invitation from Bori (#7).
- Readable block lane, practice HUD, stable line-based distance, and a runner who read Hodu before cutting on defense.
- One actual same-formation growth retry with gain/time comparison, then automatic receiving; no ghost or duplicate rewards.
- Right-forward receiving instructions, a recorded failure map, causal feedback and an extra space hint after failure.
- **164 automated tests passed**, including 15/60 FPS model play and DOM/GPU-stubbed scene checks at desktop/mobile dimensions. Browser visual QA was pending in that session; this was not beginner validation.
- Scripted first-control availability changed from 4.72 to 0.70 seconds. The expert's 28.8/41.5-second observations were not directly comparable to automatic acknowledgement. See [raw benchmark output](../validation/v23-playability.json).

### v22 release and validation (historical)

[PR #5](https://github.com/jngyoo/hodu-football/pull/5) integrated the position/contact work from [PR #4](https://github.com/jngyoo/hodu-football/pull/4) and v22 receiving into main. The [release-branch preview](https://hodu-football-git-feature-position-introduction-ppang.vercel.app/team.html) is a historical reference.

v22 linked short practice and growth to the first automatic pass, assisted reception and run. Its one-play-per-side practice shortcut has since been replaced by the current U9 possession rules.

**147 automated tests passed.** Coverage checked open-space and throwing-lane decisions, fixed flight targets and arc, catch assistance and genuine misses, zero gain on incompletion, no touchdown before receiving, recovery from pressure/coverage/out-of-field attempts, upgrade retention, and touchdowns at 15/60 FPS. Core rules and the short-practice-to-growth flow remained covered.

Desktop browser validation completed short practice, growth, an automatic pass, reception and touchdown. Coverage failure and incompletion offered retry. Receiving hid the first-down target to keep the yellow landing marker unambiguous. These checks did not establish enjoyment or beginner comprehension.

### v21.1–v22 owner feedback (historical)

The first-run ghost looked like a detached body/soul; v21.1 removed it. The owner also found a speed-only replay unengaging and approved a new playable decision after growth. v22 added automatic receiving with a brief invitation from Bori (#7). Its learning and enjoyment value had not been validated. The later INT-003 observation is recorded separately below.

## Research foundation

This snapshot covers the three beginner interviews below. The [pre-iteration research index](../research/interviews/README.md) also includes a later [expert playtest](../research/interviews/INT-004.md). Together they inform [Major Iteration 1](../iterations/01-football-literacy/README.md). They cannot establish how common the problems are or whether the redesign solves them.

INT-003 is the first observation of a beginner playing the prototype: one participant, with partly unreliable transcript speaker labels. Owner feedback and product decisions remain separate from participant evidence. The [next validation plan](learning-plan.md#research-and-next-validation) proposes a separate 3–5-person beginner pilot; it is not yet scheduled.

| Topic | Evidence | Source |
| --- | --- | --- |
| Tracking the ball | INT-001 reported losing the ball in crowded play and disengaging. INT-003 had difficulty identifying possession and which side was attacking, both at the live game and while playing the prototype. | [INT-001](../research/interviews/INT-001.md), [INT-003](../research/interviews/INT-003.md) |
| Attempts and yards | Difficulty understanding one attempt and the unfamiliar distance unit; INT-002 also questioned “our chances.” | [INT-001](../research/interviews/INT-001.md), [INT-002](../research/interviews/INT-002.md) |
| Overall game context | INT-002 requested the winning condition, offense/defense and connections between plays. INT-003 raised clock stoppages and fouls. | [INT-002](../research/interviews/INT-002.md), [INT-003](../research/interviews/INT-003.md) |
| Positions | INT-001 suggested adding players gradually to show their importance. INT-003 forgot other players' roles and noted that opponents had no names. | [INT-001](../research/interviews/INT-001.md), [INT-003](../research/interviews/INT-003.md) |
| Good players | Recognizing useful plays and understanding decisions were expressed interests. Extending this into abilities and development is a product hypothesis. | [INT-002](../research/interviews/INT-002.md) |
| Teams and leagues | Team attachment was linked to interest in baseball, with a suggestion to teach competition structures. | [INT-001](../research/interviews/INT-001.md) |
| Reasons behind decisions | Wants to understand why a choice mattered, not only what happened. | [INT-002](../research/interviews/INT-002.md), [INT-003](../research/interviews/INT-003.md) |
| Engagement vs. understanding | Enjoyed the chase but followed prompts without learning roles. Enjoyment alone did not establish comprehension. | [INT-003](../research/interviews/INT-003.md) |
| Readiness pause | The deliberate wait after ball transfer felt like unresponsive controls. | [INT-003](../research/interviews/INT-003.md) |

## Source documents

- [Product roadmap](learning-plan.md): destination, stage/chapter mapping, learning gates and pending INT-003 decisions.
- [Curriculum map](curriculum-map.md): broadcast concepts, current coverage and recommended stages.
- [v22 first receiving practice](first-reception.md): receiving behavior, assistance and failure handling; historical release specification.
- [v21 short practice and growth](short-team-growth.md): historical scope; use the current README and U9 rules for possession rotation.
- [v20 position demonstrations](position-introduction.md): prior role teaching and historical coached exercise.
- [v18 team-match scope](first-team-match.md): original full-match baseline.
- [Opening storyboard](onboarding-first-play.md): introductory rules flow.
