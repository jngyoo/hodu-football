# [A1-F12,V1-V6] Hodu onboarding flow review

Runtime: `2d347793c958634ea695dcad155e2c803365e313`. Baseline: `9d2af2dc90e87846fa39cce67b1b688b951a1561`.
Branch: `fix/onboarding-flow`. [Draft PR #11](https://github.com/jngyoo/hodu-football/pull/11). [Preview](https://hodu-football-git-fix-onboarding-flow-ppang.vercel.app/).

The owner waived the backup tag and authorized a new branch instead. No main update, merge, force push, production deployment, dependency addition, asset replacement or authentication change was performed. Rules, physics, shared evasion, character models and Vercel configuration have unchanged Git blob SHAs.

**Implementation is complete for reproduced items. The requested browser verification matrix is not complete. This is a draft PR, not a claim that V1-V6 all passed.**

## Item ledger

Runtime paths are under `dist/`. Tests are under `tests/`. Screenshot filenames link through the [evidence directory](onboarding-evidence/). Model/UI tests do not replace rendered browser tests.

| ID | Status | Files | Change / reproduction | Evidence |
|---|---|---|---|---|
| A1 | Fixed | experience.css / experience.mjs / game.js / juke.js / journey.js | 34px left goal chip during play; hide on results, encounters and modals; keep story/review cards. | experience tests; browser snapshots |
| A2 | Fixed | experience.mjs / game.js | Keep touchdown banner clear of the goal card. | A2-touchdown-900.jpg; A2-touchdown-390.jpg |
| A3 | Fixed | experience.css / game.js | Left compact result HUD; separate status; gain note 10px above dialogue. | A3-B4-first-tackle-390.jpg; recorded rectangle checks |
| A4 | Fixed | juke.js / juke.css / experience.mjs | Hide goal during encounter; connected result in lower third with review legend and both actions. | D4-D5-final-zero-result-900.jpg |
| A5 | Fixed | journey.js / journey.css / experience.css / experience.mjs | Frame all formation actors; separate blocker/path and start button/cue. Fix final mobile 21-tag overlap. | A5-mobile-clearance-390.jpg; A5-final-clearance-900.jpg; journey tests |
| A6 | Fixed | experience.css | Move first keyboard hint outside dialogue. | F1-A6-opening-900.jpg |
| B1 | Fixed | onboarding.mjs / game.js | Three Enter/click steps: yellow line + exact first dialogue; four chance chips + second dialogue; first-attempt button. | B1-distance-only-900.jpg; onboarding tests |
| B2 | Fixed | game.js | 공격 이어갈 목표 → 노란 목표선. | B1 screenshot; game tests |
| B3 | Fixed | experience.mjs | Play goal → 노란 선까지 · 4번 중 N번째. | experience tests; connected browser play |
| B4 | Fixed | learning.mjs | 잡히는 걸 '태클'이라고 해. 한 번의 시도가 끝나. 우리 공격은 계속돼. | A3-B4-first-tackle-390.jpg; onboarding tests |
| B5 | Fixed | learning.mjs / onboarding.mjs | Repeated short stops auto-advance after 0.5s contact + 1.2s toast; fourth stop also shows zero remaining before original turnover explanation. Manual skip retained. | B5-fourth-toast-final-900.jpg; onboarding tests |
| B6 | Fixed | game.js | Append 끝 구역이 10야드보다 가까우면, 이제 목표는 끝 구역! to shortened measurement. | game tests; no dedicated browser DOM capture |
| B7 | Fixed | onboarding.mjs / game.js | Chapters 1–3 use 끝 구역; first field chip ↑ 공을 들고 주황색 끝 구역까지. Later terminology retained. | game/onboarding tests; standalone browser play |
| C1 | Fixed | team.html / journey.js / journey.css | Keep four chips at practice result, first chip used. | C1-C2-result-900.jpg; journey tests |
| C2 | Fixed | team-match.mjs | Short stop explains real second attempt; retain original result and add Hodu practice transition. Defense uses opponent second attempt and transition to training. No false second attempt after scoring/first down. | C1-C2-result-900.jpg; team-match/journey tests |
| C3 | Fixed | journey.js | 1번째 시도 · 목표까지 10야드 (연습은 한 번씩 교대). | A5-final-clearance-900.jpg; journey tests |
| D1 | Fixed | juke.js | Story camera 17.05° to side and higher; lab camera unchanged. | juke-ui tests; before/after browser review |
| D2 | Fixed | juke-model.mjs | Story #91 only: 0.6s windup and existing 0.3s/0.35 slow motion. | 5/5 model evasions; #21/#54 exact baseline records in 30 cases |
| D3 | Fixed | juke.js | 준비… → 곧! in final 0.15s → 지금! | juke-ui tests; browser observations; no full frame trace |
| D4 | Fixed | juke.js / juke.css | Zero successes prioritizes retry and Enter; at least one success/finish keeps continue. Enable before focusing retry. | D4-D5-final-zero-result-900.jpg; D4-success-result-1280.jpg; Enter restart observed |
| D5 | Fixed | juke.js / juke-model.mjs | Connected result: 수비 N명 통과 · 아슬아슬 회피 N번 · N초, no duplicate finish statistics. | result screenshots; juke-ui tests |
| D6 | Fixed | juke.html / juke.js / juke.css | Requested kicker, headline and first instruction; keep second line. Lab welcome retained. | juke-ui tests; browser welcome |
| D7 | Fixed | juke.js | 아까 그 54번이야! 한 박자 늦게 와. 발을 봐! | source/UI checks; no dedicated brief-cue screenshot |
| E1 | Fixed | onboarding.mjs / index.html / practice.html / game.js / style.css / experience.mjs | Requested 54 dialogue, projected 54 · 상대 수비 head label, matching goal. | E1-opponent-900.jpg; onboarding/experience tests |
| E2 | Fixed | onboarding.mjs / game.js | 7번 · 우리 팀, requested invitation, turn toward camera using existing animation, contribution text. | E2-teammate-call-900.jpg |
| E3 | Fixed | position-intro.mjs / team-match.mjs / journey.js / game.js / team.html | Requested 7 greeting, 7번(쿼터백) in 72 copy; displayed/generated jersey 07 → 7. | position/journey tests; chapter 4 browser play |
| E4 | Fixed | journey.js | Requested 54 reintroduction names all three opponents; keep following 공격 한 번, 수비 한 번 sentence. | journey tests; chapter 4 browser play |
| E5 | Fixed | journey.js | 코치 → 7번 with requested growth invitation. | short-team-growth tests; chapter 6 browser play |
| E6 | Fixed | journey.js / journey.css | Requested pass transition at repositioning; reserve mobile space. | A5-E6-final-pass-formation-390.jpg |
| E7 | Fixed | team.html / journey.js / journey.css | Retain receiving_done actions; append six-lesson recap, callback, existing home link; focus without scrolling. | E7-final-recap-900.jpg; E7-final-recap-1280.jpg; E7-final-recap-390.jpg |
| F1 | Fixed; sparkle not reproduced | onboarding.mjs | Requested movement/bright-ball instruction. Existing glow already belongs only to field ball; no bench glow found, no art edit. | F1-A6-opening-900.jpg; source inspection |
| F2 | Fixed | onboarding.mjs | Preserve original memory; add separate Enter/click line: 공을 들고 끝 구역에 들어가면 '터치다운'. 6점이래! | F2-touchdown-memory-900.jpg; onboarding tests |
| F3 | Fixed | game.js | Opening and solo-defense Hodu ring use SIGNALS.player. | game tests; browser play |
| F4 | Fixed | journey.js | 91번이 54번에게 건네는 중 · 받자마자 막으러 출발! in defense only. | journey tests; defense browser play |
| F5 | Fixed | journey.js | Requested 54 direction/interception instruction; keep preceding sentence. | journey tests; defense DOM |
| F6 | Fixed | team-match.mjs / position-intro.mjs / journey.js / experience.mjs | 54번(공 든 상대) while carrying; 공 · 54번. Use 54번 while he is a defender to avoid a false ball-holder label. | journey/experience tests; residual scan |
| F7 | Fixed | journey.js | Add requested interception lesson after opponent touchdown; no retry feature. | F7-defense-loss-900.jpg; journey tests |
| F8 | Fixed | experience.mjs | 공을 받았어 · ↑ 끝 구역까지! | journey tests; pass DOM at all three sizes |
| F9 | Fixed | experience.mjs | Correct opponent intro goal/control, E1 arrival goal and team change-phase ball owner. | experience/journey tests; browser DOM |
| F10 | Fixed | team.html / journey.css | Move unchanged 11-player context below kicker. | F10-before-900.jpg; F10-after-900.jpg |
| F11 | Not reproduced | None | No horizontal overflow in sampled baseline/changed result and next-page screens; no speculative CSS edit. | 390/900 browser width checks |
| F12 | Fixed | game.js / juke-audio.mjs / juke.js / journey.js | Default off; persist user switch across chapters; tolerate blocked storage. | sound-preference tests; chapter 3 on → chapter 4 on observed; preference restored off |

## Verification

- Before: **231/231 tests passed**. After: **248/248 passed**, no baseline failures. Command: `node --test tests/*.test.mjs`.
- V1 — **Partial**. 21 recorded rectangle assertions passed after the mobile 21-tag follow-up. Full per-frame projected Hodu contact and defender windup/commit coordinates were not captured. Not every requested moment at every size.
- V2 — **Partial**. Exact-text model/UI tests and inspected browser scenes pass. Some brief scenes including B6 lack dedicated DOM captures. Displayed 07/라이벌/상대 주자/코치 was removed from changed story content. JUKE remains in the isolated lab and existing in-play celebration, outside D5's connected-result change. Numeric .07 and vendored hex strings are not UI text.
- V3 — **Partial**. Actual play reached the recap at 1280×800, 900×640 and 390×844. 900/mobile include four offensive tackles and zero-evasion results; 1280 includes chapter 2 touchdown and three passed defenders, followed by timeout. Not both complete paths at every size. Captured console errors: 0; no Playwright pageerror listener was run.
- V4 — **Model passed; browser timing blocked**. #91 succeeded 5/5 with 0.2s active-real-time response at 30/45/60/90/120fps. #21/#54 exact encounter records match baseline in 30 cases (five cadences × three directions × two defenders), and DEFAULTS are unchanged. Browser showed #91 evasion, but five controlled 0.2s browser reactions were not measured.
- V5 — **Partial**. Baseline/current first tackle and zero-evasion captures were visually compared, not pixel-perfect or exhaustive. Their files remained local when the environment disconnected. The uploaded [comparison page](onboarding-evidence/comparison.html) preserves the role-card and mobile-tag pairs captured between fix groups.
- V6 — **Preview pushed; partial walkthrough**. Full connected walkthroughs used 05c579; the final B5/A5 follow-ups were rechecked at 2d34779. Final mobile chapters 4–7 and standalone attack/defense ran at 2d34779. The complete clock-driven V3 rerun is pending.

The requested `page.clock.install()` / `page.clock.runFor()` run was blocked by Chromium launch failure: macOS `MachPortRendezvousServer ... bootstrap_check_in ... Permission denied (1100)` / SIGTRAP. The default Playwright browser revision was absent; explicitly selecting the installed Chromium also failed. Local HTTP bind was denied. The available native browser API has no clock surface. No dependencies or security settings were changed to bypass these restrictions.

Standalone `practice.html` was played from opening through four offensive stops, four defensive stops, ball return and its existing replay button.

## Observed but not changed

- F11 overflow and F1 bench sparkle did not reproduce.
- At 900px first-tackle review, part of the yellow target label remains behind the explanatory status. The specified HUD-title/contact/gain-note changes were made; this additional label interaction is recorded for review.
- The standalone turnover transition briefly retains the opening goal/ball-owner card. F9 addressed the team `change` phase, so this separate transition was left alone.
- Existing JUKE celebration/lab wording remains outside D5.
- Growth ghost visualization, defense retry, later color unification, rules/physics and #21/#54 tuning were not changed.

## Evidence and environment interruption

34 screenshots were uploaded before the local execution environment disconnected. They are committed here with this report and a [transcribed verification summary](onboarding-evidence/validation-summary.json). Raw DOM JSON, full test logs and additional baseline/standalone screenshots were saved locally but could not be uploaded afterward. The summary is explicitly a transcription of observed tool results, not the missing raw logs.

The original local repository was untouched. The task checkout at `hodu-onboarding-flow` last synchronized runtime commit 2d34779 and has staged QA files. The final documentation commit was made through GitHub after disconnection; inspect/fetch before resuming local work, preserving those files.

## Review and rollback

The owner decides whether to merge. Complete the clock-driven 2 paths × 3 sizes matrix in a working Playwright environment before treating this as fully validated. Scope-excluded items remain a separate decision.

No backup tag was created, per the follow-up. Main remains 9d2af2d. To inspect the preserved baseline in a clean checkout:

```sh
git switch --detach 9d2af2dc90e87846fa39cce67b1b688b951a1561
# Return to the proposed changes:
git switch fix/onboarding-flow
```

This checks out code; it does not deploy or rewrite history.
