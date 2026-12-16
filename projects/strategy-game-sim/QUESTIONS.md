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

next: Q183

## Q181: M16.8: check the build search on production, then mark done?
kind: handoff
blocks: M16 (AoE4 build search: find the best villager split for a build…)
options: A) Done | B) Not now
links: https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/256
thread: 1582638368284741724

All M16 code criteria (M16.1-M16.7) are merged. M16.8 is the owner check: run npm run build-search on the 1TC and 2TC example templates and confirm the results on production. M17 (build-order page search) starts once M16.8 is done.

### Answer

## Q182: SGS-248 follow-up: share a duplicated search-template test helper?
kind: decision
blocks: none
options: A) Keep defects only: deletes this nit | B) Triage each: asks it as its own question | C) Drop all: deletes it
recommendation: A: it is a nit with no behavior risk
priority: low
thread: 1582859943390740663

SGS-248 (build-search runner) left one follow-up in the backlog.
- Test helper `parsed()` in lib/aoe4-build-order/search/optimize.test.ts is a verbatim copy of `template()` in template.test.ts.
- Nothing is wrong today; it is only duplicated test code (a nit, no behavior change).

### Answer
