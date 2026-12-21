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

next: Q190

## Q189: SGS-261: how should the Civ select fit the run bar?
kind: decision
blocks: SGS-261 (Page civ picker, per-civ page catalogs, mixed-civ sets, UI…)
options: A) Smaller Civ control: keep the shrunken select, say so in the ticket | B) Narrow another control: cap the Build select width with an ellipsis so a full-size Civ select fits | C) Accept a second bar row: re-baseline aoe4-split-scroll.spec.ts:88 and other run-bar specs
recommendation: B: keeps every control full size and the bar height, with more than 2 px of slack
research: reports/SGS-261-review-11.md
thread: 1584675713116667994

SGS-261 (page civ picker): the run bar at 1280px has room for only ~144 px beside the Build select and Duration field; a full-size Civ select showing 'Abbasid Dynasty' needs ~189 px, so it wraps the bar to a second row (215 -> 275 px) and fails the existing aoe4-split-scroll spec.
- Current branch shrinks the Civ select (13.5 px text, 31 px tall vs 18 px / 43 px for the others) so the bar keeps its height; review says the ticket forbids that.
- Fits with only 2 px to spare; a longer build label could wrap the bar again.

### Answer
