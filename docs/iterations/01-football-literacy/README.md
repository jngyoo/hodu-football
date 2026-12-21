# Major Iteration 1 · Football literacy

**Why would fans cheer when their own runner gets tackled?** On third down with two yards to go, a three-yard run earns a fresh set of downs. The tackle ends the play, but the offense has achieved its goal.

**Stage** · First build in review (feature branch `feat/mi01-football-literacy`). Beginner testing is pending.

[How Hodu evolved from its first playable build to the reference build](../00-initial-development/README.md)

## Why change the opening?

The [original learning goal](../../product/learning-plan.md#how-we-will-recognize-success) was to help a beginner explain an unfamiliar NFL play. The interviews exposed a gap between what players could do in Hodu and what we could infer from watching them play.

- **Knowing the rule still leaves a visual problem.** [INT-001](../../research/interviews/INT-001.md) couldn't identify one attempt or judge ten yards. [INT-003](../../research/interviews/INT-003.md) knew the broad rules but lost track of possession at a live game.
- **An ordinary tackle can be the most useful teaching moment.** [INT-002](../../research/interviews/INT-002.md) wanted to judge whether a play was good. [INT-003](../../research/interviews/INT-003.md) enjoyed the chase but couldn't always explain why a move mattered. Getting through a drill tells us little about that judgment.
- **The expert review suggested a way to practice it.** [INT-004](../../research/interviews/INT-004.md) valued the gradual progression and proposed pausing a sideline view before revealing the next down. This is a design hypothesis to test with beginners.

The [reference build](https://github.com/jngyoo/hodu-football/tree/4036c04d09ff8a1f03082b5c323693d39bc5f89e) already includes a [field overview](https://github.com/jngyoo/hodu-football/pull/19) and [three optional spectator scenes](https://github.com/jngyoo/hodu-football/pull/20). A player can finish the story without trying them. The four earlier sessions do not establish a performance baseline for this build.

## What to prioritize in the first level

**Hypothesis.** Letting beginners watch and predict an outcome before they have to steer Hodu will help them explain an unfamiliar play on their own.

| Proposed change | Why it matters |
| --- | --- |
| Keep the first touchdown playable. Introduce a tackle as the end of one attempt. | Preserve the fun of running and give one down a visible start and end. |
| Bring sideline practice into the main path. Show “1st & 10” beside the ball and target line from the first snap. | Let players watch the starting spot move while the target stays put. Ask for a prediction before showing the result. |
| Show the same stop from both teams' perspectives. Then let the player defend and run a separate fourth-and-one challenge. | A defender can make a tackle and still concede a first down. A separate challenge lets every player experience the stakes without forcing three failed attempts. |

## What the first build contains

| Part | What the player sees and does |
| --- | --- |
| L0 · Opening | Eight short scenes with 22 players: the field, 10 yards, two teams, a kickoff, a snap, a tackle, a touchdown, Hodu's turn. Each scene holds until the player presses Next, taps or uses a key; Back replays the one before. Skip is always visible and lands in the same playable state. No quiz. |
| L1-1 · First touchdown | Hodu can move during the greeting. “Pick up the ball”, then “Run into the end zone · Touchdown +6”. The run crosses the same gold 10-yard boxes the opening counted (“+10 yards”, “+20 yards”, “25 yards run”). Hodu gets a pointer back after running the wrong way. A sideline demo then shows a tackle ending one down. |
| L1-2 · Sideline series | A 3-on-3 series with Start (solid blue) and First down (dashed yellow) lines. The HUD freezes before each prediction and only updates after the answer. Replays never use a down or log a second first answer. |
| L1-3 · Defense | Same stop seen from the other side, then a 4th & 2 turnover on downs and a “Take control” 4th & 3 drill. |
| L1-4 · Missions | Mission 1 (1st & 10, live) and Mission 2 (4th & 1). After two failures Hodu can choose slower defenders. “Judge from the sideline” in the pause card replaces both runs with watch-and-call scenes. |
| Level 1 · Locker | Level 1 is saved before the locker. Hodu picks #13, #23 or #28 next to Bori #7 and Mond #72, previews front and back, keeps the number, then high-fives and poses for a team photo. “Practice dodging” or “Save & exit”. |
| Carry-over | The chosen number appears in dodging, team practice, receiving, replays and labels. A saved player resumes at an unclaimed jersey or the next unfinished practice. |

Visual language: teal ring `#73ded0` marks Hodu, a gold diamond `#ffcf68` marks the ball. Line styles and text labels keep them distinct without color or sound. With `?events=1` the funnel adds first control, first prediction, Level 1 and jersey confirmed.

### Why the opening became player-paced

The first version was an 18.6-second film. In the owner's own playthrough the captions changed before they could be read: the touchdown rule stayed up for 1.15 seconds. The interviews point the same way. Beginners had already heard “four tries for ten yards”, but couldn't connect it to the picture ([INT-001](../../research/interviews/INT-001.md), [INT-003](../../research/interviews/INT-003.md)).

- **The player turns the page.** Watching every scene's motion takes 31.5 seconds plus reading time. This replaces the earlier target of about 20 seconds to first control.
- **Rules appear as pictures first.** Ten yards is a gold box on the field, and the first example run is stopped after four yards. The sideline series still does the teaching.
- **A kickoff opens the example game** because it is the first thing a viewer sees in a broadcast. Kicking and returning rules wait for the stage where Hodu plays a real game.

Pacing and order are a design judgment that beginners haven't tested. With `?events=1`, `overview_scene` and `overview_done` record which scenes were seen, how often Back was used, where Skip was pressed and the time taken.

## What would count as progress?

Compare the reference build with the proposed opening using beginners of similar experience and the same time budget. Give both groups unfamiliar sideline plays without Hodu's hints. Include a short gain, a new first down and a failed fourth-down run. Change the attacking team and direction across examples.

- **Primary measure.** On the first unaided response, can the viewer identify who attacks next and explain why using the down and the spot of the ball? Record both parts. Count a scene as correct only when both are right.
- **Keep the game enjoyable.** Track time to first control, requests for help and whether players choose another run. Record retries separately.
- **Decision.** If players improve only on familiar prompts, revisit the cues before building more chapters. If understanding improves but players disengage, shorten the guided sequence. Check transfer to unfamiliar broadcast footage separately.

No comparative results are available yet. [Review all four pre-iteration sessions](../../research/interviews/README.md) · [Iteration history](../README.md)
