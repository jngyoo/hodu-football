# Synthesized sound candidate

Branch: `feat/sound`. Preservation tag: `pre-sound` at production main `a5224cb`.
This candidate is preview-only. Production and Vercel Authentication are unchanged.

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

Baseline: 257 tests passed. Current automated tests and browser evidence are recorded below after validation. Model checks use a fake Web Audio clock and are explicitly separate from real-browser and listening checks.

## Listening review

- Can you distinguish the first defender's windup from its committed plant without an unpleasant peak?
- Is 54's longer/lower preparation recognizable without confusing the visible signal?
- Does a near evasion dip and restore smoothly? Is the cheer brief enough for the next defender?
- Are tackles, whistles and catches distinct at a low comfortable device volume?
- Does the crowd stay beneath dialogue/timing cues and remain quiet on pause?
- Do headphones and a phone speaker both retain the essential signals?

Rollback source: `git checkout pre-sound`. This does not redeploy production; no production rollback is needed for this preview-only task.
