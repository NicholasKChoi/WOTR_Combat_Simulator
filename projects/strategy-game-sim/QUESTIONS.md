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

next: Q185

## Q184: M17.3: check the page search on the preview/production and mark it done?
kind: handoff
blocks: M17 (AoE4 build search on the build-order page)
options: A) Done, it works | B) Not now
recommendation: B: check when you next open the app
thread: 1584344443669184603

M17 code is merged (PR #262, the last ticket SGS-256). The only open exit criterion is M17.3, an owner check; the drive has nothing left to run.
- On the preview or production build-order page, open the new Search view and run a search on a small build.
- Confirm the Stop, Apply and Add to set buttons work.
- Confirm the deployed worker loads the bundled chunk under static/chunks/, not the raw search.worker.ts copy in static/media (review note: next build also emits that unused copy).

### Answer
