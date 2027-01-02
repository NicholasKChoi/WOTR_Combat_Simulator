# SGS-289 ticket report 3 (re-spec 1)

Ticket: `tickets/SGS-289-search-form-reference-run-loader.md`. Title and component are unchanged. Size is about 285 lines of business logic. Dependencies are SGS-287 and SGS-288. `ticket-lint` reports no errors or warnings.

## What changed

- **Gap 1 (handler hand-off).**
  - Scope now has `search-worker-handler.ts` `run` pass `{ referenceText: request.referenceText }` to `parseSearchTemplate`. The civ used to load data stays `textCiv(request.templateText)`.
  - A new criterion and a handler test cover it. A `current` reference with `referenceText` posts no `issues` message. The same request without it posts one `reference` issue. The base ignores the field.
  - The acceptance specs that search with the default form (example: `acceptance/aoe4-page-search.spec.ts`) keep their assertions. A spec that depends on rows a reference changes pins source `none` through the stored search template (`SEARCH_TEMPLATE_STORAGE_KEY`, an init script the spec already uses). The implementer lists each spec it edits.
  - "Out of scope" is narrowed to allow only this hand-off.
- **Gap 2 (tolerance locator).**
  - The rule no longer reads the parser message. An issue on the tolerance line is located at `toleranceResources` when that field is blank or not a non-negative integer. Otherwise it goes to `toleranceSeconds` when that field is blank or not a non-negative integer. Otherwise it goes to `toleranceResources`.
  - Criterion 4 names a test where only the seconds field is bad and one where only the resources field is bad. A test fails if the choice reads the message.
- I appended `## Re-spec 1` and tagged the changed criteria `(respec 1)`.

## Overlap to route (manager)

SGS-291's Scope still lists the same `run` pass-through. I did not edit SGS-291, because it is `spec_ready` and not mine. SGS-291 depends on SGS-289, so that line will already be done when SGS-291 is implemented. Drop that Scope line from SGS-291, or re-spec it. Its criteria stay true.

## Out-of-scope findings

none

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-289-search-form-reference-run-loader.md
risk: standard
questions: 0
