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

next: Q166

## Q164: SGS-226 follow-ups: 1 item
kind: decision
blocks: backlog
options: A) Keep defects only (drops this nit) | B) Triage each | C) Drop all
recommendation: C: unused import, no user effect
research: reports/triage-research-2.md
priority: low
thread: 1579646447714967642

Cosmetic leftover; nothing else waits on this.
- Unused formatBuildOrderText import in components/apps/aoe4-build-order/set-open.test.ts:6, already on main.
- Recommended C: it is a nit.

### Answer

## Q165: AoE4 data snapshot is stale vs upstream: how do we triage the refresh?
kind: decision
blocks: backlog
options: A) standalone bug | B) standalone chore | C) debug: cause unknown | D) milestone | E) docs | F) drop
recommendation: B: known cause, a small refresh chore (Priority medium)
research: reports/triage-research-2.md
priority: standard

Refreshing may change the numbers users see in simulated builds; the failing weekly data check stays red until it is done.
- 14 entries changed upstream, none added or removed (crossbowman-3/-4, demolition-ship-2, handcannoneer-4, longbowman-2 to -4, monk-3, archery-range-2, council-hall-1, stable-2, armored-hull-3, arrowslits-2, shipwrights-4).
- The scheduled AoE4 data freshness check fails on main (CI run 47934052067).
- Recommended B, priority medium: the cause is known, nothing in our code is broken.

### Answer
