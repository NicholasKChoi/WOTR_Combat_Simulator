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

next: Q160

## Q159: Start M14: run the milestone criteria stage in chat
kind: handoff
blocks: M14
options: A) Done | B) Not now
recommendation: A: start M14 when ready
priority: low
thread: 1577177145476780062

M13 is closed (M13.4 owner check answered). The next milestone, M14, starts with criteria drafting, which runs in chat here (designQuestions: chat), so a drive cannot do it.
- run in a terminal in the code repo: /code-factory:manage strategy-game-sim milestone M14
- candidates in BACKLOG.md: gather rates and sim accuracy, patch tracking, English tech gaps, named build sets (owner decisions already recorded)
- nothing else waits: no open PRs, no live rows

### Answer
