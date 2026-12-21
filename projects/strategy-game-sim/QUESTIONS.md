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

next: Q188

## Q187: SGS-258: does a Fandom page read count as verified (unverified: false)?
kind: decision
blocks: SGS-258 (Abbasid game data: snapshot and overlay, refresh and freshn…)
options: A) No: keep all nine Abbasid values unverified: true, matches the README rule and English | B) Yes for the six page-confirmed values: this ticket rewrites the README and doc rule to allow it; English's same-page values stay true, relabel later
recommendation: A: no docs or English file change, and a page read is not an in-game check; B is a rule change the owner should want on purpose
research: reports/SGS-258-review-9.md
priority: high
thread: 1584634911191470310

SGS-258 (Abbasid game data) passed its fixes: all nine hand values in rules/abbasid.json now cite a Fandom page and the 2026-12-21 read. Review stops on one conflict. The ticket marks six of them unverified: false (scout, starting building, three supply rows, House of Wisdom age), but the README (Hand-entered values) and the AoE4 doc say false is only for values checked in the game. English's rules file marks the same Capital Town Center supply (10) unverified: true from the same page.
- Every other M18 ticket waits on SGS-258
- Tests, tsc, lint:dup and next build pass

### Answer
