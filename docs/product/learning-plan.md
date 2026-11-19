# Hodu — Learning and Product Development Plan

**Status — Agreed product direction. First implementation slice proposed below.**

## Product goal

Help football beginners enjoy playing with and developing Hodu while learning to follow the ball, understand game situations, recognize useful contributions, and find players or teams to care about.

## Agreed principles

- Give users the game's overall objective and current situation from the beginning. Revisit this context throughout play and connect the experience into a complete game later.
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
| Opening | Identify Hodu's team, the game's objective, and the current attacking team. | Introduce Hodu in a brief game context and make the ball, team identity, and direction readable. |
| First play | Follow the ball and connect the attacking objective, a single attempt, and distance. | Play in a simplified setting with clear starts, stops, field distances, and contextual explanations. |
| Playing with teammates | Understand positions, recognize contributions, and connect each result to the next situation. | Add meaningful roles gradually. Show how individual actions help the team and later integrate them into a short fictional game. |
| After the game | Understand the result and develop interest in player growth, teams, and leagues. | Reflect on contributions, introduce role-relevant development, and explain team and league context, including the NFL. |

Game context remains visible across all stages. The opening provides an overview, and the later game experience consolidates it.

## First implementation slice — Opening through the next attempt

**Purpose — Establish the big picture, then make one unit of play and its consequence understandable.**

The first deliverable is a storyboard specifying each scene's learning goal, visible state, player action, and contextual line. The proposed storyboard below is the starting point for implementation.

| Moment | What the user sees or does | Intended understanding |
| --- | --- | --- |
| Meet Hodu | See which team Hodu belongs to, the opposing team, and a short visual explanation of scoring and winning. | “I know who I am helping and what the team wants to achieve.” |
| Enter practice | See the current attacking team, ball carrier, direction, and immediate target. The transition clearly identifies practice. | “I know where the ball is and what I am trying to do now.” |
| Begin an attempt | Start from a clearly marked position and see the first-attempt indicator. | “This action begins one attempt.” |
| Move toward the target | Follow Hodu and the ball. See a field segment with yard and metric references when distance is introduced. | “I can connect the distance label to space and movement.” |
| Play ends | See where play stopped and what changed. A brief contextual line names the end of the attempt. | “I understand when one attempt finishes and what happened.” |
| Continue | See the next starting position, target, and attempt state together before acting again. | “I can anticipate where and why the next play begins.” |

### Behavior requirements

- Keep team identity, possession, ball location, and direction understandable during movement and transitions.
- Anchor distance feedback to the field and the actual result of the user's movement.
- Tie attempt indicators and copy to the same game state.
- Show a coherent outcome for short gains, no gain, backward movement, target achievement, scoring, and exhausted attempts.
- Explain the next situation using the outcome that actually occurred.
- Label transitions between attack practice and defense practice clearly, and preserve the agreed bounded practice endings.
- In the later game experience, connect possession changes to their game causes.
- Let onboarding progress when the user succeeds immediately. Deliver relevant explanations at the next suitable event.
- Treat detailed copy, timing, camera behavior, and metric presentation as design decisions to test.

### Validation

Observe a new participant playing independently and record whether they can identify:

- Hodu's team and the objective.
- The ball carrier and attacking direction.
- What started and ended one attempt.
- The distance traveled and the remaining target.
- What happens next and why.

Also record where help was needed, where attention was lost, and whether the participant chooses to continue. Use the first test to establish a baseline and identify revisions.

## Subsequent development

1. **Teammate roles and contribution** — Introduce a small set of roles through meaningful actions. Connect useful plays to the abilities needed to perform them consistently.
2. **A connected game** — Carry the opening context through possession, score changes, decisions, and the final result. Check whether users can explain why a play helped a team.
3. **Growth, teams, and leagues** — Connect Hodu's development to role-relevant abilities. Explain the relationship between the fictional setting and real football, and provide entry points into team and league interest.

## Decision maintenance

Use this document as the agreed baseline when planning subsequent changes. Record changes to learning scope or sequence with their reason and supporting research. Update execution details as testing supplies new evidence.
