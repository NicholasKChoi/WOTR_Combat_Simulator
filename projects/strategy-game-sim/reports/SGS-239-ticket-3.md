# SGS-239 ticket (re-spec 1)

File: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-239-snapshot-cost-key-guard.md

## Summary

SGS-239 "Refuse an unknown snapshot cost key in the refresh script and the data test" (aoe4-build-order, M15, Feature, standard, about 100 LOC, no dependency). I folded in the one untagged spec-gate-2 gap. The gap was a contradiction: Scope had the exported refresh function never write, while criterion 3 asked a test to show that it wrote nothing. That left the write-only-on-exit-0 decision in the untested main guard.

I re-read `refresh-snapshot.mjs`, `check-freshness.mjs` (its `checkFreshness(snapshot, fetchImpl)` plus main-guard pattern) and the `check-freshness.test.ts` structure tests at origin/main. Then I took the gate's first proposed design:
- The exported function owns the whole decision. It validates the arguments, takes an injectable fetch and an injectable output path (default `data/aoe4-build-order/aoe4world/english.json`), runs `unknownCostKeys` after `filterEnglish`, writes only when there is no hit, and returns the exit code and the lines to print.
- The main guard only passes argv, prints and sets the exit code.
- I checked that `refresh-snapshot.mjs` is not in the "makes no file writes" structure list, so no existing test breaks. Scope now says so.

Criteria 3 to 5 are rewritten `(respec 1)`, all checked against a temp output path:
- On a hit, the function returns exit 1 with one line per hit and the file is byte-identical.
- On a clean run, it returns exit 0 and the file holds the snapshot: patch from the argument, English entries only, in upstream order.
- On bad arguments, it returns exit 1 with the usage line, makes zero fetch calls and leaves the file untouched.

The other criteria (unknownCostKeys ordering and allowed keys, the strict schema rows, the shipped-snapshot check, docs, the suite) are unchanged. Docs search: `refresh-snapshot` is named only in the data README table and steps, the two script headers and the freshness structure test. All of them were already in Scope.

Diagrams: none (single component, outside the core control loop).

Open questions: none.

Self-check items 1-15 and 17: skipped; the ticket is `standard`, so spec-gate runs it.

ticket-lint: no errors. Two sibling-overlap warnings with SGS-241 are left standing:
- On `english.json`, SGS-241 only reads `source.patch`. This ticket's Scope names the file only as the refresh output path and changes no data in it.
- On `docs/aoe4-build-order.md`, the edits are in different sections: "Game data snapshot" here, "Patch policy" in SGS-241. spec-gate-2 judged this fine to run in parallel; any conflict is mechanical.

Overlap: none with work that deletes or replaces this ticket's code. SGS-240 depends on this ticket.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-239-snapshot-cost-key-guard.md
risk: standard
questions: 0
