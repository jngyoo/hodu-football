# Stage 3–4: Team Practice and First Growth

## Player experience

[U3,U6,U8,U9] Hodu meets Mond (center, #72) and Bori (QB, #7), sees each role demonstrated, and plays one full offensive possession followed by one defensive possession. Stops consume an attempt; reaching the target renews four attempts. Scoring or exhausting the attempts ends possession. Each result waits for acknowledgement and explains who retains the ball. Both success and failure lead to growth after the two possessions.

The growth screen recalls actual offensive gain and defensive outcome. Choose speed or lateral response, replay the recorded first-snap setup once, and compare actual gain and running time. Then apply the upgrade in [first receiving practice](first-reception.md). v23 restores this short comparison because the upgrade was otherwise hard to experience. A different route may also change the result; the comparison is not a controlled proof of improvement. Replaying preserves the chosen upgrade without stacking rewards.

## Implementation boundaries

`createTeamMatch` defaults to `mode: 'practice'`. Intro completion is handled separately from possession resolution. `mode: 'match'` retains the original two-possession-per-side simulation and its regression coverage. Shared down, yardage and score rules are unchanged.

The old first-play controller, paused coaching dialogs and frozen defenders are removed. Position cards remain user-paced; snap/handoff captions accompany continuous action. Centers and QBs retain their actual play behavior. Tackle attribution records the contacting defender before body separation.

The v21.1 visual fix removes the translucent first-run character and its prompts. Owner feedback identified it as a detached body/soul, so only the current Hodu appears during play. That release retained numeric comparison; v22 removed the default trial. The v23 candidate restores one comparison run without restoring the ghost.

## Acceptance and limits

- One offensive possession and one defensive possession reach growth after their actual rule outcomes.
- Real defenders react during the first live play; blocking opens temporary space.
- Results wait for input and continue actual attempts/first downs; they no longer force a one-play rotation.
- Both growth choices change movement, survive replay and do not stack.
- Full movement-driven practice/retry tests pass at 15/60 FPS, alongside ordinary football-rule regressions.
- Browser validation must check the entire transition and narrow-screen controls.
- Beginner understanding and enjoyment are unvalidated. Ask the stage 3 and 4 questions from the roadmap in the next pilot.

Stage 5 receiving follows the comparison in the v23 candidate. See the [feedback ledger](v23-playability.md) for measurements and pending visual QA. Career persistence is not included.
