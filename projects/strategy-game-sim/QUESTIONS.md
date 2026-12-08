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

next: Q171

## Q170: M14.5: check build sets on production, then mark M14 done
kind: handoff
blocks: M14 (AoE4 build sets: save 1-3 builds together, open them by lin…)
options: A) Checked, passes | B) Found a problem | C) Skip: waive the check
recommendation: A: all code merged and gated
thread: 1579958211493105774

All M14 code tickets (SGS-221 to SGS-236) are merged; M14.1-M14.4 are marked done. M14.5 is the owner's check. Nothing else is waiting; M14 closes once you answer.
- On production: save a set of 2-3 builds, open its link in another browser, confirm the side-by-side compare table and charts, rename the set, change its members.
- Confirm the old pin-vs-current compare is gone.

### Answer
