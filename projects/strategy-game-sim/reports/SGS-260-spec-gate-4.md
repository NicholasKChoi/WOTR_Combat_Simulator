# SGS-260 spec gate, round 4

Ticket: `tickets/SGS-260-civ-paste-line.md` (Feature, M18, risk high, Depends on SGS-258). Read at `origin/main` after `git fetch`. SGS-258 has no branch yet, so its names (`CivId`, `CIV_IDS`, `DEFAULT_CIV`, `isCivId`, `ABBASID`, `loadGameData('abbasid')`) were read from its ticket and the design. They match.

Lint: no errors. Warnings were five `sibling-overlap` with SGS-259 and two `code-search` on lines 60 and 63.
- sibling-overlap: SGS-259 and SGS-260 both name `docs/aoe4-build-order-format.md`, `lib/aoe4-build-order/README.md` and `model.ts`. They can run in parallel. SGS-259 Scope leaves the paste sections and the `civ` = `english` sentence to this ticket, and this ticket leaves the diagram and route text to SGS-259. The two tickets edit different sections of the docs and different symbols in `model.ts` (SGS-259 the tech rejection types, SGS-260 `BuildOrderLines`). Expect a mechanical rebase only.
- code-search: the two criteria are test criteria (parse and format tests). Neither is a search over code.

## Round-2 gaps, now closed

- The English-unchanged proof for the search templates is now a test. For each shipped `*.search.txt`, the start-point expansion parses as `english` with no `lines.civ`, and its formatted text has no `civ:` line.
- Civ placement is now a lexical rule: skipped line, civ line, or content line. The parser and `textCiv` share it, so it works on raw template text. Criterion 3 requires a table row for each case, including a hole step line before the civ line.
- The template mismatch issue sits on the first line whose first token is `civ:`, else line 1. Criterion 7 pins it, including the `civ: french` case.
- The formatter doc comment is now named correctly. It is the "Formats a BuildOrder as paste text, one line per step..." comment, which I confirmed at base.
- The skipped-`#if` case names Abbasid data. Without a civ line in the start-point expansion, the text parses as English, and the Abbasid catalog's `unknown civ` issue comes back as a `paste` issue. I confirmed this against `pasteIssues`.

## Checks

1. Grounded scope: every named file and function exists at base, or the ticket says it is new. I read `parse-text.ts`, `text-to-build.ts`, `search/template.ts`, `cli-run.ts`, `search-worker-handler.ts`, `search.worker.ts`, `scripts/build-search.ts` and `model.ts`.
   - `readLine` special-cases only `#if`, `#repeat` and `#end`, so a `civ:` line becomes an ordinary text line.
   - The catalog message is `civ: unknown civ "<x>"` (`schema.ts:546`).
   - `BuildOrderLines` comment, `lib/aoe4-build-order/README.md:130`, and `search.worker.ts` / `scripts/build-search.ts` (`loadGameData('english')`) match the ticket.
2. Testable criteria: every criterion has an observable outcome. The error messages come from the design (Contracts, Paste text and Search), and the criteria leave the other messages to the implementer. The tests that depend on the change are named by rule.
   - `handleSearchStart` and `runBuildSearch` are called with a fixed `data` only in `search-worker-handler.test.ts` and `cli-run.test.ts`. The Scope rule covers both.
   - No test pins a module export list for `parse-text`, `template`, `cli-run` or `search-worker-handler`. No test asserts that a paste text has no civ line. Existing `parseSearchTemplate` calls all pass `ENGLISH`.
3. Open questions: none.
4. Invariants: A1 and A3 are named, and nothing contradicts them. The search stays seeded and deterministic.
5. Contracts: `textCiv`, `BuildOrderLines.civ`, the three messages, the mismatch message and the formatter rule match design `M18.md`. See Notes for one deviation on the search runner signatures.
6. Dependencies and size: about 200 LOC, with the dependency stated.
7. Diagrams: the single-component statement holds.
8. Decisions: PROJECT.md has no Decisions that bear on this ticket.
9. On merge: `none` is right. No new command, harness or doc is added for the factory.
10. Risk: `high` is right, because the `parseBuildOrderText` / `formatBuildOrderText` contract changes.
11. Docs: I searched `docs/`, both READMEs, `ARCHITECTURE.md`, `page-help.tsx` and OpenAPI. The stale sites are the ones Scope lists:
    - `docs/aoe4-build-order-format.md` lines 12, 146-155 and 158, plus the paste-format intro and the `unknown-id` row at line 171.
    - `docs/aoe4-build-order-search.md`: Templates, the Issues table and the runner.
    - `lib/aoe4-build-order/README.md:130`.
    - The source comments Scope lists.

    Other stale sites belong to sibling tickets: `docs/aoe4-build-order-ui.md` lines 43 and 96 (SGS-261), and the README `englishCatalog` lines (SGS-259).
12. Input validation: no structure over the 5-field threshold is added.
13. Correct as written: every quoted fact matches base. Type Feature is right, since the ticket changes rendered paste output and its message set. The `parseBuildOrderText` start/step behavior is explicitly kept, and the new civ placement uses its own lexical rule, so there is no contradiction with the base `sawStep` semantics. The doc criterion requires both rules to be stated.
14. No throwaway work: no open ticket removes or replaces this code.
15. Unverified assumptions: `none` is right. The tests use real repo data, not faked services.
16. Untested hotspots (high risk): every decision has a failing test.
    - Parser/`textCiv` agreement, first civ line only, and the `in`-lookup trap: criteria 1 to 3.
    - English output byte-unchanged: criterion 4, a test over the shipped builds and templates.
    - Round trip and formatter omission: criterion 5.
    - Civ line mapping on both the parsed and partial paths: criterion 6.
    - Template mismatch line and no duplicate issue: criterion 7.
    - Data picked by the template's civ: criterion 9, with a recording loader that fails if `english` is fixed.
17. Rule exceptions: the ticket adds no `except`, `but`, `unless` or `exception` clause.

## Notes

- Deviation from the design: the design's Search contract says `search.worker.ts` and `scripts/build-search.ts` call `loadGameData(textCiv(templateText))`. The ticket moves that call into `handleSearchStart` and `runBuildSearch` through a loader parameter, so a test can observe the civ argument. This is equivalent and the ticket explains why. It does change two exported signatures that the design table calls "unchanged signatures". The design doc could be updated on merge, but this is not blocking.
- `saved-builds.ts` `roundTripIssues` re-parses `formatBuildOrderText(order)`. SGS-259 says an Abbasid save is not expected to succeed until the formatter emits the civ line. Once this ticket lands, an Abbasid save reopens correctly. Nothing here tests that, and the round-trip criterion covers the text level. A later page or acceptance ticket could assert the save.
- `formatBuildOrderText` adds a 13-character `civ: abbasid` line, so Abbasid texts hit the text-size and step-cap bounds slightly sooner than English ones. The English tests are unaffected. This is an edge case, not a gap.
- The Abbasid engine path (`buildOrderCatalog(ABBASID)`, simulation with `NO_CIV_RULES`) is first exercised by SGS-259 and by this ticket's criteria 6, 7 and 9. SGS-259 lists it as an unverified assumption. If the Abbasid run fails, the implementer must stop and report.
- The implementer builds the Abbasid template fixture for criteria 7 and 9. The shipped Abbasid build belongs to SGS-262, and the ticket's Out of scope says so.

## Verdict
verdict: READY
