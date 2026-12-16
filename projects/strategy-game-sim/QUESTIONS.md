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

next: Q181

## Q180: Restart the question bot service
kind: handoff
blocks: none
options: A) Done | B) Not now
recommendation: A: restart so new board items post
thread: 1582541380184449088
answered: 2026-12-16T03:45Z discord

The question bot runs an old build and a drive pass cannot restart it.
- Run in a shell outside Claude Code: systemctl --user restart code-factory-bot.service
- Board posts to Discord wait on it; drive work proceeds without it.

### Answer
A) Done
