# v23 — Full playability feedback response

Status: implemented for branch review; production remains v22 until integration. Browser visual QA and a new beginner pilot are outstanding. This document distinguishes the owner's supplied expert report from reproducible model checks.

## Feedback ledger

| Reported problem and evidence | Implemented response | Verification and remaining uncertainty |
| --- | --- | --- |
| Opening: 28.8 s elapsed / 3.8 s controlled; greeting button waits over 4 s. | Greeting begins with enabled movement after a 0.7 s shoe-tying beat. Dialogue moves out of the main play area. | Opening controller and real-scene integration tests verify movement during greeting. Our automatic-acknowledgement benchmark is not the expert's human reading time. |
| Picking up the ball requires another Enter acknowledgement. | Contact picks up the ball automatically and continues into running; held direction survives this transition. | Integration test checks ball ownership, visible carried ball, hidden ground ball and retained input. |
| 1:1: 41.5 s elapsed / 6.0 s controlled; holding up eventually scores. Hodu 6.2 vs defender 2.2. | Defender moves at 75% of Hodu's maximum speed, starts in front, and stays close on subsequent downs. Learned stop/restart transitions are shorter; first rules explanation remains user-paced. | Repeated straight runs exhaust four downs; an immediate wide route can score. No scripted mandatory loss. Current straight first contact is very quick (0.15 s); assess readability before promoting. |
| Tackler hidden by labels and result speech. | First 0.5 s after contact hides labels, counters and result overlays; camera targets both players. Then the result appears. | Scene/UI tests verify hiding and visible defender. Actual framing needs browser inspection. |
| Six simultaneous field labels. | During live movement hide start/measurement/home labels and duplicate status; retain relevant direction/target information. Measurement is a pre-play explanation. | Scene/UI checks verify bracket visibility before movement and its removal during movement. |
| Teammate invitation is spoken under HODU 13 and no teammate appears. | QB 07 walks into the scene and waves; invitation uses QB 07's name. | Real-geometry integration test checks the correct speaker and visible teammate. |
| Team attack: straight 4.9 vs dodge 5.1 yards; fixed #72 block is not readable. | A front defender makes the center lane risky. The active #72 block highlights an adjacent lane with a brief action cue. Nearby defenders pursue and telegraph tackles. | Scripted lane route scores; removing #72 while preserving the same input causes an early tackle. The supplied 4.9/5.1 numbers were not reproduced: our baseline route already scored. The principal added help is exposing the usable path. |
| Team control totals 11.9 s novice / 6.9 s avoiding. | Keep one offense and one defense; add one same-setup growth retry and then receiving. Do not insert frozen live coaching. | Complete movement-driven loops pass at 15/60 FPS. More play time or greater enjoyment has not been established in people. |
| Remaining-down HUD conflicts with mandatory one-play practice rotation. | Default practice HUD says one-play practice, then practice complete / switch roles. Result explains real possession continues when attempts remain. Ordinary full-match rules are preserved. | Controller/UI tests check practice copy and normal possession regressions. |
| Goal distance changes from 10 to 14 as Hodu starts behind the line. | Before and during the play, objective distance is measured from the line of scrimmage, not the moving runner. Stopped-play results show actual gain. | Regression check confirms 10 yards in formation, handoff/live and lateral movement behind the line. |
| Defense runner always goes to x=-2.8 and is slower than Hodu. | Practice runner reads Hodu's position, leans before committing to the opposite lane for 0.35 s, and runs at 3.85 vs Hodu 3.6. The player can intercept instead of winning a trailing footrace. | Left/right setups produce opposite cuts. With allied tacklers isolated, a trailing chase loses while a defender positioned ahead can stop the runner. This does not require every direct chase to fail: an already well-positioned defender may succeed. |
| Growth chooses +20% speed or quicker turning but immediately enters passing. | Save actual first-snap formation, retry it once with the upgrade, display actual before/after yards and running time, then enter receiving. No duplicate/ghost Hodu or extra reward. | Snapshot equality, no reward stacking, UI transition and full loops tested. Distance is not guaranteed to improve; a repeated blocked route still stops at the same point. |
| Pass instruction says forward; novice forward input fails three times, while right separation succeeds. | Start and live instruction explicitly point right-forward. Remove the generic forward attack arrow during receiving. Keep automatic throwing and assisted catch. | Following the indicated direction succeeds with base/speed/turn stats at 15 and 60 FPS. Holding up still fails, but is no longer the recommended instruction. |
| Pass failure gives no causal explanation. | Explain the actual reason, including blocker jersey when coverage prevents a throw. Show the recorded path and all players at the relevant coverage moment; misses/pressure show end positions. Keep review visible at least one second. | Recorded trace, synchronized actor snapshot, reason text and retry gate tested. There is no fabricated replay path. |
| Repeated failure offers no extra help. | From attempt 2, display a faint right-forward open-space ring, distinct from the yellow landing ring. Hide the open-space hint once the pass launches. | Renderer integration checks attempt number, position, forward-arrow suppression and retry transition. |

## Reproducible numbers

Run from the candidate root:

```sh
node --test tests/*.test.mjs
node scripts/playability-benchmark.mjs /path/to/v22-checkout
node scripts/playability-benchmark.mjs
```

Baseline is production commit `3d52f52325eed6c172ef1550d81b562255989586`. [Raw results](../validation/v23-playability.json) record both runs. The script uses fixed input at 60 FPS and immediately acknowledges available dialogue; it does not measure human reading, decision time, browser frame rate or load time. Team route comparisons begin at the ready marker. These numbers must not be presented as a repeat of the expert's session.

| Check | v22 model | v23 model |
| --- | ---: | ---: |
| First movement becomes available | 4.72 s | 0.70 s |
| Before first 1:1 live play: elapsed / controlled | 14.00 / 2.85 s | 10.08 / 3.33 s |
| Presentation time before first 1:1 play | 11.10 s | 6.73 s |
| Repeated straight 1:1 input | TD in 5 plays | Turnover after 4 plays |
| Team straight route | 5.80 yd | 0.74 yd |
| Scripted block-lane route | 50 yd, TD | 50 yd, TD |
| Same block-lane route after speed upgrade | 5.46 s vs base 6.50 s | 5.46 s vs base 6.50 s |
| Isolated defender starting behind carrier | Catches after 8.19 yd | Cannot catch; TD |
| Following right-forward receiving route | Throw and catch | Throw and catch |

The candidate's block-lane counterfactual yields **1.77 yd when #72 is removed**, versus **50 yd with #72**, using identical movement input. This establishes a mechanical contribution, not that a beginner notices or can exploit it. The speed parameter already worked in v22; v23 makes the comparison reachable. Its movement effect is not a new numerical buff.

## Validation status and release boundary

164 automated tests pass. Coverage includes actual model movement at 15/60 FPS, opening scene integration, team UI/controller integration at 1360×900 and 390×844 configurations, guided receiving, rules and contact regressions. Scene tests use real Three.js geometry with stubbed DOM/GPU; they do **not** establish rendered layout quality.

Browser control is unavailable in the current session, so desktop/mobile visual QA has not been completed for v23. Publish a review branch and draft PR with this limitation rather than claiming the release was visually played through. Production and All Deployments authentication remain unchanged.

Before promoting the preview:

1. Start at `/`, verify solo opening remains, and play all the way to receiving. `/team.html` intentionally skips the solo opening.
2. Inspect contact framing, #07's wave, live lane highlight, cut lean and touch controls at desktop and 390 px width.
3. Have beginners try without coaching. Compare straight vs discovered routes; observe whether quick contact feels legible or merely punishing.
4. Re-measure elapsed, controlled and reading time using the same session protocol as the expert review. Do not count a faster failure as improved engagement.
5. Ask why #72 helped, why the runner changed direction, what changed after growth, and why #07 could throw. Retune if these remain unclear.

No new players, extra coach model, mandatory quiz, full passing game or season are added in this revision.
