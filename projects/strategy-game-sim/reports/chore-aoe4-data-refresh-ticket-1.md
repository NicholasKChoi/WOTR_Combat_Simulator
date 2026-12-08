# Ticket author report: SGS-234, AoE4 data snapshot refresh (no ticket written)

SGS-234 is the next free id. No ticket was written, because a refresh is not a chore.

## Findings

- The snapshot is `data/aoe4-build-order/aoe4world/english.json`. Its pinned upstream commit is `e89f01e5` (committed 2026-10-28), patch 17.0.12182.
- The freshness workflow `.github/workflows/aoe4-data-freshness.yml` runs `data/aoe4-build-order/check-freshness.mjs` weekly. It exits 1 when any English entry differs, so the red run is the workflow working as designed.
- Upstream `aoe4world/data` HEAD is now `4152ba70`, "Updated to patch 17.1.12388" (2026-12-07). A refresh adopts a new game patch, not a metadata touch-up.
- I read the upstream `units/all.json` at that commit with `gh api` and compared two of the named units with the snapshot.
  - `longbowman-2` changes from 40 food and 50 wood with a 15 s build time to 0 food, 0 wood and 105 oliveoil with a 75 s build time. That is a new resource key and a very different cost, and `total` changes from 90 to 105.
  - `monk-3` gains an `oliveoil: 0` cost key.
  - `crossbowman-3`: no difference in the fields I compared (cost, hitpoints, weapons, armor).
  - I did not check the other 11 changed entries, and I did not diff the buildings, technologies or upgrades files.
- I could not run `check-freshness.mjs` in the sandbox. Its direct fetch failed with "fetch failed", and `gh api` worked. I did not see the run's log (`gh run view --log-failed` printed nothing), so the 14-entry list comes from the backlog item.

## Why it is not a chore

- Refreshing changes the cost and time numbers the simulator uses for these units. The ticket template defines a Chore as changing no behavior the owner sees, so this does not qualify.
- The change is not a bug fix either: the committed snapshot is a faithful copy of patch 17.0, and nothing in it is wrong today.
- It adds new behavior (the 17.1 numbers), so no standalone type fits. It needs a design decision before any ticket.
- Expected knock-on effects, none verified here:
  - `lib/aoe4-build-order/effects.ts` has a drift guard that fails on an unclassified effect property.
  - A cost key `oliveoil` may not be an existing resource kind.
  - The `lib/aoe4-build-order/builds.test.ts` production floors, the farm-idle and floating bars, and the timings stated in `data/aoe4-build-order/README.md` for each prebuilt build may all shift.
  - Rule ids in `rules/english.json` may no longer exist in the new snapshot.
  - `source.patch` and `source.patchSource` need the 17.1 patch-notes URL.

## Questions for the owner or a designer

- `owner`: adopt patch 17.1.12388 now, or pin to a specific upstream commit (one that still matches 17.0) and let the workflow stay red until the next planned patch? Adopting it needs a plan, which should say how to handle new cost keys such as `oliveoil` and how to retune any prebuilt build that falls below its bar.
- `designer`: does the engine need to model or ignore the `oliveoil` cost on `longbowman-2`? This looks like a unit variation from the Raiders of the North DLC.

## Cleanup

- The scratch checkout `ticket-SGS-234` still exists under `worktrees/`. I created it to run the freshness script; remove it with `checkout.sh remove`.
- Stray files, deferred cleanup:
  - `/tmp/placeholder.txt` from a mistaken write. It is on a read-only filesystem and cannot be removed.
  - `$TMPDIR/ticket-234/` scratch JSON.

## Verdict

verdict: NEEDS_DESIGN
