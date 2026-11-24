# Hodu — First Team Game

A football game for beginners, combining a first team story, playable mini match, and one real growth choice.

[Play](https://project-w6d1t.vercel.app/) · Vercel Authentication required. Development workflow: [AGENTS.md](AGENTS.md).

## v22 review preview

The review branch now runs one offensive and one defensive 3:3 play, then offers growth and a first automatic-pass receiving exercise. Hodu runs into space, #07 throws, and an assisted catch leads into running with the ball. A short coach invitation replaces the repeated speed trial. Live defenders participate from the first run; the paused lane exercise is removed. See [current development status](docs/product/development-status.md) and [stage 3–4 scope](docs/product/short-team-growth.md). Production remains v18 until feature integration.

## v18 production baseline

Default entry restores tying shoes → solo first touchdown → a complete 1:1 attacking possession → teammate invitation → the team match below. First downs continue the 1:1; scoring or losing possession ends that exercise without requiring failure. First-event lessons transfer into the team match.

- Meet Hodu (RB), a quarterback teammate, and a linebacker rival in three short pre-play story beats. Working role labels are used instead of inventing permanent character names.
- In formation, select one of the six actual players or their field tag to inspect their role. Cards pause readiness. These same actors participate in the next play.
- Move Hodu into the yellow ready ring and stay there briefly. A snap from the condensed line to the quarterback starts the play; the quarterback then hands the ball to the runner. Release and press a direction again after the handoff.
- On offense, control Hodu with arrows/WASD or the on-screen pad. The blocker engages the left defender for up to three seconds. Other defenders track, telegraph, and lunge. On defense, control Hodu to stop the opponent runner.
- The field uses 100 yards between goal lines, 10-yard end zones, a 53⅓-yard width, yard markings including midfield, a following camera, and a full-field minimap. One world unit equals 2.5 yards, as in the shared rules module.
- Each team receives two possessions. New possessions start at midfield as an explicit mini-match convention. Touchdowns score six; safeties score two for the other team. More points wins; ties remain ties. First downs preserve the spot and continue the same possession. Four unsuccessful attempts end possession.
- First stopped-play, first-down, and turnover lessons wait for acknowledgement. Repeated results are brief. Learning history carries through this match and its replays.
- After the match, see Hodu's yards, first downs, and teammate blocks. Choose one training: speed 9→10.8 yards/second, or lateral reversal response approximately 0.8→0.4 seconds. Each choice changes only its corresponding movement parameter.
- Replay one run from the opening formation with the trained Hodu and a ghost of the first offensive play. Compare gains, remembering that route and controls also affect the result. Continue into another match with the selected upgrade. Growth lasts for the current page session; reloading resets it.

## Practice conventions and limits

This is reduced-team practice, not an 11v11 NFL simulation. Six featured players switch roles on the other team's possession; the UI labels this role-switch practice. The condensed line is the snap origin; the featured blocker supplies the actual blocking interaction. No passes, kicks, penalties, quarters, full position encyclopedia, season, growth tree, or persistent career save are included.

The default first-day scene uses the original shortened practice field. Team play at `team.html` switches to regulation proportions. Optional `practice.html` keeps the old separate offense/defense exercise. Its behavior is documented in [the practice storyboard](docs/product/onboarding-first-play.md).

## Validation

Run `node --test tests/*.test.mjs`. Tests cover shared rules, existing practice, the full simulated match at 15/60 FPS, snap/handoff ordering, paused player cards, fresh input, possession limits, and measurable training changes. They do not establish visual quality, comprehension, or enjoyment.

Read [the v18 scope and acceptance plan](docs/product/first-team-match.md). Browser QA, a real-play recording, and production verification are tracked in the PR. An optional `?record=1` review route offers local WebM recording of the rendered gameplay with scene/score captions. It does not upload video or player data. Stop recording and save explicitly after the run.

## Run and deploy

```sh
python3 -m http.server 8000 --directory dist
node --test tests/*.test.mjs
```

No installation or build is required to run. GitHub branches receive Vercel previews; main automatically tests and deploys. Keep Vercel Authentication set to All Deployments.

Standalone packaging is for scene review only. Use the Vercel build for the complete multi-page progression.

Built with JavaScript, Three.js ([MIT](dist/vendor/THREE-LICENSE.txt)), procedural characters, and DM Sans/Outfit. Existing Hodu character geometry is reused in the new team view. Product direction and iteration priorities belong to Yujin; implementation was AI-assisted.
