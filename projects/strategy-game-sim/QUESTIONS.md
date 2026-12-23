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

next: Q197

## Q196: Rebase PRs #284 and #285 by hand (or approve setting rows to in_review)?
kind: handoff
blocks: SGS-276 (Best score per hole value), SGS-277 (Search template survives a reload)
options: A) Done: rebased and merged by hand | B) Approve: set both rows to in_review so the next pass rebases them | C) Not now
followup: Q195
thread: 1585363666520375576

Your question on Q195 was a fair bug: filed as code-factory#398. rebases.py/rebase.sh refuse awaiting_merge rows so the human is not force-pushed under, but here Auto-merge itself un-drafted them, so nothing can ever rebase them.
- #284 and #285 are still DIRTY against main (search-panel.tsx, aoe4-page-search.spec.ts, search-panel.module.css).
- No pass will rebase them until #398 is fixed or you do it by hand.

### Answer
