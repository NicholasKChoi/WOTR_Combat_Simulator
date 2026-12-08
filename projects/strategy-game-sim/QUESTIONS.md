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

next: Q167

## Q166: Backlog triage: AoE4 data snapshot stale (patch 17.1) - how to handle?
kind: decision
blocks: backlog
options: A) Milestone: adopt patch 17.1 with a plan for oliveoil and build bars | B) Pin: pin the snapshot to a commit that still matches 17.0 and leave the workflow red | C) Drop
recommendation: A: the refresh changes user-visible numbers and needs a design for the oliveoil cost
research: reports/chore-aoe4-data-refresh-ticket-1.md
priority: low
thread: 1579673945567658005
answered: 2026-12-08T01:55Z discord

The ticket author found refreshing the AoE4 data snapshot is not a chore: upstream moved from patch 17.0 to 17.1.12388, and the refresh changes numbers users see.
- longbowman-2 goes from 40 food + 50 wood, 15 s build to 105 oliveoil, 75 s build (a new cost key, likely the Raiders of the North DLC); monk-3 gains an oliveoil key
- 14 entries changed, none added or removed; effects.ts drift guard, builds.test.ts floors and README timings may shift
- Report: reports/chore-aoe4-data-refresh-ticket-1.md

### Answer
I think these changes apply to other civs. Let’s include this information in the backlog task to improve civ data freshness as a signal that new data exists and the complexities that we need to solve for
