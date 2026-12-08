# SGS-230 review 3

Branch `sgs-230-set-lines-legend-specs`, tip `6ff7dc63ca51ff49679966af8a086f27300de709`, base `origin/main` d8ae668. Type Feature, test-only (five `acceptance/` files).

## Blocking findings

None.

## Contract

- Scope: `git diff --stat` touches only the five named acceptance files. No production file, doc, or `acceptance/helpers.ts` change. Out-of-scope items are not touched.
- Design literals are used (`6 4`, `2 3`, `solid|dashed|dotted`, `m2:`/`m3:`, `Food (<n>. <name>)`); neither `RUN_STROKE_DASH` nor `runKey` is imported.
- Fixture rule: each case asserts its data condition first (different durations via `expectDifferentDurations` and the longest-not-active check, a key only member N has via the `owned` filter, upgrades via the H:94 assertion, differing food paths, barracks absent in the sheep-only run).
- Pre-existing tests edited: the two help-modal tests (allowed by the ticket's help-modal paragraph), plus the chart-views hidden-series loop and the chart-layout reorder steps, moved into shared helpers with the same assertions (needed for `lint:dup`). I diffed them; no assertion was removed or loosened. No pinned-run term remains in the help spec.
- Mutation record: `mutation-items.sh` on the full range prints `at 6ff7dc63ca51ff49679966af8a086f27300de709 d4d68e3a9eaa17ca`, the hash quoted in implementer report 2. Every item the script prints has a row. Each failing line is the item's own assertion, or the closing `toPass` or `poll` of the item's statement with the inner message cited. Claim rows exist for every name claim I read. No earlier acceptance-test report exists, so the hash comparison applied.
- Doc claims: the two comments added (`expectWoodHiddenAcrossViews`, `settledFoodPaths`) match the code. The help-modal terms match `page-help.tsx:98` and `:102` (also asserted by `page-help.test.ts:54-55`).

## Acceptance criteria

1. Dashes and colour in every resource chart and Units: pass (compare spec, "a key every member has is solid ..."; breaks recorded at C:345-351).
2. Series legend lists keys once, bare `data-series`, hide and restore in all three members and no other key: pass (C:355 block; rejected alternative C:361 recorded).
3. Key only member 2 or 3 has, dashed or dotted swatch in line colour, click removes the line, key absent from the other runs asserted first: pass (C:383 block).
4. Run legend after the series legend, items with `data-run`, `data-line-style` and a swatch in that dash; 2 members gives two items; 1 member gives none; collapsed chart has none until expand: pass (C:404, 431, 441).
5. Tooltip lists a food entry per member by line name and no bare entry; the 1-member set shows the bare entry: pass (C:451, 459).
6. Different durations asserted first, axis reaches the longest member, shorter line narrower, one `readLayout` under `expect.poll`: pass (C:471).
7. At 1280 px with three durations, one axis label per chart and no overlap with number ticks: pass (C:486; viewport and overlap breaks recorded).
8. Buildings: shared building's `m2:` line ends at the bare height, distinct buildings distinct, one `lineEndYs` read under `toPass`; a building only member 2 has has only the `m2:` line: pass (V:360, V:372).
9. Villagers: three food paths differ (asserted first), each differs from its Rate path, hidden series stays hidden in every member's line across Rate, Villagers and Rate: pass (V:382 and `expectWoodHiddenAcrossViews`).
10. Collapse and two reorders on a set: `m2:` lines and a step band on the expanded charts, none on the collapsed chart: pass (L:543; the step band and drawn-line breaks recorded).
11. Gathered resources: the member's food path differs from the bare line, carries `6 4`, the bare line has none: pass (G:106).
12. Help modal: both tests open the set fixture, assert the run legend, the ring beside the active member's dot, and the new line-style and ring terms: pass (H:365-366, 406-407, term loop).
13. Existing assertions kept; lint passes. I ran `npx tsc --noEmit && npm run lint:dup` on the tip: no type errors, 0 clones. The new cases opening `?s=` sets need the set work, so the implementer did not run them at a base that predates it. The mutation breaks show each case can fail. Judged by reading, not rerun (review runs no acceptance): the implementer's run reported 78 and 15 passes.
14. No INVARIANTS.md regressions: pass; no production path touched.

## Invariants

No INVARIANTS.md entry's paths are touched (acceptance specs only). The spec-checklist A1-A3 and the Contracts item apply to `components/**` and `lib/**` and are not triggered. No `golang/` change.

## Linter

`npx tsc --noEmit && npm run lint:dup`: clean, 0 clones.

## Bot reconciliation

`reviewBot.cli` is empty and no `rulesFile`: skipped.

## Conventions

Compared against `acceptance/aoe4-chart-views.spec.ts` (the exemplar) and the existing `aoe4-build-sets-compare.spec.ts` (`beforeAll` with `uniqueClient` and `createSetFixture`, `openBuildSetLink`): layout values are read in one `readLayout` or `lineEndYs` call under `poll` or `toPass`, shared setup comes from `helpers.ts`, and table-like cases are loops (`KEY_COLUMNS`, `[2,'dashed'],[3,'dotted']`). No repeated blocks of three or more.

## Non-blocking notes

- `aoe4-chart-layout.spec.ts:556-557`: "member lines show" is asserted with `toBeAttached()`, not visibility. The step-band and drawn-line breaks are recorded as caught, so the case can fail. A visibility assertion would match the name more closely.
- `aoe4-build-sets-compare.spec.ts:316` adds a second top-level `beforeAll`, so every test in the file, including the older ones, creates three more sets. It is harmless against the save budget (uniqueClient) but costs setup time per worker.
- UI inspection: not run, since the diff changes no UI.

## Coverage

Reviewed all five changed files in full via the diff, the ticket, implementer report 2, the `mutation-items.sh` output and the `page-help.tsx` text. Not run: acceptance tests (review gate rule).

## Verdict

verdict: APPROVE
tip: 6ff7dc63ca51ff49679966af8a086f27300de709
