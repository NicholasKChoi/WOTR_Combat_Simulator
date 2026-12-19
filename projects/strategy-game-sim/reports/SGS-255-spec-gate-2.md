# SGS-255 spec gate (report 2)

Ticket: `tickets/SGS-255-search-view.md`. Base `origin/main`; SGS-253 and SGS-254 have no branches yet, so I read their ticket Scopes for the names they add. No scratch checkout was made.

`ticket-lint.py` exited 0 with no errors or warnings.

## Checked and fine

- Grounded scope: `search/template.ts` has the module-private `seconds` (line 140) that throws on a bad time. `formatMinSec` is in `lib/aoe4-build-order/format-time.ts`. `templateOf` is in `search/test-helpers.ts` and `ENGLISH` in `lib/aoe4-build-order/test-helpers.ts`. `breakdown.spendTerms`, `breakdown.ages` and `breakdown.floatPenalty` exist in `score.ts`. `TemplateIssue.code` includes `directive`. SGS-253 adds `SPEND_CATEGORIES`, `readSearchDirectives`, `bodyIssueMessage` and `locateTemplateIssue`; SGS-254 adds `BEST_ROWS`. The new files are named as new.
- Names match design/M17.md Contracts, including the ticket's additive `template.form` and `failed.template`. The ticket says why it adds them.
- No test or doc pins the `template.ts` export set. No test checks the `ARCHITECTURE.md` module map, so deferring those rows to SGS-256 leaves nothing untrue.
- Risk `standard` holds: no `criticalPaths` symbol is touched. Invariants A1 to A3 are named and not contradicted. Open questions: none. `On merge: none` is valid.
- Item 17: the ticket adds no exception clause against a rule stated elsewhere.

## Notes

- The Enter-in-a-form-field-does-not-submit rule has no criterion. A static render cannot show it, and this is fine.

## Spec gaps

- Scope `start` and Diagrams - a `start` whose body holds `#search` lines while a worker is running is unspecified. Scope says the `issues` branch "creates no worker and bumps nothing a stale message could match". The running worker then keeps the current `runId`, so its next `progress` or `done` overwrites the `issues` state. The diagram also omits `done`, `stopped` and `failed` going to `issues` on `start`. An implementer must guess whether to terminate the old worker. Fix: say that `start` on the `issues` path terminates any previous worker and bumps `runId` (so old messages are ignored), or that `start` does nothing while running. Add a criterion with a test: a `progress` from the old worker after such a `start` leaves state `issues`. Add the missing `start` to `issues` edges to the diagram.
- Scope `createWorker throwing, or the worker's onerror` and criterion 6 - the `progress` and `template` of the resulting `failed` state are not fixed. "null when it failed before a run started" does not say whether `createWorker` throwing counts, because `running` is set after it. It does not say whether `onerror` keeps the current progress and `template`. The panel's "the kept progress's table still shows" depends on this. Fix: state in Scope and criterion 6 that `createWorker` throwing gives `progress` null and `template` null, and that `onerror` after a run started keeps the last progress and the `template` object. Add a test for each.
- Acceptance criterion 2 versus Scope `start` - the criterion says `template.name` is "the form's name", but Scope says "the trimmed form name", so a test written from the criterion fails on a name with surrounding spaces. Fix: in criterion 2, change "the form's name" to the trimmed form name, and name a padded name (for example `"  A  "`) as the case the test covers. [mechanical]

## Verdict
verdict: NEEDS_SPEC
gaps: 3 owner=0 mechanical=1
