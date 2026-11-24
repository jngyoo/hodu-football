# Juke Lab — Feel Before Structure

Updated: 2026-11-23 (America/Los_Angeles)

The evasion chapter at `/juke.html` now connects the opening to the team game in the v24 candidate. It contains one Hodu, three sequential defenders and one end zone. After any completed attempt, continue to the team or replay. Use `/juke.html?lab=1` for the original isolated experiment. The standalone v23 review branch remains available; the connected candidate includes its fixes. Do not add downs, training rewards, a coach, a season or adaptive AI until the core evasion interaction earns another attempt without prompting.

## Code review and scope

The existing `physics.mjs` and `team-match.mjs` save `aimX/aimZ` when windup starts. Team defenders stop during windup; older physics defenders decelerate. Both therefore commit too early for the proposed reaction. The existing team lateral model takes about 0.8 s to reverse from maximum speed to maximum opposite speed, or 0.4 s from rest to maximum lateral speed. These are different quantities; neither alone is an available dodge window.

This experiment reuses the current character geometry and swept-contact utility but implements a separate, tested `juke-model.mjs`. It does not silently change the existing game's AI or movement tuning. There is exactly one Hodu and three defender models. No ghost character is created.

## Interaction

1. Press Start. Use arrows/WASD or the touch pad. Default movement is manual; no dialogue acknowledgements interrupt a run.
2. The next defender lowers his body and continuously aims at Hodu during windup. His position stays planted during this preparation. Moving early changes his aim.
3. At commitment, lock direction and draw two short ground marks at the planted feet. The defender extends his arms and lunges in that direction. Do not retarget the lunge.
4. Resolve real swept contact. A missed charge produces a large fallen/recovery pose. A safe wide route is valid; no scripted hit punishes an early successful escape.
5. A near miss gets JUKE text, a 0.3-active-real-second slow motion at 0.35 simulation speed, procedural crowd sound, brief camera movement and crowd motion. Consecutive near misses build a combo. A wider safe miss gets a brief smaller cue and breaks the near-miss combo. Speed never increases with combo.
6. A tackle gets impact sound and pose, a restrained screen effect, and 0.5 s of frozen positions before the restart panel. Optional failure feedback shows the committed Hodu position as a ground ring and the committed direction as a short line, not a duplicate body.
7. After that half-second, continue to meet #07 and #72, or replay. Success is not required. `lab=1` retains the isolated replay-only flow. No victory or failure condition adds a rule lesson.

Defenders are #91, #21 on the opposite side, then #54. #54 has a 0.60 s windup versus 0.38 s for the others and a shoulder feint. He starts the signal farther away by forward speed × extra windup, preserving approach room instead of making the longer cue secretly harder. This is a fixed rhythm variation, not a claim of adaptive learning. In the scripted three-JUKE route, each next encounter begins over one second after the previous resolution.

## Tuning and measured window

Defaults are explicit and validated in `juke-model.mjs`:

| Parameter | Default |
| --- | ---: |
| Forward speed | 5 world units/s |
| Lateral speed / acceleration | 7 units/s / 60 units/s² |
| Windup trigger distance | 8.8 units; #54 starts 1.1 units earlier |
| Charge speed | 8 units/s |
| Windup / #54 additional delay | 0.38 / 0.22 s |
| Full lunge / recovery duration | 0.75 / 0.85 s |
| Combined contact radius | 1.00 unit |
| Extra near-miss margin | 0.45 unit |
| Near-miss interval | Minimum separation > 1.00 and ≤ 1.45 units, with no contact |

Input time is not the same as time until contact: lateral travel needs time. The hidden panel edits distance, charge speed, windup, rival delay, lateral speed/acceleration, contact radius and near-miss margin. Changes take effect on a fresh run and are recorded with that run. Opening the panel freezes the simulation.

`node scripts/juke-benchmark.mjs` produces [the recorded benchmark](../validation/juke-benchmark.json). A centered isolated sweep at 240 FPS with 5 ms requested-delay increments finds the last successful request at **0.305 s after commitment**, and near misses from **0.235–0.305 s**. This is one geometry/input policy, not a universal deadline or a human reaction threshold. Actual input times are also recorded because sampling may delay the requested input.

Movement-driven runs at 15/30/60/120 FPS complete with safe turns requested 0.15 s after commitment. Alternating turns requested at 0.27 s produce three near misses at 30/60/120 FPS. At 15 FPS, the same late policy can fail due to input/frame quantization; the earlier safe policy still succeeds. Do not claim frame-rate-independent human difficulty or a guaranteed perfect-dodge window.

All movement/contact uses substeps no larger than 1/240 s. Minimum separation is measured over the relative swept segment, not only frame endpoints. Each encounter is resolved once. A miss is awarded only once the runner passes the committed defender and separation is increasing, or after the full charge ends. Recovery makes the defeated defender harmless for this forward-only encounter design; this is not a full contact simulation for backtracking.

## Test controls and records

- `T`, or `/juke.html?lab=1&tune=1`: show the hidden tuning panel.
- `/juke.html?auto=1`: automatic forward movement; steer with left/right only.
- `/juke.html?feedback=0`: suppress causal failure text and ground review markers.
- The panel can set both variants and download `hodu-juke-test.json`.
- Space/click are not dodge buttons. Escape pauses; loss of focus pauses and clears input. Explicit resume is required.
- Sound is enabled only after a user gesture and can be muted. Reduced-motion preference suppresses camera jitter, crowd jumping and the impact flash. Slow motion remains part of the tested simulation timing.

Records stay in local storage; no external service receives them. A storage failure leaves the current in-memory record exportable and displays a notice. Records retain up to 100 runs and restarts with monotonic attempt IDs, plus a bounded pause log. To separate participants, use separate browser profiles or export/label the attempt ranges externally; no identity fields are collected.

Each encounter records windup start, commitment position/direction, all lateral input changes (including release), simulation and active-real timestamps, velocity at inputs, minimum separation, and actual `juke`, `safe` or `tackle` outcome. The timing summary is the first nonzero turn after commitment, otherwise the latest preceding nonzero turn; raw changes remain available so this summary is not mistaken for the entire maneuver. An already-held input at windup is included.

Failure text is conservative: it distinguishes no turn, a tracked pre-commit turn, insufficient clearance, contact before commitment and a boundary with no room. It does not declare an input “late” solely because its timestamp is positive. Timing and actual outcome remain separate fields.

Simulation time and active real time are separate because slow motion changes their relationship. Paused/hidden time is excluded from both run clocks. Restart latency uses actual elapsed time starting when the restart becomes available, including time away from the tab. Tuning aborts are explicitly recorded and do not count as voluntary restarts. Records distinguish `story` and `lab` context. The panel compares recent timing/outcome only when both context and settings match; it does not infer improvement from a smaller number alone.

## Validation and next pilot

206 automated tests pass in the connected candidate, including the v23 regressions, evasion model/scene checks and complete cross-chapter progression. The latter use real Three.js geometry with stubbed DOM/GPU at 1360 px and 390 px configurations. They check the actual entry HTML IDs, input/restart wiring, poses, one-time audio events, feedback variants, touch cancellation, focus-loss pause, storage failure and projected mobile review-marker placement.

These checks do not verify actual rendered layout, audio quality, device performance or fun. Browser control is unavailable in this development session; desktop/mobile browser QA remains required before promoting the preview. Keep the PR in draft and production unchanged. Authentication remains enabled.

Before human playtesting, check the complete manual and automatic runs, near-miss sound/slow motion, failure framing, touch controls and export in a browser. Confirm that the planted foot and charge are legible without the developer panel.

For the original replay-motivation experiment, use `lab=1` so the new onward-progression button does not change the task. Then try three beginners without requesting a replay:

1. Observe whether and when each chooses another run. Keep successful and failed first runs separate.
2. Ask what happened after the attempt; compare the answer with actual contact, path and timing.
3. See whether the next attempt changes timing and outcome. A move from contact to safe avoidance is useful even without a JUKE.
4. If comparing manual/automatic movement, let each person try both and vary the order across participants. Treat practice effects and this tiny sample as limitations. Do not simultaneously change feedback, control mode and numeric tuning within a comparison.
5. If examining failure explanation, test it separately from control mode and distinguish understanding from merely repeating the displayed sentence.

No participants have been tested yet. “One more run” and understandable failure are the hypotheses; neither is an established result. The proposed clutch season remains a future direction gated on this experiment.
