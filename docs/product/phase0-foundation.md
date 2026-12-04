# Phase 0 — Measurement and language foundation

Updated: 2026-11-24 (America/Los_Angeles)

Phase 0 changes no gameplay. It adds what the next pilot needs: a display language choice, progress that survives a reload, and funnel events for finding drop-off.

## Display language (Korean, English)

- `dist/i18n.mjs` chooses the language: `?lang=` → saved choice (`hodu-lang` in localStorage) → English. [LANG] Fresh visits start in English regardless of browser language; an existing saved Korean choice remains Korean.
- Korean stays the source text in game code. `dist/locales/en.mjs` translates text where it reaches the screen: DOM text, `aria-label`/`title`, and dynamically set text (MutationObserver). Lookup order: exact entry → pattern (numbers, team names) → line split → sentence split → `" · "` split.
- A language menu sits in the top bar of every page and in the `?` info dialog. Changing it reloads the page; the story handoff in the URL fragment keeps the chapter.
- An inline `<head>` script hides the page until the locale is applied (fails open after 2.5 s), so English players do not see Korean flash during load. **When adding a language, update `LANGUAGES` in `i18n.mjs` and the code list in that inline script.**
- Not translated: the `?record=1` video caption overlay and the juke lab debug readout (developer tools).

### English-default follow-up [LANG]

New visits use English even on Korean browsers. URL overrides and saved preferences retain priority. All four page preludes use the same default and hide Korean source text while English loads, including when storage is blocked; the existing 2.5-second fallback remains.

This update preserves the latest sound branch through `385a841` (music loop transitions, endzone music and stings). Before the language change: 274 tests passed; after: 275 passed. Tests cover Korean-browser defaults, explicit choices and each page prelude. Browser checks confirmed a fresh English opening and a saved Korean selection surviving reload. This does not re-review translations or change gameplay/audio tuning.

[LANG] The [Vercel preview](https://hodu-football-git-fix-english-default-ppang.vercel.app/) at runtime commit `70bd40a` was also checked in the browser: English on first visit, saved Korean after reload, switching back to English, and no captured console errors. The local English opening was played through the first touchdown with sound enabled. Production was not changed.

![English opening on the deployed preview](english-default.jpg)

### Adding or changing text

1. Write Korean text in code as before.
2. Run `node scripts/i18n-extract.mjs` to list Korean strings, and add any new ones to `dist/locales/en.mjs`.
3. `node --test tests/phase0.test.mjs` fails when a fixed string, or text produced in a full simulated journey, has no English translation.
4. In the browser, `?i18n=audit` collects untranslated text across chapters (`hoduI18nMissing` in the console).

### Adding another language (ES, ZH, FR, JA)

Copy `locales/en.mjs` to `locales/<code>.mjs`, translate, add the code to `LANGUAGES` and the inline script, and extend the coverage tests. Before shipping: CJK fonts (DM Sans/Outfit have no CJK glyphs), French/Spanish text length in buttons and cards, and a native-speaker playtest of the football analogies. Keep English football terms visible next to translations, since broadcasts use them.

## Saved progress

`dist/progress.mjs` stores the furthest chapter handoff (evasion or team) and first-time milestones under `hodu-progress` in localStorage. An earlier chapter never overwrites a later one. On a return visit the opening shows **Continue from … →** until the player moves past the first controllable step. Mid-chapter state (score, growth choice within the team page) is not restored; the team chapter restarts from its beginning.

## Funnel events

`dist/analytics.mjs` records events in this browser only (`hodu-events`, capped at 3,000). Each event has an anonymous random player id, a per-tab session id, page, phase, timing, language and build. No names, emails or free text. Nothing is sent over the network unless a page sets `globalThis.hoduAnalyticsSink`; choosing a remote analytics service is an open decision.

| Event | When |
| --- | --- |
| `page_open` | Each chapter page load (`returning`, `savedStage`, `device`) |
| `phase` | Each phase change, with the previous phase and its duration |
| `milestone` | `first_touchdown`, `opening_done`, `evasion_done`, `growth_choice`, `first_catch`, `day_recap` |
| `evasion_result` | Each evasion run result (`outcome`, `jukes`) |
| `resume` | Continue button used |
| `spectator_start`, `spectator_exit` | Optional practice opened or closed. Each event includes the practice run, entry point and scene. Exit includes the reason, number of scenes answered and whether all three were answered. |
| `spectator_first_answer`, `spectator_retry_answer` | First choice for a scene in this run or a later choice after replay. Includes attempt number, choice, rule outcome and correctness. |
| `spectator_replay`, `spectator_next` | The player replayed a scene or moved on after feedback, including finishing the last scene. These events are outside the main story funnel. |
| `run_start` [I3-A1] | When the player starts after ball transfer (`waitSeconds`: seconds waited, rounded to one decimal; `heldDuringWait`: whether a direction was held during the wait; `via`: key, button or enter). |
| `page_exit` | Page hidden or left, with the last phase — the drop-off point |

Activation funnel (`FUNNEL` in `analytics.mjs`): open → start_play → first_touchdown → meet_rival → opening_done → evasion_run → evasion_done → team_live_play → growth_choice → first_catch → day_recap. A player counts for a step only after every earlier step.

**Moderated pilot:** open the build with `?events=1` on the participant's device. A small panel shows the funnel on every chapter for that tab; **Export JSON** downloads the events after the session (`?events=0` hides the panel). `funnelReport()` and `dropOffs()` summarize combined exports.

## Not done in Phase 0

- Public or invite access: Vercel Authentication stays on (AGENTS.md). For a remote pilot the owner can create a Vercel shareable link or decide on public access.
- A remote event sink (for example a privacy-respecting analytics service) and a retention dashboard.
- Languages other than Korean and English.
- Native-speaker review of the English text; it was written alongside the code and has not been playtested.
