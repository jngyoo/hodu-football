# v18 — One connected first-team game

## Goal

Validate one thin, complete loop: tie shoes → solo touchdown → 1:1 possession → meet teammates → inspect roles on the field → receive the ball → play a match → choose training → feel the changed Hodu in the same opening formation. Do not complete each feature independently before connecting them.

| Part | Screen change | New player action | Concept implemented |
| --- | --- | --- | --- |
| Story | Three pre-play character beats and camera focus | Meet Hodu, QB teammate and LB rival | A rookie's first team; brief comic-style framing outside live movement |
| Position map | Cards attached to the actual six field actors | Select a player while in formation | Roles are tied to the players that take part in the next play |
| Play start | Ready ring, animated snap, QB handoff | Move into readiness; then take control after receiving | Team dependency and the start of one play |
| Mini match | Proportioned field, midfield marking, minimap, score and possession count | Run behind a blocker; defend against the opponent | Connected plays and meaningful team contributions |
| Growth | Result recap and two training options | Choose speed or lateral-response improvement | One ability changes actual movement |
| Retry | Original first-play ghost beside trained Hodu | Run the opening formation again; compare gains | Immediate growth feedback without pretending route choices are controlled |

## Fixed scope

- Six featured actors: Hodu/RB, teammate/QB, teammate/OL, rival/LB, opponent/DL, opponent/S. Working labels are not final narrative names.
- On the opponent's possession, the same cast switches roles for reduced-team practice. The UI must identify this convention rather than imply all real positions are interchangeable.
- Full field proportions: 100×53⅓ yards plus two ten-yard end zones. Camera follows the play; minimap preserves whole-field context.
- Two possessions per team, alternating. All new possessions start at midfield. This is a mini-game convention, shown explicitly at possession changes, not regulation restart teaching.
- Shared four-attempt/ten-yard rules; renew only after a stopped play, touchdown takes precedence, retain actual progress within a possession. Out of bounds ends a play. No kicking or extra points.
- Player-card inspection pauses readiness. Entering the ready ring and remaining briefly triggers snap; neither initial formation starts by itself. Fresh input is required after handoff and scene changes.
- Training is offered after the actual result and applies once per page session. Speed and lateral acceleration are independent parameters. A replay preserves the chosen upgrade without stacking rewards. Reload resets the prototype.

## Not in this slice

Full 11v11, passing, kicking, penalties, quarters, an encyclopedic position menu, final named cast and long manga chapters, a season or league, multiple progression levels, server-side/persistent career saves. The blocker is functional; the line abstraction supplies the visible snap source. Do not describe the abstraction as a full offensive-line simulation.

## Evidence required before completion

1. A playable authenticated Vercel preview from the reviewed branch.
2. Browser play from story through result, training choice and trained retry, including role-card inspection and handoff.
3. A recording of actual input-driven gameplay, not a scripted animation presented as a user playthrough.
4. Desktop and narrow-screen checks for legibility, overlapping tags/cards, controls and access to both training choices.
5. Automated tests for full match progression, both upgrades, first-event flags, fresh input and preserved spots.
6. Successful production deployment and actual production execution after merge. Keep All Deployments authentication.

Beginner question: “한 번 더 한다면 누구의 도움을 받아 어떻게 달리고 싶어? 방금 고른 훈련이 거기에 어떤 도움이 될까?” Observe whether they inspect players, use the blocker, and change their route after training. Answers and behavior are separate evidence.

## Verification status — 2026-11-19

- 117 local tests passed using `node --test tests/*.test.mjs`; Vercel preview test/build passed.
- Browser input verified the restored tying/solo-touchdown/1:1/teammate-invitation flow. A real 1:1 tackle and later touchdown led to the team page without a mandatory loss or defense detour.
- Completed a team match: four possessions, 12–12, Hodu 100 yards, one first-down renewal, six blocks. The already-experienced tackle lesson did not interrupt again; the first team first-down lesson did.
- Inspected QB and blocker cards, paused readiness, moved into readiness, observed snap/handoff, controlled both offense and defense, completed turn training and the same-formation retry. The next match retained 9.0 yd/s and improved 0.4 s reversal.
- A second complete match on the final polished preview verified speed training and the retry. Both before/after runs scored; speed changes are also measured in the movement tests, and the result shows elapsed running time without attributing all improvement to training.
- A fast four-scoring-drive route took about 1m20s (83s in-game foreground time, 78s from the first preparation input). This is an experienced QA route, not a novice median. The first exploratory recording includes review pauses and should not be used as a clean timing benchmark. Field proportions were not changed.
- Desktop and 390×844: readable training choices and role cards; six accessible on-field tags. Mobile camera tracks lateral movement. No captured console errors during either playthrough.
- Actual input recordings saved as `Hodu-v18-intro.webm` and `Hodu-v18-playthrough.webm`. These record the restored flow before final cosmetic/timing-label refinements. No game-state injection or scripted demo animation was used.
- Learning comprehension and enjoyment remain untested with beginners. Ask the question above and observe actual role-card and route choices.
- Production deployment remains pending until PR merge and post-merge execution checks.

## Movement corrections

The blocker has a stopping radius at its engagement target, preventing repeated overshoot and direction reversal. Windup/recovery velocities are cleared. Rendered strides follow actual displacement rather than stale AI velocity, with a 2.2 Hz cadence cap for small characters.
