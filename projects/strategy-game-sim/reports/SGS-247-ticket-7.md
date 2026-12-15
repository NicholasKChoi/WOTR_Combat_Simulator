# SGS-247 ticket 7 (re-spec 2)

File: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-247-search-template.md

## Summary

SGS-247 "Parse and expand build-search templates" (Feature, M16, component aoe4-build-order, risk high, about 500 LOC) was re-specced from review 6 (NEEDS_SPEC, tip `166d634`). I folded in both `[mechanical]` gaps:

- **Copied helpers.** I chose to export them. `lib/aoe4-build-order/parse-text.ts` is now in Scope as an export-only change: it exports `quote` and `SECONDS` with their bodies unchanged. `template.ts` adds them to its import list and keeps no local copy. I searched for anything the export could break and found nothing: no test or doc lists `parse-text.ts` exports, `saved-builds.test.ts` mocks the module by spreading `importOriginal`, and the README's `parse-text.ts` line stays true.
- **Work bound.** The Expansion rule now counts every expression item evaluated (body `{}`, `#if`, `#repeat`) on top of every template line visited. The constant and the reason text have to name what is counted. `parseSearchTemplate` gets the bound through its start-point expansion.
- **Non-finite numbers.** I searched the whole pattern, not just the site review named. Besides the float weight, an `age N by <m:ss>` time has no duration bound. A huge minutes value there can store a value that is not a safe integer, or `Infinity`. The Grammar rule now says every stored `#search` number is finite and every time is a safe integer.

New `(respec 2)` criteria:

- The review's long-expression case: an `#if` summing 20000 terms under `#repeat N` and three `#repeat 200`, with N = 200. It must return `{ok:false}` within the default timeout, for both expand and parse; parse reports a `paste` issue on line 1.
- A non-finite float weight and a non-safe `age by` time each give a `directive` issue.
- A long quoted token is capped the way `shortText` caps it. This is the behavioral proof that the drifted local `quote` copy is gone.

`SECONDS` has no behavioral difference to test. Using the shared pattern is a Scope rule, and the REPO.md checklist item enforces it at review.

**Dependency added.** `Depends on` is now SGS-246 (in_progress, tip `848aa9f`). SGS-246 also edits `parse-text.ts` for the `skip after Ns` suffix, which reads `SECONDS`. At its tip both `quote` and `SECONDS` are still unexported and unchanged. The ticket rule makes a re-spec that adds same-file overlap set Depends on, so SGS-247's rework now waits for SGS-246 to be integrated. The branch should be rebased onto it.

**Lint.** The `sibling-overlap` warnings are gone now that the dependency is set. One warning stands: LOC 500 is above ~400. The estimate explains why this stays one ticket: the parser and the expansion share the block tree and the evaluator.

A `## Re-spec 2 - 2026-12-15` section is appended. It says all branch work at `166d634` stands, and it lists the rework steps: replace the local `quote` and `STALL` with the imports, add expression cost to `visit` and rename `MAX_LINE_VISITS`, add finiteness checks in `readFloat` and the time reader, and add the test rows.

Self-check items 1-15/17: skipped, because the ticket is high risk and spec-gate runs them.

Diagrams: none. It is a single component outside the core control loop, so the existing "no diagram required" line stays.

Open questions: none.

Overlap: SGS-246 shares `parse-text.ts`; this is now handled through Depends on. SGS-248 depends on SGS-247, so it now also waits for SGS-246 indirectly.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-247-search-template.md
risk: high
questions: 0
