# INT-003 response — PR-A

Updated: 2026-11-25 (America/Los_Angeles)

Scope: [INT-003](../research/interviews/INT-003.md), owner-approved G2 copy, and I3-A1–I3-A6 only. Base: `main` at `47ae3ed`. The owner approved replacing the three D3 label expectations in the existing combined juke UI test; all other existing test assertions remain unchanged. No opponent renaming, route changes or gameplay tuning.

## Ledger

| ID | Status | Files | Change | Evidence |
| --- | --- | --- | --- | --- |
| [I3-A1] | Fixed | `dist/journey.js`, `dist/experience.mjs`, `dist/locales/en.mjs`, [Phase 0](phase0-foundation.md) | Observe physical holds for readiness copy only; retain fresh-input movement. Pulse the control ring, clarify the offensive snap, and record `run_start`. | New controller tests cover real snap/transfer, held keyboard/pointer release, blur/hidden cleanup, key/button/Enter event source, rounding, single emission and reduced motion. |
| [I3-A2] | Fixed | `dist/juke.js`, `dist/juke.html`, `dist/juke-model.mjs`, `dist/journey.js`, `dist/game.js`, `dist/team-match.mjs`, `dist/locales/en.mjs` | Apply approved labels and linked failure feedback; identify the defender in the two approved extra strings. | Existing D3 test passes with only its three approved expected strings changed; numbered English translations pass. Lab welcome/failure copy, D7, lab #54 “아직…”, story welcome and the existing game windup instruction remain intact. |
| [I3-A3] | Fixed | `dist/experience.mjs`, `dist/juke.js`, `dist/journey.js` | Share a pure first-chance/direction rule and static teal ground arrow, consumed once per page session. | Tests cover alignment/sidelines, first/later attempts, lab, trial, receiving, later plays, defense, windup/lunge lifetime and 1.6-unit geometry. |
| [I3-A4] | Fixed | `dist/juke.html`, `dist/juke.css`, `dist/juke.js`, `dist/locales/en.mjs` | Show the optional sound hint once when ready and sound is off; reuse the existing toggle. | English rendered hint, enable/dismiss, then toggle off/reload with no second hint verified. Korean ready view was visually checked earlier. Automated tests cover blocked storage and default-off behavior. |
| [I3-A5] | Fixed | `dist/team.html`, `dist/locales/en.mjs`, `dist/journey.js` | “이 원에 서면 플레이 시작” / “Stand here to start the play”; clamp this tag horizontally to a 12px viewport margin. | Browser QA found the receiving tag clipped at the right edge at 390px. The follow-up fixes its horizontal placement; DOM bounds fit at widths 1280, 900 and 390. The full-height mobile after-fix screenshot still needs recapture. |
| [I3-A6] | Not reproduced | `dist/experience.mjs`, `dist/game.js`, `dist/juke.js`, `dist/journey.js` | Opt-in contact disks; no collision behavior changes. | Five actual plays per chapter completed. No definite visible-contact/decision mismatch identified in this sample; representative results and contact disks saved. These captures are not frame-by-frame collision proof. |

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

Actual gameplay used the authenticated [branch preview](https://hodu-football-git-fix-int-003-input-cues-ppang.vercel.app/) and then the [immutable preview for `1b74e96`](https://hodu-football-evg5fewx1-ppang.vercel.app/). Early captures came from the branch before the A5 clamp; the latest preview includes it. The [evidence index](int-003-evidence/README.md) identifies files and limitations, and `manifest.json` records actual image dimensions. Seventy browser screenshots are saved; no simulated or reconstructed game screen is substituted.

| State / evidence | Korean | English |
| --- | --- | --- |
| Offense readiness, no held input | 1280×720, 900×640, 390×844 | 1280×720, 900×640, 390×844 |
| Defense readiness, no held input | All three requested sizes | All three requested sizes |
| Receiving readiness, no held input | Not captured | All three requested sizes |
| Offense readiness, held input | Keyboard at 900×640 | Physical direction-pad hold at 390×844 |
| Defense readiness, held input | Not captured | 1280×720 and 390×844; additional 900×506 capture |
| Receiving readiness, held input | Not captured | 1280×720 and 390×844; additional 900×506 capture |
| Evasion windup / imminent / lunge labels | All three states at all three requested sizes | All three states at all three requested sizes |
| First evasion arrow | Visible in label captures | Visible in label captures |
| First team arrow | 900×640 capture | Not separately captured |
| Sound hint | Earlier 900×640 visual observation, no saved Korean file | 1280×720 and 390×844; additional 900×506 capture |
| Team ready-circle tag | 900×640, 390×844 | All three requested sizes |
| Receiving tag after A5 fix | Not captured | 1280×720; partial 900×506 and 390×277 captures, plus measured horizontal bounds |

Rendered input checks:

- **Keyboard:** held Up through snap/transfer into readiness. The release-and-press-again sentence appeared while Hodu stayed waiting. Releasing changed the sentence to the normal start cue; a new direction press started the play. The Korean 900×640 held view is saved. English held defense and receiving states were also captured.
- **Mobile pad:** at 390×844, a physical pointer press began during the final pre-snap countdown and stayed held through transfer. The held sentence appeared. After release, a fresh physical pad press started the play; both the held view and subsequent result are saved. DOM-only `click()` was not used as evidence of pointerdown behavior.
- **Button and Enter:** the visible start button and Enter each started real plays. Exact exported `run_start` props remain unverified in the browser; controller tests verify the event fields and source values.
- **Sound:** the English hint's button enabled the shared sound control and hid the hint. After turning sound off and reloading, the hint stayed hidden.
- **A5 clipping:** before the fix, the English receiving tag extended off the 390px screen. With the fix, its measured bounds were 247.23–377.77px at viewport width 390, 457.41–604.69px at width 900, and 680.44–827.72px at width 1280. Capture dimensions revealed that two after-fix images were taken during viewport resizing; they are explicitly named and marked partial, not counted as full-size visual acceptance.
- No warning/error entries were returned for the three gameplay tabs when console logs were collected (`browser-console.json`). This is limited to captured logs, not a guarantee that no error could occur.

**Browser acceptance is incomplete.** Missing cells above, a full-height mobile after-fix tag image and rendered reduced-motion verification remain. The event export wait stalled and reset the browser connection; subsequent cleanup reported detached tabs. Local HTTP binding and automated Chrome launch had also failed earlier, so neither was substituted for rendered evidence. The static reduced-motion branch is covered by automated tests.

An English growth/result screen also displayed Korean dynamic text. This is outside I3-A1–A6 and was recorded without changing unrelated copy (`existing-growth-mixed-language-en-390.jpg`).

Vercel configuration and authentication were unchanged. Its existing GitHub integration created the preview after the authorized branch update. No manual deployment, production change, main push or merge was performed.

## [I3-A6] Contact investigation

Confirmed source behavior:

| Scene | Actual contact threshold | Debug disks |
| --- | --- | --- |
| Connected opening (`index.html`) | `dist/onboarding.mjs` uses `sweepHit(..., 1.5)` for attack and defense. It does not use the legacy actor radii. | 0.75 per participating player, so touching disks represent 1.5 center separation. |
| Legacy separate opening exercise | `dist/physics.mjs` sums each actor's radius: Hodu 1.1, blocker 1.0, defenders 1.02/1.03. | Each actor's actual radius. |
| Team | `BODY_DIAMETER = 1` is the combined center-distance threshold. | `BODY_DIAMETER / 2` per player. |
| Evasion | `m.config.collisionRadius` (default 1) is the combined swept-contact threshold. | Half that value per player. The additional `nearMargin` (default 0.45) is for JUKE classification, not tackle contact. |

`?debug=contact` creates translucent ground disks. Without it, the debug helper returns before allocating geometry. Disks do not affect input, simulation or contact. Decorative opening characters without a collision actor do not receive an invented radius.

Rendered attempts completed: **opening 5/5, evasion 5/5, team 5/5**. Each used real browser controls with `?debug=contact`.

| Chapter | Observed attempts | Saved evidence |
| --- | --- | --- |
| Opening | Four consecutive straight runs, then a fresh opening run: each ended in a tackle after 2.3 yards. The first drive's target remaining progressed 7.7 → 5.4 → 3.2 → 0.9 yards. | Attempts 1, 4 and 5. Attempts 2 and 3 were observed but not saved separately. Attempt 5 used 1470×724, outside the requested responsive sizes. |
| Evasion | Attempts 1, 2, 4 and 5: straight runs tackled at 15.2 yards. Attempt 3: alternating sideways movement, 137.5 yards and all three defenders passed. | Five result frames at 900×640. |
| Team | First two forward runs gained 6.9 yards each, with the second crossing the first-down target. The next three starts without steering lost 3.7 yards each. | Five result frames, one at 900×640 and four at 390×844. |

Neither reported mismatch was clearly reproduced in these attempts. This is **Not reproduced in this sample**, not a finding that INT-003 was mistaken or that all contacts are correct. Result screenshots and intermittent observation cannot resolve a single-frame swept collision or every pose/perspective combination. No mismatch screenshot is claimed.

Possible causes to investigate: character poses extending beyond the ground collision disk; perspective making bodies appear to overlap; different collision scales between chapters; confusing a near-miss/JUKE event with contact. These are hypotheses, not verified causes.

No physics correction is selected. If a mismatch is reproduced later, options include:

| Option (not selected or implemented) | Tests to review | Validation JSON impact |
| --- | --- | --- |
| Align visual contact cues/poses with the existing threshold. Keep movement and collision unchanged. | `tests/game.test.mjs`, `tests/juke-ui.test.mjs`, `tests/journey.test.mjs`, `tests/experience.test.mjs`, plus rendered desktop/mobile checks. A character-geometry edit would separately need approval because `dist/characters.mjs` is protected. | No expected numeric change to `docs/validation/juke-benchmark.json`, `experience-choices.json`, `v23-playability.json`, `v25-before.json` or `v25-after.json`; compare deterministic results and preserve these historical files. |
| Revisit collision geometry/thresholds to match visible bodies, only after reproducing a mismatch and obtaining separate approval. | `tests/physics.test.mjs`, `tests/onboarding.test.mjs`, `tests/juke.test.mjs`, `tests/team-match.test.mjs`, `tests/team-choice.test.mjs`, `tests/receiving.test.mjs`, `tests/short-team-growth.test.mjs`, `tests/connected-journey.test.mjs`, `tests/experience.test.mjs`, and scene tests. Approved behavior/test changes need another decision. | Evasion changes affect the measurements represented by `juke-benchmark.json`; team changes affect `experience-choices.json` and the historical `v25-before.json`/`v25-after.json` comparisons; opening/team changes affect `v23-playability.json`. Run the corresponding benchmark scripts and retain the historical JSON; any new baseline requires approval. |

## Remaining work

Keep PR #17 in draft. Complete the missing browser cells, recapture the two after-fix tag views at the exact target dimensions, check rendered reduced motion, and export real `run_start` events when the browser connection works. A frame-by-frame contact recording would be needed to diagnose a specific mismatch beyond this sample. No approval question is pending; protected gameplay rules need no change for this PR. Opponent names/routes and broader learning changes remain outside PR-A.
