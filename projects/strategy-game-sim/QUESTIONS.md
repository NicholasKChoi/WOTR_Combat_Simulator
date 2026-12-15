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

next: Q180

## Q179: Unowned build sets: how to triage 'browse/search unowned sets' item?
kind: decision
blocks: none
options: A) standalone bug | B) standalone chore | C) debug | D) milestone: design the list route and browse UI first | E) docs | F) drop
recommendation: D: new public API contract and privacy decision, needs design
research: reports/SGS-251-ticket-1.md
thread: 1582520688634241025

The ticket agent says this is new behavior, not a bug fix: build sets have only create and by-id routes, and no store can list sets.
- Listing every set publicly exposes all random set ids, which act as capabilities.
- Needs a list route, a store method for memory, file and Blob stores, and a browse/search UI (about 350-500 lines).
- Owner call: list all sets, only sets marked public, or exact-name search only? Same gap for named builds?

### Answer
