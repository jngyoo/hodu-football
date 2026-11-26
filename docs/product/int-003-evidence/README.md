# INT-003 PR-A / PR-B browser evidence

Updated: 2026-11-26 (America/Los_Angeles)

113 actual browser screenshots: 70 historical PR-A slots (the 900px arrow replaced), one added corrected A3 mobile frame, and 42 PR-B frames. [Response ledger](../int-003-response.md#browser-verification) contains the exact completed and missing checks. [manifest.json](manifest.json) records actual dimensions, source grouping, byte counts and hashes. Width-only filenames use the requested height except where an explicit `WIDTHxHEIGHT` suffix records a different capture.

## Useful review frames

- [Korean keyboard held through transfer](team-offense-held-key-ko-900.jpg)
- [English mobile pad held through transfer](team-offense-held-pad-en-390.jpg) → [result after release and a fresh physical press](team-mobile-fresh-press-result-en-390.jpg)
- [Evasion windup and first teal arrow](juke-cue-windup-ko-390.jpg), [imminent charge](juke-cue-imminent-en-1280.jpg), [lunge](juke-cue-lunge-en-390.jpg)
- Corrected PR #17 team arrow: [900×640](team-first-arrow-ko-900.jpg), [390×844](team-first-arrow-ko-390.jpg). Both are the exact post-outline captures from `f6c000a`.
- [Sound hint](sound-hint-en-390.jpg)
- [Ready-circle tag](team-ready-tag-en-390.jpg)
- Receiving tag: [before clipping fix](receiving-ready-tag-clipped-en-390.jpg), [after at 1280×720](receiving-ready-tag-fixed-en-1280.jpg). The 390×277 after image is a **partial resize capture**, not a passing 390×844 screenshot. Horizontal DOM bounds were measured at all three widths; a full-height mobile after image is still required.
- Contact examples: [opening attempt 1](opening-contact-01-ko-900.jpg), [opening attempt 5](opening-contact-05-ko-1470x724.jpg), [evasion tackle](juke-contact-01-ko-900.jpg), [successful evasion](juke-contact-03-result-ko-900.jpg), [team contact](team-contact-01-ko-900.jpg).

## Scope and limitations

- Initial offense/defense/receiving/ready-tag/contact captures used the branch preview before the A5 clamp. Later label, sound, English held-input and after-fix tag captures used immutable preview `1b74e96`: <https://hodu-football-evg5fewx1-ppang.vercel.app/>.
- `juke-cue-{windup,imminent,lunge}-{ko,en}-{1280,900,390}.jpg` covers all 18 requested label/size/language combinations. Teal evasion arrows are visible in these frames.
- `team-{offense,defense}-await-{ko,en}-{1280,900,390}.jpg` covers the 12 unheld team combinations. `receiving-await-en-*` covers three English receiving combinations; Korean receiving captures remain missing.
- Held-input evidence is a subset, listed exactly in the response ledger. Some later 900px screenshots have height 506 and are not counted as 900×640 acceptance. The partial 390×277 after-fix tag image is not mobile layout approval.
- Five actual plays per chapter were completed. Opening attempts 2 and 3 have no separate saved frame; all five evasion and all five team results are saved. No definite mismatch was reproduced; final-result frames do not prove exact contact timing.
- [browser-console.json](browser-console.json) contains the returned warning/error entries (empty for the three gameplay tabs). [automated-checks.txt](automated-checks.txt) records the 320-test result and protected-file check.
- Real event JSON export stalled, then the browser connection detached. No exported `run_start` properties are claimed. Reduced-motion behavior was tested in the controller but not rendered in the browser.
- [Mixed-language growth text](existing-growth-mixed-language-en-390.jpg) was observed outside this PR's scope and left unchanged.

Tests and screenshots do not establish beginner understanding or enjoyment. PR #17 has since merged; its historical missing checks above are not retroactively marked complete.

## PR-B roles verification

42 requested scene/language/size captures, all at the exact requested pixels. Waiting tag intersections are 0px; existing offscreen culling hides some tags. HUD occlusion and a partly clipped left-edge English receiving tag remain; see the [response ledger](../int-003-response.md#browser-verification--pr-b). [Raw measurements](roles-browser-checks.json) include returned console entries (empty). [Automated summary](roles-automated-checks.txt): 323 → 346 passing, 0 failing.

| Scene | KO 1280×720 | EN 1280×720 | KO 900×640 | EN 900×640 | KO 390×844 | EN 390×844 |
| --- | --- | --- | --- | --- | --- | --- |
| intro | [pass](roles-intro-ko-1280.jpg) | [pass](roles-intro-en-1280.jpg) | [pass](roles-intro-ko-900.jpg) | [pass](roles-intro-en-900.jpg) | [pass](roles-intro-ko-390.jpg) | [pass](roles-intro-en-390.jpg) |
| offense-wait | [pass](roles-offense-wait-ko-1280.jpg) | [pass](roles-offense-wait-en-1280.jpg) | [pass](roles-offense-wait-ko-900.jpg) | [pass](roles-offense-wait-en-900.jpg) | [pass](roles-offense-wait-ko-390.jpg) | [pass](roles-offense-wait-en-390.jpg) |
| defense-wait | [pass](roles-defense-wait-ko-1280.jpg) | [pass](roles-defense-wait-en-1280.jpg) | [pass](roles-defense-wait-ko-900.jpg) | [pass](roles-defense-wait-en-900.jpg) | [pass](roles-defense-wait-ko-390.jpg) | [pass](roles-defense-wait-en-390.jpg) |
| receiving-wait | [pass](roles-receiving-wait-ko-1280.jpg) | [pass](roles-receiving-wait-en-1280.jpg) | [pass](roles-receiving-wait-ko-900.jpg) | [pass](roles-receiving-wait-en-900.jpg) | [pass](roles-receiving-wait-ko-390.jpg) | [pass](roles-receiving-wait-en-390.jpg) |
| offense-play | [pass](roles-offense-play-ko-1280.jpg) | [pass](roles-offense-play-en-1280.jpg) | [pass](roles-offense-play-ko-900.jpg) | [pass](roles-offense-play-en-900.jpg) | [pass](roles-offense-play-ko-390.jpg) | [pass](roles-offense-play-en-390.jpg) |
| defense-play | [pass](roles-defense-play-ko-1280.jpg) | [pass](roles-defense-play-en-1280.jpg) | [pass](roles-defense-play-ko-900.jpg) | [pass](roles-defense-play-en-900.jpg) | [pass](roles-defense-play-ko-390.jpg) | [pass](roles-defense-play-en-390.jpg) |
| receiving-play | [pass](roles-receiving-play-ko-1280.jpg) | [pass](roles-receiving-play-en-1280.jpg) | [pass](roles-receiving-play-ko-900.jpg) | [pass](roles-receiving-play-en-900.jpg) | [pass](roles-receiving-play-ko-390.jpg) | [pass](roles-receiving-play-en-390.jpg) |

## Screenshot inventory

| File | Actual pixels |
| --- | --- |
| [existing-growth-mixed-language-en-390.jpg](existing-growth-mixed-language-en-390.jpg) | 390×844 |
| [juke-contact-01-ko-900.jpg](juke-contact-01-ko-900.jpg) | 900×640 |
| [juke-contact-02-ko-900.jpg](juke-contact-02-ko-900.jpg) | 900×640 |
| [juke-contact-03-result-ko-900.jpg](juke-contact-03-result-ko-900.jpg) | 900×640 |
| [juke-contact-04-ko-900.jpg](juke-contact-04-ko-900.jpg) | 900×640 |
| [juke-contact-05-result-ko-900.jpg](juke-contact-05-result-ko-900.jpg) | 900×640 |
| [juke-cue-imminent-en-1280.jpg](juke-cue-imminent-en-1280.jpg) | 1280×720 |
| [juke-cue-imminent-en-390.jpg](juke-cue-imminent-en-390.jpg) | 390×844 |
| [juke-cue-imminent-en-900.jpg](juke-cue-imminent-en-900.jpg) | 900×640 |
| [juke-cue-imminent-ko-1280.jpg](juke-cue-imminent-ko-1280.jpg) | 1280×720 |
| [juke-cue-imminent-ko-390.jpg](juke-cue-imminent-ko-390.jpg) | 390×844 |
| [juke-cue-imminent-ko-900.jpg](juke-cue-imminent-ko-900.jpg) | 900×640 |
| [juke-cue-lunge-en-1280.jpg](juke-cue-lunge-en-1280.jpg) | 1280×720 |
| [juke-cue-lunge-en-390.jpg](juke-cue-lunge-en-390.jpg) | 390×844 |
| [juke-cue-lunge-en-900.jpg](juke-cue-lunge-en-900.jpg) | 900×640 |
| [juke-cue-lunge-ko-1280.jpg](juke-cue-lunge-ko-1280.jpg) | 1280×720 |
| [juke-cue-lunge-ko-390.jpg](juke-cue-lunge-ko-390.jpg) | 390×844 |
| [juke-cue-lunge-ko-900.jpg](juke-cue-lunge-ko-900.jpg) | 900×640 |
| [juke-cue-windup-en-1280.jpg](juke-cue-windup-en-1280.jpg) | 1280×720 |
| [juke-cue-windup-en-390.jpg](juke-cue-windup-en-390.jpg) | 390×844 |
| [juke-cue-windup-en-900.jpg](juke-cue-windup-en-900.jpg) | 900×640 |
| [juke-cue-windup-ko-1280.jpg](juke-cue-windup-ko-1280.jpg) | 1280×720 |
| [juke-cue-windup-ko-390.jpg](juke-cue-windup-ko-390.jpg) | 390×844 |
| [juke-cue-windup-ko-900.jpg](juke-cue-windup-ko-900.jpg) | 900×640 |
| [opening-contact-01-ko-900.jpg](opening-contact-01-ko-900.jpg) | 900×640 |
| [opening-contact-04-ko-900.jpg](opening-contact-04-ko-900.jpg) | 900×640 |
| [opening-contact-05-ko-1470x724.jpg](opening-contact-05-ko-1470x724.jpg) | 1470×724 — partial |
| [receiving-await-en-1280.jpg](receiving-await-en-1280.jpg) | 1280×720 |
| [receiving-await-en-390.jpg](receiving-await-en-390.jpg) | 390×844 |
| [receiving-await-en-900.jpg](receiving-await-en-900.jpg) | 900×640 |
| [receiving-held-en-1280.jpg](receiving-held-en-1280.jpg) | 1280×720 |
| [receiving-held-en-390.jpg](receiving-held-en-390.jpg) | 390×844 |
| [receiving-held-en-900x506.jpg](receiving-held-en-900x506.jpg) | 900×506 — partial |
| [receiving-ready-tag-clipped-en-390.jpg](receiving-ready-tag-clipped-en-390.jpg) | 390×844 |
| [receiving-ready-tag-fixed-en-1280.jpg](receiving-ready-tag-fixed-en-1280.jpg) | 1280×720 |
| [receiving-ready-tag-fixed-en-390x277-incomplete.jpg](receiving-ready-tag-fixed-en-390x277-incomplete.jpg) | 390×277 — partial |
| [receiving-ready-tag-fixed-en-900x506.jpg](receiving-ready-tag-fixed-en-900x506.jpg) | 900×506 — partial |
| [roles-defense-play-en-1280.jpg](roles-defense-play-en-1280.jpg) | 1280×720 |
| [roles-defense-play-en-390.jpg](roles-defense-play-en-390.jpg) | 390×844 |
| [roles-defense-play-en-900.jpg](roles-defense-play-en-900.jpg) | 900×640 |
| [roles-defense-play-ko-1280.jpg](roles-defense-play-ko-1280.jpg) | 1280×720 |
| [roles-defense-play-ko-390.jpg](roles-defense-play-ko-390.jpg) | 390×844 |
| [roles-defense-play-ko-900.jpg](roles-defense-play-ko-900.jpg) | 900×640 |
| [roles-defense-wait-en-1280.jpg](roles-defense-wait-en-1280.jpg) | 1280×720 |
| [roles-defense-wait-en-390.jpg](roles-defense-wait-en-390.jpg) | 390×844 |
| [roles-defense-wait-en-900.jpg](roles-defense-wait-en-900.jpg) | 900×640 |
| [roles-defense-wait-ko-1280.jpg](roles-defense-wait-ko-1280.jpg) | 1280×720 |
| [roles-defense-wait-ko-390.jpg](roles-defense-wait-ko-390.jpg) | 390×844 |
| [roles-defense-wait-ko-900.jpg](roles-defense-wait-ko-900.jpg) | 900×640 |
| [roles-intro-en-1280.jpg](roles-intro-en-1280.jpg) | 1280×720 |
| [roles-intro-en-390.jpg](roles-intro-en-390.jpg) | 390×844 |
| [roles-intro-en-900.jpg](roles-intro-en-900.jpg) | 900×640 |
| [roles-intro-ko-1280.jpg](roles-intro-ko-1280.jpg) | 1280×720 |
| [roles-intro-ko-390.jpg](roles-intro-ko-390.jpg) | 390×844 |
| [roles-intro-ko-900.jpg](roles-intro-ko-900.jpg) | 900×640 |
| [roles-offense-play-en-1280.jpg](roles-offense-play-en-1280.jpg) | 1280×720 |
| [roles-offense-play-en-390.jpg](roles-offense-play-en-390.jpg) | 390×844 |
| [roles-offense-play-en-900.jpg](roles-offense-play-en-900.jpg) | 900×640 |
| [roles-offense-play-ko-1280.jpg](roles-offense-play-ko-1280.jpg) | 1280×720 |
| [roles-offense-play-ko-390.jpg](roles-offense-play-ko-390.jpg) | 390×844 |
| [roles-offense-play-ko-900.jpg](roles-offense-play-ko-900.jpg) | 900×640 |
| [roles-offense-wait-en-1280.jpg](roles-offense-wait-en-1280.jpg) | 1280×720 |
| [roles-offense-wait-en-390.jpg](roles-offense-wait-en-390.jpg) | 390×844 |
| [roles-offense-wait-en-900.jpg](roles-offense-wait-en-900.jpg) | 900×640 |
| [roles-offense-wait-ko-1280.jpg](roles-offense-wait-ko-1280.jpg) | 1280×720 |
| [roles-offense-wait-ko-390.jpg](roles-offense-wait-ko-390.jpg) | 390×844 |
| [roles-offense-wait-ko-900.jpg](roles-offense-wait-ko-900.jpg) | 900×640 |
| [roles-receiving-play-en-1280.jpg](roles-receiving-play-en-1280.jpg) | 1280×720 |
| [roles-receiving-play-en-390.jpg](roles-receiving-play-en-390.jpg) | 390×844 |
| [roles-receiving-play-en-900.jpg](roles-receiving-play-en-900.jpg) | 900×640 |
| [roles-receiving-play-ko-1280.jpg](roles-receiving-play-ko-1280.jpg) | 1280×720 |
| [roles-receiving-play-ko-390.jpg](roles-receiving-play-ko-390.jpg) | 390×844 |
| [roles-receiving-play-ko-900.jpg](roles-receiving-play-ko-900.jpg) | 900×640 |
| [roles-receiving-wait-en-1280.jpg](roles-receiving-wait-en-1280.jpg) | 1280×720 |
| [roles-receiving-wait-en-390.jpg](roles-receiving-wait-en-390.jpg) | 390×844 |
| [roles-receiving-wait-en-900.jpg](roles-receiving-wait-en-900.jpg) | 900×640 |
| [roles-receiving-wait-ko-1280.jpg](roles-receiving-wait-ko-1280.jpg) | 1280×720 |
| [roles-receiving-wait-ko-390.jpg](roles-receiving-wait-ko-390.jpg) | 390×844 |
| [roles-receiving-wait-ko-900.jpg](roles-receiving-wait-ko-900.jpg) | 900×640 |
| [sound-hint-en-1280.jpg](sound-hint-en-1280.jpg) | 1280×720 |
| [sound-hint-en-390.jpg](sound-hint-en-390.jpg) | 390×844 |
| [sound-hint-en-900x506.jpg](sound-hint-en-900x506.jpg) | 900×506 — partial |
| [team-contact-01-ko-900.jpg](team-contact-01-ko-900.jpg) | 900×640 |
| [team-contact-02-ko-390.jpg](team-contact-02-ko-390.jpg) | 390×844 |
| [team-contact-03-ko-390.jpg](team-contact-03-ko-390.jpg) | 390×844 |
| [team-contact-04-ko-390.jpg](team-contact-04-ko-390.jpg) | 390×844 |
| [team-contact-05-ko-390.jpg](team-contact-05-ko-390.jpg) | 390×844 |
| [team-defense-await-en-1280.jpg](team-defense-await-en-1280.jpg) | 1280×720 |
| [team-defense-await-en-390.jpg](team-defense-await-en-390.jpg) | 390×844 |
| [team-defense-await-en-900.jpg](team-defense-await-en-900.jpg) | 900×640 |
| [team-defense-await-ko-1280.jpg](team-defense-await-ko-1280.jpg) | 1280×720 |
| [team-defense-await-ko-390.jpg](team-defense-await-ko-390.jpg) | 390×844 |
| [team-defense-await-ko-900.jpg](team-defense-await-ko-900.jpg) | 900×640 |
| [team-defense-held-en-1280.jpg](team-defense-held-en-1280.jpg) | 1280×720 |
| [team-defense-held-en-390.jpg](team-defense-held-en-390.jpg) | 390×844 |
| [team-defense-held-en-900x506.jpg](team-defense-held-en-900x506.jpg) | 900×506 — partial |
| [team-defense-result-en-390.jpg](team-defense-result-en-390.jpg) | 390×844 |
| [team-first-arrow-ko-390.jpg](team-first-arrow-ko-390.jpg) | 390×844 |
| [team-first-arrow-ko-900.jpg](team-first-arrow-ko-900.jpg) | 900×640 |
| [team-mobile-fresh-press-result-en-390.jpg](team-mobile-fresh-press-result-en-390.jpg) | 390×844 |
| [team-offense-await-en-1280.jpg](team-offense-await-en-1280.jpg) | 1280×720 |
| [team-offense-await-en-390.jpg](team-offense-await-en-390.jpg) | 390×844 |
| [team-offense-await-en-900.jpg](team-offense-await-en-900.jpg) | 900×640 |
| [team-offense-await-ko-1280.jpg](team-offense-await-ko-1280.jpg) | 1280×720 |
| [team-offense-await-ko-390.jpg](team-offense-await-ko-390.jpg) | 390×844 |
| [team-offense-await-ko-900.jpg](team-offense-await-ko-900.jpg) | 900×640 |
| [team-offense-held-key-ko-900.jpg](team-offense-held-key-ko-900.jpg) | 900×640 |
| [team-offense-held-pad-en-390.jpg](team-offense-held-pad-en-390.jpg) | 390×844 |
| [team-ready-tag-en-1280.jpg](team-ready-tag-en-1280.jpg) | 1280×720 |
| [team-ready-tag-en-390.jpg](team-ready-tag-en-390.jpg) | 390×844 |
| [team-ready-tag-en-900.jpg](team-ready-tag-en-900.jpg) | 900×640 |
| [team-ready-tag-ko-390.jpg](team-ready-tag-ko-390.jpg) | 390×844 |
| [team-ready-tag-ko-900.jpg](team-ready-tag-ko-900.jpg) | 900×640 |
