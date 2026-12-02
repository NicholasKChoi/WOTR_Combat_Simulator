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

next: Q164

## Q163: Triage: ENG 1TC build idles 8 villagers at sheep run-out
kind: decision
blocks: none
options: A) standalone bug | B) standalone chore | C) debug: cause unknown | D) milestone | E) docs | F) drop
recommendation: A: wrong sim output the owner sees; Priority low (nothing else waits)
priority: low
thread: 1577504358952730815
answered: 2026-12-02T01:59Z discord

Found while reviewing SGS-231 (builds.test.ts checks). The ENG 1TC prebuilt build leaves 8 villagers idle when the sheep run out (~1800 s); the sheep check in lib/aoe4-build-order/builds.test.ts skips that build by name, so nothing catches it.
- Visible wrong behavior (idle villagers) in a shipped build, cause plain: the build's gather assignments.

### Answer
A) standalone bug
