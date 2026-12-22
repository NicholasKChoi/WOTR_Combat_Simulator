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

next: Q191

## Q190: Merge PR #270 (SGS-262) by hand: merge.sh run was denied
kind: handoff
blocks: SGS-262 (Ship the Abbasid Dark Age build and run each shipped build…)
options: A) Done | B) Not now
recommendation: A: merge it with gh pr merge 270 --squash --admin, or rerun /code-factory:manage strategy-game-sim drive once and approve the call
thread: 1584724681217417457

PR #270 (SGS-262, Abbasid Dark Age build) qualified for auto-merge (low risk, Vercel checks passed at 19eb2b5) but the permission classifier denied merge.sh run, though its allow rule exists.

### Answer
