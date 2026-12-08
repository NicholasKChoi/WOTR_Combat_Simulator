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

next: Q173

## Q171: SGS-237 follow-up: fix the flaky set-compare acceptance test?
kind: decision
blocks: none
options: A) Keep as standalone chore (Priority low): poll both reads so the race goes away | B) Triage separately | C) Drop: leave the flake
recommendation: A: a real race that can fail CI on any PR, and the fix is small and test-only
priority: low
thread: 1580003280174579836

SGS-237 (set compare acceptance spec) left one follow-up in BACKLOG.md.
- acceptance/aoe4-build-sets-compare.spec.ts:384-390 (test 'a key only member N has gets one series item'): reads series keys and path keys in two un-polled evaluateAll calls, a race. It failed once and passed on rerun.
- Test-only fix, no user-visible change and no assertion changes, so a chore.

### Answer

## Q172: Start M15: run the milestone design session
kind: handoff
blocks: M15
options: A) Done | B) Not now
recommendation: A: M14 is closed and nothing else is queued
thread: 1580003310532821075

M14 is closed (all criteria done). The next milestone (M15, from the queued (milestone) backlog items) starts with criteria and design questions, which PROJECT.md designQuestions: chat keeps in an interactive session.
Run in a terminal in the code repo: /code-factory:manage strategy-game-sim milestone M15
Waiting on it: M15 start. Proceeds without it: the SGS-237 follow-up chore once Q171 is answered.

### Answer
