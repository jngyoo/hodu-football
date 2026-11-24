# Onboarding review follow-up — U1–U9

Owner feedback: nine issues from the onboarding preview, including touch controls, crossing actors, numbered teammates, the gap between defenders, unclear results, small role demonstrations, and premature possession changes.

Baseline for this follow-up: `95f853e293ad436a33bd450de95695d411c2c3d1`. Branch: `fix/onboarding-flow`. Main remains `9d2af2d`; no production deployment, force push, dependency, art, sound, shared physics, or `rules.mjs` change. The owner previously waived the backup tag.

The owner's U8–U9 feedback supersedes the earlier C1–C3 one-play rotation convention. The team controller now uses the existing possession engine to continue downs and first downs, then completes one possession per side before growth. Learning is not inferred from finishing the sequence.

## Item ledger

| ID | Status | Files | Change | Evidence |
| --- | --- | --- | --- | --- |
| U1 | Fixed | `style.css`, `experience.css` | Limit the touch pad to its actual width; greeting dialogue reserves a separate lane. | [390px opening](onboarding-review-evidence/U1-opening-390.jpg). Pad x=16–158, dialogue x=160–378; no intersection. |
| U2 | Fixed | `onboarding.mjs`, onboarding tests | Hodu walks around the opponent when returning to the start. Same endpoints and duration. | Continuous trajectory regression asserts at least 1.65 world units between bodies throughout the transition; native transition also exercised. A still image is not per-frame collision proof. |
| U3 | Fixed | `onboarding.mjs`, `juke.js/html`, `journey.js`, `team-match.mjs`, `team.html` | Introduce Bori (보리), use his name throughout invitations, play, growth, passing and recap. Jersey #7 remains an identifier. | [Bori and handoff](onboarding-review-evidence/U3-U7-quarterback-390.jpg), [recap](onboarding-review-evidence/U3-U9-recap-900.jpg), exact introduction assertions. |
| U4 | Fixed | `juke.js/css`, `experience.mjs`, juke UI tests | Between encounters, show the next defender and Hodu together, with one forward instruction naming the next defender. Keep instruction below the header and above the defender. Encounter tuning is unchanged. | [Next 21](onboarding-review-evidence/U4-next-defender-final-390.jpg), [next 54](onboarding-review-evidence/U4-next-54-final-390.jpg); presentation tests at three widths. |
| U5 | Fixed | `juke-model.mjs`, `juke.js/html/css` | Explain the event and next action in plain language. Display “수비 N/3명 통과 · 달린 시간 …”; the ring/line legend explains what the defender aimed at. Detailed near-miss telemetry and isolated lab remain. | [Zero-evasion result](onboarding-review-evidence/U5-result-390.jpg), [completed run](onboarding-review-evidence/U5-completed-run-390.jpg); failure result scrollHeight=clientHeight=212, both buttons inside the viewport. |
| U6 | Fixed | `position-intro.mjs`, `journey.js`, `team-match.mjs`, `team.html` | Introduce Mond (몬드) as the person playing center today; use teammate names instead of equating jersey numbers with positions. Preserve jersey textures and defensive role switching. | [Mond card](onboarding-review-evidence/U6-U7-center-390.jpg), role-order and role-switch regressions. |
| U7 | Fixed | `position-demo.mjs`, `experience.css` | Use the blank area under the header for the role demonstration. Keep all card content and replay/navigation controls. | [390×844](onboarding-review-evidence/U6-U7-center-390.jpg), [1280×800](onboarding-review-evidence/U6-U7-center-1280.jpg); 900×640 checked in the native browser, but its cropped screenshot is omitted. Mobile demo viewport is about 246px high, versus about 163px with the former offset. |
| U8 | Fixed | `team-match.mjs`, `journey.js` | Replace the hypothetical “상대의 2번째 시도” explanation with who keeps the ball, remaining chances, and “계속 수비하기”. The button actually continues defense from the stopping spot. | [900px tackle result](onboarding-review-evidence/U8-defense-continues-900.jpg), [390px result](onboarding-review-evidence/U8-defense-continues-390.jpg); native tackle and next defensive formation verified. |
| U9 | Fixed | `team-match.mjs`, `journey.js`, `experience.mjs`, `team.html`, flow tests | Keep possession after tackles, replenish four chances after reaching the target, rotate after score/turnover, and wait for input after each result. Preserve growth's actual first-snap comparison and passing. | [Attack continues](onboarding-review-evidence/U9-attack-continues-390.jpg), [first down](onboarding-review-evidence/U9-first-down-900.jpg), [fourth-attempt turnover](onboarding-review-evidence/U9-four-attempt-turnover-900.jpg); full movement-driven journey tests at 15/60 FPS. |

All nine issues were reproduced from the supplied screenshots and relevant source/controller behavior before editing. No speculative unrelated fixes were made.

## Validation

- Before: **248/248 tests passed**. After: **254/254 tests passed**. See [final test log](onboarding-review-evidence/tests-final.txt). No baseline failures were repaired.
- Additional coverage checks noncrossing lineup paths, the next defender, usable mobile demo viewport, continued possession, four unsuccessful attempts, first-down refill, near-end-zone formation bounds, and preservation of the first-play growth baseline.
- Existing #91 0.2-second response and unchanged #21/#54 timing/outcome regressions pass. No evasion timing or movement tuning changed in this follow-up.
- Native authenticated preview path: opening → first touchdown → four tackles → evasion failure/retry → all role cards → ten offensive plays including multiple first downs and a touchdown → defense → growth comparison → automatic catch/run → first-day recap. A separate fresh run verified four unsuccessful team attacks → turnover → Hodu tackle → second defensive attempt.
- A fresh final-preview evasion run also completed all three defenders; both next-defender cues and the completion result were checked.
- Component checks cover 390×844, 900×640 and 1280×800. Touch buttons were used in the opening and team preparation; keyboard input was also used. Captured browser error logs were empty in the checked tabs.
- The long walkthrough loaded the U1/U2 opening commit, then the newer team controller. Final camera and wording corrections were checked separately on fresh preview pages. This is not a claim that every route/viewport combination was replayed at one final SHA.

### Original V1–V6 acceptance status

| Check | Result and limit |
| --- | --- |
| V1 | Partial. U1 DOM rectangles, result button bounds, role card/demonstration bounds, renderer projection assertions, and targeted screenshots checked. The original complete per-frame overlap matrix is still pending. |
| V2 | Passed for changed follow-up text in tests and exercised scenes. Earlier explicitly retained lab/celebration vocabulary remains; no claim of removing every occurrence of the original residual-word list. |
| V3 | Native end-to-end flow and 15/60 FPS controller paths passed; captured browser errors were zero. A Playwright `pageerror` listener was not available. |
| V4 | Existing deterministic five-cadence 0.2-second response test and #21/#54 comparisons passed. Browser clock-based timing trials remain pending. |
| V5 | Partial. Source scope audit and targeted before/after review against owner screenshots; no complete paired screenshot regression suite. |
| V6 | Feature branch pushed, Vercel previews succeeded, native preview walkthrough reached the recap. The exact Playwright matrix remains blocked. |

Playwright Chromium launch was attempted again and failed before opening a page: macOS `MachPortRendezvousServer` permission denied (1100), SIGTRAP. The connected native browser can play and inspect the game but does not expose `page.clock`. Therefore the requested two-path × three-resolution `clock.install/runFor` matrix is **not complete**. No authentication/security settings were changed to work around it.

## Observed, left unchanged

- The compact team HUD rounds remaining yards upward, while the detailed result uses one decimal; e.g. 4 yards versus 3.1 yards. This predates the follow-up.
- At 900×640, long role cards may require scrolling to their bottom actions. The 11-player context is visible at the top and the demo remains large.
- Existing practice conventions remain: new possessions start at midfield, the same six players switch roles, and the receiving drill is separate. This is still reduced-team practice, not a full football simulation.
- No growth ghost, defensive retry feature, tone overhaul, new assets or physics/tuning changes were added. Longer possession flow still needs a beginner playtest to assess comprehension and pacing.

## Review and recovery

[Preview](https://hodu-football-git-fix-onboarding-flow-ppang.vercel.app/) · [Draft PR #11](https://github.com/jngyoo/hodu-football/pull/11)

The clean follow-up checkout is `hodu-onboarding-review`; earlier checkouts and their staged QA files were preserved. To inspect the pre-follow-up version from a clean checkout: `git switch --detach 95f853e293ad436a33bd450de95695d411c2c3d1`. Return with `git switch fix/onboarding-flow`. Production is unaffected unless the owner elects to merge.

Owner decisions: review/merge the draft PR after considering the validation limits; decide separately whether to address the observations outside U1–U9.
