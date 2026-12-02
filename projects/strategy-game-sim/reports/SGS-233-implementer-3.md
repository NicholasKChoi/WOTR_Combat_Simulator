# SGS-233 implementer report 3

- Ticket: SGS-233 (Bug, standard). Branch: `sgs-233-set-switch-loses-active-upgrade-dots`. Base: `origin/main` (20b753d).
- Tip: `ed8bc62363eebfab05974b42330de8cec7ec9f11`
- Checkout: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-233-set-switch-loses-active-upgrade-dots`

## Confirmed cause

File `components/apps/aoe4-build-order/line-chart.tsx`, symbol `SeriesChart` (the `orderedDots.map` block and `RING_Z_INDEX` / `DOT_Z_INDEX`), through recharts 3.10.1 `ZIndexLayer` and `zIndexSlice` (`registerZIndexPortal`, `unregisterZIndexPortal`, `registerZIndexPortalElement`).

A `ReferenceDot` whose React key changes remounts. The old dot unregisters its zIndex layer; when it was the layer's only consumer, the store entry (which holds the layer's `g` element) is deleted. The new dot registers the same zIndex in the same commit and creates a fresh entry with `element: undefined`. The layer's `ZIndexSvgPortal` stays mounted, because its key is the unchanged zIndex, and it registers its element only in a mount effect. So it never registers again and the new dot renders `null`. The base keyed every dot by `...:${dot.at}:${i}` (draw index), and all filled dots shared layer 601. A switch changed the filled dot's `at` and `i`, so it remounted into layer 601 and was lost. A ring's `i` shifts with three members, which lost rings the same way.

The register/unregister sequence is read from the recharts source. The observations below confirm it:
- After a switch, the DOM held `recharts-zIndex-layer_601` with 0 children, and the ring sat in `_599` (browser DOM dump, two-member set). The layer `g` exists but nothing is drawn into it.
- Keeping the filled dot mounted across the switch (key without `at` and `i`) restored it on 1 to 2 to 1.
- Experiments with a three-member set (all nine switches, in a scratch):
  - Stable keys with the shared layer 601: filled dots vanish from the second switch on.
  - Per-position filled layers with the base keys: filled dots survive, but rings vanish on some switches (for example 3 to 2 dropped the ring for member 1).
  - Both changes together: all nine switches keep one filled dot and one ring per other member.

Ruled out: chart data, simulate replies, the key alone (matches the ticket).

## Fix

`line-chart.tsx`:
- Ring key is `ring:${position}:${dot.key}:${dot.label}`.
- Filled key is `filled:${position}:${dot.key}:${dot.label}`.
- Filled `zIndex` is `DOT_Z_INDEX + position`, with `DOT_Z_INDEX = 600` (layers 601 to 603).
- Rings stay at `RING_Z_INDEX - position` (597 to 599).

Layering is kept: filled above every ring, and a lower position's ring above a higher one's.

Uniqueness of `(position, key, label)`: a tech can be researched once per run (`schema.ts` "is already researched by").

## Files touched

- `components/apps/aoe4-build-order/line-chart.tsx`: dot keys, per-position filled layer, comment.
- `acceptance/aoe4-set-active-member-upgrade-dots.spec.ts`: new regression spec (two tests).

## Tests

- Acceptance spec, single file: `run.sh . "npx playwright test acceptance/aoe4-set-active-member-upgrade-dots.spec.ts --reporter=line"` (after `link-node-modules.sh` and `npm run acceptance:setup`): 2 passed.
  - Two-member set: switch 1 to 2 to 1, checking one filled dot and one ring, with their tier texts.
  - Three-member set: switch 3, 2, 1, 3, 1, 2, 3, 2, 1, with the same checks.
  - Both read the dots, rings and tier texts and the path-to-dot distance in one `evaluate` under `expect.poll`.
  - Each dot sits on its own line (series `longbowman`, `m2:...`, `m3:...`) at the member's upgrade time from a simulate call, within 1.5 px of the line path.
  - The filled dot is after every ring in document order, and rings run from the highest position to the lowest.
  - The fixture asserts each member has one longbowman upgrade and that the three upgrade times differ.
- `npm test`: 106 files passed, 1 skipped; 3469 passed, 9 skipped (the skips are the 2 live-blob tests per REPO.md Tooling gaps, plus 7 more skipped in the full suite that I did not check individually and that predate this change).
- Pre-existing unit tests edited: none. Pre-existing acceptance specs edited: none.

Ticket text slip: the ticket says that after clicking member 2 the filled dot sits "on the bare-key line". The chart draws the active member's dot on its own run-keyed line (`m2:longbowman`), as the data says. The spec asserts that.

## Bug regression at base

- Base SHA 20b753d, scratch `regress-233` (removed). Command: the single-file command above.
- Both tests fail at the base on `acceptance/aoe4-set-active-member-upgrade-dots.spec.ts:120`:
  - Two-member: `member 2 of 2 active: one filled dot, a ring for each other member`.
  - Three-member: `member 3 of 3 active: one filled dot, a ring for each other member`.
- The initial member 1 arrangement passed at the base in both. The base draws 0 `chart-upgrade-dot` after the switch (DOM dump in the cause section).
- Fails on the predicate, not a setup error: the same spec passes at the tip.

## Mutation checks

`mutation-items.sh` at the final tip: `at ed8bc62363eebfab05974b42330de8cec7ec9f11 68ae8e0aaec75ddb` (unchanged since the table; no test file changed after).

Ran in scratch `mutate-233` (branch checkout at the tip, nothing to copy over). Provisioning: `link-node-modules.sh .` and `npm run acceptance:setup`, both through `run.sh`. Breaks were applied and reset with `git checkout -- .`, then `git diff --exit-code` returned 0 each time. Each break's test run was `run.sh . "npx playwright test <spec> --reporter=line"`.

`tree-record.sh` of the task checkout before and after: status listing empty, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times; they match.

"Failing line" is `acceptance/aoe4-set-active-member-upgrade-dots.spec.ts:120` (the polled `arrangementHolds` predicate) unless stated. The failing run's message names the active member and set size.

| Item (file:line) | Break | Failure |
|---|---|---|
| spec:132 test (two-member) | M1 base behavior: `line-chart.tsx` ring key `...:${dot.at}:${i}`, filled key `${dot.key}:${dot.label}:${dot.at}:${i}`, filled `zIndex={DOT_Z_INDEX + 1}` (the base's constant layer) | :120, "member 2 of 2" |
| spec:136 test (three-member) | M1 (same) | :120, "member 3 of 3" |
| spec:120 assertion | M2 active member's dots drawn as rings: `result-series.ts` `upgradeDotsInDrawOrder` active branch `drawn(run, true)` | :120, "member 1 of 2" and "member 1 of 3" |
| claim row, spec:132 "to the other member" (first switch) | M1 | :120, "member 2 of 2" |
| claim row, spec:132 "and back" | M4: filled `zIndex={DOT_Z_INDEX + 1}` (shared layer, the rejected alternative of per-position layers; first switch passes) | :120, "member 1 of 2" (the switch back) |
| claim row, spec:132 "new active member's filled dot" (checked at spec:106-107 `sitsOnLine(filled, active)`) | M2 | :120 |
| claim row, spec:132 "the other member's ring" (spec:107-108 `ringsOrdered.every(...)`) | `result-series.ts` rings filter drops position 1 (`run.position !== 1`) | :120, "member 2 of 2" |
| claim row, spec:132 "each with its tier text" (spec:110-116) | M8 `testId` of every tier text `chart-run-upgrade-tier` | :120, "member 1 of 2" |
| claim row, spec:136 "through every pair of members" | M3 ring key back to `...:${dot.at}:${i}` (filled fix kept) | :120, "member 2 of 3" (3 to 2) |
| claim row, spec:136 "one filled dot" (spec:104 `snapshot.filled.length !== 1`) | M2 | :120, "member 1 of 3" |
| claim row, spec:136 "a ring for each other member" (spec:104, 107-108) | rings filter drops position 1 | :120, "member 3 of 3" |
| spec:120 (filled above every ring in document order, `ring.order < filled.order`) | M6 `DOT_Z_INDEX = 590` (filled below rings) | :120, "member 1 of 2" and "member 1 of 3" |
| spec:120 (rings highest position first, `ringsOrdered`/`others`) | M7 ring `zIndex={RING_Z_INDEX - 3 + position}` | :120, "member 1 of 3" (two-member test passes: one ring) |
| spec:120 (dot on its own line, `distance <= ON_LINE_PX`) | M10 `visibleUpgradeDots` value + 6 | :120, "member 1 of 2" and "member 1 of 3" |
| spec:120 (dot's own `data-series`) | M9 filled `data-series={dot.key}` | :120, "member 2 of 2" and "member 3 of 3" |
| spec:119 assertion | M12 `set-member-picker.tsx` `aria-pressed={!pressed}` | `toHaveAttribute` at :119 |
| spec:38 assertion | M13 (test-side, no production code covers it) `EXTRA.slice(0, 0)`: all upgrades equal | beforeAll assertion at :38 |

The M4 and M3 breaks are working alternative implementations. M4 uses one shared filled layer with position-keyed dots. M3 uses per-position filled layers with the base's index-keyed rings.

## Doc claims

The comment above `RING_Z_INDEX` / `DOT_Z_INDEX` in `line-chart.tsx` (the mechanism sentences come from reading `ZIndexLayer.js` and `zIndexSlice.js` in recharts 3.10.1, checked in the browser as in the cause section):

> Each position gets its own layer, and a dot's key holds while its position keeps its role: a dot that remounts into the layer its predecessor left in the same commit is never drawn, since recharts drops the layer's registration with the old dot and the layer does not register its element again.

Docs (`docs/aoe4-build-order-ui.md`) are unchanged, as the ticket states.

## Build, lint, codegen

- codegen: not set.
- `npx next build`: passed.
- `npx tsc --noEmit && npm run lint:dup`: passed, 0 clones.
- `npm test`: passed (above).

## Invariant check

A1, A2, A3 upheld: no game number, payment check or timing change; the diff touches only the chart's dot keys and layers, and a new acceptance spec.

## Unverified assumptions

None added. The ticket's existing entry on the recharts z-index portal layers covers it; the new spec runs the real browser render, with no fake.

## Defects fixed in code this ticket changes

Ring dots with three or more members lost the ring for some switches (ring key held the draw index `i`). Fixed in the same change and covered by the three-member test (breaks M3 and M7).

## Out-of-scope findings

The same remount-into-the-same-layer loss can still occur outside a switch, when one position's dots in a layer are replaced by different dots in one commit (for example a zoom window that swaps which of a member's two upgrades is visible). Not reproduced here, and not touched.

## Verdict

verdict: needs_review
tip: ed8bc62363eebfab05974b42330de8cec7ec9f11
