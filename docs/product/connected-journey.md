# One Connected Journey

The owner requested a playable whole rather than a separate mechanic demo. The current interaction contract is documented in [Experience consistency](experience-contract.md); the original connection below remains intact. This candidate combines the v23 playability changes and Juke Lab on the existing `feature/juke-lab` preview branch. Production is unchanged while browser QA remains pending.

## Player flow

| From | Action | Next |
| --- | --- | --- |
| `/` | Move during greeting, collect the ball and reach the first end zone. | The existing 1:1 possession introduces tackle/attempt/target rules. |
| 1:1 possession completed | #07 appears and invites Hodu to practice evading a committed tackle. | `juke.html`, with experienced lessons carried forward. |
| Evasion result: finish, tackle or timeout | “Meet the team” is the primary next action; “One more run” remains available. | `team.html`, where #07 acknowledges the actual evasion experience. |
| Team arrival | Meet teammates and watch/review position demonstrations. | One offensive play, then one defensive play. |
| Team practice complete | Choose one movement improvement. | Retry the actual first-snap setup and compare gain/time. |
| Growth comparison | Continue with #07. | Find right-forward space, receive the automatic pass and run. |
| Reception result | Teammate feedback, another receiving attempt or team replay. | Existing session progression remains available. |

The next-stage button in evasion appears after the existing 0.5-second contact hold. It does not require a win, three JUKEs, a quiz or a forced retry. The current chapter can be replayed without resetting earlier rule lessons. Keyboard Enter advances to the team from a completed connected attempt; the explicit replay button still retries. In `?lab=1`, Enter and the result UI retain the original isolated replay behavior.

The mechanics of evasion stay focused on timing. No downs, upgrades, score or season structure is added inside that chapter. Its measured timing does not imply that the older 1:1 or team movement parameters have become identical.

## Transfer contract

`story-flow.mjs` owns the handoff:

- Opening produces stage `juke`; a completed evasion produces stage `team`.
- Only recognized, actually acknowledged opening lessons transfer. Position/reception lessons are not silently marked complete.
- The evasion recap contains its actual final outcome, JUKE count, best combo, completed attempt count within this page visit, and game time. It does not grant team points or a movement upgrade.
- The first teammate greeting references successful JUKEs only when they occurred; otherwise it acknowledges facing defenders alone. The center, QB and Hodu are each introduced alongside their role card and demonstration. Failure never gets falsely described as a success.
- Transfers use session storage and a small validated URL fragment fallback. Fragments are not sent to the server. The current URL takes precedence over stale session data. Only recognized stages and fields survive validation; arbitrary destinations are never accepted.
- Old version-18 team handoffs remain readable. New handoffs use `schemaVersion: 1`, independent of product/build versions. Reloading an intermediate page retains the incoming handoff, not the current live match simulation. Permanent career saving is still outside scope.
- Navigation is guarded against duplicate clicks/frames. Returning via browser back restores a usable invitation/result rather than leaving the departure guard stuck.

Normal `/juke.html` now has an exit into the team. `/juke.html?lab=1` is the explicit isolated testing route; it has no progression button. Records distinguish the two contexts so their replay behavior is not compared as the same task.

## Validation

The original connection passed 206 tests. The current candidate passes 231; new coverage and pending review are recorded in the experience contract. Original connection coverage includes:

- Real movement from initial onboarding through evasion, team attack/defense, growth retry and successful reception at 15 and 60 FPS.
- Both an evasion tackle and a successful evasion run progress all the way to receiving.
- The actual opening controller navigates to the evasion page, carrying lessons even when storage writes fail.
- The actual evasion controller waits for a completed attempt, exposes onward progression after failure/success, prevents duplicate navigation and preserves isolated mode.
- The actual team renderer uses the transferred result and learning flags without awarding a stat increase.
- Malformed/stale data and blocked storage do not create an arbitrary redirect or block forward progress.

Model and DOM/GPU-stubbed scene tests are automated evidence of wiring, not a browser playthrough. Browser control remains unavailable in this session. Before promotion, use the preview root and inspect page transitions, mobile result-button visibility, back navigation, scene framing and audio. No beginner has yet evaluated the whole connected experience.
