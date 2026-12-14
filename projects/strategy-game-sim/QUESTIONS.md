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

next: Q174

## Q173: SGS-240 suite BLOCKER on pre-existing builds.test.ts skips: treat as non-blocking?
kind: decision
blocks: SGS-240 (Refresh the English snapshot to patch 17.1.12388)
options: A) Non-blocking: rerun suite and open the PR | B) Blocking: file a chore to make those tests run for every build first
recommendation: A: identical skips passed three earlier suites; this change touches no engine or test predicate
research: reports/batch-SGS-240-SGS-240-suite-2.md
priority: high
thread: 1582140078095081646

SGS-240 (refresh AoE4 snapshot to 17.1) is approved and tested, but its suite returned BLOCKER.
- 6 tests in lib/aoe4-build-order/builds.test.ts skip via it.runIf on a per-build data predicate (CHECKS table). Pre-existing, not on SGS-240's diff.
- Suite reports for SGS-237, 238 and 239 called the same skips non-blocking and passed.
- Report: reports/batch-SGS-240-SGS-240-suite-2.md

### Answer
