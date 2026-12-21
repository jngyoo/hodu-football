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
| L0 · Opening | Two parts hosted by Hodu and Bori: Hodu asks what a newcomer would ask and Bori answers. **Part 1** opens the game with a title card and six scenes on what the game is: the field, how you win, the coin toss and kickoff, the return, a touchdown, Hodu's turn. **Part 2** plays after Hodu's first touchdown, right before Rookie Training, with four scenes on how an offense moves: 10 yards in four tries, the snap, the end of a play, and making it or missing. Each scene holds until the player presses Next, taps or uses a key; Back replays the one before. Most scenes offer one optional extra question. Skip is always visible and lands in the same playable state. No quiz. |
| L1-1 · First touchdown | A small kickoff the player catches. Bori kicks once Hodu is on the way to the glowing ring; the ball comes down to Hodu's raised hands there, and a ball nobody catches waits on the grass. “Catch Bori’s kick”, then “Run into the end zone · Touchdown +6”, with no defender and no yard counting. Bori runs alongside and points the way back after a wrong turn. The player picks one of three celebrations, Bori joins in, and a photo of it becomes the “Hodu’s first touchdown” card. Two lines (“That was easier than I thought!” / “Because nobody was in your way!”) lead into Part 2. |
| L1-2 · Sideline series | Opens with why we watch, then a tackle and the question “Whose ball is it now?”. Then a 3-on-3 series with Start (solid blue) and First down (dashed yellow) lines. The HUD freezes before each prediction and only updates after the answer. Replays never use a down or log a second first answer. Ends with what the player can now read. |
| L1-3 · Defense | Opens with why we switch sides. Same stop seen from the other side, then a 4th & 2 turnover on downs, a one-line summary and a “Take control” 4th & 3 drill. |
| L1-4 · Missions | Opens with “Time to use what you've seen” and the reward. Mission 1 (1st & 10, live) and Mission 2 (4th & 1). After two failures Hodu can choose slower defenders. “Judge from the sideline” in the pause card replaces both runs with watch-and-call scenes. |
| Level 1 · Locker | Level 1 is saved before the locker. Hodu picks #13, #23 or #28 next to Bori #7 and Mond #72, previews front and back, keeps the number, then high-fives and poses for a team photo. “Practice dodging” or “Save & exit”. |
| Carry-over | The chosen number appears in dodging, team practice, receiving, replays and labels. A saved player resumes at an unclaimed jersey or the next unfinished practice. |

Visual language: teal ring `#73ded0` marks Hodu, a gold diamond `#ffcf68` marks the ball. Line styles and text labels keep them distinct without color or sound. With `?events=1` the funnel adds first control, first prediction, Level 1 and jersey confirmed.

### Why the opening is a paced conversation

The first version was an 18.6-second film. In the owner's own playthrough the captions changed before they could be read: the touchdown rule stayed up for 1.15 seconds. The interviews point the same way. Beginners had already heard “four tries for ten yards”, but couldn't connect it to the picture ([INT-001](../../research/interviews/INT-001.md), [INT-003](../../research/interviews/INT-003.md)).

The second version let the player turn eight pages. The owner's playthrough then found that each page stated a fact without answering the question the page before had raised: who kicks the ball to whom, where the offense starts after the catch, why the limit is four tries, and what “2nd & 6” means.

The third version was one conversation of eleven pages. The owner's playthrough found that the four middle pages (snap, tackle, four tries, renewal) still didn't connect: a play and a try were shown in separate pages and nothing said that one play uses one try.

- **The player turns the page.** Part 1's motion takes 24.4 seconds and Part 2's 20.4 seconds, plus reading time. This replaces the earlier target of about 20 seconds to first control.
- **Two parts.** Part 1 says what the game is and gets the player to the first run sooner. Part 2 explains how an offense moves after the player has run once, right before the training that uses it.
- **Each scene answers a question.** Hodu, the newcomer, asks it. Bori answers. The coin toss says who kicks, and the return shows where the offense starts.
- **The goal comes before the method.** Part 2 opens with the 10-yard box and four unused tries, then shows one play from snap to tackle without a cut. The tackle is what turns one try off.
- **A term is named after it is seen.** “Snap” and “tackle” appear as a word on the action, after the motion. “2nd & 6” and “quarterback” are left to Rookie Training.
- **Follow-up questions are optional.** One button per scene lets Hodu ask one more thing, such as what happens if the kick isn't caught. `overview_more` records which ones are opened.
- **Charm carries the length.** Hodu and Bori stand beside the dialogue and react to the action, the crowd bobs and jumps, and tackled players see stars.

### The first run is the opening's kickoff, played

The first run used to count 10-yard boxes before Part 2 had explained them. It now repeats only what Part 1 showed: a kick, a catch, a run to the far end zone and six points.

- **Same two voices.** Every line is Hodu or Bori, with the opening's name chips. Hodu admits to shaking hands; Bori answers that theirs shook too. Moving ends the line, so the first move is as early as before (0.7 s).
- **The kick meets the runner.** Bori waits until Hodu is within 7 units of the ring, then kicks (0.3 s wind-up, 0.9 s in the air), about the time Hodu needs to get there. Nothing is timed before that, so reading the line first costs nothing. In the ring Hodu raises both arms and the ball bends to them. A runner who arrives up to half a second late still makes the catch. An earlier version kicked on the first move and was too easy to miss.
- **No way to fail.** A dropped kick stays in the ring and Bori says “No problem. Pick it up and run!”. There is no defender and no quiz.
- **A keepsake.** The celebration is the player's choice (`first_celebration` records it). The card is a real photo of that moment, kept in session storage and pinned beside Hodu's locker when the jersey is picked. It is gone when the tab closes.
- **Not here:** 10 yards, four tries and the snap. Those belong to Part 2.

Hodu's running speed and controls are unchanged.

### Every training chapter says why it is there

The owner's playthrough: “I don't understand why we do L1-2, L1-3 and L1-4, or what they are meant to teach.” The chapters taught the right things but never said so, and the first ones repeated the opening's Part 2. The opening now tells; training applies.

| Chapter | Opens with | The player does | Closes with |
| --- | --- | --- | --- |
| 1 of 4 · Score a Touchdown | Bori's kick | Catch, run, celebrate | The keepsake, then Part 2 |
| 2 of 4 · How Football Works | Hodu: “I want to run! Why are we watching first?” Bori: “You run smarter once you can read the game.” | Calls four plays, starting with “Tackled! Whose ball is it now?” | “Now you can read it: which try, and how far to go.” |
| 3 of 4 · Stop Them | Hodu: “Why are we on defense now?” Bori: “Because the ball changes hands! Same rule, seen from the other side.” | Sees a tackle that still gives up a first down, calls a fourth-down stop, then makes one | “Stop them short on the fourth try and the ball is ours. Now you make the stop!” |
| 4 of 4 · Rookie Challenge | Hodu: “Now I get to run, right?” Bori: “Time to use what you've seen.” | Earns a first down, then one yard on the last try | Level 1 and the jersey |

- **One card per chapter.** The first touchdown is chapter 1. The tackle that used to be watched under “Watch the play” is now the first question of chapter 2, so the card no longer says “1 of 4” after Part 2.
- **No repeated rule.** “We have four tries to gain ten yards” and “Reach yellow and we get four new tries” are gone from chapter 2; Part 2 already says both. The one new thing is the notation: “On screen, ‘1st & 10’ means first try, 10 yards to go.” This departs from the brief's quoted lines.
- **One Korean word.** Training said “시도” where the opening says “기회”. Training now says “기회” too. Older pages (team practice, the standalone practice page) still say “시도”.
- **Said once.** The purpose lines don't repeat on a retry, and a player who resumes mid-training still gets the chapter card. The sideline-judging route has its own line for chapter 4.

Training now has four predictions; `prediction` events carry `question: "still"` for the first.

Pacing, order and tone are a design judgment that beginners other than the owner haven't tested. With `?events=1`, `overview_scene`, `overview_more` and `overview_done` record, per part, which scenes were seen, how often Back was used, where Skip was pressed and the time taken.

## What would count as progress?

Compare the reference build with the proposed opening using beginners of similar experience and the same time budget. Give both groups unfamiliar sideline plays without Hodu's hints. Include a short gain, a new first down and a failed fourth-down run. Change the attacking team and direction across examples.

- **Primary measure.** On the first unaided response, can the viewer identify who attacks next and explain why using the down and the spot of the ball? Record both parts. Count a scene as correct only when both are right.
- **Keep the game enjoyable.** Track time to first control, requests for help and whether players choose another run. Record retries separately.
- **Decision.** If players improve only on familiar prompts, revisit the cues before building more chapters. If understanding improves but players disengage, shorten the guided sequence. Check transfer to unfamiliar broadcast footage separately.

No comparative results are available yet. [Review all four pre-iteration sessions](../../research/interviews/README.md) · [Iteration history](../README.md)
