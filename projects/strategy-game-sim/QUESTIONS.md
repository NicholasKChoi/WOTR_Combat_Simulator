# Strategy Game Simulator: Questions

Open owner questions. The manager adds and deletes items with `bot/board.py`; the Discord bot fills
`thread` and the Answer section. An answered item stays until the manager routes the answer (manage.md
Owner answers), then the manager deletes it. The owner reads items on a phone without the repo, so
each item stands alone: ids carry their titles (board.py glosses `blocks`; gloss ids in the body by
hand), each option names its tradeoff, and the body holds at most three findings with their numbers.
Detail goes in the research report. Each item has this shape:

    ## Q<n>: <the question, one line>
    kind: decision | confirmation
    blocks: <task ids or milestone, comma-separated; glossed with titles on add>
    options: A) <option>: <tradeoff> | B) <option>: <tradeoff>
    recommendation: <option letter>: <one line why>
    research: <report path relative to PROJECT_DIR>
    followup: Q<m>                    (optional; the item this one continues: the bot posts this item
                                      in Q<m>'s thread and keeps the thread open until this item closes)
    retro: <milestone id>             (manager only, on the milestone-close retro handoff; not glossed)
    thread: <Discord thread id; bot only>
    answered: <UTC time> <source>

    <why it is asked, in a sentence or two>
    - <finding behind the recommendation, with numbers; at most three>

    ### Answer
    <the owner's answer; empty while open>

next: Q178

## Q176: M15.6: check AoE4 patch 17.1 changes on production, then confirm
kind: handoff
blocks: M15 (AoE4 on patch 17.1, with the game patch shown and tracked o…)
options: A) Done | B) Not now
recommendation: A: when checked
thread: 1582217291939057806

All M15 code criteria are integrated (patch 17.1 snapshot, cost-key guard, patch shown and older-patch notice, docs). Only the owner evidence check M15.6 is left.
- Check the AoE4 build-order page on the PR previews, then production: patch shown on results, older-patch notice on an old save.
- Nothing else waits on it; the milestone closes once you confirm.

### Answer

## Q177: Make builds read like a guide: worker split per step, age-up summary, chart-to-step click?
kind: decision
options: A) Standalone bug: no, nothing is wrong | B) Standalone chore: no, it changes what you see | C) Debug: no, cause is known | D) Milestone: add the worker split per step, the age-up summary and two-way chart links | E) Docs: no | F) Drop it
recommendation: D: visible new behavior that needs a design
priority: low
thread: 1582249342939562136

Only you can say whether this is worth a milestone: it is a design choice, and your reference page was inspiration, not a spec.
- Today the step table shows each step's start, finish and wait reason, but not how many workers are on food, wood, gold and stone.
- The simulator already computes that split over time; it just is not shown per step.
- Guide sites and the AoE2 tool IdleTC show it on every step, plus the time and villager count at each age-up.
- Hovering a step shades the charts, but clicking a chart point does not select a step.
Recommendation: D, because it adds visible behavior and needs a layout design.

### Answer
