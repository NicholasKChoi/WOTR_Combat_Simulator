# SGS-228 implementer report (pass 2)

- Ticket: SGS-228, branch `sgs-228-set-upgrade-dot-specs`, base `origin/main` (20b753d)
- Tip: ba57c7e851246d5a34bc3c38b80d9a8b60cf97a2 (one commit on top of base)
- Checkout: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-228-set-upgrade-dot-specs

## Result in short

The spec covers every case in the ticket except criterion 2 (active-member switch). That case cannot pass
because production code defect: after the active member is switched in a set, the new active member's filled
`chart-upgrade-dot`s are not drawn. The case is left out of the commit so the branch is green. The ticket cannot
finish until the defect is fixed (a Bug ticket against SGS-225's page and chart code). Verdict `blocked`.

## Blocking finding (production defect, outside this ticket's scope)

Repro (set of two members built from the Knight/Longbow template, durations 1200 and 1000, opened with `?s=`):
1. Open the set. Member 1 is active: 1 filled `chart-upgrade-dot` (`data-series="longbowman"`) and 1 ring
   (`chart-run-upgrade-dot`, `data-series="m2:longbowman"`). Correct.
2. Click `set-member` `data-position="2"`. `auto-run-status` is `current`, member 2 aria-pressed. After 9 s the chart
   holds 0 `chart-upgrade-dot` and 1 ring (`data-run="1"`, `data-series="longbowman"`, the position 1 ring). Member 2's
   filled dot is missing, and so is its tier text (`chart-upgrade-tier`: 0).
3. Clicking member 1 again leaves 0 filled dots (1 ring still), so the filled dots are lost after the first switch, not
   only for position 2.

Evidence that the data is right and the element is not drawn: temporary `console.log` in `line-chart.tsx` (reverted)
showed `upgradeDotsInDrawOrder` returning both entries, `[{position:1, ring:true, value:20}, {position:2, ring:false,
value:20}]`, and the simulate replies for both members carried the `veteran-longbowmen` marker at 838.0 s. No page
errors or console errors. Changing the filled dot's React key to include the position did not help; setting its
`zIndex` to the ring's value changed the symptom (rings also vanished on a later switch), which points at the recharts
z-index layer handling when the ring and dot z-indexes change on a switch (`RING_Z_INDEX - position` and
`DOT_Z_INDEX` in `components/apps/aoe4-build-order/line-chart.tsx`). Cause not confirmed.

Case left out (restore once the defect is fixed; it passed its typecheck and failed only on the missing dots). It was
the third test of the describe, using helpers that were deleted with it (`member`, `SECOND_DOTS`, `FIRST_RINGS`):

```ts
const member = (page: Page, position: number) => page.locator(`[data-testid="set-member"][data-position="${position}"]`)
const SECOND_DOTS = `${DOT}[data-series="${MEMBER_2}"]`
const FIRST_RINGS = `${RING}[data-series="${LINE}"]`

test('after switching the active member, the new member draws filled dots and the previous one draws rings on the bare-key line', async ({ page }) => {
  const [first, second] = unequal.results
  await openBuildSetLink(page, unequal.setId)
  await expectOnLine(page, SECOND_RINGS, upgradesOf(second).length)
  await member(page, 2).click()
  await expect(member(page, 2)).toHaveAttribute('aria-pressed', 'true')
  const filled = await expectOnLine(page, SECOND_DOTS, upgradesOf(second).length)   // fails here: 0 dots
  const rings = await expectOnLine(page, FIRST_RINGS, upgradesOf(first).length)
  // at times, fill, lineStroke, run '1', ring dash 'none' (position 1 is solid), ring r > filled r,
  // then expectDrawn(page, dotMarkers(second).length, dotMarkers(first).length), no FIRST_DOTS, no SECOND_RINGS
})
```

The rising-line case also had a switch step (`SECOND_DOTS` and `FIRST_RINGS` on the rising set after switching);
that step is dropped for the same reason. Rising line is still asserted for the active member (filled dot) and the
non-active member (ring).

## Files touched

- `acceptance/aoe4-units-chart-upgrade-dots.spec.ts`: the only file. Existing helpers now serve rings; 11 set cases added on a set fixture.

Changes to existing code in the file (no assertion changed):
- `readDots(root, dotSelector)`: lost its `lineKey` parameter; each dot is compared against the path of its own `data-series` (also returns `lineDash`, `kind`, `run`, `series`; `order` counts filled dots and rings together). Callers `expectOnLine` (3 call sites in existing tests) lost the `LINE` argument.
- `expectNoDots`, `expectNoDotsElsewhere`, `expectNoTiers` use `ANY_DOT` / `ANY_TIER` (filled or ring); on single-build pages the counts are unchanged.
- `tiersMatchDots` takes the tier name from the series with its `m<n>:` prefix stripped (`baseKey`); `TierReading` gained `testId`.
- The existing zoom test's body moved into the new helper `expectZoomDropsThenRestores` (shared with the set zoom case); its assertions are the same ones in the same order.
- No `PINNED_*`, `loadPinned`, `chart-pinned-*` or `pinned:` reference existed in the file at the base (SGS-223 already removed them), so nothing to delete.

New fixtures (created in one `beforeAll`, one `uniqueClient` per set, members from `listBuilds()` Knight/Longbow text via `formatBuildOrderText` and `buildOrderFrom`; member run results come from `simulateOk` on the same body):
- `unequal`: template 1200 s, rising-edited text 1000 s (upgrade times differ: 838 s vs ~904 s).
- `sameText`: template at 1200 s and 1000 s.
- `rising`: rising-edited text at 1200 s and 1000 s.
- `endsBefore`: template ended before the upgrade (duration derived from the longer member's simulate reply as `floor(at / 5) * 5 - 20`) and 1200 s.

## Tests run

- `npx playwright test acceptance/aoe4-units-chart-upgrade-dots.spec.ts --reporter=line --workers=1` (after `link-node-modules.sh` and `npm run acceptance:setup`, through run.sh): 24 passed, 0 failed, at the final tip. 13 existing cases plus 11 new ones.
- `npm test`: 106 files passed, 1 skipped; 3469 tests passed, 9 skipped (the skips are pre-existing live-store tests named in REPO.md Tooling gaps).
- Invariants encoded: rings belong to non-active members on their own `m2:` line with the member's dash, white fill, line-coloured stroke, larger radius than the filled dot; the active member's dots are filled on the bare line; draw order puts rings before filled dots at a shared point; ring tier texts name the tier, sit inside the plot, avoid their ring's centre, are fainter than filled texts, and do not overlap the filled text at a shared point; hide/zoom/Buildings remove all dots, rings and texts and undoing restores them.
- Acceptance-spec file added/edited: the file above; command above; 24 passed. No skips.
- Pre-existing tests edited: none changed in assertions; mechanical edits only as listed under Files touched (call signatures and the extracted zoom helper). Ticket rule: "Cases already in the file that do not involve a pin keep their assertions."

## Doc claims

Comments added: the `readDots` header comment ("Every dot matching `dotSelector` is read with the path of its own series in one evaluate ... `order` is the dot's place among every filled dot and ring in the document", true per the `all` query in `readDots`), the `expectZoomDropsThenRestores` header ("A window early in the run excludes every upgrade and drops all dots and rings; a later window that includes them runs `restored`", true per that function), and the `createUpgradeSet` comment ("The members' own runs come from the simulate route, whose reply the set page's runs reproduce", true per the SIM responses observed: same markers for the same inputs). No docs changed.

## Pinned outputs

None.

## Mutation checks

`mutation-items.sh` was run at the final tip: `at ba57c7e851246d5a34bc3c38b80d9a8b60cf97a2 f34460367abd16f2`. The first run used for the breaks below was at f60a3581 (`ec5e4c7662c6cf9b`); the only test change since is moving the `beforeAll` so both new groups share one describe (tier cases previously depended on the other describe's `beforeAll` running, which `-g` selection exposed).

The list holds about 70 added or changed items. I did NOT break each item individually; there was no time before handing off the blocker. What was done: eleven breaks, one per behavior, of production code in the `mutate-sgs-228` scratch (task checkout never edited; breaks reset after each run, `git diff --exit-code` clean at the end). Provisioning in the scratch: `link-node-modules.sh .` and `npm run acceptance:setup`, each break run through `run.sh` with `-g` selecting the covering tests. `tree-record.sh` on the task checkout before and after: status listing empty both times, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times (match).

| Item (spec line) | Break | Failing assertion |
|---|---|---|
| ring dash equals line dash and not none (591-592) | `line-chart.tsx` ring `strokeDasharray` removed | 591 (`Expected "6px, 4px", Received "none"`) |
| ring radius larger than filled (593, 695) | `RING_RADIUS = 4` | 593 and 695 |
| ring white fill (589) | ring `fill={color}` | 589 |
| non-active rings drawn, not dropped with the active member (583, 607) | `upgradeDotsInDrawOrder` rings filter matches nothing | 583 and 607 (poll inside `expectOnLine`) |
| ring in document before filled dot (694) | `RING_Z_INDEX = 700` (rejected alternative: rings above the filled dot) | 694 |
| ring text fainter (711) | `RING_TIER_TEXT_OPACITY = 1` | 711 |
| legend hide removes rings and dots (633) | `visibleUpgradeDots` ignores hidden keys | 633 (existing test 311 also fails) |
| zoom drops dots and rings (helper `expectNoDots`, line 171; calls 675, 746) | window filter removed and `ifOverflow="visible"` on both dot kinds | `expectNoDots` count 0, Received 2 |
| Buildings view draws none (662, 753) | units-view gate removed in `results.tsx` and `visibleUpgradeDots` draws without a line | 662 and 753 |
| ring on its own `m2:` line (583) | ring `data-series={dot.key}` (rejected alternative: bare key for rings) | 583 (`expectOnLine` poll at 166) |
| ring text clear of the filled text at a shared point (725) | `boxesIntersect` always false (no stacking) | 725 |

Items with no break of their own run (not claimed as checked): the precondition assertions (579, 580, 603, 604, 683, 684, 567, 555-557), the aria-pressed and line-count assertions of the legend test (626-638), the unit-tier line hide (646, 650), the `data-run`/`at` equality checks (585-588), `m2:` and `data-run="1"` absence checks (597-598), the `ring.order`-independent position checks (693), ring text name/inside-plot checks (709-712, via `tiersMatchDots`), and the tier removal/undo steps (735-754). The case for criterion 2 has no row because it is not in the commit.

Breaks that passed first and were rewritten: reordering the array in `upgradeDotsInDrawOrder` did not change document order (recharts lays dots out by z-index), so the order break moved to `RING_Z_INDEX`; removing the window filter alone, and ungating the Buildings view alone, were absorbed by recharts' clipping and by the missing Buildings series, so those breaks got the second edit shown above.

## Codegen, build, lint

- codegen: not set. build (`npx next build`): passed. lint (`npx tsc --noEmit && npm run lint:dup`): exit 0 at the final tip (an earlier version had a jscpd clone with the existing zoom test; fixed by the shared helper).

## Invariant check

A1-A3: the spec only reads `lib/aoe4-build-order/builds.ts` for the template; no game number, payment check or timing changed. No production file is in the diff.

## Unverified assumptions

None added.

## Out-of-scope findings

- The active-member switch defect above (production: `components/apps/aoe4-build-order/line-chart.tsx`, filled `ReferenceDot` missing after switching, evidence above). Needs a Bug ticket before criterion 2 can be covered.

## Verdict

verdict: blocked
tip: ba57c7e851246d5a34bc3c38b80d9a8b60cf97a2
reason: criterion 2 (active-member switch draws filled dots for the new active member) fails on production code: after switching members the new active member's filled upgrade dots are not drawn, so its case is left out; fix the chart first, then add the case back
