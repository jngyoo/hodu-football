# Sound credits

All recordings here are public domain (CC0 1.0). Clips were trimmed, mixed to mono,
peak-normalised and encoded as AAC; no other processing.

| Files | Source | License |
|---|---|---|
| step-grass-1..5 (footstep_grass_000-004), tackle-1..3 (impactPunch_heavy_000-002), catch-1..3 (impactPunch_medium_000-002), drop-1..2 (impactSoft_medium_000-001) | Kenney, "Impact Sounds" 1.0 — https://kenney.nl/assets/impact-sounds | CC0 1.0 |
| ooh | Freesound #870651 "Group Ooh 2" by CHallSmith — https://freesound.org/s/870651/ | CC0 1.0 |
| roar-1, roar-2, roar-big | Freesound #829453 "CRWDReac-SOCCER_Millerntor Stadium Crowd Reaction" by itmightgetloud — https://freesound.org/s/829453/ | CC0 1.0 |

Synthesized cues (commit, windup, whistle, chimes, UI, dialogue) are generated in `audio.mjs`.

## Music

| Files | Source | Notes |
|---|---|---|
| music-menu.m4a, music-play.m4a | Generated with Suno by the project owner ("cute toy marching band" menu theme, "Game Loop Groove") | Cut to bar-aligned loops (menu 8 bars at ~121 BPM, play 24 bars at ~143 BPM) with a baked crossfade; loop points live in `MUSIC` in sound-config.mjs. Commercial use depends on the Suno plan the tracks were made under. |
| music-endzone.m4a, sting-touchdown.m4a, sting-oops.m4a, sting-oops-short.m4a | Generated with Suno by the project owner (endzone cover of the play loop; fanfare and "oops" one-shots) | Originals and prompts: `audio-src/suno/`. Same licensing note as above. |
