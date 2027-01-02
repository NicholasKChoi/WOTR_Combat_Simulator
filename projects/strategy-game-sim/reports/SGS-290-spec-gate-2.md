# SGS-290 spec-gate report

Read at `origin/main`. SGS-287, SGS-288, SGS-289 and SGS-291 are not integrated, so I read their contracts from the M22 design and the SGS-288 ticket. I made no scratch checkout. `code-repo.py` and `ticket-lint.py` ran and printed no errors or warnings.

Checks that passed:
- Files and functions in Scope exist at the base: `cli-format.ts` (`candidateLine`, `summaryLines`, `noBestLines`, `FetchLike`), `cli-run.ts`, `cli-run.test.ts`, `cli-format.test.ts` and `examples.test.ts`.
- `savedBuildSchema` exists in `saved-builds.ts` with a `buildOrder` field.
- The named-build body schema is built from `storedNamedBuildSchema`, so `savedBuildSchema` fits the named-build body as the ticket says.
- The tests the ticket names are real: "accepts --site without --save and uses it for nothing" and "makes no fetch call with --save". Neither depends on the change.
- The `noBestLines(outcome)` test at `cli-format.test.ts:131` gets the added template argument, as the ticket says.
- The behind-text helper SGS-288 exports matches the forms this ticket quotes.
- Contracts match the M22 design (`loadReferenceBuild`, `noBestLines`, the CLI output rows).
- The `reference current` wording matches the design.
- Risk `standard` is right. No criticalPaths symbol is touched, and `--save` still saves nothing on exit 3.
- The zod schema is reused, so the input-validation rule is met.
- The LOC estimate is under 400.
- `On merge: none` is valid.
- Unverified assumptions list the real routes, which tests can only fake.
- The diagram trigger is met.

## Notes

- The ticket leaves the candidate-line separators to the design row "CLI output" (` | gain <n>`, ` behind <text>`). Tests can pin the format from that row, so this is not a gap. It would help to name the row in the criterion.
- The file line for `line <n>: reference build <id> could not be loaded` has to be found by a scan for the first `#search reference build` line. The same applies to the `reference current` directive line. `referenceBuildId` returns only the id, so the implementer writes that scan. The rules are stated, so this is not a gap.
- The ticket depends on SGS-289 and SGS-291 but uses nothing from either. The dependency is harmless, but it delays the ticket.
- The test name "uses it for nothing" stays true for a template without a reference. The docs ticket owns the wording.

## Spec gaps

- Acceptance criteria 8 and Scope `examples.test.ts` - the test "pins gain and score to the values the search returns, recorded in the implementer's report", so the criterion pins captured search output. It goes stale whenever the optimizer's steering or a seed draw changes. The neighbouring example tests assert properties, not output values. The implementer would have to invent the pinned numbers, and the ticket gives no source for them. Fix: replace the pin with properties that fail when the logic breaks. The best exists and has no rejection. Its `behind` is feasible. `breakdown.gain` is non-null. `score` equals `gain` minus the float penalty. The search best's score is at least the score of a budget-1 search at the start point. Feudal is reached by the constraint's deadline. Add no recorded numbers.

## Out-of-scope findings

None.

## Verdict
verdict: NEEDS_SPEC
gaps: 1 owner=0 mechanical=0
