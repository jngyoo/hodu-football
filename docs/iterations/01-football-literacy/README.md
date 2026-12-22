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

**Revised after the owner's playthroughs.** The watch-and-predict chapters did not work for the owner: “still complicated, hectic, hard to learn from, and I can't tell what it is for”, and of the prediction questions, “what am I even guessing?”. Rookie Training is now one short practice game that the player plays from start to finish, with no questions. The hypothesis above is therefore not what this build tests; see [Training is one practice game](#training-is-one-practice-game).

## What the first build contains

| Part | What the player sees and does |
| --- | --- |
| L0 · Opening | Two parts hosted by Hodu and Bori: Hodu asks what a newcomer would ask and Bori answers. **Part 1** opens the game with a title card and six scenes on what the game is: the field, how you win, the coin toss and kickoff, the return, a touchdown, Hodu's turn. **Part 2** plays after Hodu's first touchdown, right before Rookie Training, with four scenes on how an offense moves: 10 yards in four tries, the snap, the end of a play, and making it or missing. Each scene holds until the player presses Next, taps or uses a key; Back replays the one before. Most scenes offer one optional extra question. Skip is always visible and lands in the same playable state. No quiz. |
| L1-1 · First touchdown | A small kickoff the player catches. Bori kicks once Hodu is on the way to the glowing ring; the ball comes down to Hodu's raised hands there, and a ball nobody catches waits on the grass. “Catch Bori’s kick”, then “Run into the end zone · Touchdown +6”, with no defender and no yard counting. Bori runs alongside and points the way back after a wrong turn. The player picks one of three celebrations, Bori joins in, and a photo of it becomes the “Hodu’s first touchdown” card. Two lines (“That was easier than I thought!” / “Because nobody was in your way!”) lead into Part 2. |
| L1-2 · Practice game, offense | “Score a touchdown · Four tries to reach yellow.” The player runs every play from 20 yards out: 1st & 10, then goal to go. A tackle short of yellow spends one try and the next play starts where Hodu fell. A tackle past yellow refills all four. The end zone scores 6 and the team runs to Hodu. Each defender crouches under a “!” and then dives in a straight line at where Hodu is heading: a change of direction during the crouch makes the dive miss, so a player who dodges both can score on the first play, and one who never turns is tackled every play. Four tries without yellow hands the ball over; the player then attacks again from the same spot or moves on to defense. After two lost series the defenders slow down without asking. |
| L1-3 · Practice game, defense | “Stop them · Stop them before yellow and the ball is ours.” The visitors have two tries left (3rd & 5). The player tackles the runner before yellow twice; the ball changes hands and the game is won 6 : 0. A runner who gets past yellow offers “Try once more” or “Move on”; after two failures the runner slows down without asking. A player who moved on without a touchdown wins the ball back at 0 : 0 and still earns Level 1. “Judge from the sideline” in the pause card replaces both halves with watch-and-call scenes. |
| Level 1 · Card | “First practice game won 6 : 0 · Level 1 · Rookie” with the three things the player now knows: four tries to reach yellow; reach it and you get four new tries; miss it and the ball changes hands. |
| Level 1 · Locker | Level 1 is saved before the locker. The practice game photo hangs beside the first-touchdown card. Hodu picks #13, #23 or #28 next to Bori #7 and Mond #72, previews front and back, keeps the number, then high-fives and poses for a team photo. Bori then invites Hodu to the fourth-try drill: “Start the next drill” or “Save & exit”. |
| Level 2 · First team game | A whole small game in five parts, from the coin toss to the last drive. See [Level 2 is one team game](#level-2-is-one-team-game). |
| Level 3 · Eleven | In progress: the TV scene, running back and quarterback are built. See [Level 3 names the places](#level-3-names-the-places-first-slice-2026-12-22). |
| Carry-over | The chosen number appears in the team game, the practice labs, replays and labels. A saved player resumes at an unclaimed jersey or the next unfinished chapter. |

Visual language: teal ring `#73ded0` marks Hodu, a gold diamond `#ffcf68` marks the ball. Line styles and text labels keep them distinct without color or sound. With `?events=1` the funnel adds first control, Level 1 and jersey confirmed; each live play records `drill_start` and `drill_result` with `drill: "drive"` or `"stand"`.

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

- **Same two voices.** Every line is Hodu or Bori, with the opening's name chips. Hodu says “OK, I’m ready! What do I do first?” and Bori offers the kick. An earlier version had Hodu kneel to tie a shoe with shaking hands; the owner could not tell why. Moving ends the line, so the first move is as early as before (0.7 s).
- **The kick meets the runner.** Bori waits until Hodu is within 7 units of the ring, then kicks (0.3 s wind-up, 0.9 s in the air), about the time Hodu needs to get there. Nothing is timed before that, so reading the line first costs nothing. In the ring Hodu raises both arms and the ball bends to them. A runner who arrives up to half a second late still makes the catch. An earlier version kicked on the first move and was too easy to miss.
- **No way to fail.** A dropped kick stays in the ring and Bori says “No problem. Pick it up and run!”. There is no defender and no quiz.
- **A keepsake.** The celebration is the player's choice (`first_celebration` records it). The card is a real photo of that moment, kept in session storage and pinned beside Hodu's locker when the jersey is picked. It is gone when the tab closes.
- **Not here:** 10 yards, four tries and the snap. Those belong to Part 2.

Hodu's running speed and controls are unchanged.

### Training is one practice game

Adding a purpose line to each chapter made training longer without making it clearer. The owner asked for a redesign and chose: no quizzes, the broadcast notation as a small aside, and Part 2 of the opening kept as it is. The end goal the owner set for the whole game is “follow a TV game on my own”.

| | Before | Now |
| --- | --- | --- |
| Shape | Four chapters: watch, answer four questions, a drill, two missions | One game: our drive, then one defensive stand |
| Goal on screen | Changed every scene | “Score a touchdown”, then “Stop them” |
| Learning the down | Read “1st & 10”, answer “how many to go?” | Four ball icons empty one by one; “6 yards to yellow” counts down while running |
| Broadcast notation | The main HUD text | One small line: “On TV: 2nd & 6” |
| First down | Explained, then asked | Felt: tackled past yellow, the four icons refill and the crowd cheers |
| Turnover on downs | Watched from the sideline | Earned: the player makes the stop and the ball arrow flips |
| Failure | A fail card | “Their ball”, then attack again or move on to defense; easing is automatic after two tries |
| Reward | Jersey | Scoreboard 6 : 0, the team runs to Hodu, a photo for the locker, the Level 1 card, then the jersey |

- **The tackle is something to dodge, not a script.** The first version forced a tackle on the first play and hid the open side; the owner was stopped on every try and asked for a drive where “if I play well I get through, if not I'm stopped”. Now each defender crouches for 0.75 s under a “!” and dives straight at the spot Hodu is heading for. Holding course is a tackle after about seven yards; changing direction during the crouch makes the dive miss. Hodu builds up to full speed over the first 0.6 s, which gives time to read the first crouch. Only one defender crouches at a time. In simulation a player who sidesteps 0.2–0.6 s after each “!” scores on the first play, and players who never react (straight, any fixed diagonal, hugging a sideline) are tackled on every play and score in three or four.
- **No easier-mode question.** “Try with slower defenders” read oddly to the owner. A lost series now offers “Attack again” or “Move on to defense”, and the slow-down after two failures (offense and defense) happens by itself.
- **The chapter card no longer shows “An empty hook · for now”.** It hinted at the jersey, but the owner could not tell why it was there.
- **Smoother figures.** The owner saw players tremble during plays. Two causes were found and fixed: a run straight ahead pushed Hodu against the blockers, where the stride flickered, and a change of facing landed in a single frame. The blockers now stand to one side, and each figure's stride and turn are eased over a few frames. This was checked by counting frame-to-frame jumps in the engine, not by watching it in real time.
- **One held line.** Bori's line stays on screen until the player starts the play, so nothing has to be read against a timer.
- **The 3rd & 3 moment from the brief** (“tackled after a four-yard gain… spot the ball beyond yellow and anticipate the cheer”) is no longer a fixed scene. It happens on whichever play carries Hodu past yellow, and the defensive stand gives the same tackle from the other side.
- **Departures from the brief.** No watch-then-predict step and no `prediction` events on the played route; the brief's quoted dialogue is replaced; “1st & 10” is small. The sideline-judging route is unchanged and still records `judge_answer`.
- **Resume.** Saves made at the old chapters resume at the nearest half: `L1-2` at the drive, `L1-3` and `L1-4` at the stand.

The later route (team introduction, 3v3, upgrade, receiving) has since left the story; Level 2 replaces it. See [Level 2 is one team game](#level-2-is-one-team-game).

Pacing, order and tone are a design judgment that beginners other than the owner haven't tested. With `?events=1`, `overview_scene`, `overview_more` and `overview_done` record, per part, which scenes were seen, how often Back was used, where Skip was pressed and the time taken.

### The fourth-try choice replaces the dodging practice

The practice game already teaches dodging, so the dodging page after the locker repeated it. The question a beginner asks right after “miss yellow and the ball changes hands” is different: why does a team kick the ball away on fourth try? The chapter answers it in 3 to 4 minutes: a short talk, then three scenes. Each scene has one decision and one short play, and no answer is marked wrong.

**The talk.** Each line is held until the player presses Next, and each new idea comes when it is needed.

1. *Before scene 1.* Bori states the situation (three tries used, 6 yards short). Hodu asks if the ball goes to the other team on a miss. Yes, and they attack from that very spot. So a team may also kick: a punt or a field goal. Hodu asks “What are those?”, Bori explains each in one line with the map, and Hodu concludes that the posts are too far, which leaves going for it or a punt: the two buttons that follow.
2. *Before scene 2.* The posts are now close. Hodu asks to try the field goal, and only here does Bori say it is worth 3 points, compared with 6 for a touchdown. Hodu asks if it is only for the fourth try; it is not.
3. *Before scene 3.* Hodu does the arithmetic: 3 to 3, or 6 to 3.

An earlier version listed all three choices and the 3 points up front; the owner found it unnatural and the points out of nowhere. Choosing again skips the talk.

| Scene | Situation (real yard lines) | Choices | What the player sees |
| --- | --- | --- | --- |
| 1 | 4th & 6 at our own 30 | Go for it / Punt | Go: the practice game's dodge play, stopped at yellow. Past it, four new tries; short, they start right there, about 30 yards from our end zone. Punt: a timed kick that flies 28 to 45 yards; they start about 75 yards from our end zone. |
| 2 | 4th & 6, 20 yards from their end zone | Go for it / Field goal | A good kick between the posts is +3. |
| 3 | Last play, behind 0 to 3, 2 yards from their end zone | Go for it / Field goal | Field goal: 3 to 3. Touchdown: 6 to 3. |

- **Real yards on a whole-field map.** The first version used the 52.5-yard practice field as if it were the whole field, so a failed try left the other team “13 yards from our goal” and a punt “33 yards”. The owner found both confusing and asked for real rules. The practice field is now a 52.5-yard window on a 100-yard field. A map under the HUD shows both end zones, the 10–50–10 yard lines, the ball, the yellow line, a bracket marking the part on screen, and one sentence: “Our ball → 70 yards to their end zone” or “← Their ball · 26 yards to our end zone”. All spoken numbers are real yards.
- **What the 3D field shows.** In scene 1 the far end of the picture is midfield, so grass covers the painted end zone and the goal line, pylons and goalpost are hidden. A punt leaves the picture and the map follows the ball. The map is hidden while Hodu runs and while a field goal is lined up, so it never covers the play or the posts.
- **Kicking.** A marker sweeps a bar and the player stops it in the green. Button, Space, Enter or any arrow works, and a key still held from the last screen does not count. A punt always goes (45 / 38 / 28 yards by timing). A field goal needs the green. After two misses, or with reduced motion, the marker slows and the green widens, without a message.
- **Nobody is stuck.** A miss or a stop shows one line, then “Choose again” or “Move on” (`fourth_skip` records the latter). The defensive stand offers the same pair, and a lost offensive series already offered “Attack again” or “Move on to defense”. A win offers “Next”, and “Try the other choice” once. Asking again takes back the points.
- **Sideline route.** The pause card's “Judge from the sideline” still works: the player makes every decision, the kick is struck at the center of the green, and the go play is shown (the first one in scene 1 comes up short so the risk is seen, then it reaches yellow).
- **Reward.** A third photo, the last play with its score, hangs in the locker beside the other two. Level 2 is not awarded: it needs attacking, losing the ball and ending a drive, and this chapter is only the last of these.
- **Flow.** Locker → “Start the next drill” → talk → three scenes → “Now you know” card → locker → “Start the first team game” / “Save & exit”. The dodging page left the story: old links and saves go on to the team chapter, and it opens only as a lab at `juke.html?lab=1`. Leaving before the chapter keeps the training save at `L2-1` and does not write a chapter handoff, so the resume does not skip it.

Changes from the brief: scene 3 is goal to go (yellow is the end zone), because reaching a yellow line one yard away would not win; a field goal is kicked from 7 yards behind the line; the go plays stop at yellow; defenders sit at 5 and 12 yards in scenes 1 and 2 and at 2.5 and 6 yards in scene 3.

### Level 2 is one team game

The team page taught downs and tackles again, let a player score by holding ↑, and never used the punt or field goal the player had just learned. Level 2 replaces it with one game on the Rookie Training engine: use what you know, and learn one new thing per scene. It comes in three pull requests.

| Scene | New idea | State |
| --- | --- | --- |
| 0 · Locker | Three each instead of eleven, same rules | Built |
| 1 · Our offense, 25 yards out | Handoff and blocking, TV notation and “down”, pass and incomplete pass, calling the play | Built |
| 2 · Extra point and kickoff | 1 point more; the team that scored kicks off | Built |
| 3 · Their offense | They punt on fourth down too; return the punt | Built |
| 4 · Last drive | Read the score and decide | Next |

- **TV notation is now the main text.** “2nd & 4” is large, “second try · 4 yards” is small under it. Hodu asks what it means before the second play. “& Goal” is explained the first time it shows.
- **Handoff.** Mond holds #91 for three seconds and the lane beside the block glows. The first run is set up to end short of yellow, so there is a second down to ask about.
- **Pass.** Hodu runs first and Bori throws when Hodu is open. A yellow ring marks the landing spot; being near it is a catch. Bori's first throw always sails out of reach, so an incomplete pass is explained when the player did nothing wrong.
- **Three ways a pass fails.** Too far from the ring is an incomplete pass and uses a try. Never open, or still beside the line, means Bori keeps the ball; that uses no try. After two failures the reading and the catch get easier without a message.
- **Calling plays.** After the first catch the player picks run or pass before every snap (keys 1–3 work). Fourth down adds a field goal from 30 yards or closer, a punt from farther out.
- **Nobody is stuck.** Losing the ball offers “Attack again” or “Move on”. A covered pass offers “Try once more” or “Move on”.
- **Midfield is not an end zone.** The near edge of the picture is midfield. Running backward is a loss of yards, never a safety, and the ball is not placed deeper than about 3.6 field units from that edge.
- **Labs.** `team.html`, like `juke.html`, opens only with `?lab=1`. Old links and saves go to the home page's training route. Level 2 saves as `L2-2` (start of our offense) and `L2-3` (start of their offense, with the score and the yard line).

**Measured on 2026-12-22** with a scripted player at a normal reading speed: scene 1 took 123 seconds, 88 of them reading and 14 with a goal on screen (11%; the target for the whole of Level 2 is 40%). Scene 1 carries most of the new words. Scenes 2–4 need more play per line to reach the target.

If the first pass is a touchdown, the play-calling talk is not shown; scene 4 should pick it up.

**Scenes 2 and 3**

- **Ways in.** A touchdown leads to the extra point, then our kickoff. A field goal leads straight to our kickoff. Without a score there is no kickoff of ours: “A few plays later · their offense”.
- **Extra point.** The timing bar from the field goal, with a wider green. A miss keeps the 6 points and offers “Kick again” or “Move on”.
- **Our kickoff is played, not watched.** The brief had a 4-second scene. Bori kicks from our 35, the picture cuts to their end, and Hodu runs down and tackles the returner. If Hodu does not get there, Mond makes the tackle, so it cannot be failed. Their drive starts at the real spot, their 11 to 14.
- **Their offense.** “Two plays later”, 3rd & 5 near their own end zone. Hodu stops the runner before yellow with the same controls as in Rookie Training. A lost stand offers “Try once more” or “Move on”; moving on gives them a field goal (3 points) and they kick off to us.
- **Returns.** A ring shows where the kick comes down. Nobody touches Hodu before the catch. A ball on the grass can be picked up for 7 seconds. #54 dives; #21 is the last one back, so running straight is always a tackle and only a fake can score. A return touchdown is 6 points and an extra point. A kickoff return cannot score, because the edge of the picture is midfield.
- **One camera rule.** Until somebody has the kick, the place it comes down stays in the picture. After a tackle the field map waits a moment, so it does not cover the players.
- **Simplified.** The kicking team never picks up its own kickoff. In a real game it may, after 10 yards.

**Measured on 2026-12-22**, the same way: scenes 2 and 3 took 82 seconds, 60 of them reading and 14 with a goal on screen (17%). The kicks and runs are short; the stop takes under a second when the player runs straight at the ball. Scene 4 has to be mostly play, or the talk has to get shorter, to come near 40%.

Until scene 4 exists, scene 3 ends in the locker with the score and “We'll play the last drive next time.” Scene 4 has to start from any spot, also from deep in our own half after a kickoff return.

### Previous step

The pause card had “Continue” and “Start over”. It now also has “← Previous step” with the name of the step it returns to: game intro ← first touchdown ← how the offense moves ← practice game offense ← defense ← locker ← the fourth-try talk ← situations 1, 2, 3 ← Level 2 locker talk ← first team game, offense ← extra point ← kickoff ← defense. `step_back` records each use.

### Fixes from the owner's playthrough (2026-12-21)

- The first run no longer opens with Hodu kneeling and trembling.
- The touchdown no longer shows half of Hodu's ring: the ring sat below the end zone surface and is hidden once the touchdown is scored.
- Runners, tacklers and divers lean forward. The stage had the lean sign reversed, so the other team appeared to run lying on their backs.
- The “You’re already a rookie · {n}” status line is removed.
- The next play starts where the last one ended, across the field as well as along it. It used to restart in the middle every time, although Bori said “We go again from where you fell”. A ball down outside the painted hash marks comes in to them, as in a real game, and Bori says so the first time.
- Figures no longer pass through each other. Formations keep at least 1.3 units between bodies, players walk around each other between plays, Hodu slides around teammates and grounded defenders, and a tackled runner falls away from the tackler. A test checks every pair on every frame over eight routes. The team chapter (3v3) uses separate code and was not changed.
- “Previous step” could be missing locally because `python3 -m http.server` sends no cache headers and a browser kept an old `index.html`. `scripts/serve.py` serves `dist/` with `no-store`.

### Fixes from the second playthrough (2026-12-21)

- **Whole yards.** After a tackle the ball is placed a whole yard from where the play began (`wholeYardSpot` in `rules.mjs`), so the gain and the yards left always add up, in training and in the team chapter. Rounding never changes a first down, a turnover or a score. Between plays the HUD no longer says “Past yellow!”, and a touchdown shows no yardage.
- **The last play ends the game.** A miss in scene 3 shows “Game over · 0 : 3” instead of handing the ball over.
- **Nothing covers the play.** The result banner sits above the map, the kick hint moved onto the timing bar, defenders at the goal line stay on the field, and the field fades behind a summary card.
- **A kick counts the key press itself**, so a tap shorter than one frame works.
- **One number, one count, one vocabulary.** A saved jersey is worn from the opening on and shown on Hodu's locker. Chapters count to 6, because the dodging page is only a lab. Korean text uses 엔드존, 기회 and 노란 선 everywhere.
- **Phones.** Korean lines break between words, the chapter label clears the HUD, and the kick hint says to tap the button.

### Fixes from the owner's Level 2 playthrough (2026-12-22)

The owner played scenes 1 to 3 and found them hard to follow. Fixed here:

- **Read the line before.** A ◀ button in the dialogue box (or the left arrow key) shows up to twelve earlier lines again. It only changes what is shown; the game does not move. Next (▶, Enter, right arrow) walks forward to the current line.
- **Yards in words.** The label on the grass says "9-yard gain" / "2-yard loss" / "They gained 1" instead of "+9 yards" next to the "Start" label.
- **Defense count.** On their 3rd & 5 the live count started at 10 because their runner starts behind the line. It is now capped at the distance to go.
- **Five against five.** Each side has two more linemen (#64, #66; #93, #97) in Level 2 only. Before the snap: a line of three a side, Bori behind Mond, Hodu beside Bori. At the snap the line opens the hole in half a second (`LINE.open`), which puts every blocker where the play was tuned. Their offense snaps the ball from the center to the runner.
- **A snap you can see.** The snap takes 0.3 s (was 0.22).
- **Fewer players on top of each other.** The follow camera looks from about 60° (was about 42°), and Level 2 figures are drawn at 86%. Facing linemen still hide each other's legs.
- The extra point now starts with a cut instead of ten players walking the field.

### Level 2 in five parts, starting with a coin toss (2026-12-22)

The owner found Level 2 too much at once and wanted a small game from the coin toss on. It now runs in game order, with a card ("First Team Game · 2/5"), a save and one or two new ideas per part.

| Part | Beats | New | Save |
| --- | --- | --- | --- |
| 1 Coin toss and kickoff | `l2_toss`, `l2_open` | coin toss, kickoff | `L2-T` |
| 2 The run | `l2_offense`, `l2_play` | handoff and blocking, TV notation | `L2-2` |
| 3 The pass | `l2_pass`, `l2_play`, `l2_xp` | pass, play call, scoring | `L2-P` |
| 4 Their turn | `l2_kickoff`, `l2_defense`, `l2_punt` | our kickoff, defense, punt | `L2-K`, `L2-3` |
| 5 Last drive | `l2_last`, `l2_play`, `l2_end`, `l2_card`, `l2_locker` | reading the score to decide | `L2-L`, `L2-E` |

- **Coin toss.** Hodu calls heads or tails. A right call: the winner chooses, we attack first. A wrong call: they won and chose to defend first. Both are real rules, and both give us the opening kickoff. The side comes from the clock; tests set it with `createTraining({coin})`.
- **Part 2 is two runs.** It starts 40 yards out (`OFFENSE.from`, was 25) so the drive has room for part 3. After the second run the same drive goes on in part 3; `L2-P` saves score, spot, down and distance.
- **Shorter talk.** Run 5 lines to 4, TV notation 4 to 3, pass 5 to 3, incomplete pass 6 to 5, play call 3 to 2. Meaning kept; "three of us" lines now match the five players.
- **Previous step** goes back one part: part 2 to the toss, part 3 to part 2. "Play again" in the locker starts from the toss.
- The scripted overthrow may now land beyond the end zone, so it stays out of reach near the goal line.

### Part 5: the last drive, the end of the game, Level 2 (2026-12-22)

- **Last drive.** A few plays after the punt return, 30 yards out (`LAST.from`), 1st & 10. One line reads the score (ahead, tied, behind 0 : 3), then the player calls every play; on the fourth try the line gives both distances and the kick that fits joins the choices.
- **It ends like a real game:** touchdown and extra point, a field goal, or the ball lost (four tries, a missed kick, a punt). There is no second series. A return for a touchdown in part 4 ends the game after its extra point, without a last drive.
- **Game over** says the result. After a tie or a loss the player may play the last drive again (the score it began with comes back; two lost drives slow the defense) or go on. Level 2 is earned whatever the score.
- **Level 2 card:** the final score, "Level 2 · Team Player" and four things the player can now read on TV. `level: 2` is saved with checkpoint `L2-E`; home then resumes in the Level 2 locker, where "play again" starts from the coin toss.
- `l2_break` is gone. Tests of parts 1 to 4 stop where part 5 begins (`parts: 4` in the test driver).

Changed from the brief, on purpose: the last drive starts 30 yards out after a time skip, not where the return ended (from our own half it would be a 70-yard drive, far over two minutes); "{b}야" and "{b}로" became "{b}이야" and "{b}으로", which is right for 0 and 3.

Not done yet: a first-team-game photo on the locker wall (only the caption shows the score), and a look at the control-time share with the five parts.

### Level 3 names the places: first slice (2026-12-22)

After Level 2 a player knows the rules but still sees twenty-two strangers on TV. Level 3 puts Hodu in a real formation, eleven against eleven, and teaches each place by standing in it. This slice has parts 0 to 2 of 5; the locker then says Mond's place is still being built.

- **Part 0 · In front of the TV.** The three watch a real-looking play, and Hodu loses the ball in it. Under 30 seconds, with a skip button.
- **Part 1 · My place (running back).** One run from 40 yards out, 1st & 10. Any result moves on.
- **Part 2 · Bori's place (quarterback).** Hodu hands the ball to Bori (1.5-second window), then throws to the teammate marked "Open" before the pocket closes (3 seconds). No press is a sack, on the scoreboard too: 2nd & 15.
- **Failing.** Every failure offers "Do it again" and "Move on", and moving on still earns the card. Two failures make that drill slower and wider, without a word. Nothing is random: the open side is right, then left.
- **Team diagram.** The formation from above, drawn from the same numbers that place the players. Names fill in as they are learned. It is large only while somebody talks and gone during play.
- **Position cards.** Running back and quarterback: a portrait in front, and on the back the place, the job, how to find it on TV and the player's record. A completed throw stamps the quarterback card gold. Cards are saved and never lost.
- **Formation.** Seven on the line, four behind it, as the rules require (`dist/rookie-eleven.mjs`). Only #91, #54 and #21 can make a tackle; everybody else is tied up in pairs.
- **Drawing twenty-two players.** Each joint of a player is now one merged mesh, in every level. At 1024×768 Level 3 went from 2,177 to 1,078 draw calls a frame, and Level 2 from 1,834 to 716. A frame takes about 7 ms on an M4 laptop. Not measured on a phone yet.
- **Touch buttons.** Training showed no direction pad on phones, so Levels 1 and 2 could not be played by touch. The pad now appears whenever a direction counts, with the dialogue beside it.

**Measured on 2026-12-22** with `node scripts/control-time.mjs` (lines stay up as long as they take to read): Level 3 so far takes 72 seconds, 5 of them playing (7%); with one failure in each drill, 82 seconds and 13%. Level 2 measures 13% the same way. The target for all of Level 3 is 40%, and part 4 (a drive with every place) has to carry most of it. The part 1 run is the weak spot: about one second of steering against a budget of 25.

Not done yet: parts 3 to 5, cards for the line and the receivers, body shapes by position, the level card and the `level_three` funnel step.

## What would count as progress?

Compare the reference build with the proposed opening using beginners of similar experience and the same time budget. Give both groups unfamiliar sideline plays without Hodu's hints. Include a short gain, a new first down and a failed fourth-down run. Change the attacking team and direction across examples.

- **Primary measure.** On the first unaided response, can the viewer identify who attacks next and explain why using the down and the spot of the ball? Record both parts. Count a scene as correct only when both are right.
- **Keep the game enjoyable.** Track time to first control, requests for help and whether players choose another run. Record retries separately.
- **Decision.** If players improve only on familiar prompts, revisit the cues before building more chapters. If understanding improves but players disengage, shorten the guided sequence. Check transfer to unfamiliar broadcast footage separately.

No comparative results are available yet. [Review all four pre-iteration sessions](../../research/interviews/README.md) · [Iteration history](../README.md)
