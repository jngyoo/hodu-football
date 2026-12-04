# Hodu — Product Roadmap

Updated: 2026-11-25 (America/Los_Angeles)

For implemented features, builds, branches, tests and technical constraints, see [Development status](development-status.md).

## Audience and destination

**Primary audience:** Beginners who do not understand American football, starting with international students at UC Berkeley. The game supports Korean and English.

**Goal:** Someone who knows nothing about football grows alongside Hodu and becomes able to watch a real NFL broadcast and explain what is happening.

The experience should feel like a coming-of-age sports story: Hodu struggles, learns to trust teammates, faces a rival, and earns a meaningful place on the team. Learning football enables those moments. Character growth should create a reason to try the next challenge.

### How we will recognize success

After the learning journey, show about one minute of unfamiliar NFL footage containing the setup, a complete play and its aftermath. Ask the player to explain, without hints:

1. Which team is attacking and who has the ball.
2. Why the play ended and what the result means.
3. Which team acts next, from where, and what it is trying to do.

Include a routine stopped play as well as a scoring or possession-change situation across the selected footage; recognizing a touchdown alone is insufficient. Choose footage whose relevant context is visible.

The initial individual success criterion is a correct explanation of all three points in everyday language; position jargon is unnecessary. Record the number of participants who meet it and the misconceptions that remain. This is a proposed evaluation method, not an achieved result or evidence of understanding every NFL rule.

The [curriculum map](curriculum-map.md) lists the concepts this evaluation requires, how often each appears in a broadcast, and where Hodu teaches it. Use it to scope Stage 6 and later.

## Learning through Hodu's story

This is the intended roadmap stage structure. Story beats below are design outlines; Hodu's personal ambition and the characters' personalities still need decisions.

| Stage | What happens to Hodu, and what the player does | One question for a beginner | Evidence that this stage works |
| --- | --- | --- | --- |
| 1. Take the field | Hodu steps onto the field for a first chance to belong. Move, find the ball and run toward the end zone. | “Where are you trying to take the ball?” | The player identifies Hodu, the ball and the attacking direction, then reaches the intended area without being steered. |
| 2. Meet resistance | A rival stops Hodu's solo run. Regroup and try again, learning how progress, attempts and the target connect. | “After you are stopped, where does the next play start?” | In a continuing possession, the player expects the stopped spot rather than the original starting point, and understands the remaining attempts and target. |
| 3. Discover teammates | Hodu meets Mond (#72) and Bori (#7) and learns that teammates create opportunities. Try one offensive and one defensive 3:3 possession. | “What did your teammate do that helped you?” | The player links an actual block to usable space and identifies whom to stop on defense. |
| 4. Choose how to grow | Hodu reflects on the encounter with the rival and chooses what to practice. Improve speed or directional response and try the difference. | “What did you improve, and when did it help?” | The player connects the chosen improvement to a concrete movement difference, rather than only an increased number. |
| 5. Trust Bori (#7) | Hodu and Bori connect on a first pass. Move into open space; Bori throws automatically; receive the ball and keep running. | “Why did you run there?” | The player identifies space away from a defender as a receiving opportunity and distinguishes a thrown pass from a handoff. |
| 6. Contribute in a game | Hodu faces the rival again with teammates. Use running and receiving in a short game, following possession, progress and score. | “What happens next, and why?” | The player explains a result and the resulting situation, and connects a useful individual action to the team's objective. |
| 7. Have a reason to return | Hodu enters a short season, deepens relationships and develops a team identity. Connect that interest to real NFL players and teams. | “Who would you want to play with or watch again, and why?” | The player voluntarily names a teammate, rival or real team and gives a reason connected to their experience. This is a motivation signal, not a right/wrong answer. |

**Why Hodu plays defense:** “Understanding how they stop you helps you learn how to get past them.” The defense segment lets the player see attacking decisions from the other side. Hodu's main identity need not change; this is a learning exercise.

### Roadmap stages and in-game chapters

In documentation, **Stage N** means a roadmap stage; **Chapter N** means the game UI chapter in [`CHAPTERS`](../../dist/experience.mjs). Their numbering is not interchangeable. This mapping describes the current prototype, not completed learning gates.

| Roadmap stage | In-game chapter |
| --- | --- |
| Stage 1 — Take the field | Chapter 1 — First touchdown |
| Stage 2 — Meet resistance | Chapter 2 — First rival |
| Bridge between Stages 2 and 3 | Chapter 3 — The dodge (evasion) |
| Stage 3 — Discover teammates | Chapter 4 — With teammates; Chapter 5 — Offense & defense |
| Stage 4 — Choose how to grow | Chapter 6 — First growth |
| Stage 5 — Trust Bori (#7) | Chapter 7 — First pass |
| Stage 6 — Contribute in a game | Future work; no current chapter |
| Stage 7 — Have a reason to return | Future work; no current chapter |

### Progression and development gates

Use these questions in moderated playtests. The main story advances through play and its brief outcome, without requiring a correct answer. The optional spectator practice asks players to predict the next play after three scripted tackles. A wrong prediction still allows the next scene. Finishing the activity records participation. Learning transfer needs observation with unfamiliar plays.

For development, the evidence column is the acceptance target for each stage. If beginners need prompting or repeatedly misunderstand the outcome, revise that stage before increasing the learning burden. Successful code execution alone does not satisfy these gates. Establish a group-level threshold after the next small pilot rather than inventing a validated pass rate now.

Keep the implemented [U9 possession rules](../../README.md#current-connected-development-build): the introductory 3:3 segment ends after one full offensive possession and one full defensive possession. Each side has four chances to reach the target, normally 10 yards; a first down renews the chances and target. A score or turnover ends the possession and switches sides. A tackle alone does not switch sides when chances remain. Results wait for acknowledgement, and the next attempt retains the earned field position.

## Near-term direction

Before the team encounter, Bori (#7) invites Hodu to a short evasion warm-up. A completed attempt, including a tackle, offers onward progression; a win is not required. This bridges solo movement and teammates without adding new football rules inside the evasion challenge.

1. **Make the first team encounter active and brief.** Teammates and opponents should visibly contribute. Keep ball-transfer explanations short and tied to the action.
2. **Advance after experiencing both offense and defense.** Keep one full possession per side, followed by a recap and growth choice; do not rotate after every play.
3. **Bring growth into the immediate next experience.** Let the player choose a useful improvement, then use it.
4. **Introduce receiving through movement and trust.** The player finds open space and Bori (#7) automatically throws. There is no “request pass” button in the agreed design direction.
5. **Combine learned actions in a short game.** Add complexity when it gives the player a new meaningful decision.

First receiving practice uses automatic throwing when Hodu advances into space with separation and a clear lane. The ball has a fixed landing target and assisted automatic reception nearby. A miss or lack of a passing opportunity leads to a brief explanation and another practice attempt. Tune these assistance levels through beginner playtests; implementation status belongs in the linked status document.

The first growth choice is speed or directional response, followed by one retry of the actual opening team formation to experience the change. Compare actual gain and running time, then move into the first receiving challenge. Keep the comparison brief, avoid ghost characters, and do not guarantee improved gain. Position demonstrations remain available; live defenders do not wait for a guided lane exercise. Validate whether this pace supports comprehension in the next pilot.

The current build already includes Korean/English display, saved chapters and local funnel events ([Phase 0](phase0-foundation.md)), [sound](sound.md), and [L1–L4 learning clarity](learning-clarity.md). These are implemented foundations, separate from the pending INT-003 work below. See [Development status](development-status.md) for scope and validation limits.

### Decisions after INT-003 (2026-11-25)

These are owner decisions for subsequent implementation and validation, not results established by one interview. This documentation-only Phase 0 implements no INT-003 gameplay changes. Existing behaviors marked “keep” remain in place; new presentation, names and routes are pending.

- Keep the fresh-input rule after ball transfer; make the wait clearly read as “your turn”.
- Keep one perspective, with no perspective switching; show every player's assignment during the wait.
- Keep prediction questions in the optional spectator practice, available from the menu and first-day recap. Players can finish the main story without opening it.
- Treat 7v7/11v11 progression as a Stage 6–7 direction, not near-term work.
- Show side and role in the play-state goal chip.
- Name the opponents: #54 Pecan (rival, LB), #91 Kong (DL), and #21 Bam (S).
- Rotate three fixed routes for the opposing runner in defensive practice, without randomness. Keep player speeds unchanged for now.
- Show a sidestep direction arrow only on the first chance.
- Consider a one-line “why it matters” commentary experiment after the next pilot; it is not a committed feature.
- Reserve the ending objective of one offensive touchdown attempt and one defensive stop for Stage 6; it does not replace the current introductory possession rules.

## What Stage 7 should become

- **A short season with recurring encounters:** several connected matches provide reasons to train, face the rival again and see Hodu contribute differently. Season length, rewards and difficulty remain open.
- **Relationships that change through play:** Bori (#7), Mond (#72) and the rival respond to shared successes and setbacks; later scenes show growing trust and rivalry. Personality and relationship mechanics remain open.
- **A bridge to real football:** invite the player to explore and optionally choose an NFL team to follow, connecting recognizable roles and game situations to real clips. Real-team selection is an invitation, not a prerequisite to enjoy Hodu's fictional team.

These are long-term design directions, not scheduled features. Earlier stages should build the understanding and emotional attachment needed to make them worthwhile.

## Decisions to make

**Decision owner: Yujin Jeong (product owner).** The assistant prepares concrete options, implementation implications and playtest evidence; Yujin makes the final product and character decisions.

| Decision | What needs to be settled | When it matters |
| --- | --- | --- |
| Hodu's appearance | Final visual identity and consistency of face, body, uniform and movement. | Before a broader art pass. |
| Hodu's ambition | What Hodu wants personally and what the first season means to him. | Before writing the chapter scenes. |
| Bori (#7) and the rival | Their personalities, relationship with Hodu and distinct roles in his growth. | Before expanding teammate/rival dialogue. |
| Player speed and body type by position | Revisit after the pilot, using the growth comparison and validation data. | After the next pilot. |
| Receiving difficulty | Tune separation, throw timing and catch assistance using beginner playtests. Decide when to introduce interceptions and less assistance. | Before expanding receiving into a game. |
| Short combined game | Length and presentation of running/receiving opportunities around the Stage 6 ending objective above. | After receiving is understandable in play. |
| Season and real-team connection | Season structure, persistent career progress, relationship depth and the NFL discovery experience. | Before designing Stage 7 in detail. |

## Research and next validation

The research foundation currently contains **three interviews**: [INT-001](../research/interviews/INT-001.md), [INT-002](../research/interviews/INT-002.md), and [INT-003](../research/interviews/INT-003.md). INT-003 is the first observation of a beginner playing the prototype; one participant, and speaker labels in the transcript are partly unreliable. These interviews identify useful problems but cannot establish how common they are or validate the learning gates. Owner feedback and product decisions remain separate from independent beginner evidence. Detailed findings are in [Development status](development-status.md#research-foundation).

**Next proposed pilot:** recruit 3–5 people who have not played this prototype and do not understand football. Run individual sessions of about 20 minutes, focused on the opening and team encounter.

- Let them play without coaching. Observe where they stop, need help, lose the ball or disengage.
- Ask the relevant stage question after the action, using neutral wording.
- Record whether they connect the teammate's action to its result and whether they choose to continue.
- Separate active play time, explanation/reading time and presentation time.
- Compare recurring problems before expanding the next stage. This next group pilot is not yet scheduled or completed.

When the combined learning journey is playable, run the NFL-footage evaluation above. Use comparable unfamiliar clips before and after play to look for transfer beyond memorizing the game's own scenes.

## Keeping the plan useful

Update this roadmap when goals, story beats, stage gates or product decisions change. Update [Development status](development-status.md) when implementation, testing or deployment changes. Keep detailed version specifications linked from that status document.
