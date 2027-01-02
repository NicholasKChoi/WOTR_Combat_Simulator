# SGS-289 spec gate (report 2)

Read at `origin/main`. Dependencies SGS-287 and SGS-288 are draft tickets, so I read their tickets and the M22 design. ticket-lint: no errors or warnings. Risk `standard` fits: no criticalPaths symbol changes.

## Notes

- Names, the design's Types block and the behavior rules agree with the ticket. Spot-checked at base: `template-form.ts` (`formLayout`, `READERS`, `locateTemplateIssue`, `copySearchForm`), `search-run.ts`, `FIELD_NAMES` in `search-panel.tsx`, `loadNamedBuild` (`ok` with `build`), `loadSavedBuild` (`ok` with `saved`), `isNamedBuildId`, `isSavedBuildId`, `formatBuildOrderText`, and the `NAMED_BUILD_QUERY_KEY` and `SAVED_BUILD_QUERY_KEY` constants in `build-query.ts`.
- `lib/aoe4-build-order/README.md` will not list `reference-loader.ts` after this ticket. SGS-293 covers that, so this is not a gap.
- The ticket says which module receives the moved query-key constants only as "a module under `lib/aoe4-build-order/`". The implementer can choose it. It is not a gap.

## Spec gaps

- Scope / Acceptance criterion 9 (existing tests, acceptance specs) - The default form now has source `current`, so a page search posts `#search reference current`. The worker handler at base calls `parseSearchTemplate(request.templateText, data)` with no options. Once SGS-287 lands, that call reports "the current build was not supplied". SGS-289 does not touch the handler, and SGS-291 is the ticket that passes `referenceText` and depends on SGS-289. So after SGS-289 merges and before SGS-291 does, every default page search ends in `issues`. The acceptance specs that run a search with the default form, `acceptance/aoe4-page-search.spec.ts` (budget-20 run, stop, apply) and any other spec driving `search-run`, fail at this ticket's merge. The ticket's "pin source `none`" rule covers unit tests only. An implementer must guess between pinning the acceptance specs to `none` (which hides the break) and editing the handler (out of Scope). Proposed fix: add the one-line hand-off to Scope, so `search-worker-handler.ts` `run` passes `{ referenceText: request.referenceText }` to `parseSearchTemplate`, with a test that a request carrying `referenceText` parses a `current` reference. Then drop that line from SGS-291's Scope. Alternatively, make the acceptance specs that search with the default form an explicit part of Scope and state how they keep passing.
- Scope `locateTemplateIssue` / Acceptance criterion 4 - "`toleranceSeconds` when the message names the seconds token" depends on wording of a parser message that SGS-287 does not fix. SGS-287 only says tolerance range issues are `directive` issues on their own line, with no message text. An implementer cannot know what "names the seconds token" matches, so they would guess a regex on a message that does not exist yet. Proposed fix: state a rule the locator can apply without wording. For example, locate at `toleranceSeconds` when the seconds field is the blank or invalid one, or when the issue's quoted token is held by `toleranceSeconds` (as `floatField` does with `quotedToken` and `holdsToken`), and at `toleranceResources` otherwise. Have the criterion test that rule with a form where only the seconds field is bad. Alternatively, have SGS-287 fix the message form.

## Out-of-scope findings

none

## Verdict
verdict: NEEDS_SPEC
gaps: 2 owner=0 mechanical=0
