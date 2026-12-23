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

next: Q196

## Q195: Rebase conflicting PRs #284 and #285 onto main, then merge them
kind: handoff
blocks: SGS-276 (Best score per hole value), SGS-277 (Search template survives a reload)
options: A) Done: rebased and merged by hand | B) Not now
thread: 1585363666520375576

PRs #284 (SGS-276) and #285 (SGS-277) cleared every gate and were un-drafted by Auto-merge, but their squash merge failed: both conflict textually with main after #283 merged (search-panel.tsx, aoe4-page-search.spec.ts, search-panel.module.css). rebases.py refuses them because their rows are awaiting_merge, not in_review, so no pass can rebase them.
- Needs a rebase of sgs-276-hole-best-scores and sgs-277-search-template-storage onto main, then re-merge (SGS-279 waits on neither).

### Answer
