# v20 position introduction

> Historical v20 specification. v21 retains position demonstrations but replaces the paused first attack with [short active practice and immediate growth](short-team-growth.md).

Before the first team play, user-paced cards introduce center with blocking, quarterback, then Hodu/running back. Each card highlights the actual cast in a short rendered demonstration and offers replay, previous and next. Enter activates the focused card action. The combined center/offensive-line card uses #72 to demonstrate the snap followed by blocking. The QB card names the center as the ball source. The final Hodu card explains tackle endings and continued possession when attempts remain, with an on-field arrow toward the opposing end zone. The same direction cue remains visible in offensive preparation and live play.

The first opponent possession introduces the current home practice roles in order: #72/DL, Hodu/LB, #07/S. The card explains the reduced-team role-switch convention. Formation offers a button to review the current side's introduction. Individual player cards remain selectable and use current practice-role labels and strengths.

Demonstrations modify rendered poses only. They pause simulation, readiness and match time, and require fresh direction input on return. Completion flags live in the existing session learning state and survive a match replay. Reload begins a fresh introduction.

Validation: 135 automated tests pass, including full match and training at 15/60 FPS, contact checks, introduction order, frozen actors/rules/time, previous/replay, first-defense triggers and review without progress loss. Browser verification is recorded in PR #5.

## Close-up and center follow-through

Introduction framing is tightened to six world units, with a closer 4.8-unit handoff view. Team play uses a closer 18-unit desktop / 20-unit narrow-screen camera and tracks Hodu laterally. The center starts moving to its blocking assignment immediately after the snap releases, continues during the handoff, and uses a contact pose with a live blocking label. A shared blocking update maintains contact and counts each engagement once. The QB card clarifies other ball carriers and the running-only scope of this practice.

## First coached attack

After readiness, the first offensive play pauses before the snap, after the QB receives it, and after Hodu receives the handoff. Each stop requires a click or Enter; ball, actors, match clock and rules remain frozen. Actual snap/handoff animation connects the stops, with highlighted players and a clear play-start cue.

The player then controls Hodu through a green lane beside #72's actual block. Other defenders wait and the block remains engaged during this explicitly labeled first exercise. Crossing the lane's far edge while the block is active earns an explanation; it does not score points or end the play. Continue releases the other defenders and resumes normal rules. Wrong routes never earn the success message. Skip is available, and an actual tackle or out-of-bounds ends the guide without stranding the match. Subsequent attacks, defense and growth trials use the uninterrupted flow. Session learning survives replay.

On both offenses, the quarterback moves diagonally behind and away from the carrier after the handoff, then turns to watch the runner. This is the selected running play's follow-through, not a universal QB rule. No passing controls are implemented.
