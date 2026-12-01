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

next: Q159

## Q158: M13.4: check the population-past-200 changes on production
kind: handoff
blocks: M13 (AoE4 population past the 200 cap: production continues, and…)
options: A) Done: checked, M13.4 can close | B) Not now
recommendation: A: close M13 once checked
priority: low
thread: 1577176728147591221
answered: 2026-12-01T04:17Z discord

M13 code criteria are done and merged; only the owner check remains (PR previews, then production).
- M13.1-M13.3 done (SGS-215/216/217 integrated)
- nothing else is eligible: no open PRs, no backlog tagged for a pipeline

### Answer
A) Done: checked, M13.4 can close
