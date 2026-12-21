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
    links: <url> <url> ...            (optional; at most 5 https:// URLs; filers only)
    followup: Q<m>                    (optional; the item this one continues: the bot posts this item
                                      in Q<m>'s thread and keeps the thread open until this item closes)
    retro: <milestone id>             (manager only, on the milestone-close retro handoff; not glossed)
    thread: <Discord thread id; bot only>
    answered: <UTC time> <source>

    <why it is asked, in a sentence or two>
    - <finding behind the recommendation, with numbers; at most three>

    ### Answer
    <the owner's answer; empty while open>

next: Q187

## Q186: SGS-258: how should the nine unsourced Abbasid start/supply values be sourced?
kind: decision
blocks: SGS-258 (Abbasid game data: snapshot and overlay, refresh and freshn…)
options: A) Accept as unverified: sources say plainly no page was read and the value matches English; no factory wording | B) You paste each value with its page and date, the implementer cites them | C) Point to another readable source (a mirror or in-game data)
recommendation: A: the values match English and the game's own Abbasid start is the same shape; a wrong one would show as a small timing drift you can fix later, and unverified: true keeps it visible
research: reports/SGS-258-review-4.md
priority: high
thread: 1584474614107476108

SGS-258 (Abbasid game data) is blocked at review rework 1. Review wants each of nine hand values in rules/abbasid.json (start age/resources/villagers/scout/building, pop per building, House of Wisdom age) sourced to a real page and read date. The fandom pages return HTTP 402 to our fetcher, and upstream aoe4world data lists none of these values (it contradicts none). Every other M18 ticket waits on SGS-258.
- Values today: 1 age, 200/200/100/0, 6 villagers on sheep, 1 scout, Capital TC, pop 10 per TC/house, House of Wisdom age 1: all the same as English
- All nine are marked unverified: true

### Answer
