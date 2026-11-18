# Hodu — Football Game Prototype

A game for football beginners to learn through play, with Hodu as their rookie player.

- **Vision:** Combine playable football with character progression.
- **Hypothesis:** Connecting player actions to outcomes can help beginners understand the rules.
- **Status:** Early 3D prototype. Learning outcomes have not been tested.

## Play

[Open the demo](https://hodu-first-touchdown.yujin-jeong125754.chatgpt.site) · ChatGPT login and site access required.

- **Watch:** A short automated run.
- **Move:** WASD or arrow keys.
- **Boost:** Space.
- **Mobile:** On-screen joystick and boost button.

## Scope

- **Implemented:** Movement, boost, defensive pursuit, blocking, collision detection, tackles, and touchdowns.
- **Not yet implemented:** Passing, downs and distance, character progression, and saved progress.
- **Next:** Test the play experience with beginners, then build the first downs-and-distance learning sequence.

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

- Covers collision detection, scoring, game flow, replay, and pause.
- Does not establish visual quality, enjoyment, or learning effectiveness.

## Built With

- **Technology:** JavaScript, Three.js, HTML, and CSS.
- **Assets:** Procedural 3D characters and environment.
- **Third-party:** Three.js r170 ([MIT license](dist/vendor/THREE-LICENSE.txt)); DM Sans and Outfit loaded from Google Fonts.
- **My role:** Product direction, scope, playtesting feedback, and iteration priorities.
- **AI assistance:** Code generation, debugging, and test implementation.
