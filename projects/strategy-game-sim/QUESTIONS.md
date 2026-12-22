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

next: Q194

## Q193: M19.6: check the Abbasid Eco Wing 2TC build on preview and production
kind: handoff
blocks: M19 (AoE4 Abbasid rules: wing age-up, economy, Golden Age)
options: A) Done | B) Not now
links: https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/278
priority: low
thread: 1585034834776948746

All M19 code criteria are done and PR #278 (Eco Wing 2TC build) merged; the last criterion M19.6 is your check.
- Open the Abbasid Eco Wing 2TC build on the preview, then production: Feudal should show near 241 s with 18 villagers and an Age up badge on the Economic Wing step.

### Answer
