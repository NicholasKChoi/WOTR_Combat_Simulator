# SGS-249 ticket re-spec (report 3)

Ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-249-build-search-cli.md

## Summary

This is Re-spec 1 of SGS-249, "Add the `npm run build-search` runner with `--save`" (component aoe4-build-order, M16, Risk standard, about 200 business-logic lines, Depends on SGS-246 and SGS-248). I folded in the one gap from reports/SGS-249-spec-gate-2.md: the ticket never said where the run function gets its game data. It was untagged, so I re-explored. At `origin/main`, `GameData` and `loadGameData(civ)` live in `lib/aoe4-build-order/data.ts`. SGS-247 defines `parseSearchTemplate(text, data: GameData)` and SGS-248 defines `searchBuilds(template, data: GameData, options?)`. Those tickets' tests run against `loadGameData('english')`. The cause: the ticket named `loadGameData('english')` only in the `--save` bullet, as the source of the save catalog. It never stated what the parse and the search use, and never said the data is injected.

Changes:
- **Scope, run function:** game data is now an injected `GameData` input. The run function never calls `loadGameData`. It passes the one value it receives to `parseSearchTemplate`, `searchBuilds` and `buildOrderCatalog` (for the save body).
- **Scope, `scripts/build-search.ts`:** it is the only caller of `loadGameData('english')` in the runner.
- **Scope, `--save` bullet:** the save body's catalog now uses the injected data.
- **New criterion `(respec 1)`, Game data:** a test injects a modified copy of the test data and sees the run follow that copy. The test fails if the run function loads its own data.
- **Output criterion `(respec 1)`:** it now injects the same game data the neighbouring search tests use.
- **Diagram:** the script-to-run-function edge now carries game data.
- **History:** added a `## Re-spec 1 - 2026-12-15` section.

The criteria still cover: argument parsing, file and issue exits, per-candidate log lines and `--quiet`, determinism, no-best exit 3, the `--save` request and reply, the exit-0 rule, the child-process entry-point test, `tsc` and `lint:dup`, and the docs.

The spec-gate Notes were not gaps and are left as notes for the implementer:
- `--save <path>` ordering;
- an unparseable `--site` exits 4 under the existing network-error rule;
- the `--seed` range.

## Diagrams

One Mermaid flowchart (crosses the CLI, the search core and the live site). The script-to-run-function edge label now includes game data.

## Open questions

none

## Searches

The change makes the data injected. It touches no new file, test or doc. The earlier searches still hold, and the spec-gate's report confirmed them: no test pins `package.json` scripts or `scripts/` contents, and the only stale doc is the `ARCHITECTURE.md` `scripts/` row, already in Scope. No rule exception was introduced. Risk is standard, so the spec-gate checklist self-check is skipped (spec-gate runs it).

## Lint

`ticket-lint.py --graph ... --spec /home/choin/git/WOTR_Combat_Simulator origin/main <ticket>`: no errors, 4 warnings, all standing as in the previous round:
- `sibling-overlap` with SGS-250 on `data/aoe4-build-order/README.md`. That file is only in this ticket's Out of scope, and SGS-250 owns it, so the two can run in parallel (spec-gate 2 agreed).
- 3 `code-search` warnings on the Output, entry-point and `tsc`/`lint:dup` criteria. These are false positives: each criterion is proven by a test or the type-check, not by a search.

## Overlap

Unchanged: SGS-246 also edits `lib/aoe4-build-order/README.md` (a different section). That overlap is covered by `Depends on`.

No scratch checkout was made.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-249-build-search-cli.md
risk: standard
questions: 0
