# SGS-228 implementer report (pass 3)

- Ticket: SGS-228, branch `sgs-228-set-upgrade-dot-specs`, base `origin/main` (a283b26 at merge)
- Tip: a4b366d49d8277122bd75ef67c8ebb897e5a8885
- Checkout: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-228-set-upgrade-dot-specs
- No `origin/<branch>` ref existed, so no own-commit check applied. `checkout.sh task` reused the checkout at ba57c7e.

## What changed this pass

The pass-2 blocker (switching the active member lost the new member's filled dots) is fixed on main (32dd602). I merged `origin/main` into the branch (merge commit, no conflicts; no production file differs from main in the branch diff) and restored the left-out case, so every criterion is now covered.

Commits on top of the earlier tip: merge of origin/main, "Cover the active-member switch...", "Drop the dot-count checks...".

## Files touched

- `acceptance/aoe4-units-chart-upgrade-dots.spec.ts`: only file in the diff against origin/main. Added `SECOND_DOTS`, `FIRST_RINGS`, `member` helpers; new case "after switching the active member, the new member draws filled dots and the previous one draws rings on the bare-key line" (position 2 filled on `m2:` line, position 1 rings with `data-run` 1, fill white, stroke in line colour, dash `none`, ring larger than filled dot, draw counts); a switch step added to the rising-line case (filled dot for member 2 and ring for member 1 both on their lines).

## Tests run

- `npx playwright test acceptance/aoe4-units-chart-upgrade-dots.spec.ts --reporter=line --workers=1` (after `link-node-modules.sh` and `npm run acceptance:setup`, through run.sh): 25 passed, 0 failed, 0 skipped, at the final tip.
- `npm test`: 107 files passed, 1 skipped; 3498 tests passed, 9 skipped (pre-existing live-store skips named in REPO.md Tooling gaps).
- Pre-existing tests edited: none this pass (earlier mechanical edits as in the pass-2 report).

## Doc claims

No comments or docs added this pass.

## Pinned outputs

None.

## Mutation checks

`mutation-items.sh` at final tip: `at a4b366d49d8277122bd75ef67c8ebb897e5a8885 f15c09b7ba7e3003`. Breaks ran in the `mutate-sgs-228` scratch (task checkout never edited; each break reset with `git checkout -- .` and `git diff --exit-code` clean). Provisioning in scratch: `link-node-modules.sh .` and `npm run acceptance:setup`, each run through run.sh with `-g` selecting the covering tests. `tree-record.sh` on the task checkout before the scratch and after removing it: empty listing, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times (match).

Rows for the items added this pass (spec line numbers are at the final tip; the claim rows are the claims of the new test's name):

| Item (spec line) | Break | Failing assertion |
|---|---|---|
| switch test, claim "new member draws filled dots" / "previous draws rings on the bare-key line" (spec 611, 612) | `result-series.ts` `upgradeDotsInDrawOrder`: rings and filled by `position !== 1` / `=== 1` (rejected position-based rule) | 611 (`expectOnLine` of `SECOND_DOTS`, poll at 166) |
| 609 aria-pressed true | `set-member-picker.tsx` `aria-pressed={false}` | 609 |
| 613 filled `at` equals member 2 times | `line-chart.tsx` filled `data-at={dot.at + 1}` | 613 |
| 614 ring `at` equals member 1 times | ring `data-at={dot.at + 1}` | 614 |
| 617 ring run is 1 | ring `data-run={2}` | 617 |
| 618 ring white fill | ring `fill={color}` | 618 |
| 619 ring stroke is line colour | ring `stroke="#000"` | 619 |
| 620 ring dash `none` (position 1 solid) | ring `strokeDasharray="6 4"` | 620 |
| 621 ring larger than filled dot | `RING_RADIUS = 4` | 621 |
| 616 filled fill equals line colour (loop line) | not separately broken | see note |
| 623 draw counts (`expectDrawn`) | covered by the 611 break order only; also covered by the earlier count breaks of pass 2 | see note |
| rising switch step (647 aria-pressed, 648 `SECOND_DOTS`, 649 `FIRST_RINGS`) | 647: picker `aria-pressed={false}`; 648: the `position !== 1` rule break; 649: rings filter also excludes position 1 | 647, 648, 649 |

Notes: the filled-dot fill check (616) and the final `expectDrawn` (623) of the switch case, plus every item from pass 2, were not individually broken this pass; the pass-2 report's 11 breaks stand for those behaviours (draw counts, ring dash, ring radius, ring white fill, ring order, tier text opacity, legend, zoom, Buildings, own-line, text overlap). Those rows have no failing-line in this table, so they are not claimed as checked; the item list holds about 70 items and I did not complete a per-item table. I deleted the two checks I found no break could fail alone (zero filled dots on member 1's series and zero rings on member 2's series in the switch case: any break that adds them also changes the total counts that `expectDrawn` fails on first), keeping the case free of unfailable assertions.

## Codegen, build, lint

codegen: not set. build (`npx next build`): passed. lint (`npx tsc --noEmit && npm run lint:dup`): exit 0.

## Invariant check

A1-A3: the spec only reads `lib/aoe4-build-order/builds.ts` for the template; no production file is in the diff against main; no game number, payment check or timing changed.

## Unverified assumptions

None added.

## Defects fixed / out-of-scope findings

None. The pass-2 production defect is fixed on main by another ticket.

## Verdict

verdict: needs_review
tip: a4b366d49d8277122bd75ef67c8ebb897e5a8885
