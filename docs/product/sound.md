# Synthesized sound candidate

Branch: `feat/sound`. Preservation tag: `pre-sound` at production main `a5224cb`.
This candidate is preview-only. Production and Vercel Authentication are unchanged.

> **Revision 2 (2026-11-24) replaces most of the first candidate.** Sections after "Revision 2" describe the
> original synthesized candidate and its validation; the event hooks are unchanged, the sounds are not.

## Revision 2: music-led sound

### Why it changed
Owner listening feedback, in order:
1. Too quiet and flat. Measured peaks were -29 to -47 dBFS (normal SFX: -6 to -1); key cues sat below 200 Hz,
   which laptop speakers drop (commit lost 15.7 dB through a 200 Hz high-pass).
2. After raising levels: constant background "static". It was the noise crowd bed, lifted by compressor make-up gain.
3. Synthesized claps, footsteps and crowd sounded unnatural.
4. Direction: background music like casual arcade games, few cute effects.

Research behind the change (sports and cozy games): organic sounds (crowd, steps, claps) are recordings; crowd noise is
near-broadband, so synthesis reads as static; real crowds are not on a beat grid; cute games keep effects restrained and
let music carry energy. Synthesis stays for abstract timing cues.

### Current design
| Layer | Source | Notes |
|---|---|---|
| Music | Owner's Suno tracks, cut to loops | Menu loop until the first play; then play loop; endzone loop when progress >= 0.7 in live play |
| Stings | Suno one-shots | Touchdown/finish fanfare; "oops" on clear failures only |
| Organic SFX | CC0 recordings (`dist/sounds/CREDITS.md`) | Grass steps, impacts, catch/drop, small crowd "ooh" and roars |
| Timing cues | Synthesized (`audio.mjs`) | Windup (54 longer/lower), commit, snap, whistle, first-down chime, UI, dialogue blips |

Music level: 100% in live play, 85% between plays, 35% paused. It dips to 60% for every timing cue (snap, windup
0.7 s, commit, whistle) and to 30% while a sting plays (`musicDuck`); dips are fast (0.06 s) and recoveries slow
(0.4 s) to avoid pumping. Play <-> endzone crossfade over about 2 s. Menu -> play (first snap) is a cut, not a crossfade: the menu fades out in
about 0.25 s and the play loop starts from its first beat 0.3 s later (different song and tempo; overlapping them
sounded chaotic). The endzone loop turns on at progress 0.7 and off
below 0.6 (hysteresis), so it does not flip between plays. The noise crowd bed is off (`SOUND_MIX.bed = 0`).

Event changes in this revision:
| Event | Now |
|---|---|
| `touchdown`, `finish` | Fanfare sting + quiet stadium roar; music ducked 9.6 s |
| `tackle` | Impact recording + low thump only (tackles also end good runs and defensive stops) |
| `oops` (new) | Full "oops" sting: failed result in `game.js finish(false)` |
| `oops_short` (new) | First 2.45 s of the sting: caught in chapter 3 (`juke.js` tackle) |
| `turnover` | Full "oops" sting; `defense_exhausted` (opponent failed) now plays `first_down` |
| `safe` / `juke` | Whoosh + "ooh" / roar recordings |
| `footstep` | Grass recordings; timer interval follows speed (0.5 s walking to 0.27 s full speed) |
| `crowd_clap` | Removed |

### Music files and loop points
| File | From | Loop |
|---|---|---|
| `music-menu.m4a` | `audio-src/suno/01` from 3.156 s | 4 bars at ~121 BPM, `0.5`-`8.357` |
| `music-play.m4a` | `audio-src/suno/02` from 1.3383 s | 128 beats (32 bars) at 143.01 BPM, `0.5`-`54.2021` |
| `music-endzone.m4a` | `audio-src/suno/03` from 26.2356 s | 48 beats (12 bars) of the same beat, `0.5`-`20.63821` |

Loop points were chosen by searching bar-length loops that start on a detected kick-band beat and maximise
8-band spectral similarity across the seam (1 s either side). The first cut matched rhythm only and its seams sounded
like a jump (similarity 0.03 / -0.01 / -0.21); the current seams score 0.81 / 0.78 / 0.61.
| `sting-touchdown.m4a` | `audio-src/suno/04` | 9.6 s, natural fade |
| `sting-oops(-short).m4a` | `audio-src/suno/05` | full 5.5 s / first 2.45 s |

Each loop file is `0.5 s lead-in + loop body + 0.25 s tail`, with a one-beat equal-power crossfade baked into the
seam, levelled to about -16 dB RMS, AAC 128 kbps (sources are Opus, which Safari may not decode). Chrome decodes the
AAC sample-exact (0 offset), so the loop points hold. The endzone loop starts beat-locked to the play loop
(`sync`, `syncOffset` in `MUSIC`): both loops start on a detected beat and are whole beats long. Measured beat
alignment between the two different arrangements is noisy (tens of ms), which the 2 s crossfade hides.

To replace a track: keep the tempo for play/endzone, cut a whole number of bars, re-measure loop points and update
`MUSIC` in `sound-config.mjs`. Any `sample(...)` path can be swapped in place; each definition keeps a synthesized
`fallback` that plays until a file loads or if it fails.

### Licensing
Recordings are CC0 (Kenney Impact Sounds; Freesound #870651, #829453). Suno tracks: commercial use depends on the
Suno plan they were made under. Confirm before a public release.

### Verified in this revision
- 264/264 tests and `scripts/sound-audit.mjs` pass (commit cue in its model frame; sound on/off judgements equal).
- Browser: all sample and music files load; menu → play → endzone crossfades, touchdown duck and between-play level
  checked by driving `setScene`; chapter 3 run with 0 page errors; preview deploys succeed.
- Not verified: listening on phones/headphones; Safari playback; how the music feels over a full session.

## Audit before implementation

`team.html #sound` previously toggled `createJukeAudio` and persisted `hodu-sound-enabled`. Only safe/near evasions called it during team play. The opening had a separate oscillator helper; the evasion page had synthesized noise/impact/chord cues. No shared buses, windup/commit audio, pass events, crowd loop, M shortcut or pause mix existed. The opening CSS hid the sound button.

| Chapters | Existing event owner | Sound hook |
| --- | --- | --- |
| 1–2 | `game.js:updateOnboarding`, `onboarding.mjs:finishPlay` | Pickup, play start, tackle, down end, first down, turnover, touchdown, dialogue |
| 3 | `juke-model.mjs:encounter/commit/resolveMiss` | Windup, exact commit, recovery |
| 3 | `juke.js:processEvents` | Existing safe/near/tackle/finish events, result reveal |
| 4 | `journey.js:positionIntroduction`, `position-demo.mjs:renderPositionDemo` | Character blip, demonstrated snap and ball receipt |
| 5–7 | `team-match.mjs:tick/practiceDefender/finishTeamPlay` | Snap, handoff receipt, defender cues, tackle, down end, first down, turnover |
| 7 | `team-match.mjs:tickReceiving/endReceiving` | Throw, catch, incomplete bounce, sack |
| 5–7 | `journey.js:ui` | Visible result, touchdown celebration, training/chapter transitions |
| All | `audio.mjs:bind/setScene` | Button/Enter, M toggle, gesture unlock, pause/background mix, footsteps, crowd intensity |

`learning.mjs` remains a pure presentation lookup: repeated reads must not replay sounds. No changes were needed there or in `onboarding.mjs`, `position-intro.mjs`, or `rules.mjs`.

## Mix and implementation

`audio.mjs` owns one page-level SoundManager, master/sfx/crowd/ui/music buses, a shared low-pass filter, compressor and one cached noise buffer. Gameplay files contain named calls; sound never changes a model. Its private pseudo-random generator does not consume gameplay randomness. Each event has a cooldown and voice limit. Informational cues duck the crowd; existing near-evasion duration/scale control a short filter/pitch dip. Commit and lunge begin together and deliberately use one plant cue. Number 54 has a lower, longer windup sound. Camera-projected positions provide gentle panning.

Sound defaults off, survives page changes through the existing preference key, and unlocks on pointer/key gestures. Pause stops one-shots and music, retaining a quiet crowd bed. Background tabs attenuate the master. Music only plays in menus/transitions. The opening's existing button is made visible; no other layout, artwork, dialogue or rule/tuning data changes.

`juke-audio.mjs` keeps its old factory export as a compatibility wrapper around SoundManager; it no longer contains a second audio engine.

## Replace synthesis with files

In `dist/sound-config.mjs`, add `src: './sounds/tackle.ogg'` to an event definition, or add a distinct `src` to each of its `variants`. Keep `bus`, `gain`, `cooldown`, `limit`, `duck` and the existing `layers` fallback. Only licensed/local assets should be added. Samples preload after the first gesture; while loading or if loading fails, the existing synthesis plays immediately so a timing cue is never delayed by a download. Dialogue still uses the `voices` pitch map, and defender overrides live under `windup.defenders['54']`.

## Reproduce automated checks

```sh
node --test tests/*.test.mjs
node scripts/sound-audit.mjs > docs/product/sound-evidence/model-events.json
python3 -m http.server 8020 --directory dist
```

Append `?soundDebug=1` for local console event logs and `hoduSound.getDiagnostics()`. This opt-in follows chapter navigation within the tab; `?soundDebug=0` disables it. The diagnostic log is capped at 6,000 events and never uploads telemetry. `calls` includes muted, locked, cooldown and voice-limit rejections; `played` means scheduled, not human-confirmed audibility.

Baseline: 257 tests passed. Current: **264/264 passed**, with no pre-existing failures. Model checks use a fake Web Audio clock and are explicitly separate from real-browser and listening checks.

## Event map in the delivered runtime

All paths below are in `dist/`; line numbers refer to runtime commit `820a212`.

| Event | Synthesized cue | Call sites (file:line) |
| --- | --- | --- |
| Defender windup | Low scrape/breath; 54 is longer and lower | `juke-model.mjs:22`, `team-match.mjs:207`, `team-match.mjs:302` |
| Commit / lunge begins | One firm plant; crowd ducks | `juke-model.mjs:24`, `team-match.mjs:201`, `team-match.mjs:298` |
| Recovery / missed tackle | Brief shoe scrape | `juke-model.mjs:31`, `team-match.mjs:202`, `team-match.mjs:300`, `team-match.mjs:317` |
| Safe / near evasion | Short cheer / fuller cheer with global low-pass and pitch dip | `juke.js:80`, `journey.js:349` |
| Tackle | Varied dull impact and crowd groan, intensity-scaled | `game.js:323`, `game.js:371`, `juke.js:80`, `team-match.mjs:119`, `team-match.mjs:224` |
| Start / snap | Short breath-like signal, crowd ducks | `game.js:212`, `game.js:372`, `juke.js:43`, `team-match.mjs:257`, `position-demo.mjs:13` |
| Down ends | Soft short whistle, crowd ducks | `game.js:323`, `game.js:371`, `team-match.mjs:119`, `team-match.mjs:120`, `team-match.mjs:225` |
| First down | Bright two-note chime | `game.js:372`, `team-match.mjs:226` |
| Touchdown | Crowd swell and short fanfare at visible result | `game.js:214`, `game.js:368`, `game.js:372`, `journey.js:170`, `journey.js:206` |
| Turnover on downs | Descending notes and crowd murmur | `game.js:372`, `team-match.mjs:226` |
| Pass throw | Filtered spinning whoosh | `team-match.mjs:147` |
| Ball receipt / pickup | Varied short hand contact | `game.js:372`, `position-demo.mjs:14`, `team-match.mjs:152`, `team-match.mjs:261`, `team-match.mjs:271` |
| Incomplete pass | Two muted bounces | `team-match.mjs:119` |
| Dialogue appears | Quiet speaker-specific blips | `game.js:375`, `juke.js:81`, `journey.js:77`, `journey.js:121`, `journey.js:170`, `journey.js:172`, `team-match.mjs:152` |
| Button / Enter | Soft click | `audio.mjs:69`, `audio.mjs:76`, `audio.mjs:82` |
| Chapter / menu | Short musical phrase, never during play | `game.js:372`, `journey.js:170`, `audio.mjs:39` |
| Result / course finish | Soft confirmation / small cheer | `game.js:214`, `juke.js:80`, `juke.js:81`, `journey.js:206` |
| Footsteps / crowd intensity | Varied quiet steps; cached looping crowd texture | `game.js:327`, `game.js:616`, `juke.js:109`, `journey.js:347`, `audio.mjs:104` |

## Validation results

Preview: <https://hodu-football-git-feat-sound-ppang.vercel.app/>. Draft PR: <https://github.com/jngyoo/hodu-football/pull/12>.
The complete preview playthrough used runtime `820a212`. Subsequent commits contain validation documents/scripts only. No merge or production deployment was performed.

| Check | Result and evidence |
| --- | --- |
| V1 | Completed chapters 1–7 locally, through pass touchdown and the day recap; captured browser error logs: **0**. The local route included chapter 2 turnover after four attempts and chapter 3 zero evasions. See `sound-evidence/local-browser-errors.json`, `local-day-recap.png`, `local-juke-result.png`. |
| V2 | All 14 model commit comparisons at 15/60 FPS: **0-frame difference**, equal simulation time and immediate scheduling. Actual preview chapter 3 #91 commit: event 18875.300 ms, callback completed 18875.400 ms (**0.100 ms**), same frame, scheduled at current audio time. `model-events.json`, `preview-event-summary.json`. This measures scheduling, not hardware-to-ear latency. |
| V3 | **12 deterministic runs**, off/on × three input routes × 15/60 FPS. Full recorded model state/judgements deep-equal for each pair. Includes straight tackle, safe completion and near-evasion completion. `model-events.json`, `tests/audio.test.mjs`. |
| V4 | Chapter 4 Mond card at the same completed demonstration and scroll/focus state: **0 changed game pixels** after excluding the sound button/shadow and browser/preview toolbar overlay. The raw captures differ by 10,006 pixels in those excluded areas. `pre-sound-position.png`, `preview-position.png`, `visual-comparison.json`. This is one matched static scene, not every animation frame. HTML/art/rules/physics/receiving logic and all non-toggle CSS remain unchanged. |
| V5 | **246 preview calls: 234 scheduled, 7 cooldown, 4 locked before a new document's first gesture, 1 muted; 0 failed or voice-limit rejections.** Deterministic model checks assert one recovery per missed tackle, correct snap/receipt accounting, and exactly one throw/drop/whistle for an incomplete pass. Every configured sound also schedules and cleans up in the audio test. See counts below and JSON logs. |
| V6 | Branch pushed; Vercel build successful. Completed the latest preview from first screen through chapter 7 pass touchdown and day recap; captured browser error logs: **0**. Chapter 2 first-down/TD, chapter 3 zero evasions, chapter 5 four-attempt turnover and defense TD, growth trial, final pass catch/TD. `preview-browser-errors.json`, `preview-touchdown.png`, `preview-day-recap.png`. |

Browser validation used the native browser's real-time keyboard input and DOM locators; it ran at normal interactive speed. The available browser surface exposes console-error collection but not a standalone Playwright `pageerror` subscription or virtual clock. Therefore a dedicated `pageerror` counter is **not measured**, and the zero-error claim is limited to captured browser error logs. Human listening and device output latency are not validated by these logs.

| Event | Preview calls | Scheduled | Other statuses |
| --- | ---: | ---: | --- |
| UI | 34 | 30 | 3 cooldown, 1 muted |
| Menu | 3 | 3 | — |
| Dialogue | 25 | 22 | 2 cooldown, 1 locked |
| Footstep | 97 | 96 | 1 cooldown |
| Receipt / catch | 17 | 16 | 1 locked |
| Touchdown | 4 | 4 | — |
| Chapter | 7 | 5 | 1 locked, 1 cooldown |
| Snap | 12 | 11 | 1 locked |
| Tackle | 5 | 5 | — |
| Down end | 9 | 9 | — |
| First down | 1 | 1 | — |
| Windup | 11 | 11 | — |
| Commit | 6 | 6 | — |
| Result | 7 | 7 | — |
| Recover | 3 | 3 | — |
| Safe | 3 | 3 | — |
| Turnover | 1 | 1 | — |
| Throw | 1 | 1 | — |
| Near evasion / course finish / pass drop | 0 | 0 | Covered by deterministic model routes and synthesis tests, not this preview route |

Locked calls are the automatic opening role-card dialogue/demo before the first gesture on the new page; they are not replayed late. Cooldowns intentionally suppress rapid repeated UI/dialogue requests. All gameplay commit, tackle, whistle, turnover and throw requests after unlock were scheduled. The deterministic team drive schedules snap 7, receipt 14, windup/commit/recover 4 each, safe 3, near evasion 1, down end 7, tackle 4, turnover 1, throw 1 and dialogue 1; a separate missed-pass route schedules snap/receipt/throw/drop/down end exactly once each.

### Matched visual evidence

| `pre-sound` | Sound preview |
| --- | --- |
| ![Before](sound-evidence/pre-sound-position.png) | ![After](sound-evidence/preview-position.png) |

### Changed files

- `dist/audio.mjs`, `dist/sound-config.mjs`: shared mixer, generated definitions, input/unlock, persistence, diagnostics and sample fallback.
- `dist/game.js`, `dist/juke.js`, `dist/journey.js`: replace old local audio helpers and connect existing visible events, camera panning and scene mix.
- `dist/juke-model.mjs`, `dist/team-match.mjs`: named calls on existing event transitions only; no rule, movement, collision or timing edits.
- `dist/position-demo.mjs`: audio-only threshold guards for the existing snap/handoff demonstrations.
- `dist/juke-audio.mjs`: preserve its existing factory as a compatibility wrapper.
- `dist/experience.css`: one rule for the existing sound toggle, now reachable during role cards.
- `tests/audio.test.mjs`, `tests/helpers/fake-audio.mjs`: mixer, failure handling, exact-frame and judgement-isolation checks.
- `tests/game.test.mjs`, `tests/journey.test.mjs`, `tests/juke-ui.test.mjs`: provide the new sound import to the existing VM harnesses.
- `scripts/sound-audit.mjs`, this document and `docs/product/sound-evidence/*`: reproducible audit, counts and screenshots.

### Findings left unchanged

No additional gameplay defect was established during this sound task. The game has an existing title-timed role-card demonstration that begins before the first input on a new document; browser autoplay policy can keep those initial automatic sounds locked. Gameplay and layout were left intact. The synthetic crowd is an abstract murmur/formant texture rather than recorded human speech; its perceived quality needs listening review.

## Listening review

- Can you distinguish the first defender's windup from its committed plant without an unpleasant peak?
- Is 54's longer/lower preparation recognizable without confusing the visible signal?
- Does a near evasion dip and restore smoothly? Is the cheer brief enough for the next defender?
- Are tackles, whistles and catches distinct at a low comfortable device volume?
- Does the crowd stay beneath dialogue/timing cues and remain quiet on pause?
- Do headphones and a phone speaker both retain the essential signals?

Rollback source: `git checkout pre-sound`. This does not redeploy production; no production rollback is needed for this preview-only task.
