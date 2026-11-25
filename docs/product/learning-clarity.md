# Learning clarity [L1–L4]

Updated: 2026-11-24 (America/Los_Angeles)
Visual baseline: `c8ec61e` on `feat/sound`. Branch: `fix/learning-clarity-v2`.
Latest committed sound base preserved: `cec0ee6`.
Preview: https://hodu-football-git-fix-learning-clarity-v2-ppang.vercel.app/
PR: https://github.com/jngyoo/hodu-football/pull/13 (base: `feat/sound`).

## Changes

| ID | Reproduced issue | Change | Evidence |
| --- | --- | --- | --- |
| L1 | A completed first down retained the previous blue start and yellow target; nearly adjacent spots could look like one line. | Hide the completed yellow target, place the blue next-start line at the retained ball spot, then measure and reveal the next target. Rule coordinates and renewal timing are unchanged. | `learning-clarity-evidence/before-first-down.png`, `after-first-down.png`, `after-new-target.png`; renewal and exact-overlap regression tests. |
| L2 | The first lesson equated being caught with a tackle; role help also described mere touching. | Define tackling as holding the ball carrier to halt progress or bring them down. Align the rule intro, role cards, standalone defense prompt and recap; explicitly identify the drill's simplified contact behavior. | `before-tackle.png`, `after-tackle.png`, `after-hodu-mobile.png`; existing copy assertions updated. |
| L3 | The evasion result emphasized elapsed seconds and the live HUD showed attempt count. | Display net forward yards during the story drill and put yards before defenders passed in results. Lateral movement adds no yards; retreat reduces the gain. Reuse `YARD` from the existing rules module. Put the growth distance comparison above the secondary time explanation. | `before-juke-result.png`, `after-juke-result.png`; movement-driven forward/sideways/retreat regression test. |
| L4 | The position card used six text sizes and several distinct colors. | Three text sizes (24/15/12 px desktop, 22/14/12 px mobile) and two informational text colors. Name/role precedes the main action, then dialogue and explanation. Keep every lesson and the existing demonstration viewport. | `before-position-intro.png`, `after-position-intro.png`, `after-position-900.png`, `after-position-mobile.png`; computed styles inspected in the browser. |

Tackle wording follows the NFL definition in Rule 3, Section 34: holding a runner to halt their advance or bring them to the ground. Reference: https://static.www.nfl.com/image/upload/fl_attachment/league/tqivdkzt9mu6wdgsh1ku.pdf . This is a wording change, not a new tackle simulation.

## Validation

- Before: 264/264 Node tests passed. After: 266/266 passed, including after merging the latest sound branch (`learning-clarity-evidence/tests.txt`).
- Deployed runtime `b1a4015`: continuously played opening → first tackle → first down → renewed target → touchdown → evasion → all three offensive role cards. No loading stall on this path; captured error log empty. Screenshot and DOM/style evidence: `learning-clarity-evidence/preview-*`. The subsequent evidence-only commit does not change `dist/`.
- Native browser: first touchdown, first tackle, first down, renewal and second touchdown; evasion failure/retry choice and all three offensive position introductions.
- Confirmed pure lateral movement displays `0야드 전진`; a stopped run displays forward yards before defenders passed.
- Position cards inspected at 1280×720, 900×640 and 390×844. Mobile next-player buttons work. Small cards retain their existing internal scroll; all content remains available. Desktop 1280×720 first card fits without scrolling.
- Browser error log returned no entries for the verified scenes. This is the browser connector's captured log, not a standalone Playwright pageerror listener.
- Existing programmatic full-story success/failure paths, physics, receiving, sound and rules tests remain green. This iteration does not claim a new native full seven-chapter playthrough at every resolution.
- The L1–L4 diff against `cec0ee6` does not change `rules.mjs`, collision/defender models, tuning, art assets or audio files.

## Notes

A local tab stalled once at the loading screen when transitioning into evasion. Its captured error log was empty. A fresh tab loaded and played correctly, and the continuous deployed preview path did not reproduce it. No speculative loader change was made.

Concurrent audio edits and a branch switch appeared in the original checkout after the initial clean-tree check. These four changes were isolated into a separate Git worktree. Once the sound edits were committed on `feat/sound`, that branch was merged unchanged through `cec0ee6`, so this preview preserves the latest sound adjustments. No uncommitted work was included.

The isolated `?lab=1` experiment keeps its timing telemetry. The story evasion course uses the existing world-to-yard scale without resizing the course. Native screenshots are from real-time input and are scene comparisons, not pixel-identical deterministic captures.

Rollback for L1–L4 while retaining the latest sound: `git switch --detach cec0ee6`. The separate `pre-sound` tag remains the pre-audio baseline. Production is not deployed by this branch.
