# SGS-228 implementer 5 (rework 1: per-item mutation record)

- Ticket: SGS-228. Branch `sgs-228-set-upgrade-dot-specs`. Tip `6ff46af8a8a7c200b435b24aa0e3d6d3d256f33b`. Checkout `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-228-set-upgrade-dot-specs`. Base `origin/main`.
- Rework scope: the single Required-fixes item (complete the per-item mutation record, delete unfailable assertions). Ticket box ticked below.
- Own-commit check: skipped; the checkout has no `origin/sgs-228-set-upgrade-dot-specs` ref, and the tip before and after `checkout.sh task` was `a4b366d`.

## Files touched

- `acceptance/aoe4-units-chart-upgrade-dots.spec.ts` (only file; no production code changed).

New commit on top of `a4b366d`: `6ff46af`. It carries these edits to the spec:

1. Three assertions the draw-count check (`expectDrawn`) already covers were deleted, because no break can fail them alone: the zero-filled-dots-on-`m2:` and zero-rings-on-`data-run="1"` checks in the first case, the zero filled dots on the bare-key line in the ends-before case, and the `expectDrawn` with the upgrade counts removed in the legend case. Two more were deleted: the filled-text count and the `startsWith('m2:')` check in the ring-text case.
2. `expectRising` asserts the single-upgrade precondition before reading `upgradesOf(result)[0]`.
3. New in this pass: in the unit-tier marker case, `expectDrawn` now runs before `expect(tierLines).toHaveCount(upgradesOf(first).length)`. Defect found by the mutation run: with the count first, it passed on the first render, when only member 1 was loaded, so drawing every member's unit-tier lines (2 lines) was not caught (break `allRunMarkers` passed 12 of 12). With the order swapped it fails at line 671.

## Tests run

- Single file, in the task checkout: `npx playwright test acceptance/aoe4-units-chart-upgrade-dots.spec.ts --reporter=line` through `run.sh` (after `link-node-modules.sh` and `npm run acceptance:setup`): 25 passed.
- `npx tsc --noEmit`: exit 0. `npm run lint:dup`: exit 0.
- `npx next build`: exit 0.
- `npm test`: 107 files passed, 1 skipped; 3498 tests passed, 9 skipped.
- codegen: not set. No pre-existing test edited beyond the deletions listed above (they sit in cases this ticket added).

## Mutation checks

`mutation-items.sh` line: `at 6ff46af8a8a7c200b435b24aa0e3d6d3d256f33b 8aed5cb722017a9d` (the same hash printed on the working tree before the commit, and the table was built from that listing; 71 items).

All breaks ran in the `mutate-sgs-228` scratch (a fresh scratch of the task branch with the spec copied in and committed; the earlier scratch, which held a stale production edit, was removed first). Provisioning in the scratch: `bash .../bin/link-node-modules.sh . && npm run acceptance:setup` through `run.sh`. Each break was one edit, a run of the spec file with the JSON reporter (`-g 'set members'`, 12 cases), then `git checkout -- .` and `git diff --exit-code` (every reset printed OK). The failing line in the last column comes from the error's `location` and its call-site frames. Where the assertion sits in a helper, both are given (`helper, call site`).

Task checkout `tree-record.sh`: before the run (status ` M acceptance/aoe4-units-chart-upgrade-dots.spec.ts`, hash `33dc1b769e8817058c05609f16d346846036caa0`), then I made the one deliberate edit (3 above) and committed it; after the run, status empty, hash `6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`, the same hash as taken right after the commit and before any scratch work finished. The breaks never touched the task checkout (the scratch has its own clone and nothing was fetched back); the two recorded hashes differ only by the commit of the deliberate edit.

Item rows (`file:line` is `acceptance/aoe4-units-chart-upgrade-dots.spec.ts:N`; paths `LC`=`components/apps/aoe4-build-order/line-chart.tsx`, `RS`=`result-series.ts`, `CR`=`chart-rows.ts`, `RE`=`results.tsx`, `PK`=`set-member-picker.tsx`, `CL`=`chart-legend.tsx`, `UZ`=`use-chart-zoom.ts`):

| Item | Break (what changed) | Stated-choice alternative | Failing line |
|---|---|---|---|
| :171 expectNoDots | `LC:161` non-active runs ignore the zoom window and `ReferenceDot ifOverflow="visible"` on rings (rings stay drawn when zoomed) | rings follow the window, not the chart | 171 (called from 699 via 209) |
| :444 expectNoTiers | same break | | 444 (called from 768) |
| :550 filled count | `RS:58` every run draws filled dots | | 550 (call 599) |
| :551 ring count | `RS:57` every run, the active one too, draws rings | | 551 (call 599) |
| :555 one upgrade | RISING_TEXT loses `research veteran-longbowmen` (0 upgrades) | | 555 (case 634) |
| :559 between two samples | `lib/aoe4-build-order/markers.ts` unit-upgrade marker time rounded up to the 5 s sample grid | | 559 |
| :560 line rises | RISING_EXTRA is six knights instead of six longbowmen | | 560 |
| :570 text edit changed | RISING_ANCHOR no longer in the text | | 570 (beforeAll) |
| :582 second has an upgrade | RISING_TEXT without the veteran research | | 582 |
| :583 members differ in time | member 2 built from TEMPLATE_TEXT | | 583 |
| :588 rings at member 2's times | `LC:161` every run draws the active run's dots | rings at the active member's times | 588 |
| :589 filled at member 1's times | `LC:161` active run draws the other run's dots | | 589 |
| :591 ring data-run 2 | `LC` ring `data-run={activePosition}` | position rule: run follows the active member | 591 |
| :592 ring fill white | `LC` ring `fill={color}` | | 592 |
| :593 ring stroke line colour | `LC` ring `stroke="#888"` | | 593 |
| :594 ring dash = line dash | `LC` ring dash `RUN_STROKE_DASH[activePosition]` | | 594 |
| :595 dash not none | `CR` position 2 dash `undefined` (line and ring both none) | | 595 |
| :596 ring larger | `LC` `RING_RADIUS = 4` | | 596 |
| :598 filled fill = line colour | `LC` filled `fill="#fff"` | | 598 |
| :607 aria-pressed after switch | `PK` `aria-pressed={false}` | | 607 |
| :611 filled at member 2's times | `LC:161` active run draws the other run's dots | | 611 |
| :612 rings at member 1's times | `LC:161` every run draws the active run's dots | | 612 |
| :613 filled fill | `LC` filled `fill="#fff"` | | 613 |
| :615 ring run 1 | `LC` ring `data-run={activePosition}` | | 615 |
| :616 ring fill white | `LC` ring `fill={color}` | | 616 |
| :617 ring stroke | `LC` ring `stroke="#888"` | | 617 |
| :618 ring dash none (position 1) | `LC` ring dash `RUN_STROKE_DASH[activePosition]` (rings take the active member's dash) | | 618 |
| :619 ring larger | `RING_RADIUS = 4` | | 619 |
| :626 early member has no upgrade | `endsEarly` +20 instead of -20 | | 626 |
| :627 long member has one | long member without the veteran research | | 627 |
| :642 aria-pressed after switch | `PK` `aria-pressed={false}` | | 642 |
| :651 line 1 drawn | `LC` `hide={line.hidden \|\| line.position === activePosition}` | | 651 |
| :652 line m2 drawn | `LC` `hide={line.hidden \|\| line.position !== activePosition}` | | 652 |
| :655 legend pressed false | `CL` `aria-pressed={true}` | | 655 |
| :656 hide removes active line | `LC` `hide={line.hidden && line.position !== activePosition}` | | 656 |
| :657 hide removes member 2 line | `LC` `hide={line.hidden && line.position === activePosition}` | | 657 |
| :658 no dot or ring left | `LC:161` rings ignore `hidden` (also a second break: filled ignore `hidden`) | | 658 (both breaks) |
| :661 show restores line 1 | `LC` `setHidden(h => new Set(h).add(key))` (one-way hide) | | 661 |
| :662 show restores line m2 | `LC` member 2 stays hidden once any series was hidden | | 662 |
| :671 unit-tier lines = member 1's | `LC` draws every run's markers with unique keys | | 671 |
| :674 hide removes the lines | `LC` `visibleMarkers(active.markers, new Set())` | | 674 |
| :685 Buildings label | `RE` y label always `'Count'` | | 685 |
| :700 filled restored in window | `LC:161` active run dropped while zoomed | | 700 (via 699) |
| :701 rings restored in window | `LC:161` non-active runs dropped while zoomed | | 701 (via 699) |
| :707 same time | member 2 built from RISING_TEXT | | 707 |
| :708 at least one upgrade | both members without the veteran research | | 708 |
| :715 ring at each time | `LC` ring `data-at={dot.at + 1}` | | 715 |
| :716 filled at each time | `LC` filled `data-at={dot.at + 1}` | | 716 |
| :717 ring and dot coincide | `LC` ring `x={dot.at + 1.5}` | | 717 |
| :718 ring before dot | `LC` `RING_Z_INDEX = 700` | filled below rings | 718 |
| :719 ring larger | `RING_RADIUS = 4` | | 719 |
| :731 ring text count | `LC` ring text `testId` always `chart-upgrade-tier` | | 731 |
| :732 ring text names, on member 2 | `LC` ring and ring text `series` bare key | | 732 |
| :733 fainter | `RING_TIER_TEXT_OPACITY = 1` | | 733 |
| :755 ring text count | same testId break | | 755 |
| :759 hide removes m2 ring text | `LC:161` rings ignore `hidden` | | 759 |
| :760 hide leaves none | ring and ring-text series bare key and rings ignore `hidden` (759 passes, text stays) | | 760 |
| :765 zoom window set | `LC` `data-zoom-from={undefined}` | | 765 |
| :767 upgrade after early window | early drag is 0.6 to 0.8 | | 767 |
| :770 reset clears the window | `UZ` `reset: () => undefined` | | 770 |
| :774 Buildings label | `RE` y label always `'Count'` | | 774 |

Test items (each also has claim rows below; all `file:line` values refer to the spec):

| Test item | Claim words | Break | Failing line |
|---|---|---|---|
| :580 | rings on its own line | `LC:161` non-active dots +3 on value | 166 (helper), 586 |
| :580 | filled dots on the bare-key line | active dots +3 | 166, 587 |
| :580 | the active member draws filled dots (drawn count) | `RS` every run filled | 550 (via 599) |
| :602 | new member draws filled dots | `LC` `upgradeDotsInDrawOrder(..., 1)` (position rule) | 166, 609 |
| :602 | previous one draws rings on the bare-key line | `LC:161` every run draws the active run's dots | 612 |
| :624 | draws no filled dot for it | active run draws the other run's dots | 550 (via 631) |
| :624 | the longer member still draws its rings | `LC:161` rings dropped when the active run has no dots | 166, 630 |
| :634 | on the line for the active member | active dots take the previous sample's value | 166, 639 |
| :634 | on the line for the non-active member | non-active dots take the previous sample's value | 166, 640 |
| :647 | removes both members' lines | 656 and 657 rows | 656, 657 |
| :647 | dots and rings | 658 rows | 658 |
| :647 | showing brings them back | 661 and 662 rows | 661, 662 |
| :666 | removes their vertical lines | 674 row | 674 |
| :666 | leaves every dot and ring drawn | `LC:161` no dots when `unit-tier` is hidden | 550 (via 675) |
| :678 | Buildings view draws no dots or rings | `RE` dots in every view and `RS` falls back to the first series | 171 (via 686) |
| :678 | the other charts draw none | `RE` dots in every chart, same `RS` fallback | 175 (via 682) |
| :678 | Units brings them back | `LC` dots dropped once the Buildings view was shown | 550 (via 690) |
| :693 | excludes the upgrade drops every dot and ring | 171/444 row | 171 (via 699) |
| :693 | a window that includes it brings both members back | 700 and 701 rows | 700, 701 |
| :705 | one point | 717 row | 717 |
| :705 | ring first in the document | 718 row | 718 |
| :705 | larger | 719 row | 719 |
| :723 | fainter | 733 row | 733 |
| :723 | naming its tier | `LC` tier text is `dot.label` | 439 (helper), 727 |
| :723 | inside the plot | `UT` text `y - 1000` | 439, 727 |
| :723 | clear of its ring | `UT` text placed on the dot centre | 439, 727 |
| :736 | do not overlap | `UT` each text laid out alone, so the two stack | 747 (poll) |
| :750 | hiding the line removes the ring texts | 759 and 760 rows | 759, 760 |
| :750 | zooming past the upgrade | 171/444 row | 444 (via 768) |
| :750 | the Buildings view | Buildings break above | 444 (via 775) |
| :750 | undoing the hide brings them back | one-way hide | 439, 762 |
| :750 | undoing the zoom brings them back | `LC` rings dropped once zoomed | 439, 771 |
| :750 | undoing Buildings brings them back | dots dropped once Buildings was shown | 439, 777 |

## Doc claims

None added. The spec comments are unchanged from the earlier passes.

## Pinned outputs

None.

## Codegen, build, lint

codegen not set. `npx next build` exit 0. `npx tsc --noEmit` exit 0. `npm run lint:dup` exit 0. `npm test` passes. The single-file acceptance run: 25 passed (record above). No stage was skipped.

## Invariant check

A1 to A3 hold: the diff is the spec file only; the template is read through `listBuilds()` only.

## Unverified assumptions

None added.

## Defects fixed

- `acceptance/aoe4-units-chart-upgrade-dots.spec.ts:670-671` (unit-tier case): the `tierLines` count was checked before both members were drawn, so it passed on the first render and could not catch lines drawn for every run's markers. Fixed by checking after `expectDrawn`; break `allRunMarkers` now fails at 671.

## Out-of-scope findings

- Dropping the zoom filter in `visibleUpgradeDots` for non-active runs is not caught by any case: recharts discards a `ReferenceDot` outside the x domain by itself. The zoom case still fails when the dots stay drawn (`ifOverflow="visible"` break), so the spec checks the observable result. Production `LC:161` could drop the redundant filter; no ticket action.
- `lineAt`-style data preconditions at :559 can only be failed by a production change to the sample grid or the marker time; I used a marker-time rounding break.

## Required fixes (rework 1) checklist

- [x] acceptance/aoe4-units-chart-upgrade-dots.spec.ts:171-780 - per-item mutation record completed (table above), five unfailable assertions deleted, one race fixed.

## Verdict

verdict: needs_review
tip: 6ff46af8a8a7c200b435b24aa0e3d6d3d256f33b
