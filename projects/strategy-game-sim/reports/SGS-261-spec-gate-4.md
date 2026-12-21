# SGS-261 spec gate (round 4)

ticket-lint: no errors, no warnings. Code read at origin/main. The dependency tickets (SGS-258, SGS-259, SGS-260) are not integrated, so their names (`civCatalog`, `textCiv`, `CIV_IDS`, `CIV_NAMES`, `DEFAULT_CIV`, `CivId`) were taken from the ticket and `design/M18.md` Contracts, which agree.

The three gaps from round 2 are closed.
- The page decisions are now pure exported functions with unit criteria: `catalogForText`, `bestBuildOrder` and `civSelectState`. Criteria 4 to 6 and 3 give each a case that fails on a miswire, with the set-open row separate from the busy row.
- The disabled flag is stated as `busy || openSet !== null`. The base `BuildInput` confirms the Build select and the duration field use `busy` alone.
- The run-bar acceptance specs are named, and the rule is that the layout is fixed and a spec is never edited. I confirmed each named spec exists and reads the run bar: `aoe4-build-sets.spec.ts` lines 320 and 866, `aoe4-my-builds.spec.ts` line 1269, `aoe4-min-width.spec.ts` lines 58 and 62, `aoe4-data-patch.spec.ts` lines 388 and 389, `aoe4-auto-run.spec.ts` line 61, and `aoe4-split-scroll.spec.ts`.

Checked and fine:
- Grounded scope: `settledFields`, `initialAutoRunState`, `AutoRunDeps.catalog`, `useAutoRun`, `createSetRunsController`, `useSetRuns` (line 147), `addToSetPlan` and the `BuildInput` run-bar markup exist as described. The `runField` wrappers, the member picker slot and the order Build select, picker, duration, view buttons, SaveBuild all match the ticket's placement.
- Tests that depend on the change: only `auto-run.test.ts` and `use-set-runs.test.ts` pass a catalog into the changed controllers. The other catalog uses in tests (`step-annotation.test.ts`, `step-table-model.test.ts`) call `StepTable` and the step-table helpers with a catalog and are unchanged by this ticket. SGS-259 owns the catalog module swap.
- Docs: `docs/aoe4-build-order-ui.md` lines 13 (run bar and Tab order), 43 ("English catalog"), 96 ("English data's choices") and 214 (patch line) match the ticket's list. No other doc says "English catalog" or "one catalog". The source comments named (`AutoRunDeps`, `useSetRuns`, `useAutoRun`) are the only singular-catalog sites in those three files.
- Risk `standard` is right: no criticalPaths symbol or strong-model trigger. Invariants A1 to A3 are listed. Open questions: none. Size is about 145 LOC. On merge `none` is well formed. Unverified assumptions cover the `getStaticProps` serialization and the disabled attribute. The input-validation item does not apply (no new trust-boundary input).
- Criteria are all runnable or acceptance-run. The docs criterion is reviewer-confirmed text, which is allowed. No pinned counts or quoted function names stand in for behavior.

## Notes

- `design/M18.md` still places the civ select "in the editor toolbar before the paste box", and the ticket puts it in the run bar. The ticket is internally consistent and is the later decision. Fix the design line when it is next touched.
- PROJECT.md Out of scope still says "AoE4 civilizations other than English", which M18 contradicts. This is a project-level edit, not a ticket gap.
- Criterion 7's JSON round-trip test assumes the Abbasid catalog from SGS-259 exists. It is a dependency, so the ticket cannot be built before SGS-259 integrates, which Depends on already states.

## Verdict
verdict: READY
