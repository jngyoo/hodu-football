# Hodu — Development Status

Updated: 2026-11-23 (America/Los_Angeles)

For goals, story and learning gates, see the [Product roadmap](learning-plan.md).

## Current build

| Location | State | Reference |
| --- | --- | --- |
| Production / main | v18: connected opening, team match with two possessions per side, growth and retry. | [Play](https://project-w6d1t.vercel.app/) |
| Review branch | v21.1: stage 3 short active team practice and stage 4 immediate growth/retry, with position demonstrations and body contact. | [Preview](https://hodu-football-git-feature-position-introduction-ppang.vercel.app/team.html) · [PR #5](https://github.com/jngyoo/hodu-football/pull/5) |
| Integration | PR #5 builds on draft PR #4; gameplay is not merged into main. Vercel authentication settings are unchanged. | [PR #4](https://github.com/jngyoo/hodu-football/pull/4) |

## Playable scope

The preview connects the existing solo introduction to: **meet teammates → one 3:3 offensive play → one defensive play → growth choice → same-opening-formation retry → comparison**.

- Center/OL → QB → Hodu/RB demonstrations introduce ball transfer and blocking. Defensive demonstrations explain the same cast's practice roles; cards remain reviewable.
- The center snaps and blocks, the QB clears the runner's path after the handoff, and defenders track and tackle. The previous frozen-defender lane exercise and its pause screens are removed.
- A touchdown, tackle or out-of-bounds outcome advances practice without requiring a win or a deliberate failure. Result screens wait for acknowledgement.
- Practice completion is separate from football possession rules. The UI explains that one-play rotation is an exercise; real teams may keep attacking after a tackle. The ordinary multi-possession simulation remains covered by tests.
- The growth screen recaps the attack and defense, then offers speed (9 → 10.8 yards/second) or lateral reversal (about 0.8 → 0.4 seconds). The choice changes the corresponding movement parameter once.
- The retry shows only the controlled Hodu and compares gains on the result screen. v21.1 removes the confusing translucent first-run character. Route and input also affect the outcome; a better result is not guaranteed. Replay preserves the upgrade and acknowledged lessons within the page session. Reload resets the prototype.
- Hodu's tackle count credits Hodu, not a teammate's tackle.
- Passing/receiving (stage 5), combined running/passing games (stage 6) and seasons/relationships (stage 7) are not implemented. Automatic throwing to Hodu in open space remains the agreed next design direction.

## Validation

139 automated tests pass. Coverage includes short-practice advancement for gains, first downs, touchdowns and safeties; moving teammates/defenders; tackle attribution; both upgrades; full movement-driven practice/training/retry at 15/60 FPS; and the existing full-match, rules and contact regressions.

The v21 preview was verified in-browser: active first offense, direct defense transition, a defensive touchdown still reaching growth, speed selection, retry with the first-run ghost, and the comparison screen. A 390×844 viewport kept growth choices and the retry result within the screen; no console errors were reported. Automated checks establish behavior, not enjoyment or understanding. The stage 3 and 4 learning gates still need beginner playtests.

## Latest owner feedback

The first-run ghost looked like a detached body/soul; v21.1 removes it. The owner also found a speed-only replay unengaging. A new playable decision after growth is the recommended next iteration; adding players or a coach alone is not yet approved or implemented. The proposed stage 5 automatic receiving remains a candidate, not a validated solution.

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

- [Product roadmap](learning-plan.md): destination, story, stage gates and decisions.
- [v21 short practice and growth](short-team-growth.md): current revision and acceptance scope.
- [v20 position demonstrations](position-introduction.md): prior role teaching and historical coached exercise.
- [v18 team-match scope](first-team-match.md): original full-match baseline.
- [Opening storyboard](onboarding-first-play.md): introductory rules flow.
