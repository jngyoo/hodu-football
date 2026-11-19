# v18 implementation update

Default progression: tying shoes → solo touchdown → 1:1 possession → team → two possessions per side → one training choice → same-formation retry. See `first-team-match.md`. First-event flags carry from the intro.

# Hodu — Learning and Product Development Plan

**Status — v16 practice remains available. The connected v17 team/match/growth slice is implemented on its feature branch; browser acceptance is in progress. See [v17 scope](first-team-match.md).**

## Product goal

Help football beginners enjoy playing with and developing Hodu while learning to follow the ball, understand game situations, recognize useful contributions, and find players or teams to care about.

## Agreed principles

- Establish context visually from the beginning: Hodu, the opponent, the field, and immediate direction. Explain the winning condition when the first mini match begins, when it becomes relevant.
- Pair short explanations with the actions and outcomes they describe. Test the wording, timing, and visual support together.
- Assess evidence by what participants experienced, requested, or suggested. Set development priority using learning dependencies and the product goal.
- Teach positions through roles and contributions. Build from recognizing a good play toward understanding the abilities and consistency that make a good player.
- Make yards tangible through field segments, movement, and a metric reference.
- Include teams and leagues as part of the learning plan and connect them to the character's story and opportunities to develop a rooting interest.

## Research foundation

| Topic | Evidence | Source |
| --- | --- | --- |
| Tracking the ball | Participant reported losing the ball in crowded play and becoming disengaged. | [INT-001](../research/interviews/INT-001.md) |
| Attempts and yards | Participant reported difficulty understanding one attempt and the unfamiliar distance unit. INT-002 also questioned the meaning of “our chances.” | [INT-001](../research/interviews/INT-001.md), [INT-002](../research/interviews/INT-002.md) |
| Overall game context | Participant repeatedly requested the winning condition, offense and defense, and the connection between plays. | [INT-002](../research/interviews/INT-002.md) |
| Positions | Participant suggested adding players gradually to show their roles and importance. | [INT-001](../research/interviews/INT-001.md) |
| Good players | Recognizing useful plays and understanding decisions were expressed interests. Extending this into player abilities and development is a product hypothesis. | [INT-002](../research/interviews/INT-002.md) |
| Teams and leagues | Participant linked team attachment to her baseball interest and suggested learning competition structures. | [INT-001](../research/interviews/INT-001.md) |

## Agreed learning progression

| Stage | Learning outcome | Product experience |
| --- | --- | --- |
| Opening | Meet Hodu and recognize the field and opponent. | One greeting, a brief field view, and one start button; introduce the immediate objective through play. |
| First play | Follow the ball and connect the attacking objective, a single attempt, and distance. | Play in a simplified setting with clear starts, stops, field distances, and contextual explanations. |
| Playing with teammates | Understand positions, recognize contributions, and connect each result to the next situation. | Add meaningful roles gradually. Show how individual actions help the team and later integrate them into a short fictional game. |
| After the game | Understand the result and develop interest in player growth, teams, and leagues. | Reflect on contributions, introduce role-relevant development, and explain team and league context, including the NFL. |

Game context develops across all stages. The opening provides visual orientation; the later mini match introduces winning and connects plays into a whole game.

## First implementation slice — Opening through the next attempt

**Purpose — Establish the big picture, then make one unit of play and its consequence understandable.**

The implemented storyboard and test protocol are maintained in [Opening through the next attempt](onboarding-first-play.md).

| Moment | What the user sees or does | Intended understanding |
| --- | --- | --- |
| Meet Hodu | One greeting, a brief view of the opponent and both end zones, then “함께 뛰기.” | “I am helping Hodu.” |
| Warm up | Enter the field directly, pick up the ball, and run toward the end zone. | “I can move, follow the ball, and reach a scoring area.” |
| Meet the first defender | Blue start, yellow target, `1번째 시도 / 최대 4번`, and `10야드 ≈ 9.1m`. One rule line. | “This is my first attempt; I can see the distance.” |
| First stop | Actual gain and remaining distance stay visible; Hodu reacts. The first stopped-play event waits for acknowledgement, whenever it first occurs in either role. | “That run was one attempt, and its progress is retained.” |
| Next attempt | Regroup at the stopping point, preserve the target, and show the next attempt. No second start button. | “I continue from here with fewer attempts.” |
| Later stops | For an already acknowledged event, show a short result for 1.5 seconds, then continue automatically; a fresh tap skips the wait. | “The same rule applies without repeated explanation.” |

### Behavior requirements

- Keep team identity, possession, ball location, and direction understandable during movement and transitions.
- Anchor distance feedback to the field and the actual result of the user's movement.
- Count the first attack against a defender as attempt one. Tie indicators and copy to the same state; use “시도” consistently. A completed attempt stays labeled as completed until the transition to the next one.
- Show a coherent outcome for short gains, no gain, backward movement, target achievement, scoring, and exhausted attempts.
- Explain the next situation using the outcome that actually occurred.
- Label transitions between attack practice and defense practice clearly, and preserve the agreed bounded practice endings.
- In the later game experience, connect possession changes to their game causes.
- Let onboarding progress when the user succeeds immediately. Deliver relevant explanations at the next suitable event.
- Keep rules in field markers, numbers, and short situational labels; Hodu provides emotional reactions.
- Require fresh movement after a restart. A held key or pointer must not consume another attempt.
- Target under three minutes from opening through the next attempt (or immediate success). Record actual foreground time and separate play, input/reading waits, and presentation time. Never force the player to finish reading.
- Treat detailed copy, timing, camera behavior, and metric presentation as design decisions to test.

### Validation

Observe a new participant playing independently and record whether they can identify:

- Hodu's team and the objective.
- The ball carrier and attacking direction.
- What started and ended one attempt.
- The distance traveled and the remaining target.
- What happens next and why.

Also record where help was needed, where attention was lost, and whether the participant chooses to continue. Use the first test to establish a baseline and identify revisions.

## Current improvement slice

Replace scene-specific short-result flags with a session learning record for stopped plays, first downs, and turnover on downs. Preserve the v15 field cues and continuous offense. Give gain, no gain, retreat, and fourth-attempt failure distinct feedback. Keep scenes 5 and 6 synchronized with actual event and resume behavior in the storyboard. These changes precede the mini match and progression work below.

## Subsequent development

1. **Teammate roles and contribution** — Introduce a small set of roles through meaningful actions. Connect useful plays to the abilities needed to perform them consistently.
2. **A connected game** — Carry the opening context through possession, score changes, decisions, and the final result. Check whether users can explain why a play helped a team.
3. **Growth, teams, and leagues** — Connect Hodu's development to role-relevant abilities. Explain the relationship between the fictional setting and real football, and provide entry points into team and league interest.

## Decision maintenance

Use this document as the agreed baseline when planning subsequent changes. Record changes to learning scope or sequence with their reason and supporting research. Update execution details as testing supplies new evidence.
