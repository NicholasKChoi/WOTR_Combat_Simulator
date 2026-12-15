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
