# AoE4 build parameter search: findings (owner chat, 2026-12-14/15)

Source: an owner chat session that compared English 1TC and 2TC spearman + longbowman builds with a scripted
parameter search. The scripts were throwaway vitest files run against a `git archive` copy of main from before
27aa0bb (Council Hall discount fix); copies are kept outside the repo. This report backs draft milestone M16.

## What was compared

- **1TC Council Hall**, based on aoeivbuilds build 259 (the repo's `english-1tc-council-hall.json` transcribes it).
  The search was required to reach Feudal by 4:40 (it reaches 4:29, matching the guide).
- **2TC Abbey of Kings**, based on macromindgg.com/build-orders/english-2-tc (owner UX reference:
  `references/field-macromindgg-english-2tc.md`).
- Saved set: `?s=zHYbH3sP8chRao6yoNUErg` (revision 5). Members: 1TC `A6XLYgDzMEzUsX2AUjaoTg`, 2TC `PBbXjpw-ffrLrJEHQhqRaw`.

## Search method used

- A build is generated from a paste-text template with numeric holes, such as `at {F} vils rally ... -> gold`.
- Holes the owner asked for:
  - F: villagers on food; they go to wood when the sheep run out.
  - W: villagers on wood before a batch of 8 builds the mill and farms.
- Holes added later:
  - B: first barracks time.
  - R: food-to-wood move once 400 food is banked.
  - Per tail loop: farms and barracks.
  - 2TC only:
    - D: deer hunters;
    - S: stone miners;
    - R2: a second move from farms to wood.
- The tail repeats barracks, archery range and farm blocks up to the 200-step limit (SGS-243 raises it to 1000).
- Score = military spent at 15:00 + military spent at 20:00 − 4 × the average food, wood, gold and stone float from 8:00 to 16:00.
- A candidate is rejected if any step is still waiting at the end, or if Feudal is past the deadline.
- The search tries one hole at a time, in two passes. That is ~250 simulations and ~4–10 s.

## Results (pre-27aa0bb engine)

| min | 1TC villagers / units / military spent | 2TC villagers / units / military spent |
|---|---|---|
| 10 | 35 / 33 / 2,990 | 46 / 16 / 1,570 |
| 15 | 49 / 114 / 10,220 | 75 / 103 / 9,190 |
| 17 | 55 / 158 / 13,930 | 86 / 159 / 14,000 |
| 20 | 63 / 241 / 21,270 | 102 / 272 / 24,010 |

- 1TC leads early: Feudal 4:29 against 4:59, with continuous longbowmen from the Council Hall.
- 2TC passes 1TC on units and on military spent at about 17:00.
- 2TC makes units faster from about 14:00.
- These numbers predate 27aa0bb. The Council Hall now charges the discounted cost, so 1TC should get more units
  for the same spend and the crossover probably moves later. Re-run before quoting it.

Average float 8:00–16:00 (food / wood / gold / stone):
- 1TC: 181 / 84 / 294 / 0
- 2TC: 215 / 137 / 25 / 0
- Before the fixes below, 2TC was 755 / 108 / 87 / 262.

## Findings about the builds (owner flagged)

1. **Food float.**
   - Early searches floated ~2000 food.
   - Fixes:
     - put a float penalty in the score;
     - add a food-to-wood rebalance;
     - add an early barracks;
     - send gold villagers to wood once gold is no longer needed.
   - In 2TC, the 8 deer hunters (2450 food) outran wood for barracks. The fix was to search the hunter count
     and add a second rebalance off farms.
2. **2TC over-mined stone.**
   - 4 miners stayed on stone until TC2 was placed. They mined ~560 for a 300-stone TC and floated 262 all game.
   - Fix: `when stone >= 300 move all stone to wood` before the TC step.
3. **1TC Feudal was late (5:16).**
   - The score rewarded a late Feudal.
   - Fix: base the build on aoeivbuilds 259 and add a hard Feudal deadline.

## Findings about the search itself (why it is not ready to commit)

1. **Score blind spots.**
   - A resource left out of the penalty is wasted freely: stone, until it was added.
   - 1TC still floats 294 gold all game, because no hole controls when the gold miners leave.
   - The objective needs every resource. It may also need a "never mined beyond use" check.
2. **Stalled steps reject whole builds.**
   - A conditional move whose node has already run out (for example a rebalance off a depleted deer) waits forever.
     The whole candidate then scores −∞.
   - Many good candidates in the logs were discarded this way.
   - Needs an engine or grammar option: a step that skips when it can no longer start, or a timeout.
3. **Weak optimizer.**
   - Coordinate descent over one hole at a time, in two passes, gets stuck: food and wood float trade off, and the
     search can't move both together.
   - Needs restarts or pairwise moves, or a small random or evolutionary step. The result should be stable across
     seeds and runs.
4. **Templates are code, not data.** Each build's template, holes and constraints were hand-written TypeScript and
   were rebuilt three times in one session. A template format (paste text + named holes + ranges + constraints)
   would make a new search a text file.
5. **No validation against guides.**
   - The only external check was the 1TC Feudal time.
   - Search output should be compared with the guide's own milestones (Feudal time, villager count at TC2,
     first unit out) before it is trusted.
6. **Step limit.**
   - The 200-step cap forced the tail length to depend on the other holes, and loops were miscounted until
     `xN` was counted as N steps.
   - SGS-243 raises the cap to 1000.

## Next

Draft milestone M16 in MILESTONES.md: a repo search runner first, then the web UI.
