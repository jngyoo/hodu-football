# A consistent first-team experience

Status: connected development build promoted through PR #9 at the owner’s request. Production deployment does not establish the remaining visual or beginner-playtest acceptance criteria.

## Scope retained

The owner explicitly asked for consistency without removing content. The playable journey still includes solo movement and touchdown, the 1:1 possession and down rules, evasion practice, all offensive and defensive position cards and demonstrations, one team attack and defense, one growth choice, the actual same-formation retry/comparison, and automatic receiving. Replay, card review, previous-card navigation, sound controls and the isolated evasion lab remain available.

## Player-facing contract

| Question | Consistent answer |
| --- | --- |
| Where am I? | One seven-chapter vocabulary across pages. Local card and defender counts are labeled separately. An introduction cannot falsely highlight growth. |
| Who do I control? | Hodu throughout. A teal circle stays with Hodu even when the opponent has the ball. |
| Where is the ball? | A separate gold diamond follows possession/transfer. The status strip names the owner or indicates a demonstration/flight. |
| What should I do? | One fixed status strip gives the current goal and control availability. Review screens describe their current choice, not an instruction to keep running. |
| Can I act now? | Watching, preparation, transfer, paused practice and movement have explicit labels. Team practice pauses after the transfer until a fresh direction or the continue button. This is labeled a practice pause; the snap still starts the football play. |
| Can I stop? | A common pause/resume and information menu across pages. Opening information pauses simulation; closing it restores the previous pause state. |
| What did I learn about evasion? | Evasion and team practice share a 0.38-second ordinary windup, tracking until commitment, warning color, swept near-miss measurement, and JUKE/safe sound vocabulary. Confirmed near misses produce a 0.3-second slowdown at 0.35 scale. |

The isolated lab still supports its deliberate variations, including auto-forward and delayed rival timing. Team and solo fields retain their different physical scales and movement values; this change does not claim identical physics across every mode.

## Introductions, with all cards retained

Arrival now shows the center's personal greeting, complete center card and snap/block demonstration together. Next come the QB greeting/card/handoff and Hodu's greeting/card/run. The opponent then introduces the attack/defense exercise. There is no preliminary three-greeting sequence followed by another mandatory copy of those introductions.

All original card facts remain, including snap, handoff versus pass, blocking, tackle/next spot, end-zone direction, real 11v11 versus practice 3v3, and the reason the same cast practices defense. Defensive cards still precede the first defensive play. Reopening cards does not change possession, stats or learned lessons. Advancement remains the player's choice and never requires a win, quiz or deliberate failure.

## Readiness and response time

The previous input boundary cleared controls while defenders already moved. The new `awaitingRun` flag freezes the practice actors after ball transfer until the player deliberately continues. Holding an old direction through a transition cannot start the run. Pressing the button permits a genuine idle play afterwards; the opponent can still score if the player does nothing.

The first direct defender starts farther away; the deep defender commits at a distance compatible with the shared windup. Automated straight running now ends after about 1.19 simulation seconds instead of 0.73 in the preceding candidate. This is not a measured human reaction budget. The unlimited readiness pause permits inspection before movement. A fixed lane earns about 10.88 yards; responding to the deep defender can score. Speed training on that lane has a measurable benefit. Raw deterministic results: [experience-choices.json](../validation/experience-choices.json).

## Verification and acceptance

231 automated tests pass. They include real movement through the complete journey at 15/60 FPS, route comparisons at 15/60/120 FPS, preserved card content/ordering, frozen readiness and fresh input, pause behavior, independent possession/player markers, near-miss-only feedback, current-stage/current-choice labels, and old-link/storage migration. Scene tests use real Three.js geometry with DOM/GPU stubs. Static checks find no missing local imports or duplicate HTML IDs.

Rendered browser QA remains outstanding: the authorized browser-control tool was unavailable. Inspect the authenticated preview on desktop and phone for card scrolling, portrait framing, menu focus, sound, marker legibility and overlay overlap. Automated tests do not establish visual quality, beginner comprehension or enjoyment.

For the next beginner playtest, observe whether the player can identify Hodu, the ball, the current goal and why the play ended without prompting; whether evasion learning carries into team play; and whether the player voluntarily retries. Preserve the complete scope while fixing specific misunderstandings. Do not declare the milestone complete based only on passing tests.
