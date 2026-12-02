# SGS-233: Fix the new active member's upgrade dots vanishing when a set's active member is switched

- **Type**: Bug
- **Component**: aoe4-build-order
- **Milestone**: none
- **Priority**: high
- **Risk**: standard
- **Invariants**: AoE4 Build Order Simulator (A1, A2, A3) (the changed files are under `components/apps/aoe4-build-order/**`; no game number, payment check or timing changes)
- **Unverified assumptions**: recharts 3.10.1 `ReferenceDot` with a `zIndex` renders into a per-zIndex portal layer (`ZIndexLayer`) that registers and unregisters layers as the zIndex values of mounted dots change, and a server render (`renderToString`, which the unit tests use) draws none of these portals, so only a browser run exercises the failure
- **LOC estimate**: 30 (the dot-rendering block and z-index constants of `SeriesChart` in `line-chart.tsx`, possibly the draw-order helper in `result-series.ts`; one new acceptance spec is test code)
- **Depends on**: none
- **On merge**: none
- **Source**: BACKLOG.md standalone bug, found by the SGS-228 implementer (reports/SGS-228-implementer-2.md)

## Context

On a build set page with two members that both research a longbowman upgrade, clicking the other member in the member picker leaves the chart with no filled `chart-upgrade-dot` and no `chart-upgrade-tier` text; only the position 1 ring (`chart-run-upgrade-dot`) remains, and a second switch back does not restore the dots. The chart's data is right (`upgradeDotsInDrawOrder` in `result-series.ts` returns the new active member's filled entry and the other member's ring entry), so the element is lost when `SeriesChart` in `components/apps/aoe4-build-order/line-chart.tsx` re-renders its `ReferenceDot`s after `activePosition` changes. The existing tests did not catch it because the unit tests render `SeriesChart` with `renderToString`, where recharts' z-index portals draw nothing, and the acceptance spec for dots has no set fixture that switches the active member.

### Cause (not yet confirmed)

The cause could not be pinned from reading the code and the recharts 3.10.1 source, so confirming it is the first Scope item. Evidence so far (implementer's temporary `console.log`, reverted): `upgradeDotsInDrawOrder` returned both entries `[{position 1, ring true}, {position 2, ring false}]` after the switch; the simulate replies for both members carried the upgrade marker; no page or console errors. What was tried and did not fix it: adding the position to the filled dot's React `key`. Setting the filled dot's `zIndex` equal to the ring's changed the symptom (rings also vanished on a later switch). Reading `line-chart.tsx` shows: a dot's `zIndex` is `RING_Z_INDEX - position` for a ring and `DOT_Z_INDEX` for a filled dot, so the same `ReferenceDot` position in the draw list changes between ring and filled (different key, different zIndex layer) when the active member changes; recharts' `ZIndexLayer` registers a layer per distinct zIndex and unregisters a zIndex when its consumer count drops to 0, and after a switch the ring layer of one position is released while another is acquired in the same render. Candidate causes to test: the layer registration counting across a switch, the elements being drawn into a layer whose portal element is not yet registered, or the filled dot's key colliding with another element's. Ruled out: the chart data, the simulate replies, the dot's React key alone.

Docs: `docs/aoe4-build-order-ui.md` (the paragraph beginning "Upgrade dots", which states that each other drawn run's upgrades are rings and the active run's are filled dots above them; it matches the intended behavior, and the fix changes no documented behavior)

## Scope

- Confirm the cause first, in a scratch checkout, in a browser (Playwright against a two-member Knight/Longbow set, as in the repro below): record which of the candidate causes holds (for example the DOM state of the z-index layer groups before and after a switch), and state it in the implementer's report. If none holds, report what was ruled out and stop as blocked rather than guessing.
- Fix `SeriesChart` in `components/apps/aoe4-build-order/line-chart.tsx` (and `upgradeDotsInDrawOrder` in `result-series.ts` only if the cause is there) at the confirmed cause, so after any switch of `activePosition` the active member's filled dots and tier texts and every other member's rings and tier texts are all drawn, and the document order the docs state still holds: rings first (position 3, then 2, then 1), the active member's filled dots above them, a filled dot above every ring at a shared point. The fix must not remove the layering the existing `RING_Z_INDEX` / `DOT_Z_INDEX` comment states.
- Add a regression acceptance spec in a new file, `acceptance/aoe4-set-active-member-upgrade-dots.spec.ts` (a new file because the open SGS-228 branch rewrites the existing dots spec; SGS-228 restores its own switch case on top of this fix). Build the set with the existing `createSetFixture` and `setMemberBody` helpers in the shared acceptance helpers (or the Knight/Longbow template via the builds list, whichever yields two members whose longbowman upgrade is researched in both runs), open it with `openBuildSetLink`, switch with the `set-member` buttons (`data-position`), and read the Units chart. Follow the exemplar chart spec named in the repo profile (state read in one evaluate under a poll).
- The spec runs the repro of the report: open at member 1 (1 filled dot on the bare line, 1 ring on the `m2:` line), switch to member 2, switch back to member 1; after each switch it checks the dots, rings and tier texts both counts and positions against the run data.
- Docs and comments: the `RING_Z_INDEX` / `DOT_Z_INDEX` comment above those constants in `line-chart.tsx` names the layering approach; update it to match the fix if the fix changes how the layers are produced. No doc states the z-index mechanism (searched for `zIndex`, `z-index`, `RING_Z_INDEX`), and the unit tests in `line-chart.test.ts` and `result-series.test.ts` that pin the draw order assert on data order, not on layers; a test of the changed behavior gets the new expected value, any other keeps its expected value.

**Out of scope:** the SGS-228 spec and its switch case (it restores that case after this ticket merges); any change to which dots, rings or tier texts a run draws when no switch happens; the markers, zoom or legend behavior; the docs section "Upgrade dots" (already correct).

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] The implementer's report names the confirmed cause (file, symbol, and the recharts behavior or React key it comes from), with the observation that confirmed it, or states what was ruled out and returns blocked.
- [ ] Regression test: on a set of two members whose longbowman upgrade both runs reach, after clicking member 2 the Units chart holds one filled `chart-upgrade-dot` on the bare-key line and one `chart-upgrade-tier` text for member 2, and one `chart-run-upgrade-dot` ring with its `chart-run-upgrade-tier` text for member 1 on member 1's own line; after clicking member 1 again, the original arrangement returns (one filled dot, one ring of member 2). The base draws 0 filled dots after the first switch, so the spec fails at the base; the implementer runs it at the base and records the failure.
- [ ] After a switch, each filled dot and ring sits on its own line at the marker's time (centre within a pixel tolerance of the line's path, as the existing dots spec reads it), and a filled dot is above every ring in document order at a shared point.
- [ ] A mutation that reproduces the base behavior (the fix reverted) fails the regression test; so does one that draws the active member's dots as rings.
- [ ] Pre-existing unit and acceptance tests keep their assertions, except a test of the changed layering mechanism, which gets the new expected value.
- [ ] No INVARIANTS.md regressions

## Open questions

none
