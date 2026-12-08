# SGS-227 review 6 (delta, rework 1)

Delta mode: `git diff b7678d6..bf0a44f` (one commit, `bf0a44f`, touching `components/apps/aoe4-build-order/page-help.tsx` and `docs/aoe4-build-order-ui.md`, 4 lines changed). b7678d6 is the tip review-4 bounced. That bounce was REQUEST_CHANGES with `text-only: no`, so I checked each Required-fixes item as written and re-checked the mutation record. No test file changed in the delta. The whole-branch test diff is the same as at review-4, and the `mutation-items.sh` hash is equal (see below).

## Blocking findings

None.

## Required fixes from review-4, checked

1. `docs/aoe4-build-order-ui.md:217`: done, verbatim. The line now reads "A reload runs only the build or set the address names with `?s=`, `?n=` or `?b=` (the first build when it names none), and restores no run from storage." The rest of the paragraph is unchanged.
2. `docs/aoe4-build-order-ui.md:248`: done, verbatim. The line now reads "With no earlier result, Results shows its heading and the compare panel, which shows no compare table until a run has a result (with a set open, another member's result is enough)." The facts about the 400 issue list and dimming before it are kept.
3. `components/apps/aoe4-build-order/page-help.tsx:120`: done, verbatim. The JSX line wrap collapses to one space. The text matches `compareTable`, where `best` is empty unless two or more runs have a value, and `compareRunList` with no set, which gives one run. `page-help.test.ts:64-66` still matches it: 7 tests pass.
4. Mutation record for `acceptance/aoe4-build-sets-compare.spec.ts:184`: done. The implementer added three rows and re-pointed one:
   - Break (a), `activePosition` pinned to 1, fails at `:151`, the headers poll reached from the `:189` call. Header 1 keeps `(editing)`. This is the claim "(editing) moves with a member switch". The row is valid.
   - Break (b), `compareRunList(setMembers, 1, ...)`, failed at `:151`, not at the `:163` review-4 predicted. After the switch both runs are `running`, so the table is dropped. The implementer reported this honestly and did not record `:163` for it.
   - Break (b2) covers the claim "keeps each column its own member run". It inserts `if (position === 1) return pendingCompareRun(position, name, 'running')` before `const run = setRuns[position]` in `set-open.ts`. It fails at `:163`, the cells-text poll reached from `:189`, where column 1 reads `…` instead of its number. I traced it against `set-open.ts:120-134`. Before the switch, position 1 is active and returns earlier, so the break has no effect. After the switch, position 1 is non-active and hits the break, and the `:152` cell count still passes. So `:163` is the assertion that checks this claim. The row is valid.
   - The `:192` "reads … while held" claim row is re-pointed to `:197` (P6 variant). `:197` asserts the first cell of position 2 reads `…`. The row is valid.

## Acceptance criteria

Only the docs and help criteria changed in the delta. The rest carry over from review-4 at the same test hash.

1. `compareTable` rows, order and null cells: pass (carried over, `compare.test.ts:69-123`).
2. `best` rule, ties, single value, non-ok: pass (carried over, `compare.test.ts:126-162`).
3. Missing-value text uses the run's own duration: pass (carried over, `compare-panel.test.ts:87-88`).
4. Compare-run builder: pass (carried over, `set-open.test.ts:233-295`).
5. `ComparePanel` static render: pass (carried over, `compare-panel.test.ts:44-121`).
6. page-help compare section: pass. The text now matches the code (fix 3), and `page-help.test.ts:61` passes.
7. Browser, two-member set table: pass. The record for `:184` is now complete (fix 4).
8. Browser `…`, unavailable and could not run: pass (`:192` row re-pointed to `:197`, `:203`, `:212`).
9. Browser with no set: pass (carried over).
10. Pin gone, collapse spec: pass (carried over).
11. Old stored pin key: pass (carried over, `aoe4-build-order-m4-flow.spec.ts:75`).
12. Typecheck and lint:dup: pass. I ran `npx tsc --noEmit` (0 errors) and `npm run lint:dup` (0 clones in both configs) at bf0a44f.
13. Whole acceptance suite: unverified. Review runs no acceptance suite; acceptance-test does.
14. Docs: pass. Fixes 1-3 landed. The N-run table rules were confirmed in review-4.
15. No INVARIANTS.md regressions: pass.

### Invariants touched

AoE4 A1, A2 and A3 hold. The delta is prose only and changes no game number or simulation output.

## Mutation record hash

`mutation-items.sh <task checkout> origin/main` prints `at bf0a44f44b9f814a70983f02b7ce70c9fe31c45c df4ab904a9962225`, the same hash `SGS-227-implementer-5.md` quotes. No acceptance-test report exists. Over the delta range (`b7678d6`), the script prints no items. The rows of implementer-3 stand, and implementer-5 adds the rows checked above.

## Bot reconciliation

REPO.md has an empty `reviewBot.cli` and `rulesFile`, so this section was skipped.

## UI inspection

Not run. The delta changes only the words of one paragraph in the help dialog (`help-compare`), and no markup, style or layout. Delta mode skips inspection unless the delta changes UI, and a same-length prose swap inside an existing `<p>` cannot clip or overlap. Review-4 inspected the full UI at b7678d6.

## Non-blocking notes

- These review-4 notes still stand and are outside this delta:
  - the 6 px overflow of `compare-scroll` at 1200 and 1280 from `.scrolledTable { min-width: 30rem }`;
  - chart paragraphs in `docs/aoe4-build-order-ui.md` (lines 135, 143, 157, 176 and 209) that still name the pin, which should become a backlog docs item;
  - the `set-open.test.ts:251` loop style;
  - the `<position>. unavailable` header, which the docs do not state.

## Coverage

- Read: the delta diff in full, `aoe4-build-sets-compare.spec.ts:140-200`, `pages/apps/aoe4-build-order.tsx:205-220` and `:636-646`, `set-open.ts:120-134`, and the implementer-5 report.
- Ran:
  - `mutation-items.sh` over the full range and over the delta range;
  - `npx tsc --noEmit`;
  - `npm run lint:dup`;
  - vitest on `page-help.test.ts`.
- Not run: acceptance specs (acceptance-test's job).
- REPO.md review checklist: no step applies to a prose-only delta beyond lint, which passes.

## Verdict
verdict: APPROVE
tip: bf0a44f44b9f814a70983f02b7ce70c9fe31c45c
