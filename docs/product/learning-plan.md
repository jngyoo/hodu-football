# Hodu — Product Roadmap

Updated: 2026-11-23 (America/Los_Angeles)

For implemented features, builds, branches, tests and technical constraints, see [Development status](development-status.md).

## Audience and destination

**Primary audience:** Korean-speaking people who do not understand American football, including people who already enjoy baseball or soccer. International students are an initial use case, not the only audience.

**Goal:** Someone who knows nothing about football grows alongside Hodu and becomes able to watch a real NFL broadcast and explain what is happening.

The experience should feel like a coming-of-age sports story: Hodu struggles, learns to trust teammates, faces a rival, and earns a meaningful place on the team. Learning football enables those moments. Character growth should create a reason to try the next challenge.

### How we will recognize success

After the learning journey, show about one minute of unfamiliar NFL footage containing the setup, a complete play and its aftermath. Ask the player to explain, without hints:

1. Which team is attacking and who has the ball.
2. Why the play ended and what the result means.
3. Which team acts next, from where, and what it is trying to do.

Include a routine stopped play as well as a scoring or possession-change situation across the selected footage; recognizing a touchdown alone is insufficient. Choose footage whose relevant context is visible.

The initial individual success criterion is a correct explanation of all three points in everyday language; position jargon is unnecessary. Record the number of participants who meet it and the misconceptions that remain. This is a proposed evaluation method, not an achieved result or evidence of understanding every NFL rule.

## Learning through Hodu's story

This is the intended chapter structure. Story beats below are design outlines; Hodu's personal ambition and the characters' personalities still need decisions.

| Stage | What happens to Hodu, and what the player does | One question for a beginner | Evidence that this stage works |
| --- | --- | --- | --- |
| 1. Take the field | Hodu steps onto the field for a first chance to belong. Move, find the ball and run toward the end zone. | “Where are you trying to take the ball?” | The player identifies Hodu, the ball and the attacking direction, then reaches the intended area without being steered. |
| 2. Meet resistance | A rival stops Hodu's solo run. Regroup and try again, learning how progress, attempts and the target connect. | “After you are stopped, where does the next play start?” | In a continuing possession, the player expects the stopped spot rather than the original starting point, and understands the remaining attempts and target. |
| 3. Discover teammates | Hodu meets #72 and #07 and learns that teammates create opportunities. Try a short 3:3 attack and defense. | “What did your teammate do that helped you?” | The player links an actual block to usable space and identifies whom to stop on defense. |
| 4. Choose how to grow | Hodu reflects on the encounter with the rival and chooses what to practice. Improve speed or directional response and try the difference. | “What did you improve, and when did it help?” | The player connects the chosen improvement to a concrete movement difference, rather than only an increased number. |
| 5. Trust #07 | Hodu and #07 connect on a first pass. Move into open space; #07 throws automatically; receive the ball and keep running. | “Why did you run there?” | The player identifies space away from a defender as a receiving opportunity and distinguishes a thrown pass from a handoff. |
| 6. Contribute in a game | Hodu faces the rival again with teammates. Use running and receiving in a short game, following possession, progress and score. | “What happens next, and why?” | The player explains a result and the resulting situation, and connects a useful individual action to the team's objective. |
| 7. Have a reason to return | Hodu enters a short season, deepens relationships and develops a team identity. Connect that interest to real NFL players and teams. | “Who would you want to play with or watch again, and why?” | The player voluntarily names a teammate, rival or real team and gives a reason connected to their experience. This is a motivation signal, not a right/wrong answer. |

**Why Hodu plays defense:** “Understanding how they stop you helps you learn how to get past them.” The defense segment lets the player see attacking decisions from the other side. Hodu's main identity need not change; this is a learning exercise.

### Progression and development gates

These questions belong to playtests, not a mandatory in-game quiz. In-game progression follows completion of the playable challenge and its brief outcome. It must not require verbal answers or force a player to fail first.

For development, the evidence column is the acceptance target for each stage. If beginners need prompting or repeatedly misunderstand the outcome, revise that stage before increasing the learning burden. Successful code execution alone does not satisfy these gates. Establish a group-level threshold after the next small pilot rather than inventing a validated pass rate now.

The introductory 3:3 segment ends after one offensive play and one defensive play, regardless of the outcome. A practice shortcut must be clearly presented as practice, without implying that real teams always switch possession after one play.

## Near-term direction

Before the team encounter, #07 invites Hodu to a short evasion warm-up. A completed attempt, including a tackle, offers onward progression; a win is not required. This bridges solo movement and teammates without adding new football rules inside the evasion challenge.

1. **Make the first team encounter active and brief.** Teammates and opponents should visibly contribute. Keep ball-transfer explanations short and tied to the action.
2. **Advance after experiencing both offense and defense.** The agreed scope is one play per side, followed immediately by a recap and growth choice.
3. **Bring growth into the immediate next experience.** Let the player choose a useful improvement, then use it.
4. **Introduce receiving through movement and trust.** The player finds open space and #07 automatically throws. There is no “request pass” button in the agreed design direction.
5. **Combine learned actions in a short game.** Add complexity when it gives the player a new meaningful decision.

First receiving practice uses automatic throwing when Hodu advances into space with separation and a clear lane. The ball has a fixed landing target and assisted automatic reception nearby. A miss or lack of a passing opportunity leads to a brief explanation and another practice attempt. Tune these assistance levels through beginner playtests; implementation status belongs in the linked status document.

The first growth choice is speed or directional response, followed by one retry of the actual opening team formation to experience the change. Compare actual gain and running time, then move into the first receiving challenge. Keep the comparison brief, avoid ghost characters, and do not guarantee improved gain. Position demonstrations remain available; live defenders do not wait for a guided lane exercise. Validate whether this pace supports comprehension in the next pilot.

## What stage 7 should become

- **A short season with recurring encounters:** several connected matches provide reasons to train, face the rival again and see Hodu contribute differently. Season length, rewards and difficulty remain open.
- **Relationships that change through play:** #07, #72 and the rival respond to shared successes and setbacks; later scenes show growing trust and rivalry. Personality and relationship mechanics remain open.
- **A bridge to real football:** invite the player to explore and optionally choose an NFL team to follow, connecting recognizable roles and game situations to real clips. Real-team selection is an invitation, not a prerequisite to enjoy Hodu's fictional team.

These are long-term design directions, not scheduled features. Earlier stages should build the understanding and emotional attachment needed to make them worthwhile.

## Decisions to make

**Decision owner: Yujin Jeong (product owner).** The assistant prepares concrete options, implementation implications and playtest evidence; Yujin makes the final product and character decisions.

| Decision | What needs to be settled | When it matters |
| --- | --- | --- |
| Hodu's appearance | Final visual identity and consistency of face, body, uniform and movement. | Before a broader art pass. |
| Hodu's ambition | What Hodu wants personally and what the first season means to him. | Before writing the chapter scenes. |
| #07 and the rival | Their personalities, relationship with Hodu and distinct roles in his growth. | Before expanding teammate/rival dialogue. |
| Receiving difficulty | Tune separation, throw timing and catch assistance using beginner playtests. Decide when to introduce interceptions and less assistance. | Before expanding receiving into a game. |
| Short combined game | Its objective, length and how running/receiving opportunities are presented. | After receiving is understandable in play. |
| Season and real-team connection | Season structure, persistent progress, relationship depth and the NFL discovery experience. | Before designing stage 7 in detail. |

## Research and next validation

The research foundation currently contains **two interviews**: [INT-001](../research/interviews/INT-001.md) and [INT-002](../research/interviews/INT-002.md). They identify useful problems but cannot establish how common those problems are across the audience. Owner feedback is another input and must remain distinct from independent beginner evidence. Detailed findings are in [Development status](development-status.md#research-foundation).

**Next proposed pilot:** recruit 3–5 people who have not played this prototype and do not understand football. Run individual sessions of about 20 minutes, focused on the opening and team encounter.

- Let them play without coaching. Observe where they stop, need help, lose the ball or disengage.
- Ask the relevant stage question after the action, using neutral wording.
- Record whether they connect the teammate's action to its result and whether they choose to continue.
- Separate active play time, explanation/reading time and presentation time.
- Compare recurring problems before expanding the next stage. This pilot is not yet scheduled or completed.

When the combined learning journey is playable, run the NFL-footage evaluation above. Use comparable unfamiliar clips before and after play to look for transfer beyond memorizing the game's own scenes.

## Keeping the plan useful

Update this roadmap when goals, story beats, stage gates or product decisions change. Update [Development status](development-status.md) when implementation, testing or deployment changes. Keep detailed version specifications linked from that status document.
