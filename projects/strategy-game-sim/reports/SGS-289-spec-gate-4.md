# SGS-289 spec gate (report 4)

Read at `origin/main`. Dependencies SGS-287 and SGS-288 are not integrated, so I read their graph rows and the M22 design. ticket-lint printed no errors or warnings. Risk `standard` fits: no criticalPaths symbol changes.

Both gaps from report 2 are closed by Re-spec 1:
- Scope now carries the `search-worker-handler.ts` hand-off. I read `run` at base: it calls `parseSearchTemplate(request.templateText, data)` with no options, so the one-argument change is real. It has a test criterion that can fail, because the base ignores the field.
- The tolerance locator now reads the form fields. It no longer reads a parser message.

## Notes

- Spot-checked at base:
  - `template-form.ts`: `locateTemplateIssue`, `quotedToken`, the `FLOAT_FIELDS` pattern and `formLayout`.
  - `isNamedBuildId` in `named-builds.ts` and `isSavedBuildId` in `saved-builds.ts`.
  - `NAMED_BUILD_QUERY_KEY` and `SAVED_BUILD_QUERY_KEY` in `components/.../build-query.ts`.
  - `search-panel.test.ts` and `search-run.test.ts`, which use `DEFAULT_SEARCH_FORM` and `composeSearchTemplate`.
  - The design's "form lines", "form import", "issue location" and "page run" rules match the ticket.
- The ticket fixes no module for the moved query-key constants. The implementer can choose one, so this is not a gap.
- The ticket says the implementer lists the acceptance specs it edits. The specs that search are `acceptance/aoe4-page-search.spec.ts` and possibly `aoe4-build-search-civ.spec.ts`. Only the first drives the page form. The pinning rule is stated as a rule, not as a list, so this is fine.
- `lib/aoe4-build-order/README.md` will not list `reference-loader.ts` after this ticket. SGS-293 covers docs, so this is not a gap.
- An empty editor with source `current` posts empty `referenceText`. The parser then reports a paste issue under the `reference` field. This is an edge case, and the ticket leaves it to the parser.

## Out-of-scope findings

none

## Verdict
verdict: READY
