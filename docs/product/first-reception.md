# Stage 5 — First Connection with #07

## Experience

After the one-play-per-side 3:3 encounter and one movement upgrade with a same-formation comparison run, a brief teammate invitation asks Hodu to run without the ball. The existing six players remain. The center snaps to #07 and protects him; Hodu moves into right-forward space, away from defenders; the instruction names this direction explicitly. #07 throws automatically. A yellow ring marks the fixed receiving location. Nearby catches are automatic, and control continues into running without a button press or pause. End-of-play feedback distinguishes a pass from a handoff and credits the shared action.

The exercise begins 25 yards from the end zone so the new action has a short, attainable finish. A reception counts as a successful learning interaction even if Hodu is tackled afterward; a touchdown is not required to see the teammate response. The player can try another route or return to attack/defense practice, preserving the upgrade within the page session.

## Prototype tuning

- Throw when Hodu is 1–9 world units beyond the line, within the field, at least 2.3 units from each defender, with a clear lane for 0.18 seconds.
- #07 leads current movement by a 0.65-second flight. The destination remains fixed after release; the ball does not home in on Hodu.
- A 1.65-unit catch radius provides beginner assistance. A receiver who leaves that area can miss. A defender immediately on Hodu prevents the assisted reception.
- Defenders actively track Hodu; the edge defender pressures #07 when no longer blocked. After a catch, all defenders pursue Hodu.
- A 7-second read limit ends a practice attempt without a viable throw. This is a practice limit, not an NFL timing rule.
- Incompletion earns zero yards. Being caught with the ball, going out and reaching the end zone retain the core outcomes. Off-ball Hodu cannot score or be treated as the ball carrier.

All values are provisional tuning, not measured learning thresholds. One world unit equals 2.5 yards in this prototype.

## Implementation

`receiving.mjs` owns throw eligibility, immutable flight targets, arc and catch resolution. `team-match.mjs` integrates receiving with movement, actual blockers/defenders, contact, result and retry transitions. Normal full-match simulation remains separate. The renderer follows the actual ball owner and flight in both the field and minimap; there is no duplicate Hodu.

## Failure and scope

Missed pass: show incompletion and retry from the same practice formation. v23 records the actual route and shows a top-down review for at least one second. Coverage feedback uses the relevant defender number and a synchronized position snapshot; misses and pressure use end positions. From attempt 2, a faint open-space ring helps with the initial route and disappears when the pass launches. Coverage or QB pressure: explain how moving into space earlier can help. Leaving the route area: return to the practice setup. No upgrade stacks, no success is credited without catching, and failed attempts do not mark the reception lesson complete.

No interceptions, pass interference penalties, contested-catch controls, passing on defense, full playbook, season or durable career save are included. A teammate line introduces the action; no new character model is added. Next: beginner tests of ball visibility, open-space recognition and desire to try another route.
