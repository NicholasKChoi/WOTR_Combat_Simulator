# SGS-255 spec gate (report 8)

Ticket: `tickets/SGS-255-search-view.md` (re-spec 2, judged as a rework spec). Base `origin/main`. SGS-253 and SGS-254 are integrated, so I read their code on `origin/main`. No scratch checkout was made.

`ticket-lint.py` exited 0 with no errors or warnings.

## Checked and fine

- Grounded scope: `search/template.ts` has the module-private `seconds` (line 142), `readSearchDirectives`, `SPEND_CATEGORIES` and `isSpendCategory`. `search/template-form.ts` exports `SearchForm`, `SearchFormHole`, `DEFAULT_SEARCH_FORM`, `composeSearchTemplate`, `importSearchDirectives`, `locateTemplateIssue(issue, formLines, form)`, `bodyIssueMessage` and `TemplateIssueLocation`. The new files are named as new.
- Re-spec 2 additions: `importSearchDirectives` builds its clone inline (`{ ...form, holes: map, ageBy: {...} }`, line 166). Scope's option of exporting a shared copy from `template-form.ts`, or using `structuredClone`, is workable. `SearchForm` holds only strings and plain nested objects. `structuredClone` is already used in the repo's tests. No test pins the export set of `template-form.ts`.
- Contracts match design/M17.md lines 76 to 78, which now carry `form` on the `issues` state, `template.form`, and `failed.template`. The design's Callers row (line 99) and the Run "template issues" row (line 154) agree with the ticket. The quoted strings (`Evaluated <n> of <budget>`, `No candidate met the constraints yet.`, `The search could not start in this browser.`, `The search failed: <message>`, `Adding…`, the move-lines message) all have a source in the design (lines 155, 160 to 167, 175).
- Testable criteria: each criterion states behavior with a failing case named. The edit-after-Run criterion (8) has a concrete setup (a parser-rejected budget, then a Name set on the live form) and expects Budget alone to be `aria-invalid`. No pinned counts or closed lists. The tab-order criterion compares with the design's list, which is a source.
- Existing tests: nothing imports the new modules, and the one changed shared file (`template-form.ts`) keeps its results and messages. The "no existing test assertion is edited" criterion holds.
- Open questions: none. Decisions agree with the design. Dependencies SGS-253 and SGS-254 are stated and integrated. LOC 215 is under the cap. The diagram is present and covers every `start` edge. `On merge: none` is valid.
- Risk `standard`: no `criticalPaths` symbol is touched (`simulate.ts`, `engine-common.ts`, combat files). Invariants A1 to A3 are named and not contradicted.
- Unverified assumptions list `terminate()` message delivery, `onerror`, and `window.confirm`.
- Input validation: the controller and panel take no external input. The form is text that the existing parser validates, so item 12 does not apply.
- Item 17: the ticket adds no exception clause against a rule stated elsewhere.
- Item 14: the next ticket, SGS-256, mounts the panel and does not remove or replace anything this ticket writes.

## Notes

- Criterion 1 says "null for a text the parser rejects as a time". The `duration` directive also range-checks, and Scope says `parseTemplateSeconds` does not. The implementer should pick in-range times for the "same number" comparisons. The listed cases (valid m:ss, 60 or more seconds, non-numeric, empty) already do.
- The `SearchPanel` wrapper (controller wiring, `window.confirm`, dispose on unmount) and the Enter-in-a-form-field rule have no unit test. A static render cannot reach them, and SGS-256's Playwright covers them.
- Criterion 8 and the `issues` form-copy criteria (3, 8, 9) carry no `(M17.1)` tag on two lines. This is cosmetic.
- Branch rework is limited to what Re-spec 2 lists: `copyForm` and the two `issues` transitions in `search-run.ts`, the panel's `listIssues` form argument, and the tests for those cases.

## Verdict
verdict: READY
