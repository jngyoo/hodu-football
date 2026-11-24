# v25 — Visible recovery, understandable teammates, consequential routes

This updates the connected candidate on `feature/juke-lab` / PR #9. Production remains v22. Start at the preview root to retain solo introduction, evasion, team practice, growth and receiving.

## Feedback and implementation

| Report | Verified cause | Change |
| --- | --- | --- |
| A missed defender collapses and disappears | The rig pivots at its feet. A 1.45-radian body rotation plus a -1 local Y offset pushes geometry below the field; the pose also persists in `done`. | Shared recovery pose uses transformed Three.js bounds to keep the body above grass. It falls, rises during recovery and stands in `done`; no mesh removal. Team missed tackles use the same grounded pose. |
| 07 and 72 appear without context | Arrival copy references both numbers before explaining either player. | Introduce one visible speaker at a time: quarterback and ball transfer, then jersey 7; center and blocking, then jersey 72; opponent last. Frame the speaker above the dialogue on narrow and wide screens. Earlier invitations use roles instead of unexplained numbers. |
| A single bypass makes scoring trivial | The same left block route reaches the end zone without responding to the deep defender. | Deep defense intercepts the projected route. Pursuit speeds vary; the nearest defenders track throughout windup and commit only when lunging. A clear block lane still earns yards, but the player must evade the next challenge to score. |
| Once behind on defense, Hodu cannot catch up | Carrier speed 3.85 exceeds Hodu's 3.6. | Carrier runs at 3.35 and slows to 2.7 while cutting; Hodu can recover. Show the carrier and a blue interception marker ahead of it. Immediate versus delayed reactions concede different yardage. |

Base lateral reversal now takes about 0.4 seconds instead of 0.8; turn training reduces it to about 0.2 seconds. Speed training remains 9 to 10.8 yards/second. Defender difficulty does not scale up with training. Receiving and full-match possession rules retain their dedicated logic.

## Repeatable movement comparison

Run `node scripts/team-choice-benchmark.mjs`. The same deterministic policies were run against v24 (`2d78cef`) and v25 at 60 FPS. These are simulations, not human performance measurements. The supplied screenshot alone does not establish which route the owner took. In particular, straight running already failed in v24; the reproduced trivial touchdown was the block lane.

| Input policy | v24 | v25 |
| --- | --- | --- |
| Straight attack | Tackle, 0.74 yd | Tackle, 2.73 yd |
| Follow left block lane, no second dodge | Touchdown, 50 yd | Tackle after first down, 10.28 yd |
| Same lane, dodge away when safety commits | Touchdown, 50 yd | Touchdown, 50 yd |
| Speed-trained lane | Touchdown, 50 yd | Tackle after first down, 12.66 yd |
| Immediate defensive pursuit | Hodu tackle, 3.65 yd conceded | Hodu tackle, 2.49 yd conceded |
| Wait 1.2 seconds, then pursue | Opponent touchdown | Hodu tackle, 12.38 yd conceded |
| No defensive input | Opponent touchdown | Opponent touchdown |

Raw outputs: [before](../validation/v25-before.json), [after](../validation/v25-after.json). The policies intentionally isolate choices; frame counts are not beginner reaction times. A left-only or right-only route also ends in a tackle in v25.

## Verification and remaining review

215 automated tests pass. Coverage includes grounded real-rig geometry across recovery, continued mesh visibility, speaker isolation and portrait projection above the dialogue at desktop/mobile widths, aim tracking versus committed direction, decision outcomes at 15/60/120 FPS, and the connected journey through both growth choices and receiving. UI tests use real Three.js geometry with DOM/GPU stubs.

Actual rendered desktop/mobile browser QA could not be performed in this session because browser control was unavailable. Verify the recovery appearance, portrait layout, readable windup and blue defensive marker on the authenticated preview. Playtest whether people can explain their tackle, deliberately change their route, and choose another run. Enjoyment, beginner comprehension and device performance are not established by these tests.

The evasion reward/slow-motion experiment remains intact. This change does not implement seasons, additional athletes or a new coach character.
