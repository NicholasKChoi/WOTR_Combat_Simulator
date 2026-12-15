# SGS-250 ticket report 1

File: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-250-example-search-templates.md

## Summary

"Ship the two example search templates and check them against the hand search and the guides". Component aoe4-build-order, Type Feature, M16, risk standard, depends on SGS-246 and SGS-248 (SGS-248 depends on SGS-247).

- **Size:** no library code. Two data templates (about 60 lines each), `lib/aoe4-build-order/search/examples.test.ts` (about 150 lines) and a data README update.
- **Files:** `data/aoe4-build-order/search/english-1tc-council-hall.search.txt`, `english-2tc-abbey.search.txt`, `examples.test.ts`, `data/aoe4-build-order/README.md`.
- **Reference material in the ticket:** the hand templates `oneTC` and `twoTC` with their helpers (`tail`, `early`, `rebalance`), the hand search grids, and the hand-best points as a table. Each hand-best value is in its grid.
- **Criteria cover:**
  - both files parse, including the `paste` check;
  - the hand-best point is valid under the template, scored through `searchBuilds` with `budget: 1`;
  - the template start differs from the hand-best point (guide transcription, owner answer);
  - the best scores at least the hand-best point at seed 1 within 60 s;
  - every hole at 0, first and last value expands cleanly (the `#if hole > 0` rule);
  - the tail outlasts the run;
  - the rebalance moves carry `skip after`, and the stone move is kept;
  - the 1TC Feudal is at most 4:40;
  - the 2TC Feudal is within 30 s of 4:45, TC2 placement is within 30 s of the guide's time, and stone float is at most 50 after TC2 + 30 s;
  - the data README.
- **Diagrams:** none (data and tests only).

## Start values (decisions to check)

- **1TC.** The start is `{F 7, W 18, B 240, R 6, farms 4, barracks 1}`.
  - `F 7` comes from the preset `english-1tc-council-hall.json`: gold rally at 7 villagers, mining camp at 8, wood rally at 10, which the hand body writes as `F`, `F+1`, `F+3`.
  - The hand-best uses `F 8`, so `F 7` differs from it.
  - The guide has no villager-count trigger for the farm batch, barracks, rebalance or tail. Those holes start at the hand search's documented start (`W 18`, `B 240`, `R 6`, `farms 4`, `barracks 1`).
  - The ticket's start differs from the hand-best in `F` and `W`.
- **2TC.** I could not read https://macromindgg.com/build-orders/english-2-tc. This session has no web-reading tool, and the ticket rules ban curl and wget. The reference file records only Feudal 4:45 at 20 villagers and Castle 10:20 at 47, with no TC2 time. So the ticket carries two `owner` open questions:
  - the guide's TC2 placement time (for the M16.6 30 s tolerance);
  - the guide's villager counts for `F`, `S`, `D`, `W` (the 2TC start values). The hand start equals the hand-best for 2TC, so the "start differs from hand-best" criterion needs the guide's real counts.
  - The TC2 criterion says it waits for the answer.

## Overlaps and lint

- **SGS-249** (the CLI ticket; it exists in the graph with `Depends on` SGS-246 and SGS-248): `ticket-lint` warns `sibling-overlap` on `data/aoe4-build-order/README.md`. The warning stands. SGS-249's Scope lists that README only under Out of scope ("all later ticket"), and it edits `ARCHITECTURE.md`, the search doc and the lib README. This ticket edits only the data README, so they can run in parallel. The three other overlap warnings went away when I stopped naming SGS-249's files in this ticket's searches line.
- **Remaining warnings:** `code-search` on four criteria (false positives: the criteria name `search/*.search.txt` templates and test behavior, not code searches), `review-only` on the data README criterion (a doc, so review-checked is allowed), and `open-question` (the two owner questions above).
- **Searches run:** no test enumerates `data/aoe4-build-order/` beyond `builds/`. The freshness test only checks a pointer to the README heading "Refreshing the snapshot", which stays. No existing test needs a changed expected value.
- **Type:** launch Type and written Type are both Feature. No scratch checkout was made, so there is no `checkout.sh` exit to report.
- **Unverified risks left to the implementer:**
  - Whether the hand-best point is accepted under the 120 s stall rule with the longer `#repeat` tail. The lever is the tail length and the `skip after` lines.
  - Whether the search reaches the hand-best score within the 60 s budget from the guide start.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-250-example-search-templates.md
risk: standard
questions: 2
