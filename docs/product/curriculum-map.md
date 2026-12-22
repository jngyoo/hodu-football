# Hodu — Curriculum Map

Updated: 2026-12-22 (America/Los_Angeles) · Status: draft for owner review

The [roadmap](learning-plan.md) defines success as explaining unfamiliar NFL footage. This map works backward from that goal: which concepts a viewer needs, how often they appear in a broadcast, and where Hodu teaches them. Use it to choose what Stage 6 and later must include and to find gaps that interviews alone will not reveal.

Coverage was checked against `main` @ `0151da2` (README, `dist/`). “Taught” means a player meets the concept in normal play, not that comprehension has been validated.

## The three success questions

- **Q1** — Which team is attacking, and who has the ball?
- **Q2** — Why did the play end, and what does the result mean?
- **Q3** — Which team acts next, from where, and what is it trying to do?
- **Why** — Not required by the success criterion, but requested in [INT-002](../research/interviews/INT-002.md) and [INT-003](../research/interviews/INT-003.md): why a team made a choice and what it means.

## Priority

- **P1** — Needed to answer Q1–Q3 in ordinary footage.
- **P2** — Frequent in broadcasts; missing it causes confusion, but a viewer can still follow the play.
- **P3** — Strategy and prediction (the “why” layer).
- **P4** — Rare or specialist; explain only when it appears.

## Map

Frequency: **every play** · **every drive** (each possession) · **every score** · **several per game** · **rare**.

### Structure and possession

| Concept | Frequency | Supports | Priority | Hodu today | Recommended stage |
|---|---|---|---|---|---|
| Offense vs. defense; one team has the ball | Every play | Q1 | P1 | ✅ Taught (opening, 3:3 practice) | — |
| Ball carrier | Every play | Q1, Q2 | P1 | ✅ Gold marker and status strip | — |
| End zones and attacking direction | Every play | Q1 | P1 | ✅ Opening | — |
| Possession lasts across plays until a score or turnover | Every drive | Q3 | P1 | ✅ 3:3 practice [U9] | — |
| 100-yard field and field position | Every play | Q3 | P1 | 🔸 Minimap shows yards to the end zone; own/opponent half not named | Stage 6 |

### Downs and plays

| Concept | Frequency | Supports | Priority | Hodu today | Recommended stage |
|---|---|---|---|---|---|
| Four downs to gain 10 yards | Every play | Q2, Q3 | P1 | ✅ Taught | — |
| First down renews the downs | Every drive | Q2, Q3 | P1 | ✅ Taught [L1, U10] | — |
| Line of scrimmage (where the next play starts) | Every play | Q3 | P1 | ✅ Blue start line | — |
| First-down line (yellow in broadcasts) | Every play | Q3 | P1 | ✅ Yellow target line — matches the TV convention | — |
| **Broadcast notation: “3rd & 7”, “OWN 35”** | Every play (on screen) | Q3 | P1 | ❌ Game says “3rd attempt · 7 yards to target” | **Near-term**: add the notation beside the existing text |
| Snap starts the play | Every play | Q1 | P1 | ✅ Taught | — |
| Tackle ends the play | Every play | Q2 | P1 | ✅ Taught [L2] | — |
| Out of bounds ends the play | Several per game | Q2 | P2 | 🔸 Implemented, rarely explained | Stage 6 |
| Turnover on downs | Rare | Q2, Q3 | P2 | ✅ Taught | — |

### Running and passing

| Concept | Frequency | Supports | Priority | Hodu today | Recommended stage |
|---|---|---|---|---|---|
| Handoff vs. pass | Every play | Q1 | P1 | ✅ Taught | — |
| Blocking opens space | Every play | Why | P2 | ✅ Taught | — |
| Incomplete pass stops the play at the previous spot | Every drive | Q2, Q3 | P1 | ✅ Level 2, and Level 3 as the quarterback | — |
| Sack: tackled before the throw, and the ground is lost | Several per game | Q2 | P2 | 🔸 Level 3, only when it happens to the player | — |
| Interception (turnover) | Several per game | Q2, Q3 | P2 | ❌ | Stage 6–7 |
| Fumble (turnover) | Several per game | Q2, Q3 | P2 | ❌ | Stage 7 |

### Scoring and kicking

| Concept | Frequency | Supports | Priority | Hodu today | Recommended stage |
|---|---|---|---|---|---|
| Touchdown = 6 points | Every score | Q2 | P1 | ✅ Taught | — |
| **Extra point (1) or two-point try after a touchdown** | Every touchdown | Q2, Q3 | P1 | ❌ | **Stage 6** |
| **Kickoff after a score and at the start of each half** | Every score | Q3 | P1 | 🔸 Shown once in the opening ([MI01](../iterations/01-football-literacy/README.md)); not after a score | **Stage 6** (kick and return after a touchdown) |
| **Field goal = 3 points** | Several per game | Q2 | P1 | ❌ | **Stage 6** |
| **Punt on 4th down** | Most drives | Q2, Q3, Why | P1 | ❌ | **Stage 6** |
| **4th-down choice: go for it, punt, or kick a field goal** | Most drives | Q3, Why | P1 | ❌ — the INT-003 “why kick it 80 yards?” question | **Stage 6**: the first strategic decision the player makes |
| Safety = 2 points | Rare | Q2 | P4 | 🔸 Implemented in rules, rarely seen | — |

### Clock and stoppages

| Concept | Frequency | Supports | Priority | Hodu today | Recommended stage |
|---|---|---|---|---|---|
| Four quarters, halftime | Every game | Q3 | P2 | ❌ | Stage 7 (season or full game) |
| Clock stops (incomplete pass, out of bounds, timeout) | Every drive | Q3 | P2 | ❌ — asked in INT-003 | Stage 7, or a one-line explanation when it happens |
| Timeouts (three per half) | Several per game | Why | P3 | ❌ — INT-003 example of useful commentary | Stage 7 |
| Two-minute warning; late-game clock management | Every game | Why | P3 | ❌ | Stage 7 |

### Penalties

| Concept | Frequency | Supports | Priority | Hodu today | Recommended stage |
|---|---|---|---|---|---|
| Yellow flag: a penalty moves the ball and the down may be replayed | Many per game | Q2, Q3 | P2 | ❌ — asked in INT-003 | Stage 6–7 as a short explanation, not a full rule system |
| Common penalties (false start, holding, offside, pass interference) | Many per game | Q2 | P3 | ❌ | Stage 7 or NFL bridge |

### Players and strategy

| Concept | Frequency | Supports | Priority | Hodu today | Recommended stage |
|---|---|---|---|---|---|
| Position groups: OL, QB, RB, receivers / DL, LB, secondary | Every play | Q1, Why | P2 | 🔸 Level 3 names running back and quarterback, with a team diagram and position cards; the line and receivers come next | Level 3, parts 3 and 4; the defense in a later level |
| 11 players per side | Every play | Q1 | P2 | ✅ Level 3 is played eleven against eleven; three defenders decide each play | — |
| Wide receiver, tight end, cornerback | Every play | Q1, Why | P2 | ❌ | Stage 6 (passing game) |
| Personnel changes each play (e.g., 3 vs. 4 receivers) and the defense responds | Every play | Why | P3 | ❌ | Stage 6–7 as a player decision |
| Reading run vs. pass from the formation | Every play | Why | P3 | ❌ | Stage 7 |
| Offense needs 7 players on the line; only some players may catch a forward pass | Every play | — | P4 | ❌ (the Level 3 formation follows it, unexplained) | Only if a penalty explanation needs it |
| Replay review and challenges | Several per game | — | P4 | ❌ | NFL bridge |
| Overtime | Rare | — | P4 | ❌ | NFL bridge |

## Largest gaps against the success criterion

1. **Kicking game and the 4th-down choice.** Without punts, kickoffs and field goals, a viewer cannot explain who acts next after most drives (Q3). This is also the first natural “why” decision.
2. **Scoring beyond 6 points.** Extra points and field goals appear in nearly every game.
3. **Broadcast notation.** The game teaches downs and distance, but not the “3rd & 7” form shown on TV. Small change, direct transfer.
4. **Seeing 11 players.** The rules transfer, but finding the ball among 22 players (INT-001, INT-003) is never practiced.

## How to use this map

- When defining Stage 6, start from the P1 rows marked ❌. Add a concept only when the player meets it in play.
- Penalties and the clock may work better as short in-context explanations than as full simulations. Decide per concept.
- Update the “Hodu today” column when a PR changes coverage, and validate P1 rows with the NFL-footage evaluation in the roadmap.
