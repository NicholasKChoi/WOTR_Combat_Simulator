# SGS-255 ticket 7 (re-spec 2)

- File: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-255-search-view.md
- Also edited: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/design/M17.md (as the launch asked)

## Summary

SGS-255, "Add the Search view's run controller, best-so-far table model and panel" (aoe4-build-order, Feature, M17, risk standard, about 215 business-logic lines, depends on SGS-253 and SGS-254, both integrated). I folded in both review-6 findings. I took option (a) for the issue location.

1. The `issues` state now carries `form: SearchForm`. This is the copy of the form that the issue lines and `formLines` were composed from: the run's `template.form` when the worker replies `issues`, and the copy taken at `start` on the `#search`-line path. `SearchPanel` passes that copy to `locateTemplateIssue`, never the live form, so an edit after Run cannot move an issue onto another field.
2. The form is copied with one shared clone. Either `template-form.ts` exports a copy function that both `importSearchDirectives` and `start` call, or `start` uses `structuredClone`. The branch's `copyForm` is dropped. Scope adds `template-form.ts` as changed with no behavior change, and Out of scope is narrowed to match.

Criteria:
- Criterion 3 (worker `issues` message) and criterion 8 (`#search`-line path) are revised and tagged `(respec 2)`. They now check that the `issues` state carries a form equal to the form at `start`, and that a later change to the passed form object does not change it.
- A new `(respec 2)` panel criterion covers the edit-after-Run case. After an `issues` state for a rejected budget, a Name is set on the live form. The entry must still name Budget, and only the Budget input carries `aria-invalid="true"`. The test fails if issues are located against the live form.

Every other criterion is unchanged. `## Re-spec 2 - 2026-12-19` records which branch work at `0e352f9` still stands: everything except `search-run.ts` (`copyForm` and the two `issues` transitions), the form argument of the panel's `listIssues`, and the tests for those cases.

In design/M17.md I changed three places:
- the `SearchRunState` `issues` variant gains `form: SearchForm`, with a comment;
- the Callers row for `locateTemplateIssue` now says the issue, `formLines` and form all come from the `issues` state;
- the Behavior row "Run / template issues" now says issues are located against the state's form copy.

## Searches

- No test pins the export set of `template-form.ts` or `template.ts`. I searched the `lib/aoe4-build-order/search/*.test.ts` tests for `import * as` and `Object.keys`.
- No doc, README or ARCHITECTURE text mentions "form from the panel" or the live form. The design row was the only statement, and it is updated.
- SGS-256 (spec_ready, depends on SGS-255) does not mention the `issues` state's shape or `formLines`, so the change does not touch it.
- `structuredClone` is already used in `components/apps/aoe4-build-order/` tests, and the clone in `importSearchDirectives` is the only other form copy in the code.

## Diagrams

The state diagram is unchanged. No transition was added or changed; only the payload of the `issues` state grew.

## Open questions

none

## Overlap

None. The only open sibling, SGS-256, depends on SGS-255, so `sibling-overlap` does not fire.

## Lint

`ticket-lint.py --graph ... --spec /home/choin/git/WOTR_Combat_Simulator origin/main` printed nothing and exited 0. This ticket is `standard`, so the spec-gate self-check is skipped (spec-gate runs it).

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-255-search-view.md
risk: standard
questions: 0
