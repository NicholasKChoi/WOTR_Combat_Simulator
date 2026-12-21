# SGS-260 ticket report 1

Ticket: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-260-civ-paste-line.md`

## Summary

"Add the `civ:` paste line, and pick search data by the template's civ". Feature, M18, component aoe4-build-order, risk high (it changes the `parseBuildOrderText` and `formatBuildOrderText` contract every saved link uses). The estimate is about 200 lines of logic. It depends on SGS-258. I have not seen the SGS-259 ticket file, so I do not know its Scope.

Scope covers:
- the `civ:` line grammar and its three issues, `BuildOrderLines.civ`, `textCiv`, and the formatter omitting the line for English;
- mapping the catalog's `unknown civ` issue to the civ line in `textToBuildOrder`;
- the `parseSearchTemplate` civ mismatch issue;
- search data picked by the template's civ in the worker and CLI;
- the format and search docs and the source comments.

Criteria are 11, covering M18.3 (paste line, round trip, search templates) and the M18.5 part (format and search docs, round-trip unit tests). Open questions: none. Diagrams: none (single component, outside the core control loop).

## Decisions to check

- **Deviation from the design's "unchanged signatures" for search.** `handleSearchStart`'s `deps.data` and `runBuildSearch`'s third parameter become a `CivId` to `GameData` loader. Otherwise the civ pick lives only in `search.worker.ts` and `scripts/build-search.ts`, where no unit test can observe it. `SearchForm`, `SearchWorkerRequest` and `searchFormLines` stay unchanged. Existing tests that pass a fixed `data` are edited to pass a loader, with their assertions kept.
- **English byte-identical pin.** This is a unit-test property: formatted English text equals the `start` line plus one `formatBuildStep` line per step, and no `civ:` line appears. The implementer's report also records the base and branch hashes of the formatter output over every shipped build and every shipped template body. Both shipped templates stay unedited.
- **`textCiv` agreement.** It must equal the parser's civ for every text, including misplaced, duplicate, unknown and glued (`civ:abbasid`) forms. A table test covers these cases.
- **Template mismatch issue code.** The design gives the message only. The `TemplateIssue` code is left to the implementer, who lists it in the search doc's Issues table. The line is the civ line, else 1.
- **Civ line inside a skipped `#if` block.** `textCiv` reads the raw template text, so the start-point paste check reports it as a `paste` issue and it does not pass silently.

## Overlap with SGS-259 (the sibling written in parallel)

Possible shared files, all for different sections:
- `lib/aoe4-build-order/model.ts`: I add `BuildOrderLines.civ`; the outline gives B the `TechSupport` and issue-code changes there.
- `docs/aoe4-build-order-format.md`: I edit the paste-format, the JSON `civ` sentence and the issues-`line` paragraph; B edits the route text and diagram.
- `lib/aoe4-build-order/README.md`: I edit the line naming `loadGameData('english')` for `search.worker.ts`; B edits the `englishCatalog` lines.

I did not add Depends on SGS-259, because the manager set the dependency to SGS-258 only and the outline runs B and C in parallel. The rebase agent can resolve conflicts if they occur. Scope tells the implementer to touch only the named sentences in the format doc.

## Lint

`ticket-lint.py --graph --spec` printed two `code-search` warnings and no errors.
- Line 59 is the review-checked docs criterion. It lists source comments, which are wording, not code logic.
- Line 56 is the hash-recording criterion, which is a report record and not a search. It names the shipped template files for hashing.

Both stand.

## Verdict

verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-260-civ-paste-line.md
risk: high
questions: 0
