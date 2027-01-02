# SGS-287 spec-gate report 2

Ticket: Parse the reference, grid, tolerance, protect and `score gain` template directives (Feature, M22, standard).
Read at `origin/main`. The ticket has no Depends-on. `code-repo.py` printed `/home/choin/git/WOTR_Combat_Simulator`. `ticket-lint.py` printed no errors or warnings.

## Notes

- 1 Grounded scope: `template.ts`, `score.ts` and `test-helpers.ts` exist at the base. So do `readSearchDirectives`, `fitIssues`, `textToBuildOrder`, `buildOrderCatalog`, `textCiv` and the `SINGLE_DIRECTIVES` set. The second-line message "second '#search ... ' line" matches `readDirective`. `referenceBuildId`, `gridTimes`, `SearchReference` and `ParseOptions` are new, and the ticket says so.
- 2 Criteria: every criterion is testable through `parseSearchTemplate`, `scoreSearchResult`, `gridTimes` and `referenceBuildId`. The numbers and messages come from design/M22.md (Template directives, Behavior rules). No pinned match counts or lists.
  - Existing tests: I searched for tests that depend on the change. Only `template.test.ts` "fills every field..." pins a whole parsed template, and Scope already gives it `reference: null`. The `examples.test.ts` `template.score` and `template.constraints` assertions are field-level and stay valid.
  - No existing test uses `#search grid|reference|tolerance|protect` or `score gain`. The unknown-word tests use `colour` and a long token, so they are unaffected.
  - `SearchForm.category` stays `SpendCategory`. The callers `cli-format.ts` (text only), `search-table-model.ts` (`form.category`) and `template-form.ts` (`isSpendCategory`) compile unchanged, as Scope says.
- 3 Open questions: none in the ticket. Design and PROJECT.md hold nothing on the main path.
- 4 Invariants: A1, A2 and A3 are named. Nothing here touches simulation or payment.
- 5 Contracts: types and function signatures match the design Contracts block. The ticket narrows two design points on purpose:
  - Civ mismatch is checked before the paste check, so the paste check is skipped on a mismatch. The design's rule is otherwise unreachable.
  - A duplicate or mixed reference kind is flagged "on the later line". The design says "first line of the later kind". Both mean the same line.
- 6 Size: about 170 lines, one dependency-free unit. `template.ts` is 643 lines at the base; the ticket adds to an existing file.
- 9 On merge: `none` is valid.
- 10 Risk: `standard` is right. `score.ts` `scoreSearchResult` is not a `criticalPaths` symbol, and nothing under `strongModelTriggers` applies.
- 11 Docs: `docs/aoe4-build-order-search.md` (score directive table, the `#search` directive list) and `data/aoe4-build-order/README.md` (line 412, "no reference-build constraint yet") describe search behavior. Nothing is made false at this ticket, because nothing searches against the reference yet. SGS-293 (docs ticket, in the graph) updates them once the feature works end to end. The ticket states this in Scope and Out of scope.
- 13 Correct as written: the existing messages and structures the ticket cites match the base.
- 14 No throwaway work: SGS-288 onward consume the new types and do not rewrite them. The `score.ts` guard is narrow, and SGS-288 replaces only its "score is `-floatPenalty`" behavior. That is intended, and the ticket says so.
- 15 Unverified assumptions: `none` is correct. No external service or platform is involved.
- 17 Rule exceptions: no exception clause is added against a rule stated elsewhere.
- Wording nit, not a gap: criterion 6 says "the base cannot parse the template". This means the template is new behavior. The implementer can ignore it.
- The default `protect` `from` and `to` numbers are left to the implementer. Criterion 3 states the property (the window holds every grid time), which is enough to test.

## Out-of-scope findings

none

## Verdict
verdict: READY
