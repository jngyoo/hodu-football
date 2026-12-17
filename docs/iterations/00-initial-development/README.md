# 00 · From a first touchdown to reading the field

At a Cal football game, I knew when to cheer by watching the crowd. I wanted to know what they had seen on the field. Other international students shared that frustration. **Could playing a few downs help us follow a game with friends?** I built Hodu, a game about a rookie learning football, to find out.

| November 18 · First playable prototype | December 4 · Before Major Iteration 1 |
| --- | --- |
| ![Hodu follows a blocker, dodges two defenders and scores a touchdown.](assets/first-touchdown.gif) | ![On third and two, Hodu is tackled after three yards. The viewer predicts the next play, then sees the new target.](assets/sideline-practice.gif) |
| **Can you avoid the tackle?** Players had 15 seconds to reach the end zone. A tackle ended the run. | **Was getting tackled a good result?** Hodu crossed the yellow line before going down. The offense earned four more tries. |

Both clips show the game running locally from the linked 2026 commits. Dates use Korea time. The [first prototype in Git](https://github.com/jngyoo/hodu-football/tree/d89847b099819c4e8885326a7e01436b6247f6f1) anchors the project history. The [December reference build](https://github.com/jngyoo/hodu-football/tree/4036c04d09ff8a1f03082b5c323693d39bc5f89e) is the version to use for comparison with the redesign.

## What changed along the way

**Make one attempt visible.** [INT-001](../../research/interviews/INT-001.md) had heard “four tries to go ten yards” but couldn't tell what counted as a try. [INT-002](../../research/interviews/INT-002.md) wanted to know how one play set up the next. The [first defended run](https://github.com/jngyoo/hodu-football/commit/c810b5d72037ab6955bf1a37e85caf8df5df2ae6) started counting toward a series. Players could see attempts and distance remaining.

**Give teammates a job the player can see.** In [three-on-three practice](https://github.com/jngyoo/hodu-football/pull/3), the center snapped the ball and blocked, the quarterback handed off, and Hodu ran through the opening. A [receiving drill](../../product/first-reception.md) later asked players to find open space before they had the ball.

**Make progress visible when the camera moves.** After a gain, Hodu seemed to be back where he started. The rules had saved the spot correctly. The camera recentered on Hodu as he lined up behind the ball. Keeping the blue line visible on the field and minimap gave players a fixed reference. [See the before and after screens and regression checks.](../../product/team-field-progress.md)

## Could players explain what they saw?

[INT-003](../../research/interviews/INT-003.md) enjoyed the chase and followed the prompts, yet struggled to explain what her actions meant. [An expert playtest](../../research/interviews/INT-004.md) suggested a different task. Pause after a tackle and let the viewer predict what happens next.

By December 4, Hodu included a [field overview](https://github.com/jngyoo/hodu-football/pull/19) and [three optional sideline scenes](https://github.com/jngyoo/hodu-football/pull/20). Players could finish the story without seeing those scenes. We still needed to test whether they could explain a play they had never seen.

## How it was built

I led product direction and used AI coding tools to help implement the game in JavaScript and Three.js. The [original simulation](https://github.com/jngyoo/hodu-football/blob/d89847b099819c4e8885326a7e01436b6247f6f1/dist/physics.mjs) handled both the demo and player input. The December build used scripted runs for [spectator practice](https://github.com/jngyoo/hodu-football/blob/4036c04d09ff8a1f03082b5c323693d39bc5f89e/dist/spectator.mjs) and calculated the next down with the [same rules](https://github.com/jngyoo/hodu-football/blob/4036c04d09ff8a1f03082b5c323693d39bc5f89e/dist/rules.mjs) as team practice. That kept the answer consistent with what happened on the playable field.

[Next · Major Iteration 1 — Football literacy](../01-football-literacy/README.md) · [All four research sessions](../../research/interviews/README.md) · [Product history](../README.md)
