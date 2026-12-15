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

next: Q177

## Q175: SGS-245 follow-up: refresh script misses cost keys in productionVariations. Fix it?
kind: decision
blocks: SGS-245 (Apply the Council Hall unit discount from the snapshot)
options: A) Fix as a standalone bug: guard covers productionVariations rows, with a test | B) Standalone chore: same fix, filed as a chore | C) Drop it: the zod test already catches it
recommendation: A: M15.2 promises the refresh script fails on unknown cost keys; the fix is small
priority: low
thread: 1582217036459679885

SGS-245 left one out-of-scope finding in BACKLOG.md. It is a defect, not a nit: the refresh script can accept a snapshot it should reject.
- data/aoe4-build-order/snapshot-source.mjs:14 `unknownCostKeys` checks only `entry.costs`, not cost rows inside `productionVariations`.
- An unknown cost key in a variation row passes the refresh script; the zod schema test in data.test.ts still catches it before merge.
- M15.2 says refresh-snapshot.mjs must fail on an unknown cost key, so this is a small gap against that criterion.
- Severity low. English 17.1 data has no such key today.

### Answer

## Q176: M15.6: check AoE4 patch 17.1 changes on production, then confirm
kind: handoff
blocks: M15 (AoE4 on patch 17.1, with the game patch shown and tracked o…)
options: A) Done | B) Not now
recommendation: A: when checked
thread: 1582217291939057806

All M15 code criteria are integrated (patch 17.1 snapshot, cost-key guard, patch shown and older-patch notice, docs). Only the owner evidence check M15.6 is left.
- Check the AoE4 build-order page on the PR previews, then production: patch shown on results, older-patch notice on an old save.
- Nothing else waits on it; the milestone closes once you confirm.

### Answer
