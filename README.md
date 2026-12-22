# Hodu — First Team Game

A football game for beginners, combining a first team story, playable mini match, and one real growth choice.

[Play](https://project-w6d1t.vercel.app/) · Vercel Authentication required. Development workflow: [AGENTS.md](AGENTS.md).

[How Hodu started](docs/iterations/00-initial-development/README.md) · [Major Iteration 1 · Football literacy](docs/iterations/01-football-literacy/README.md) · [Interview notes](docs/research/interviews/README.md) · [Product history](docs/iterations/README.md)

## Current connected development build

The connected development build is promoted to the existing production URL at the owner’s request. It preserves the full journey and adds a shared player/ball/goal vocabulary, integrated greeting/cards/demos, deliberate readiness after ball transfer, and common pause and evasion feedback. See the [experience contract and validation](docs/product/experience-contract.md). Start at `/` for the complete game. This development build is identified by commit, not a new numbered Alpha release; see the [release policy](docs/product/release-policy.md).

The opening is a conversation in two parts: Hodu asks what a newcomer would ask and Bori answers. Part 1 says what the game is, from the coin toss and kickoff to a touchdown. Part 2 follows Hodu's first touchdown and shows how an offense moves: four tries for ten yards. Turn the pages at your own pace or skip to meet Hodu, move during the greeting and pick up the ball. Hodu’s first run into the end zone shows the team’s six points before a defender joins the same field. The team sequence is **solo opening → 1:1 possession → evasion → meet teammates → one offensive and one defensive 3:3 possession → growth choice → same-formation retry and comparison → first automatic pass → reception and run → teammate feedback**.

- **MI01 branches (not on `main` yet).** After the first touchdown the path is Rookie Training (practice game → Level 1 → jersey → the fourth-try choice) → Level 2, the first team game (offense built, the rest in progress). The evasion and team chapters below are no longer in that path; they open as labs with `?lab=1`. See [Major Iteration 1](docs/iterations/01-football-literacy/README.md).
- The evasion chapter offers both “meet the team” and replay after a finish, tackle or timeout. Winning is not required to continue. Only experienced rule lessons and a small evasion recap transfer; no score or upgrade is invented. The old isolated experiment remains at `/juke.html?lab=1`.
- Arrival combines each greeting with its full position card and demonstration: center/OL → QB → Hodu/RB, then the rival. Defensive cards remain before the defensive play. Select players in formation to review their roles. The center snaps and blocks, the QB hands off and clears the runner's path, and defenders actively pursue.
- Use arrows/WASD or the on-screen directional pad. [U9] Each side keeps the ball across attempts: four chances to reach the target, a fresh set after a first down, and rotation after a score or turnover. Each result waits for the player.
- [U10] The blue starting line and minimap retain the earned field position between attempts; Hodu prepares behind that line for another handoff. See [field-position validation](docs/product/team-field-progress.md).
- Choose speed (9 → 10.8 yards/second) or lateral response (about 0.4 → 0.2 seconds). Retry the actual first-snap setup once, compare gain and running time, then apply the upgrade in receiving. There is no ghost runner.
- Following a brief teammate invitation, run without the ball into right-forward open space. Bori automatically throws when separation and the passing lane allow it. Follow the yellow landing marker for an assisted automatic catch, then run toward the end zone.
- Incompletion, QB pressure and a covered route explain what happened, show the actual route, and allow retry after a one-second review. Later attempts add a faint open-space hint. Successful reception ends with teammate feedback and another receiving attempt. Growth and acknowledged lessons last within the page session; a reload returns to the start of the saved chapter (see Phase 0 below).

See [development status](docs/product/development-status.md), [the roadmap](docs/product/learning-plan.md), [short practice and growth](docs/product/short-team-growth.md), and [first reception](docs/product/first-reception.md).

## Language, saved progress and playtest events (Phase 0)

The game is available in Korean and English (language menu at the top right, or `?lang=en` / `?lang=ko`). New visitors start in English; returning visitors keep their saved language choice. The furthest chapter reached is saved in the browser, and a returning player can continue from it. Funnel events stay in the browser; `?events=1` shows a facilitator panel with JSON export. See [Phase 0 foundation](docs/product/phase0-foundation.md).

## Practice conventions and limits

**Spectator practice** is optional. Open it from the information menu, pause screen or first-day recap. Watch three fixed sideline plays, predict the next down or possession, then compare the stopped ball and target line. Any answer allows the next scene. Exit returns to the same screen and pause state. The examples use the shared possession rules and a separate practice state. **Restart game** opens the whole-field introduction from the upper-left HODU link, either menu, or spectator practice. Saved chapter progress stays available through Continue. [Watch the first play](docs/product/spectator-evidence/first-play.gif) · [Compare the three mobile results](docs/product/spectator-evidence/phone-scenes.jpg)

This is reduced-team practice, not an 11v11 NFL simulation. Six featured players switch roles for defense. Receiving is a near-end-zone exercise, not a full passing game. Interceptions, contested catches, kicks, penalties, quarters, seasons and persistent career saves are not implemented.

The opening uses a shortened practice field. Team play at `team.html` uses regulation proportions with a 100-yard field, 10-yard end zones and a minimap. Optional `practice.html` preserves the older separate exercise. The original four-possession team simulation remains covered by tests; the default team experience uses one full possession per side before growth.

## Validation

Run `node --test tests/*.test.mjs`. Tests cover shared rules, existing practice, the full simulated match and short-practice-to-reception flow at 15/60 FPS, snap/handoff ordering, paused player cards, fresh input, possession limits, and measurable training changes. They do not establish visual quality, comprehension, or enjoyment.

Read [the v18 scope and acceptance plan](docs/product/first-team-match.md). Browser QA, a real-play recording, and production verification are tracked in the PR. An optional `?record=1` review route offers local WebM recording of the rendered gameplay with scene/score captions. It does not upload video or player data. Stop recording and save explicitly after the run.

## Run and deploy

```sh
python3 scripts/serve.py 8000
node --test tests/*.test.mjs
```

No installation or build is required to run. GitHub branches receive Vercel previews; main automatically tests and deploys. Keep Vercel Authentication set to All Deployments.

Standalone packaging is for scene review only. Use the Vercel build for the complete multi-page progression.

Built with JavaScript, Three.js ([MIT](dist/vendor/THREE-LICENSE.txt)), procedural characters, and DM Sans/Outfit. Existing Hodu character geometry is reused in the new team view. Product direction and iteration priorities belong to Yujin; implementation was AI-assisted.
