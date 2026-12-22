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

next: Q193

## Q192: Eco Wing 2TC build: may it add a mill the guide lacks? Yes: mill goes in right after the house
kind: decision
blocks: SGS-271 (Eco Wing 2TC reference build)
options: A) Yes, mill right after the house: second TC and Fresh Foodstuffs work | B) Yes, but at another point you name in a reply: same, your timing | C) No, drop the mill and Fresh Foodstuffs: second TC still waits
recommendation: A: the mill is needed, Feudal is the same 241.07 s either way, and dropping it does not unblock the second TC
research: reports/SGS-271-research-7.md
links: https://github.com/NicholasKChoi/WOTR_Combat_Simulator/blob/cabfc3505c0eb93eb126b259fa931bd5696b775d/projects/strategy-game-sim/tickets/SGS-271-eco-wing-2tc-reference.md
priority: high
thread: 1585023622861426845

Only you know whether the real guide builds a mill, and the ticket allows only steps from the guide's list; the Eco Wing 2TC reference build waits on this.
Decided so far: Fresh Foodstuffs keeps its data discount of 40% (owner).
Decided so far: The first mill gets 800 food on the berry stock instead of per-bush placement.
- The build has a "mill from a berry villager, then berry" step the guide list does not. Fresh Foodstuffs is produced only by the mill, so without it that tech and the second Town Center get stuck.
- Feudal lands at 241.07 s with 18 villagers whether or not the mill is there.
- The mill's spot (right after the house) was the builder's own choice, not the guide's.

### Answer
