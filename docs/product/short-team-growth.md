# Stage 3–4: Short Team Practice and First Growth

## Player experience

Hodu meets #72 and #07, sees each role demonstrated, and tries one offensive play. A brief result explicitly identifies the one-play rotation as a practice convention. Hodu then tries one defensive play: understanding how opponents stop a runner helps him learn how to evade them. Both success and failure lead to growth.

The growth screen recalls actual offensive gain and defensive outcome. Choose speed or lateral response, then apply it in [first receiving practice](first-reception.md). v22 replaces the repetitive speed trial with this new interaction. Replaying preserves the chosen upgrade without stacking rewards.

## Implementation boundaries

`createTeamMatch` defaults to `mode: 'practice'`. Intro completion is handled separately from possession resolution. `mode: 'match'` retains the original two-possession-per-side simulation and its regression coverage. Shared down, yardage and score rules are unchanged.

The old first-play controller, paused coaching dialogs and frozen defenders are removed. Position cards remain user-paced; snap/handoff captions accompany continuous action. Centers and QBs retain their actual play behavior. Tackle attribution records the contacting defender before body separation.

The v21.1 visual fix removes the translucent first-run character and its prompts. Owner feedback identified it as a detached body/soul, so only the current Hodu appears during play. That release retained numeric comparison; v22 replaces the default comparison trial with first receiving practice.

## Acceptance and limits

- One attack and one defense reach growth regardless of scoring, gain or loss.
- Real defenders react during the first live play; blocking opens temporary space.
- Results wait for input and explain practice rotation without teaching a false possession rule.
- Both growth choices change movement, survive replay and do not stack.
- Full movement-driven practice/retry tests pass at 15/60 FPS, alongside ordinary football-rule regressions.
- Browser validation must check the entire transition and narrow-screen controls.
- Beginner understanding and enjoyment are unvalidated. Ask the stage 3 and 4 questions from the roadmap in the next pilot.

Stage 5 receiving is now connected after growth in the v22 review branch. Career persistence is not included.
