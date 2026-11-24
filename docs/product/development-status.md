# Hodu — Development Status

Updated: 2026-11-23 (America/Los_Angeles)

For goals, story and learning gates, see the [Product roadmap](learning-plan.md).

## Production promotion

The owner requested that the latest connected game be applied to the existing production URL. PR #9 promotes the complete experience, including the prior playability, evasion, recovery and consistency changes, to `main`. This is a development build, identified by commit; it does not claim completion of the proposed Alpha validation gate.

Functional validation: 231 automated tests. Rendered browser QA and beginner playtesting remain outstanding. Vercel Authentication remains enabled; production deployment status is checked after the merge. The earlier v22/preview-only statements below describe history.

## Experience consistency implementation

The existing [PR #9](https://github.com/jngyoo/hodu-football/pull/9) now preserves every playable chapter while applying a shared player/ball/goal display, integrated greetings and full required position cards, deliberate readiness after transfer, common pause controls and evasion feedback in team practice. The actual journey stage replaces dialogue-index progress. Old links remain compatible with a separately named handoff schema.

231 automated tests pass, including end-to-end model journeys and real-geometry/stubbed-controller checks. Rendered browser QA and beginner validation remain outstanding. Source commits identify development builds; no v26 or unvalidated Alpha release is declared. See the [experience contract](experience-contract.md) and [release policy](release-policy.md). Production promotion is recorded above.

## v25 connected candidate (historical)

[PR #9](https://github.com/jngyoo/hodu-football/pull/9) now combines the v23 feedback fixes with Juke Lab in a continuous journey: **opening → 1:1 → evasion → role introductions → one team attack and defense → growth retry → first receiving**. Use the preview root `/`; `/juke.html` also offers onward progression after any completed attempt. `/juke.html?lab=1` preserves isolated testing.

215 automated tests pass, including movement-driven full journeys at 15/60 FPS for both evasion success and failure, and page-controller navigation/progress checks with storage blocked. These do not replace rendered browser QA or human playtesting. Production remains v22. See [connected progression](connected-journey.md).

v25 adds grounded fall/get-up poses, role-first single-player introductions, responsive lateral movement, committed defensive lunges and recoverable defensive pursuit. Scripted lane running now earns 10.28 yards instead of an automatic touchdown; a second dodge can score. See [v25 findings and before/after measurements](v25-playability.md).

## Current build

| Location | State | Reference |
| --- | --- | --- |
| Production / main | Connected development build: opening, evasion, integrated position cards, team practice, growth retry and first reception. | [Play](https://project-w6d1t.vercel.app/) |
| Release branch | v22: short active practice → growth → first automatic pass, assisted reception and run. | [Preview](https://hodu-football-git-feature-position-introduction-ppang.vercel.app/team.html) · [PR #5](https://github.com/jngyoo/hodu-football/pull/5) |
| Integration | PR #5 integrates the position/contact work from PR #4 and the complete v22 sequence into main. Vercel authentication settings are unchanged. | [PR #4](https://github.com/jngyoo/hodu-football/pull/4) |

## v23 candidate — full expert feedback response

The [feedback ledger](v23-playability.md) maps every supplied finding to implementation and verification. Candidate source is on `feature/v23-playability`; production stays at v22 during review.

- Greeting-time movement and automatic pickup; stronger frontal 1:1 defense, fewer live labels, 0.5-second contact focus, and a visible QB 07 invitation.
- Readable live block lane, practice-specific HUD, stable line-based distance, and a runner who reads Hodu before cutting on defense.
- One actual same-formation growth retry with gain/time comparison, then automatic receiving. No ghost or duplicate rewards.
- Correct right-forward receiving instructions, recorded failure map and causal feedback, with an extra space hint after failure.
- 164 automated tests pass, including model play at 15/60 FPS and DOM/GPU-stubbed scene checks at desktop/mobile dimensions. Actual browser visual QA is still pending because browser control is unavailable in the current session. This is not a beginner validation result.
- Scripted first-control availability changes from 4.72 to 0.70 seconds. The expert's 28.8/41.5-second observations are not directly comparable to automatic acknowledgement. See [raw benchmark output](../validation/v23-playability.json).

## Playable scope

The v22 release connects the existing solo introduction to: **meet teammates → one 3:3 offensive play → one defensive play → growth choice → coach invitation → run into space → receive #07's pass → run after catch → teammate feedback**.

- Center/OL → QB → Hodu/RB demonstrations introduce ball transfer and blocking. Defensive demonstrations explain the same cast's practice roles; cards remain reviewable.
- The center snaps and blocks, the QB clears the runner's path after the handoff, and defenders track and tackle. The previous frozen-defender lane exercise and its pause screens are removed.
- A touchdown, tackle or out-of-bounds outcome advances practice without requiring a win or a deliberate failure. Result screens wait for acknowledgement.
- Practice completion is separate from football possession rules. The UI explains that one-play rotation is an exercise; real teams may keep attacking after a tackle. The ordinary multi-possession simulation remains covered by tests.
- The growth screen recaps the attack and defense, then offers speed (9 → 10.8 yards/second) or lateral reversal (about 0.8 → 0.4 seconds). The choice changes the corresponding movement parameter once.
- Growth now leads directly to receiving practice with the chosen movement upgrade. Hodu runs without the ball; #07 throws automatically when Hodu creates separation and a clear passing lane. A yellow landing ring and assisted automatic catch make the flight readable.
- Successful reception continues into normal running. A miss, QB tackle or lack of a passing opportunity gives a specific explanation and a retry. Another route can be tried after success. There is one Hodu, with no ghost replay.
- This is a near-end-zone 3:3 receiving exercise, not a complete passing simulation. Interceptions, pass interference, contested catch battles and stage 6 combined games are not implemented. The coach appears as brief dialogue, not a new controllable character.
- Retry preserves the chosen upgrade and acknowledged lessons within the page session; reload resets progress.
- Hodu's tackle count credits Hodu, not a teammate's tackle.
- Stage 5 is implemented in v22; stages 6 and 7 remain future work.

## v22 release validation (historical)

147 automated tests pass. New coverage checks open-space and throwing-lane decisions, fixed flight targets and arc, catch assistance and genuine misses, zero gain on incompletion, no touchdown before receiving, recovery from pressure/coverage/out-of-field attempts, upgrade retention, and touchdown completion at 15/60 FPS. Existing core rules and the complete short-practice-to-growth flow remain covered.

Desktop browser validation completed the short practice and growth choice, automatic pass, reception and touchdown. Coverage failure and incompletion both offered a working retry. The receiving exercise hides the first-down target so that its yellow landing marker is unambiguous. Tests establish behavior, not enjoyment or beginner comprehension. The roadmap's stage gates still require playtesting.

## Latest owner feedback

The first-run ghost looked like a detached body/soul; v21.1 removes it. The owner also found a speed-only replay unengaging. The owner approved a new playable decision after growth. v22 adds automatic receiving with a brief coach invitation; its enjoyment and learning value remain unvalidated.

## Research foundation

Only **two interviews** are recorded so far. They support problem discovery, not prevalence estimates or evidence that the current build solves those problems. The owner feedback above is separate from independent participant evidence. The [roadmap's next validation plan](learning-plan.md#research-and-next-validation) proposes a new 3–5-person beginner pilot; it is not yet scheduled.

| Topic | Evidence | Source |
| --- | --- | --- |
| Tracking the ball | Participant reported losing the ball in crowded play and becoming disengaged. | [INT-001](../research/interviews/INT-001.md) |
| Attempts and yards | Participant reported difficulty understanding one attempt and the unfamiliar distance unit. INT-002 also questioned the meaning of “our chances.” | [INT-001](../research/interviews/INT-001.md), [INT-002](../research/interviews/INT-002.md) |
| Overall game context | Participant repeatedly requested the winning condition, offense and defense, and the connection between plays. | [INT-002](../research/interviews/INT-002.md) |
| Positions | Participant suggested adding players gradually to show their roles and importance. | [INT-001](../research/interviews/INT-001.md) |
| Good players | Recognizing useful plays and understanding decisions were expressed interests. Extending this into player abilities and development is a product hypothesis. | [INT-002](../research/interviews/INT-002.md) |
| Teams and leagues | Participant linked team attachment to her baseball interest and suggested learning competition structures. | [INT-001](../research/interviews/INT-001.md) |

## Source documents

- [v22 first receiving practice](first-reception.md): pass behavior, assistance and failure handling.

- [Product roadmap](learning-plan.md): destination, story, stage gates and decisions.
- [v21 short practice and growth](short-team-growth.md): current revision and acceptance scope.
- [v20 position demonstrations](position-introduction.md): prior role teaching and historical coached exercise.
- [v18 team-match scope](first-team-match.md): original full-match baseline.
- [Opening storyboard](onboarding-first-play.md): introductory rules flow.
