# v20 position introduction

Before the first team play, user-paced cards introduce center, quarterback, Hodu/running back, then offensive line. Each card highlights the actual cast in a short rendered demonstration and offers replay, previous and next. Enter activates the focused card action. The center and offensive-line cards use the same #72 player, who now supplies the visible snap from the line and then blocks.

The first opponent possession introduces the current home practice roles in order: #72/DL, Hodu/LB, #07/S. The card explains the reduced-team role-switch convention. Formation offers a button to review the current side's introduction. Individual player cards remain selectable and use current practice-role labels and strengths.

Demonstrations modify rendered poses only. They pause simulation, readiness and match time, and require fresh direction input on return. Completion flags live in the existing session learning state and survive a match replay. Reload begins a fresh introduction.

Validation: 127 automated tests pass, including full match and training at 15/60 FPS, contact checks, introduction order, frozen actors/rules/time, previous/replay, first-defense triggers and review without progress loss. Desktop and 390×844 browser checks confirmed the offense cards, Enter progression and playable return. Final defense/browser verification is recorded in PR #5.
