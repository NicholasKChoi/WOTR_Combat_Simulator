# SGS-255 spec gate (report 4)

Ticket: `tickets/SGS-255-search-view.md` (re-spec 1). Base `origin/main`. SGS-253 and SGS-254 have no branches, so I read their ticket Scopes for the names they add. No scratch checkout was made.

`ticket-lint.py` exited 0 with no errors or warnings.

## Prior gaps (report 2), all closed

- `start` on the `#search`-line path now bumps `runId` and terminates any previous worker first. The diagram has every `start` edge to `issues` and `failed`. Criterion 7 tests that an old worker's `progress`, `done` and `onerror` leave state `issues`.
- `createWorker` throwing gives `progress` and `template` null. `onerror` and the `error` message keep the last progress and the run's `template`. Criterion 6 has a test for each.
- Criterion 2 now says the trimmed form name and names `"  A  "` as the test case.

## Checked and fine

- Grounded scope: `search/template.ts` has the module-private `seconds` at line 140, which throws on a bad time. The `duration` directive range-checks the result on top of it, which fits Scope's "no range check" for `parseTemplateSeconds`. `formatMinSec`, `templateOf` and `ENGLISH` exist. The new files are named as new.
- Contracts match design/M17.md (lines 55 to 81), including the additive `template.form` and `failed.template`. The names it takes from SGS-253 (`SPEND_CATEGORIES`, `readSearchDirectives`, `bodyIssueMessage`, `TemplateIssueLocation`, `locateTemplateIssue`, `DEFAULT_SEARCH_FORM`, `SearchFormHole`) and SGS-254 (`BEST_ROWS`, the protocol types) appear in those tickets' Scopes. `parseTemplateSeconds` is in the design as "added by SGS-255".
- The vitest config handles `.module.css` imports, and `step-annotation.test.ts` already imports CSS modules, so a static render of the panel works in the Node-only setup.
- No test pins the `template.ts` export set, and no test reads `ARCHITECTURE.md`. Deferring the module-map and doc rows to SGS-256 leaves no doc untrue, because nothing imports the new modules yet.
- Risk `standard` holds: no `criticalPaths` symbol is touched. Invariants A1 to A3 are named and not contradicted. Open questions: none. `On merge: none` is valid. LOC 215 is under the cap. The diagram is present. Unverified assumptions cover the `terminate()` and `onerror` behavior. Item 17: the ticket adds no exception clause against a rule stated elsewhere.

## Notes

- Criterion 1 says "null for a text the parser rejects as a time". The `duration` directive also rejects an out-of-range value that `parseTemplateSeconds` accepts, because Scope says no range check. The implementer should pick in-range times for the "same number" cases. The listed cases (valid m:ss, 60 or more seconds, non-numeric, empty) already do.
- The Enter-in-a-form-field rule and the `SearchPanel` wrapper (controller wiring, `window.confirm`, dispose on unmount) have no unit test. A static render cannot reach them, and SGS-256's Playwright covers them.

## Verdict
verdict: READY
