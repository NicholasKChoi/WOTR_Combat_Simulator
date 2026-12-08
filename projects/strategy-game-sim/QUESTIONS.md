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

next: Q170

## Q169: SGS-232 suite BLOCKER on pre-existing runIf skips: accept them or fix?
kind: handoff
blocks: SGS-232 (ENG 1TC build idles 8 villagers at sheep run-out)
options: A) Accept the skips: reset SGS-232 to tested and rerun | B) Ticket a chore to turn them into asserted checks first
recommendation: A: the skips are on main already and not caused by SGS-232
thread: 1579714189671399437

SGS-232 (ENG 1TC idles villagers at sheep run-out) passed review and acceptance but its suite returned BLOCKER: six builds.test.ts it.runIf data-predicate skips (e.g. ENG 1TC 'researches blacksmith techs after King's Palace') have no permitted skip cause under common.md. The same skips predate the diff, and SGS-235's suite passed with them.
- No test failed; the new idle-villager check passed on every prebuilt build.
- Report: reports/batch-SGS-232-SGS-232-suite-1.md

### Answer
