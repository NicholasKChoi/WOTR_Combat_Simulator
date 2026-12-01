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

next: Q163

## Q161: Accept the 15 pre-existing suite skips so SGS-221/222/223 can open PRs?
kind: decision
blocks: SGS-221 (Build set record, store and API, OpenAPI 2.8.0), SGS-222 (useSetRuns: runs of the non-active set members), SGS-223 (Charts take 1-3 runs: run keys, per-position dash, run lege…)
options: A) Accept both: add a Tooling gaps entry to REPO.md for the live Blob test and treat the runIf skips as pre-existing, then open the PRs | B) Accept the live Blob skip only; file a backlog chore to fix the builds.test.ts runIf predicates | C) Block until both are fixed first
recommendation: B: the live Blob skip cannot be provisioned in the factory, but the runIf gap hides real checks and deserves its own chore
priority: high
thread: 1577468938198188083

The suite for the M14 tasks SGS-221, SGS-222 and SGS-223 (build set API, use set runs, charts take runs) passed with no failures. It skips 15 tests that main already skips, and the suite gate treats a skip with no stated cause in REPO.md Tooling gaps as a blocker. The three suite agents disagreed: 221 and 223 passed it, 222 blocked it. No PR opens until you decide.
- 2 tests in lib/aoe4-build-order/blob-build-store.live.test.ts skip unless BLOB_LIVE=1 and BUILDS_STORE_ID (a real Vercel Blob store) are set. The factory cannot provide a live store.
- 13 tests in builds.test.ts use it.runIf on build names ('1TC', 'King'); the Spear/Longbow build matches neither, so its gold and blacksmith checks never run. This is a pre-existing test-design gap, not caused by these tasks.

### Answer

## Q162: Restart the question bot (code mismatch)?
kind: handoff
blocks: none
options: A) Done | B) Not now
priority: low
thread: 1577468959563718818

The question bot running now does not match the current bot code, so the board may not post to Discord until it is restarted. Run in a shell outside Claude Code: systemctl --user restart code-factory-bot.service. Nothing waits on it except Discord delivery of Q161.

### Answer
