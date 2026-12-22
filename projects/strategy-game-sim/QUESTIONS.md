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

next: Q195

## Q194: Start M20 (design is asked in chat): run /code-factory:manage strategy-game-sim milestone M20
kind: handoff
blocks: M20
options: A) Done | B) Not now
priority: standard
thread: 1585051369822355630

M19 is closed (M19.6 confirmed done). The next milestone, M20, starts with its criteria and design, which are asked in chat, so a headless drive stops here.
- Run in an interactive session in the code repo (Remote Control works from a phone): /code-factory:manage strategy-game-sim milestone M20
- It will draft M20's criteria from the (milestone) items in BACKLOG.md; the AoE4 page Search readability item (owner 2026-12-20) is the likely first pick, and the confirmation shows what it took and left.
- Waits on this: M20's criteria and design. Nothing else is queued: no open PRs, no tickets, no board questions.

### Answer
