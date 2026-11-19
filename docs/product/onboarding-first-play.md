# Opening → first play → next attempt

**Implementation: v13 · Owner: Yujin · Research: INT-001 and INT-002**

## Intent

Make one attempt understandable without interrupting every run. The first defender belongs to attempt one, and every later label reflects that same possession state. Hodu reacts emotionally; the field and result labels explain the rules. Positions, player development, teams, leagues, and the first mini match remain subsequent work.

## Storyboard

| Scene | Experience | Rule/feedback | Advance |
| --- | --- | --- | --- |
| 1. Meet Hodu | Hodu finishes tying his shoes. A short camera view establishes the opponent and both ends, then returns to Hodu. | “안녕, 난 호두야. 오늘 처음 경기에 나가. ……떨리는데, 빨리 뛰고 싶어.” No win-condition lecture. | One “함께 뛰기” button. |
| 2. Warm up | Enter the field with movement available. Pick up the highlighted ball, see the destination, run to the end zone. | Short destination cue and `터치다운! 6점`. No defender in this warmup. | Movement; a brief destination/celebration dialogue. |
| 3. First defended attempt | Hodu carries the ball at a blue start. A yellow target and measured segment establish distance. | `우리 공격`, `1번째 시도 / 최대 4번`, `10야드 ≈ 9.1m`. One rule line: “4번 안에 이 노란 선까지 가면 돼.” | “첫 번째 시도 시작.” Defender waits for movement. |
| 4. Run | Move freely; the ball, target, and remaining distance stay visible. | Crossing the target does not stop the live play. | Actual contact or a touchdown ends the run. |
| 5. First short result | Freeze at contact; retain the initial start and show actual progress. | `1번째 시도 끝`, actual yards advanced/backward and yards remaining. Hodu: “그럼 여기서 이어갈 수 있겠네!” | First short result waits indefinitely. One “다음 시도” button. |
| 6. Continue | Regroup at the ball's stopping point. The yellow target stays fixed; the attempt indicator advances. | `2번째 시도 / 최대 4번`. No additional explanation or start button. | Fresh movement. Subsequent short results auto-continue after 1.5 seconds, or a fresh tap skips the wait. |

The first stop is not scripted. A player may evade the defender and score immediately. The first short-result explanation is delivered only when a short result actually occurs. The same result-pacing convention applies to defense practice.

## Outcome rules

| Outcome at the end of a play | Next state |
| --- | --- |
| Short of target | Consume exactly one attempt. Keep ball progress and target. |
| No gain or backward movement | Consume exactly one attempt. Show zero or backward yards; retain the actual spot. |
| At/past target | Refill attempts; animate the new target from the stopping point. End attack practice with an explicit training-role switch. |
| Touchdown | Show six points; end attack practice and offer defense practice. No forced failure. |
| Fourth attempt short | Transfer possession at the spot; show opponent offense. |
| Own-end-zone tackle | Show safety and two points for the opponent, then transition to defense practice. Kick restarts are outside this prototype. |

Success leading to defense is labeled a **practice role switch**, never a turnover. A real turnover preserves the ball spot. Existing bounded defense practice ends on possession loss or an opponent touchdown.

## Input and display acceptance

- One rule engine owns attempt consumption, distance, and outcomes.
- A stopped play displays its completed attempt number, not the next one prematurely.
- The first result remains readable until the user continues; result graphics do not fade away while waiting.
- No repeated “next” then “start” pair. Automatic results use the same resume path as a click.
- Held keyboard repeat cannot re-enable a cleared direction. Touch input is cleared at boundaries; a new press is required.
- Reduced-motion preference removes the camera sweep while preserving the field overview.
- All user-facing terminology uses “시도”; “down” can be introduced later.

## Measurement and user test

**Target: under 180 seconds** from opening through the resumed second attempt, or through immediate target success/scoring. This is a test target, not an enforced timer. Observe the wider onboarding duration too; avoid shifting slow explanations outside the measured slice.

After each phase transition, inspect browser DevTools → Application → Session Storage → `hodu-onboarding-v13`, or read:

```js
JSON.parse(sessionStorage.getItem('hodu-onboarding-v13'))
```

- `metrics.firstLoopSeconds`: opening through the next attempt or immediate attack success.
- `metrics.offenseSeconds`: opening through the completed attack practice.
- `metrics.totalSeconds`: foreground duration, stopping at practice completion.
- `playSeconds`, `waitSeconds`, `presentationSeconds`: mutually exclusive parts of total time. Reading/input waits count as waits; automatic result displays and transitions count as presentation. Slow foreground frames count in full, even when physics clamps the frame.
- `practiceLog`: completed role, result, play count, and spot history. Its legacy `seconds` field measures simulation time; use `metrics` for elapsed-time analysis.

Storage is local to the tab; a new session replaces its snapshot. No identity or network collection. Inspect at a phase boundary, because storage updates on transitions rather than every frame.

Ask a beginner, without giving an explanation: “Did the run where you were caught count?”, “Where do you start now?”, “Did the yellow target move?”, and “How far is left?” Record time and answers separately. Completion speed does not establish understanding.

## Verification status

- Automated: 79 checks pass, including first-defender accounting at 15/60 FPS, immediate success, no/negative gain, target renewal, turnover, shared defense rules, one-click resume, automatic/skip resume, held keyboard/touch input, elapsed-time accounting, and real-geometry game-loop wiring with a stubbed renderer.
- Browser rendering and desktop/mobile visual QA: pending. This execution environment refused the local HTTP listener.
- Publication: pending. The Sites source endpoint could not resolve from this environment. Existing published v12 is unchanged.
- Three-minute target and comprehension: require observed first-time users. Automated flow checks are not user research.
