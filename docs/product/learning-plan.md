# Hodu — Product Roadmap and Current Status

Updated: 2026-11-23 (America/Los_Angeles)

## Product goal

Help football beginners enjoy playing with and developing Hodu while learning to follow the ball, understand game situations, recognize teammates' contributions, and find players or teams to care about.

The intended loop is **play → understand what happened → develop Hodu → try a new football situation**. Rules should explain what the player is doing. Growth should change the next playable experience.

## Where the project stands

**Current focus: make the first team experience shorter and more active.** Role teaching and a coached first attack exist in the preview, but the owner found the stationary opening exercise unengaging. The proposed shorter progression below has not been implemented.

| Status | Meaning |
| --- | --- |
| Implemented in main | Available in the v18 production game; not a claim that the experience is finished or validated with beginners. |
| Implemented in preview | Available on the v20 review branch, pending integration into main. |
| Requested revision | A problem or direction raised by the owner; code has not yet changed. |
| Proposed next | A design recommendation awaiting a scope decision. |
| Later | A product direction without a committed implementation or release date. |

| Location | Current state | Reference |
| --- | --- | --- |
| Production / main | v18 connected introduction, team match and initial growth loop | [Play](https://project-w6d1t.vercel.app/) · [v18 scope](first-team-match.md) |
| Latest review preview | v20 role demonstrations, contact improvements, closer camera, coached first attack and QB follow-through | [Play preview](https://hodu-football-git-feature-position-introduction-ppang.vercel.app/team.html) · [PR #5](https://github.com/jngyoo/hodu-football/pull/5) |
| Integration | PR #4 targets main; PR #5 builds on PR #4. Both are drafts at this update. | [PR #4](https://github.com/jngyoo/hodu-football/pull/4) · [PR #5](https://github.com/jngyoo/hodu-football/pull/5) |

Vercel Authentication remains enabled. This roadmap update changes documentation only.

## The whole development path

| Stage | Player experience and learning | Current status |
| --- | --- | --- |
| 1. Meet Hodu and move | Tie shoes, enter the field, follow the ball and reach the end zone. | Implemented in main. |
| 2. Learn one play and its consequences | Face a defender; learn tackle endings, retained progress, four attempts to gain ten yards, and renewed attempts. | Implemented in main. Wording and pacing still need beginner validation. |
| 3. Play with teammates | Receive the ball, use a blocker, and try defense. Recognize what each teammate contributes. | Team play exists in main. Richer role teaching exists in preview. Shortening this stage is the current requested revision. |
| 4. Develop Hodu | Choose speed or directional response and feel the change in play. | A two-option upgrade and same-formation retry exist in main, after the full mini match. Moving growth earlier is proposed. |
| 5. Learn to receive a pass | Run into space, receive a thrown ball and continue running. | Proposed next. No passing mechanic is implemented. |
| 6. Combine learned actions | Use running and receiving in a short game, connecting attempts, possession and score. | A running-only mini match exists. A combined running/passing game is proposed. |
| 7. Build longer-term attachment | Develop Hodu over time; explore teammates, teams, leagues and rooting interests. | Later. No persistent career, season or league progression is implemented. |

## What is actually playable now

**Production v18:** shoes → solo touchdown → 1:1 possession → meet teammates → team match with two possessions per side → one training choice → same-formation retry.

**Preview v20:** the same overall progression, with offense/defense position demonstrations and a coached first team attack added. It still uses two possessions per side. It does not yet advance after just one attack and one defense.

| Feature | Implemented behavior | Location |
| --- | --- | --- |
| Core rules | Touchdown six points, tackle ends a play, retained spot, four attempts/ten yards, first downs, possession changes and safety scoring. | Main |
| Movement and field | Arrows/WASD and screen buttons; start/target lines, attack direction, following camera and minimap. | Main; closer framing and direction arrow in preview |
| Team practice | Six featured players in 3:3 practice. The same cast switches roles on defense, explicitly explained as a practice convention. | Main; clearer role explanations in preview |
| Initial growth | Choose speed 9 → 10.8 yards/second or faster lateral reversal, approximately 0.8 → 0.4 seconds. Compare against the first run. | Main |
| Learning and growth state | Acknowledged lessons and the chosen upgrade survive match replay within the current page session. Reload resets the prototype. | Main; preview adds role/coached-play flags |
| Position teaching | Center/OL → QB → Hodu/RB cards with field demonstrations; first-defense DL/LB/S cards; previous, replay, Enter and review controls. | Preview |
| Body contact and blocking | Players separate at contact. #72 sends the snap, then moves to block immediately after releasing the ball. | Preview |
| QB follow-through | #07 clears the runner's path after the handoff, then turns to watch the carrier. Equivalent behavior on the opponent's offense. | Preview |
| Coached first attack | User-paced stops before the snap, after QB receipt and after handoff. Run through a highlighted lane beside a real block; explain the contribution after crossing. | Preview |
| Coaching concession | Other defenders wait and the block is held during the first lane exercise. Normal movement resumes afterward. Skip is available. | Preview; owner has requested revising this passive opening |
| Passing | No throwing, receiving, interception or incomplete-pass gameplay. | Not implemented |

## Current revision: a shorter, active first team experience

Owner feedback on 2026-11-23:
- The beginning feels unengaging while only Hodu is moving.
- After trying 3:3 offense and defense once each, the game should advance to the next stage.
- The overall development path needs to stay visible instead of being managed as isolated changes.

| Priority | Proposed change | Decision / implementation status |
| --- | --- | --- |
| 1 | Reduce the stationary coached exercise and let teammates and defenders participate meaningfully. Keep brief snap/handoff explanations where needed. | Requested revision; exact pacing and difficulty are not yet chosen. |
| 2 | Shorten the first 3:3 segment to one offensive play and one defensive play, then show a brief recap. | Shortening was requested. **One play per side is the assistant's recommended interpretation**, not a finalized scope decision. Not implemented. |
| 3 | Place the existing growth choice directly after that short segment. | Proposed next; the upgrade itself already exists, but this placement does not. |
| 4 | Add receiving practice: Hodu moves into space, requests the ball, receives a QB throw, then runs. Start with assisted catching. | Proposed next; controls, failure handling and scope remain undecided. |
| 5 | Combine running and receiving in a short game. | Proposed after receiving works; not implemented. |

**Proposed flow, not the current build:** one 3:3 attack → one 3:3 defense → growth choice → receive a pass → short game using both actions.

A play runs from the snap until it ends. A possession may contain multiple plays. The shorter introductory segment must be labeled as practice so its artificial ending does not teach that real teams always switch after one play.

### Implementation boundaries for the next revision

- Separate introductory practice completion from normal possession/down rules. Preserve the core rules when shortening the introduction.
- Preserve actual outcomes: no success message merely for entering a scene or taking an unrelated route.
- Keep controls consistent, require fresh movement after interruptions, and provide a way past repeated explanations.
- If passing is approved, model ball flight, reception and failure explicitly before adding more position types.
- Do not mark a suggestion as implemented, or a preview feature as shipped in main.

## Later directions, not scheduled

- Broader role-relevant attributes and training beyond the current two choices.
- More positions introduced through useful actions rather than a position encyclopedia.
- Persistent growth, teammates, team identity and a season structure.
- Real-football team and league context, including the NFL.
- Additional systems such as kicking or full 11v11 only when they serve the learning progression.

## Product principles and validation

- Establish Hodu, team identity, the ball carrier, the opponent and attacking direction visually.
- Pair short explanations with actions and actual results. Teach a role through its contribution.
- Make distance tangible through field segments, movement and a metric reference.
- Retain progress, distinguish loss/no gain/gain, and explain the next situation from the actual outcome.
- Let immediate success advance the player; do not force failure to trigger a lesson.
- Connect upgrades to a playable difference and new situations.
- Treat copy, timing, camera framing and the proposed passing sequence as design hypotheses to test.

Latest preview evidence: **135 automated tests passed**, including pause/resume, contact, coached-lane completion at 15/60 FPS, skipping, both QBs' follow-through, and the full match/growth loop. Browser input verified the three coached stops, #07 moving away, lane-success feedback, resumed defenders, a subsequent first down and the next uninterrupted attack. Narrow-screen checks verified feedback/button fit and playable return.

These checks establish behavior, not enjoyment or comprehension. The owner's latest feedback specifically challenges the passive first exercise despite those checks.

For the next beginner playtest, observe whether the player can:
- Follow the ball and explain who has it.
- Distinguish the snap, handoff and start/end of a play.
- Identify how a teammate helped or an opponent stopped progress.
- Explain what happens next and why.
- Notice the selected upgrade and choose to continue.

Record actual play, reading/waiting and presentation time separately. The earlier under-three-minute target covered the opening through the next attempt, not the whole game; it is not a measured result or a new deadline.

## Research foundation

| Topic | Evidence | Source |
| --- | --- | --- |
| Tracking the ball | Participant reported losing the ball in crowded play and becoming disengaged. | [INT-001](../research/interviews/INT-001.md) |
| Attempts and yards | Participant reported difficulty understanding one attempt and the unfamiliar distance unit. INT-002 also questioned the meaning of “our chances.” | [INT-001](../research/interviews/INT-001.md), [INT-002](../research/interviews/INT-002.md) |
| Overall game context | Participant repeatedly requested the winning condition, offense and defense, and the connection between plays. | [INT-002](../research/interviews/INT-002.md) |
| Positions | Participant suggested adding players gradually to show their roles and importance. | [INT-001](../research/interviews/INT-001.md) |
| Good players | Recognizing useful plays and understanding decisions were expressed interests. Extending this into player abilities and development is a product hypothesis. | [INT-002](../research/interviews/INT-002.md) |
| Teams and leagues | Participant linked team attachment to her baseball interest and suggested learning competition structures. | [INT-001](../research/interviews/INT-001.md) |

## Document map and maintenance

| Document | Purpose |
| --- | --- |
| This roadmap | Product direction, current status, requested revisions and proposed next stages. |
| [Opening storyboard](onboarding-first-play.md) | Detailed introductory rules flow. |
| [v18 team-match scope](first-team-match.md) | Implemented match/growth baseline and historical acceptance evidence. |
| [v19 role/contact notes](https://github.com/jngyoo/hodu-football/blob/feature/role-cards-contact/docs/product/role-cards-contact.md) | Preview role cards and contact changes. |
| [v20 position/coaching notes](https://github.com/jngyoo/hodu-football/blob/feature/position-introduction/docs/product/position-introduction.md) | Latest role demonstrations and coached first attack. |
| Interview notes above | Research evidence; keep separate from design recommendations and owner feedback. |

When a change is accepted or implemented, update its status here and link the corresponding scope/PR. After merging a feature, update its deployment location. Keep this roadmap as the planning entry point; version-specific documents provide detail. No dates for future feature delivery are committed in this update.
