# SGS-233 review 4

- Branch `sgs-233-set-switch-loses-active-upgrade-dots`, tip `ed8bc62363eebfab05974b42330de8cec7ec9f11`, base `origin/main`. Full review (first review of this ticket).
- Diff: `components/apps/aoe4-build-order/line-chart.tsx` (+7/-5), `acceptance/aoe4-set-active-member-upgrade-dots.spec.ts` (new, 138 lines).

## Blocking findings

None.

## Cause and fix check

I checked the cause against recharts 3.10.1 in the task checkout's `node_modules`:
- `zIndexSlice.js` `unregisterZIndexPortal` deletes a non-default layer entry when its consumers drop to 0, and `registerZIndexPortal` creates a new entry with `element: undefined`.
- `ZIndexPortal.js` `ZIndexSvgPortal` registers its `g` only in a layout effect keyed on `[dispatch, zIndex, isPanorama]`, and `AllZIndexPortals` keys it by zIndex. When the entry is deleted and recreated in one commit, the portal is never remounted and never registers again.
- `ZIndexLayer.js` returns `null` when it has no target element.

So a `ReferenceDot` that remounts into a layer whose only consumer leaves in the same commit is never drawn. That is the report's stated cause.

The fix avoids that case on a switch. A dot's key is now `(role, position, key, label)` and its layer is `(role, position)`: rings at 597-599, filled dots at 601-603. On a switch, the dots that change role move to layers nobody else used in that commit, and dots that keep their role keep their key, so they never remount. Layering still holds: every filled layer is above every ring layer, a lower position's ring is above a higher one's, and 600 (recharts' default `scatter` layer) is left unused. Removing `i` from the keys also stops index-shift remounts when a legend toggle hides a series.

## Acceptance criteria

1. Cause named with observation: **pass**. Implementer report 3 "Confirmed cause" names `line-chart.tsx` `SeriesChart` keys and layers, plus recharts `ZIndexLayer` and `zIndexSlice`. Its evidence is the DOM dump of an empty `recharts-zIndex-layer_601` and the stable-key experiments. The source reading above matches.
2. Regression test (two members, switch 2 then 1, filled dot, ring and tier texts; fails at base, recorded): **pass**. The two-member test is at spec:132. The base run is recorded as failing at spec:120 "member 2 of 2", on the arrangement predicate. The ticket's words "filled dot on the bare-key line" for member 2 are a slip. `docs/aoe4-build-order-ui.md:139` says a run's line key is `runKey(position, key)`, so member 2's line is `m2:longbowman`, and criterion 3 says "on its own line". The spec asserts the documented line (see notes).
3. Each dot on its own line at the marker's time within a pixel tolerance, and the filled dot above every ring in document order: **pass**. `sitsOnLine` (spec:103) checks series, `data-at` equal to the simulate marker time, and path distance <= 1.5 px. `ring.order < filled.order` (spec:109) uses the combined document order.
4. Mutations (base behavior; active dots drawn as rings) fail the regression test: **pass**. The record shows M1 and M2 both failing at spec:120.
5. Pre-existing tests keep their assertions: **pass**. The diff edits no pre-existing test file (diff stat).
6. No INVARIANTS.md regressions: **pass** (see below).

## Invariants touched

The diff is under `components/apps/aoe4-build-order/**`, so A1-A3 apply.
- A1 holds: no game number added; 600 and the radii are rendering constants.
- A2 holds: no payment code touched.
- A3 holds: no simulation path touched.
- S1-S3 and the site-wide paths are not touched.

## Mutation record check

- `mutation-items.sh <task checkout> origin/main` prints `at ed8bc62363eebfab05974b42330de8cec7ec9f11 68ae8e0aaec75ddb`, equal to the hash in implementer-3's Mutation checks. There is no earlier acceptance-test report.
- Items printed: spec:38, spec:119 and spec:120 assertions; spec:132 and spec:136 tests. Each has a row whose failing line is its own assertion:
  - :38 has a beforeAll assertion row.
  - :119 fails on `toHaveAttribute` under M12.
  - :120 fails under M2, M6, M7, M9 and M10.
- Name claims of spec:132 each have a claim row failing at :120, the predicate that checks them: "to the other member" (M1), "and back" (M4), "new active member's filled dot" (M2), "the other member's ring" (rings filter), "each with its tier text" (M8).
- Name claims of spec:136 also have rows: "through every pair of members" (M3), "one filled dot" (M2), "a ring for each other member" (rings filter).
- The sequence `1,3,2,1,3,1,2,3,2,1` covers all six ordered pairs.
- The rejected alternatives appear as working implementations: M4 is a shared filled layer and M3 is index-keyed rings.

## Linter and build

- `npx tsc --noEmit && npm run lint:dup`: clean, 0 clones.
- `npm test`: 106 files passed, 1 skipped; 3469 passed, 9 skipped.
- `npx next build`: succeeded.

## Bot reconciliation

No `reviewBot.cli` and no `rulesFile` are configured, so this section was skipped.

## UI inspection

- Dev server: `npx next dev`, run from my review scratch (it has the same tip and linked `node_modules`), not the task checkout. Creating set fixtures writes to the file store's `.builds-local/`, and the task checkout must stay unwritten. The sandbox gives each command its own network, so server start, inspection and stop ran in one command chain. The server was stopped and the port is free.
- Loaded: a two-member set and a three-member set built like the spec's fixtures (Knight/Longbow with 0, 6 and 12 extra longbowmen), on the Units chart at 1200, 1280 and 1800 px.
  - Two-member switch sequence: 1, 2, 1.
  - Three-member switch sequence: 1, 3, 2, 1, 3, 1, 2.
- Results at every state and width:
  - Exactly one `chart-upgrade-dot`, with one `chart-upgrade-tier`.
  - Rings: one per other member (1 or 2), with as many `chart-run-upgrade-tier` texts.
  - No overlapping tier-text boxes, no horizontal page overflow, no page errors.
- Screenshots read: `units-two-1280-step1-m2.png` and `units-three-1200-step6-m2.png`. The filled dot sits on the active member's dashed line with its "Veteran" text, and the rings sit on the other lines with fainter texts. No clipped text.

## Non-blocking notes

- `acceptance/aoe4-set-active-member-upgrade-dots.spec.ts` uses 4-space indentation. Every other spec in `acceptance/` (96 files, for example `acceptance/aoe4-units-chart-upgrade-dots.spec.ts:1-90` and `acceptance/helpers.ts`) uses 2 spaces. The repo has no formatter config, and indentation varies across directories, so this is not blocking. A reformat to 2 spaces would match its siblings.
- The spec's `distanceToLine` (spec:64-74) samples `getPointAtLength`. The sibling dots spec (`acceptance/aoe4-units-chart-upgrade-dots.spec.ts` `readDots`) parses the path's `d` instead. Neither is a shared helper in `acceptance/helpers.ts`, so nothing is copied, but the two specs measure "on the line" differently.
- `RING_Z_INDEX` and `DOT_Z_INDEX` are both 600 (`line-chart.tsx:64-65`), used as `600 - position` and `600 + position`. This is correct, but two equal constants read oddly. One `UPGRADE_DOT_Z_INDEX` base would say the same thing.
- Ticket criterion 2 says "bare-key line" for member 2's filled dot. The documented and implemented line is `m2:longbowman` (docs line 139). It is worth correcting in the ticket record, but it is not a spec gap: the docs and criterion 3 decide it.
- The implementer's out-of-scope finding stands. If one position's dots in one role are swapped for different dots in a single commit (for example a zoom window that swaps which of a member's two upgrades is visible), the same loss can still happen. Not reproduced. It is a candidate backlog item.
- The member legend in the inspection's three-member screenshot wraps "3. Review dots / 3" at 1200 px. The wrap is between words, in a set name I chose, and in code the diff does not touch.

## Coverage

- Reviewed: both changed files in full.
- Also read:
  - `upgradeDotsInDrawOrder` in `components/apps/aoe4-build-order/result-series.ts:55-59`
  - recharts `ZIndexLayer.js`, `ZIndexPortal.js`, `zIndexSlice.js` and `DefaultZIndexes.js`
  - `docs/aoe4-build-order-ui.md:137-139`
  - `acceptance/helpers.ts` set fixtures
  - the sibling dots spec
- REPO.md Review checklist "Every diff" and "AoE4 build order":
  - `next build` was run and the page was loaded.
  - Checked at 1200, 1280 and 1800 px.
  - No Bootstrap or `cn` changes.
  - No helper copied from `lib/aoe4-build-order/`.
  - No doc sentence is contradicted.
- No acceptance or browser test files were run (per the role). The spec's pass and base failure are judged from implementer-3's record.
- LSP was not available. The changed symbols (`DOT_Z_INDEX`, the keys) are local to `SeriesChart`; grep finds no other user.

## Verdict
verdict: APPROVE
tip: ed8bc62363eebfab05974b42330de8cec7ec9f11
