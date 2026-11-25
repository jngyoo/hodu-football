# INT-003 response — PR-A

Updated: 2026-11-25 (America/Los_Angeles)

Scope: [INT-003](../research/interviews/INT-003.md), owner-approved G2 copy, and I3-A1–I3-A6 only. Base: `main` at `47ae3ed`. The owner approved replacing the three D3 label expectations in the existing combined juke UI test; all other existing test assertions remain unchanged. No opponent renaming, route changes or gameplay tuning.

## Ledger

| ID | Status | Files | Change | Evidence |
| --- | --- | --- | --- | --- |
| [I3-A1] | Fixed; browser checks pending | `dist/journey.js`, `dist/experience.mjs`, `dist/locales/en.mjs`, [Phase 0](phase0-foundation.md) | Observe physical holds for readiness copy only; retain fresh-input movement. Pulse the control ring, clarify the offensive snap, and record `run_start`. | New controller tests cover real snap/transfer, held keyboard/pointer release, blur/hidden cleanup, key/button/Enter event source, rounding, single emission and reduced motion. |
| [I3-A2] | Fixed; browser checks pending | `dist/juke.js`, `dist/juke.html`, `dist/juke-model.mjs`, `dist/journey.js`, `dist/game.js`, `dist/team-match.mjs`, `dist/locales/en.mjs` | Apply approved labels and linked failure feedback; identify the defender in the two approved extra strings. | Existing D3 test passes with only its three approved expected strings changed; numbered English translations pass. Lab welcome/failure copy, D7, lab #54 “아직…”, story welcome and the existing game windup instruction remain intact. |
| [I3-A3] | Fixed; browser checks pending | `dist/experience.mjs`, `dist/juke.js`, `dist/journey.js` | Share a pure first-chance/direction rule and static teal ground arrow, consumed once per page session. | Tests cover alignment/sidelines, first/later attempts, lab, trial, receiving, later plays, defense, windup/lunge lifetime and 1.6-unit geometry. |
| [I3-A4] | Fixed; browser checks pending | `dist/juke.html`, `dist/juke.css`, `dist/juke.js`, `dist/locales/en.mjs` | Show the optional sound hint once when ready and sound is off; reuse the existing toggle. | Tests cover enabled/disabled sound, persisted exposure, blocked storage and no repeated hint within the page. Default-off behavior is unchanged. |
| [I3-A5] | Fixed; browser checks pending | `dist/team.html`, `dist/locales/en.mjs` | “이 원에 서면 플레이 시작” / “Stand here to start the play”. | Translation coverage passes. |
| [I3-A6] | Blocked | `dist/experience.mjs`, `dist/game.js`, `dist/juke.js`, `dist/journey.js` | Add opt-in contact disks; no collision behavior changes. Browser reproduction remains pending. | Debug-off allocation and supplied-radius tests pass. Local browser launch and server bind were denied by the execution environment. |

## Automated verification

- Before: `node --test tests/*.test.mjs` — 275 passed, 0 failed.
- After: the same command — 319 passed, 0 failed (44 new tests).
- `tests/experience.test.mjs` is byte-for-byte unchanged, including `held direction during transfer cannot trigger an unintended start`.
- Existing test edit: only the three expected D3 label strings in `[D1,D3,D4,D5,D6,L3] cue stages, side camera and retry-first zero-evasion result` (`tests/juke-ui.test.mjs`). Reason: owner-approved D3 label replacement.
- Protected files/constants and the entire team model apart from the approved CAST description remain unchanged. `git diff --check` passes.
- `via: key` denotes directional movement input, including the on-screen direction pad; button and Enter use their separate values. `waitSeconds` measures wall time from observed readiness to actual start, rounded to one decimal.

Tests and screenshots do not prove beginner understanding or enjoyment. A beginner pilot is still needed.

## Browser verification

Pending: 1280×720, 900×640 and 390×844 in Korean and English; offense/defense/receiving readiness with and without held input; three evasion labels; both arrows; sound hint; ready tag. Evidence belongs in [int-003-evidence](int-003-evidence/README.md).

The local process environment rejected the HTTP listener (`PermissionError: Operation not permitted`) and the automated Chrome launch (`SIGABRT`). An existing authenticated branch preview will be checked if available. Vercel configuration and authentication have not been changed.

## [I3-A6] Contact investigation

Confirmed source behavior; these are not browser reproduction results:

| Scene | Actual contact threshold | Debug disks |
| --- | --- | --- |
| Connected opening (`index.html`) | `dist/onboarding.mjs` uses `sweepHit(..., 1.5)` for attack and defense. It does not use the legacy actor radii. | 0.75 per participating player, so touching disks represent 1.5 center separation. |
| Legacy separate opening exercise | `dist/physics.mjs` sums each actor's radius: Hodu 1.1, blocker 1.0, defenders 1.02/1.03. | Each actor's actual radius. |
| Team | `BODY_DIAMETER = 1` is the combined center-distance threshold. | `BODY_DIAMETER / 2` per player. |
| Evasion | `m.config.collisionRadius` (default 1) is the combined swept-contact threshold. | Half that value per player. The additional `nearMargin` (default 0.45) is for JUKE classification, not tackle contact. |

`?debug=contact` creates translucent ground disks. Without it, the debug helper returns before allocating geometry. Disks do not affect input, simulation or contact. Decorative opening characters without a collision actor do not receive an invented radius.

Five rendered attempts per chapter and screenshots of any visual/contact mismatch are pending. INT-003's reported missed tackle has not been reproduced by this work yet.

Possible causes to investigate: character poses extending beyond the ground collision disk; perspective making bodies appear to overlap; different collision scales between chapters; confusing a near-miss/JUKE event with contact. These are hypotheses, not verified causes.

No correction is selected. After browser reproduction, options include:

1. Align visual contact cues/poses with the existing collision threshold. This preserves rules and movement; scene tests (`tests/game.test.mjs`, `tests/juke-ui.test.mjs`, `tests/journey.test.mjs`, `tests/experience.test.mjs`) and desktop/mobile visual evidence would need review. Existing model validation JSON should remain unchanged if simulation stays identical.
2. Revisit collision geometry/thresholds to match the visible bodies. This needs separate owner approval because PR-A protects those constants. Physics, onboarding, juke, team, experience, receiving and connected-journey tests, plus affected deterministic validation JSON, would need revalidation; do not change approved test expectations automatically.

## Remaining work

Finish the browser matrix and 15 contact attempts before treating visual acceptance or I3-A6 as complete. Opponent names/routes and broader learning changes remain outside PR-A.
