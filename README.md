# Hodu — Football Game Prototype

A game for football beginners to learn through play, with Hodu as their rookie player.

- **Vision:** Combine playable football with character progression.
- **Hypothesis:** Connecting player actions to outcomes can help beginners understand the rules.
- **Status:** Early 3D prototype. Learning outcomes have not been tested.

## Play

[Open the demo](https://project-w6d1t.vercel.app/) · Vercel login and project access required.

- **Deploy:** Updates to `main` automatically run tests and deploy to Vercel. Other branches receive preview deployments.
- **Continue development:** See [AGENTS.md](AGENTS.md) for the shared workflow.

- **Dialogue:** Press Enter or click/tap to continue at your own pace.
- **Start:** Meet Hodu with a play-style card describing running speed and direction changes, without arbitrary ratings or future-feature labels, then select “함께 뛰기” (Run together).
- **Move:** Keyboard arrow keys, or hold the on-screen direction buttons on mobile. Directions follow the screen; release to stop.
- **Goal:** Pick up the ball, run into the end zone, and learn what a touchdown means.
- **Transition:** After the first touchdown, a defender walks up to Hodu. They return to the start together before the next run.
- **First opponent:** Attempt one starts with the first defender. There is no uncounted tackle before the four-attempt lesson.
- **Orientation and possession:** A persistent arrow identifies the attacking direction; the ball-carrier label and ground ring follow Hodu on offense and the opponent on defense. The blue start, yellow continuation target, and scoring end zone have distinct labels.
- **Field cues:** Blue starting line, yellow target, and an endpoint-capped, shaded field segment (`출발 → 목표`, `10야드 ≈ 9.1m`). The first result retains the original start and actual gain; regrouping moves the start to the stopping point. The target stays fixed until it is earned.
- **Four attempts:** Reach the yellow line in four plays. A new set is awarded after the play ends beyond the line. Exhausting all four transfers possession to the opponent.
- **Offense practice:** Starts with four chances. First downs refill four attempts and resume Hodu’s offense at the actual stopping point with a new target. Practice ends only at a touchdown, turnover on downs, or safety. A touchdown leads to an explicit “Training: switch roles” transition. A turnover instead transfers the ball at its stopping point.
- **Defense practice:** Opponents use the same four-chance/ten-yard rules. A tackle ends one play; their remaining chances and target stay visible. Practice ends when their possession ends or they score. Conceding a touchdown does not force a retry.
- **Result pacing:** The first stopped play, first down, and turnover on downs each wait for acknowledgement when they actually occur. These three lessons are shared across offense, defense, and practice replays in the current session. Repeated results last 1.5 seconds and resume automatically; a fresh tap can skip them. Direction input must be released and pressed again.
- **Feedback:** Show actual gain, no gain, or retreat. A short play preserves progress; a failed fourth attempt explains the distance shortfall and possession change. First downs renew the target after the play ends, without a second confirmation after regrouping.
- **Restart onboarding:** Reload the page.

## Scope

- **Current:** One greeting/start, pickup and touchdown warmup, then counted offense from the first defender and bounded defense practice. Both roles use `dist/rules.mjs`. See the [implemented storyboard](docs/product/onboarding-first-play.md).
- **Contact:** Stop at first contact, with no pushback animation. Voluntarily running backward can lose yards. A tackle in the ball carrier's own end zone awards a safety; kick restarts are outside this prototype.
- **Training limits:** Offense continues through repeated first downs until scoring or loss of possession; there is no forced play-count cutoff. The longer drive needs fresh timing with beginners. Dialogue waits for the player.
- **Next — first mini match:** Running only; two possessions per team, each starting at midfield. Higher score wins; a tie stays a draw. Target under five minutes. These are training-game conventions, not full regulation football.
- **After that:** Meet 몬드 (short for 아몬드), learn to pass together, then use passing in the next match. Kicking choices and a complete game follow.
- **Later:** Character progression and saved progress. The older boost/blocking simulation remains separate from the learning flow.

## Validation

- **Automated:** Shared rules in both directions, retained spots, negative yards, target renewal, scoring, possession changes, practice endings, input, and rendering-state integration.
- **Session timing:** The latest phase, foreground time breakdown, and completed practices are saved locally at phase transitions in session storage (`hodu-onboarding-v16`). No identity or network analytics. See the storyboard for the three-minute measurement and inspection steps.
- **Next user test:** Observe three football beginners. Record elapsed time per practice, where they leave, and whether they finish. Report exits as counts out of practice starts, alongside the small sample size.
- **Ask before the next play:** “Who attacks next, and from where?” Also ask what the yellow line means and why it moved.
- **Unverified:** Learning, enjoyment, 1–2 minute timing, and dropout targets need real users. Automated checks do not establish comprehension.

## Run Locally

Requires Python 3 and a browser with WebGL support. From the project root:

```sh
python3 -m http.server 8000 --directory dist
```

Open http://localhost:8000. No build or dependency installation required.

## Tests

Requires Node.js with the built-in test runner:

```sh
node --test tests/*.test.mjs
```

- Does not establish visual quality, enjoyment, or learning effectiveness.

## Built With

- **Technology:** JavaScript, Three.js, HTML, and CSS.
- **Assets:** Procedural 3D characters and environment.
- **Third-party:** Three.js r170 ([MIT license](dist/vendor/THREE-LICENSE.txt)); DM Sans and Outfit loaded from Google Fonts.
- **My role:** Product direction, scope, playtesting feedback, and iteration priorities.
- **AI assistance:** Code generation, debugging, and test implementation.

## Standalone demo

Generate a single HTML file that opens directly in a browser:

```sh
python3 scripts/build-standalone.py /tmp/Hodu-v16.html
```

The file includes the vendored engine and all current game modules; no server or installation is required. Production is deployed by Vercel from GitHub main; a standalone file does not update production.

