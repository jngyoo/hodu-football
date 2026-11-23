# v20 position introduction

Before the first team play, user-paced cards introduce center with blocking, quarterback, then Hodu/running back. Each card highlights the actual cast in a short rendered demonstration and offers replay, previous and next. Enter activates the focused card action. The combined center/offensive-line card uses #72 to demonstrate the snap followed by blocking. The QB card names the center as the ball source. The final Hodu card explains tackle endings and continued possession when attempts remain, with an on-field arrow toward the opposing end zone. The same direction cue remains visible in offensive preparation and live play.

The first opponent possession introduces the current home practice roles in order: #72/DL, Hodu/LB, #07/S. The card explains the reduced-team role-switch convention. Formation offers a button to review the current side's introduction. Individual player cards remain selectable and use current practice-role labels and strengths.

Demonstrations modify rendered poses only. They pause simulation, readiness and match time, and require fresh direction input on return. Completion flags live in the existing session learning state and survive a match replay. Reload begins a fresh introduction.

Validation: 127 automated tests pass, including full match and training at 15/60 FPS, contact checks, introduction order, frozen actors/rules/time, previous/replay, first-defense triggers and review without progress loss. Desktop and 390×844 browser checks confirmed the offense cards, Enter progression and playable return. Final defense/browser verification is recorded in PR #5.

## Close-up and center follow-through

Introduction framing is tightened to six world units, with a closer 4.8-unit handoff view. Team play uses a closer 18-unit desktop / 20-unit narrow-screen camera and tracks Hodu laterally. The center starts moving to its blocking assignment immediately after the snap releases, continues during the handoff, and uses a contact pose with a live blocking label. A shared blocking update maintains contact and counts each engagement once. The QB card clarifies other ball carriers and the running-only scope of this practice.
