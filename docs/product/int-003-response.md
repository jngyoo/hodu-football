# INT-003 response — PR-A

Updated: 2026-11-25 (America/Los_Angeles)

Scope: [INT-003](../research/interviews/INT-003.md), owner-approved G2 copy, and I3-A1–I3-A6 only. Base: `main` at `47ae3ed`. The owner approved replacing the three D3 label expectations in the existing combined juke UI test; all other existing test assertions remain unchanged. No opponent renaming, route changes or gameplay tuning.

## Ledger

| ID | Status | Files | Change | Evidence |
| --- | --- | --- | --- | --- |
| [I3-A1] | Fixed | `dist/journey.js`, `dist/experience.mjs`, `dist/locales/en.mjs`, [Phase 0](phase0-foundation.md) | Observe physical holds for readiness copy only; retain fresh-input movement. Pulse the control ring, clarify the offensive snap, and record `run_start`. | New controller tests cover real snap/transfer, held keyboard/pointer release, blur/hidden cleanup, key/button/Enter event source, rounding, single emission and reduced motion. |
| [I3-A2] | Fixed | `dist/juke.js`, `dist/juke.html`, `dist/juke-model.mjs`, `dist/journey.js`, `dist/game.js`, `dist/team-match.mjs`, `dist/locales/en.mjs` | Apply approved labels and linked failure feedback; identify the defender in the two approved extra strings. | Existing D3 test passes with only its three approved expected strings changed; numbered English translations pass. Lab welcome/failure copy, D7, lab #54 “아직…”, story welcome and the existing game windup instruction remain intact. |
| [I3-A3] | Fixed | `dist/experience.mjs`, `dist/juke.js`, `dist/journey.js` | Share a pure first-chance/direction rule and static teal ground arrow, consumed once per page session. | Tests cover alignment/sidelines, first/later attempts, lab, trial, receiving, later plays, defense, windup/lunge lifetime and 1.6-unit geometry. |
| [I3-A4] | Fixed | `dist/juke.html`, `dist/juke.css`, `dist/juke.js`, `dist/locales/en.mjs` | Show the optional sound hint once when ready and sound is off; reuse the existing toggle. | Tests cover enabled/disabled sound, persisted exposure, blocked storage and no repeated hint within the page. Default-off behavior is unchanged. The Korean ready view was visually checked at 900×640 on the branch preview. |
| [I3-A5] | Fixed | `dist/team.html`, `dist/locales/en.mjs` | “이 원에 서면 플레이 시작” / “Stand here to start the play”. | Translation coverage passes. |
| [I3-A6] | Blocked | `dist/experience.mjs`, `dist/game.js`, `dist/juke.js`, `dist/journey.js` | Add opt-in contact disks; no collision behavior changes. Browser reproduction remains pending. | Debug-off allocation and supplied-radius tests pass. Local browser launch and server bind were denied by the execution environment. |

“Fixed” records implementation and automated coverage. It does not mark the incomplete browser acceptance checks below as passed.

## Automated verification

- Before: `node --test tests/*.test.mjs` — 275 passed, 0 failed.
- After: the same command — 320 passed, 0 failed (45 new tests).
- `tests/experience.test.mjs` is byte-for-byte unchanged, including `held direction during transfer cannot trigger an unintended start`.
- Existing test edit: only the three expected D3 label strings in `[D1,D3,D4,D5,D6,L3] cue stages, side camera and retry-first zero-evasion result` (`tests/juke-ui.test.mjs`). Reason: owner-approved D3 label replacement.
- Protected files/constants and the entire team model apart from the approved CAST description remain unchanged. `git diff --check` passes.
- `via: key` denotes directional movement input, including the on-screen direction pad; button and Enter use their separate values. `waitSeconds` measures wall time from observed readiness to actual start, rounded to one decimal.

Tests and screenshots do not prove beginner understanding or enjoyment. A beginner pilot is still needed.

## Browser verification

The authenticated [PR #17 branch preview](https://hodu-football-git-fix-int-003-input-cues-ppang.vercel.app/juke.html?lang=ko) loaded successfully. At **900×640, Korean**, the ready screen showed the unchanged story instruction and the new sound sentence/button below the start action, with no visible clipping in that captured frame. This confirms that one view only; the hint button was not exercised in the rendered browser.

| Viewport | Korean | English |
| --- | --- | --- |
| 1280×720 | Not completed | Not completed |
| 900×640 | Sound-hint ready view only | Not completed |
| 390×844 | Not completed | Not completed |

Still unverified in a rendered browser: offense/defense/receiving readiness with and without held input; the three timed evasion labels; both arrows; sound-hint dismissal/persistence; the ready tag; reduced motion; keyboard and mobile-pad hold → release → press through transfer. The DOM/GPU controller tests cover input transitions, but are not browser evidence.

A browser screenshot was displayed in the chat, but exporting it to the requested evidence directory did not complete. [The evidence index](int-003-evidence/README.md) records this gap; no substitute or invented screenshot is committed.

The local process environment rejected the HTTP listener (`PermissionError: Operation not permitted`) and the automated Chrome launch (`SIGABRT`). The connected browser opened the preview, but the separate screenshot export workflow stalled and was interrupted; its supporting connection then became unavailable. Preview access itself worked. The requested browser run remains incomplete. Vercel configuration and authentication were unchanged; the existing GitHub integration produced the branch preview automatically after the authorized branch push. No manual deployment or production change was requested or performed.

## [I3-A6] Contact investigation

Confirmed source behavior; these are not browser reproduction results:

| Scene | Actual contact threshold | Debug disks |
| --- | --- | --- |
| Connected opening (`index.html`) | `dist/onboarding.mjs` uses `sweepHit(..., 1.5)` for attack and defense. It does not use the legacy actor radii. | 0.75 per participating player, so touching disks represent 1.5 center separation. |
| Legacy separate opening exercise | `dist/physics.mjs` sums each actor's radius: Hodu 1.1, blocker 1.0, defenders 1.02/1.03. | Each actor's actual radius. |
| Team | `BODY_DIAMETER = 1` is the combined center-distance threshold. | `BODY_DIAMETER / 2` per player. |
| Evasion | `m.config.collisionRadius` (default 1) is the combined swept-contact threshold. | Half that value per player. The additional `nearMargin` (default 0.45) is for JUKE classification, not tackle contact. |

`?debug=contact` creates translucent ground disks. Without it, the debug helper returns before allocating geometry. Disks do not affect input, simulation or contact. Decorative opening characters without a collision actor do not receive an invented radius.

Rendered contact attempts completed: **opening 0/5, evasion 0/5, team 0/5**. No contact-case screenshot was captured. Both reported cases—visible touch without a tackle, and a tackle before visible touch—remain **unverified**, not “Not reproduced”. INT-003's report cannot be resolved from these source checks or stubbed tests.

Possible causes to investigate: character poses extending beyond the ground collision disk; perspective making bodies appear to overlap; different collision scales between chapters; confusing a near-miss/JUKE event with contact. These are hypotheses, not verified causes.

No correction is selected. After browser reproduction, options include:

| Option (not selected or implemented) | Tests to review | Validation JSON impact |
| --- | --- | --- |
| Align visual contact cues/poses with the existing threshold. Keep movement and collision unchanged. | `tests/game.test.mjs`, `tests/juke-ui.test.mjs`, `tests/journey.test.mjs`, `tests/experience.test.mjs`, plus rendered desktop/mobile checks. A character-geometry edit would separately need approval because `dist/characters.mjs` is protected. | No expected numeric change to `docs/validation/juke-benchmark.json`, `experience-choices.json`, `v23-playability.json`, `v25-before.json` or `v25-after.json`; compare deterministic results and preserve these historical files. |
| Revisit collision geometry/thresholds to match visible bodies, only after reproducing a mismatch and obtaining separate approval. | `tests/physics.test.mjs`, `tests/onboarding.test.mjs`, `tests/juke.test.mjs`, `tests/team-match.test.mjs`, `tests/team-choice.test.mjs`, `tests/receiving.test.mjs`, `tests/short-team-growth.test.mjs`, `tests/connected-journey.test.mjs`, `tests/experience.test.mjs`, and scene tests. Approved behavior/test changes need another decision. | Evasion changes affect the measurements represented by `juke-benchmark.json`; team changes affect `experience-choices.json` and the historical `v25-before.json`/`v25-after.json` comparisons; opening/team changes affect `v23-playability.json`. Run the corresponding benchmark scripts and retain the historical JSON; any new baseline requires approval. |

## Remaining work

Finish the browser matrix and 15 contact attempts before treating visual acceptance or I3-A6 as complete. Opponent names/routes and broader learning changes remain outside PR-A.
