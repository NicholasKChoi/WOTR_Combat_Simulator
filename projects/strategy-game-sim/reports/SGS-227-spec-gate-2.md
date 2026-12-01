# SGS-227 spec gate (round 2)

Ticket: `tickets/SGS-227-compare-runs-pin-removal.md`. Code read at `origin/main`. SGS-222 and SGS-225 were read from their tickets because they are not built. No scratch checkout was made.

`ticket-lint.py` printed one warning: the `review-only` warning on the docs criterion (line 81). The criterion is about a doc, which may stay review-checked, so it is not a gap.

## Checks

- **1 Grounded scope.** Every named file and symbol exists at base, except the ones the ticket says are new or that come from dependencies. That covers `compareRows`, `CompareRow`, `ComparePanel` and its props, `pin-storage.ts` and its test, and `.pinnedLabel` (its rule is grouped with `.issues`). Also covered are the page's `Pin`, `pinTouched`, `alreadyPinned`, `pinShownRun` and `unpin`, `help-pin`, and `expectedCompareKeys` in `helpers.ts`.
- **2 Testable criteria.** Each criterion names an observable outcome, a unit test or a spec. Nothing pins a count or a closed list.
  - The pin-using specs found by my search at base are all assigned in the ticket. The ticket names `aoe4-auto-run-contract`, `aoe4-auto-run`, `aoe4-build-order-m3-flow`, `aoe4-build-order-m4-flow`, `aoe4-build-order-pin-compare`, `aoe4-chart-row-feedback`, `aoe4-key-results-collapse`, `aoe4-my-builds`, `aoe4-help-modal`, `aoe4-chart-views`, `aoe4-chart-layout` and `aoe4-gathered-resources`.
  - `aoe4-chart-zoom`, `aoe4-marker-labels`, `aoe4-population-cap-mark` and `aoe4-units-chart-upgrade-dots` also pin. SGS-228 and SGS-229 cover them, and the ticket's "a spec that still pins after them gets the same treatment" catches any left over.
  - Unit tests: `compare.test.ts`, `compare-panel.test.ts` and `page-help.test.ts` are covered. The seven-section count holds, because the section is replaced and not added.
- **3 Open questions.** None. PROJECT.md has none that bear on this ticket.
- **4 Invariants.** A1, A2 and A3 are named, and nothing in the ticket touches them.
- **5 Contracts.** `CompareRun`, `compareTable` and `CompareTableRow` match design/M14.md Contracts. The extra `durationSeconds` is justified and listed under On merge. `RunPosition` comes from SGS-223. The `useSetRuns` statuses match SGS-222's ticket. `SimulateResponse` is `SimulationResult`, so `keyNumbers` accepts a `useSetRuns` result.
- **6 Size.** The LOC estimate is 230, which is under the limit. The dependencies are stated.
- **7 Diagrams.** A data-flow diagram is present.
- **8 Decisions.** The best-value rule, the unavailable and `…` cells, and no best marking for a single run all match design/M14.md Behavior rules (lines 195-198). The "not dimmed" decision matches the base, where the table renders `current={result}` undimmed.
- **9 On merge.** The field is well formed. CONTEXT.md has both a "Key surfaces" section and a "Test layers" section. The quoted clause "restores only a pinned run from storage" is present at CONTEXT.md line 60.
- **10 Risk.** `standard` is correct. No `criticalPaths` symbol is touched, and no strong-model trigger applies.
- **11 Docs.** Every stale statement I found in `docs/aoe4-build-order-ui.md` is named: lines 49, 204-230 and 251-262, plus the help-dialog list. The chart paragraphs at lines 127-156, 173, 197, 206 and 244-248 belong to SGS-223. The grep for `pin` found no other doc. The README and ARCHITECTURE claims hold.
- **12 Input validation.** No new trust-boundary input.
- **13 Correct as written.** The quoted test ids, the labels (`Military spent at N min` and so on), `run ends at`, `not reached`, `compare-empty` text and DASH all match `compare-panel.tsx` and `compare.ts` at base. The old-key spec case does fail at base: the base page reads and re-runs the stored pin.
- **14 Throwaway work.** See the note on SGS-223 below.
- **15 Unverified assumptions.** Listed and sufficient.
- **16 Hotspots.** Not applicable, because the ticket is `standard`.
- **17 Rule exceptions.** None added.

## Notes

- `aoe4-split-scroll.spec.ts` reads the results column's heading and scroll sizes, and the table now shows without a pin. Scope's rule (keep assertions unless it fails for that reason, list each edit) covers it. The ticket only names `aoe4-split-tab-order` as the example, so the implementer should check `aoe4-split-scroll` too.
- SGS-223 edits one sentence of the "Pin and compare" help section, and this ticket then replaces the whole section. The overlap is a single prose sentence, so it is not blocking. If convenient, SGS-223 could skip that sentence.
- The builder's "shown result produced for the active member" rule duplicates SGS-225's run-list rule. Reuse SGS-225's predicate and do not re-derive it, or `lint:dup` and drift could bite.
- Criterion 78 needs the old stored value in the base `pin-storage` format (`version: 1`, name, text, durationSeconds). Because `pin-storage.ts` is deleted, the spec must spell that shape out itself.

## Verdict

verdict: READY
