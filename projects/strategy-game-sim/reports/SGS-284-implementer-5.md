# SGS-284 implementer report

- Ticket: SGS-284, "Correct the gather and walk numbers from the calibration guides and hold every guide to its tolerance"
- Branch: `sgs-284-fit-gather-and-walk-numbers`, one commit on `origin/main` (e73a982)
- Tip: `6acc5a58b97e3b318aaf9fc6f363017c987d9d67`, author and committer `NicholasKChoi <choinickolas@gmail.com>`, not pushed
- Checkout: `/home/user/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-284-fit-gather-and-walk-numbers`

## Result

**No number is fitted.** The procedure kept two changes on the calibration guides (sheep walk 2.86 to 4.76 s, then gold walk 2.88 to 2.38 s). Both make the holdout guides worse (15.03 to 28.53), so both were undone, newest first. No better cited raw rate was found either. `data/aoe4-build-order/rules/` is unchanged, so no run changes, no pin moves, no prebuilt build is retuned, and the OpenAPI examples stay as they are.

What the branch does add: eight tolerance exceptions, the strict tolerance test, the set-level, pin, exception-size, fit-source and floor tests, `summary.json`, and the docs. `npm run guide-check` now exits 0.

As the ticket says for this outcome, the criterion 2 and 3 tests (calibration and holdout sums, evidence of a fitted number) are not added. Nobody can rely on them until a number is fitted; the ticket that fits one has to add them.

## Files touched

- `data/aoe4-build-order/guides/english-1tc.json`, `english-2tc.json`, `abbasid-eco-wing-2tc.json`, `abbasid-3-4-tc.json`: tolerance exceptions only; no build, input or checkpoint value changed.
- `data/aoe4-build-order/guides/summary.json`: new, written by `npm run guide-check -- --write`.
- `data/aoe4-build-order/README.md`: refresh step 6, pinned builds and exceptions, the fit record, sources tried for raw rates.
- `docs/aoe4-build-order.md`: how a number may be fitted, and that none is.
- `lib/aoe4-build-order/guides/guides.test.ts`: the new guide tests.
- `lib/aoe4-build-order/production-floors.test.ts`: the base's floors and cap as limits.
- `lib/aoe4-build-order/test-helpers.ts`: `digest` and `handValues` moved here, because the guide tests need them too.
- `lib/aoe4-build-order/data.test.ts`, `simulate-house-gate.test.ts`: import those helpers instead of defining them.

## Fit record

### Baseline (`npm run guide-check` before any change)

```
english-1tc (calibration)
  villagers-13 at 2:20: guide 13, simulated 13, difference 0, within-default
  villagers-17 at 3:50: guide 17, simulated 17, difference 0, within-default
  gold-gatherers at 3:50: guide 2, simulated 2, difference 0, within-default
  feudal: guide 4:00, simulated 4:23, difference +0:23, outside
  villagers-21 at 5:15: guide 21, simulated 21, difference 0, within-default
  villagers-26 at 6:00: guide 26, simulated 24, difference -2, within-default
  villagers-27 at 7:00: guide 27, simulated 27, difference 0, within-default

english-2tc (calibration)
  abbey-of-kings: guide 2:15, simulated 2:21, difference +0:06, within-default
  banked-food at 2:15: guide 400, simulated 445.9, difference +45.9, reported
  banked-gold at 2:15: guide 200, simulated 192.5, difference -7.5, reported
  stone-gatherers at 4:20: guide 4, simulated 4, difference 0, within-default
  wood-gatherers at 4:20: guide 9, simulated 8, difference -1, within-default
  feudal: guide 4:45, simulated 4:49, difference +0:04, within-default
  villagers-20 at 4:45: guide 20, simulated 20, difference 0, within-default
  banked-stone at 4:50: guide 300, simulated 305.3, difference +5.3, reported
  second-town-center: guide 6:00, simulated 5:53, difference -0:07, within-default
  villagers-24 at 6:00: guide 24, simulated 24, difference 0, within-default
  food-gatherers at 8:00: guide 20, simulated 20, difference 0, within-default
  gold-gatherers at 8:00: guide 10, simulated 10, difference 0, within-default
  white-tower: guide 9:35, simulated 9:18, difference -0:17, within-default
  villagers-43 at 9:35: guide 43, simulated 45, difference +2, within-default
  castle: guide 10:20, simulated 9:55, difference -0:25, within-default
  villagers-47 at 10:20: guide 47, simulated 49, difference +2, within-default
  villagers-50 at 11:00: guide 50, simulated 53, difference +3, outside

english-1tc-council-hall (holdout)
  council-hall: guide 2:30, simulated 2:20, difference -0:10, within-default
  villagers-13 at 2:30: guide 13, simulated 13, difference 0, within-default
  feudal: guide 4:29, simulated 4:19, difference -0:10, within-default
  villagers-19 at 4:29: guide 19, simulated 18, difference -1, within-default
  gold-gatherers at 4:29: guide 3, simulated 3, difference 0, within-default
  villagers-25 at 6:30: guide 25, simulated 24, difference -1, within-default
  villagers-28 at 7:30: guide 28, simulated 26, difference -2, within-default

abbasid-eco-wing-2tc (calibration)
  economic-wing: guide 2:10, simulated 2:00, difference -0:10, within-default
  feudal: guide 3:56, simulated 3:40, difference -0:16, outside
  villagers-17 at 3:56: guide 17, simulated 17, difference 0, within-default
  stone-gatherers at 3:56: guide 5, simulated 5, difference 0, within-default
  second-town-center: guide 4:35, simulated 5:08, difference +0:33, outside
  villagers-21 at 4:35: guide 21, simulated 19, difference -2, within-default

abbasid-3-4-tc (holdout)
  economic-wing: guide 2:20, simulated 2:20, difference 0:00, within-default
  feudal: guide 4:00, simulated 4:00, difference 0:00, within-default
  villagers-18 at 4:00: guide 18, simulated 17, difference -1, within-default
  stone-gatherers at 4:00: guide 4, simulated 4, difference 0, within-default
  second-town-center-started: guide 5:00, simulated 5:17, difference +0:17, within-default
  second-town-center: guide 5:30, simulated 6:03, difference +0:33, outside
  third-town-center: guide 7:15, simulated 7:35, difference +0:20, within-default
  villagers-29 at 7:15: guide 29, simulated 29, difference 0, within-default
  fourth-town-center: guide 8:40, simulated 9:10, difference +0:30, within-default
  villagers-44 at 8:40: guide 44, simulated 40, difference -4, outside
  villagers-58 at 10:00: guide 58, simulated 54, difference -4, outside
  culture-wing: guide 10:00, simulated 10:13, difference +0:13, within-default
  castle: guide 11:40, simulated 11:53, difference +0:13, within-default
  villagers-78 at 11:40: guide 78, simulated 74, difference -4, outside

By guide
english-1tc (calibration): count 7, within default 6, within exception 0, outside 1, mean time difference +0:23, mean villager difference -0.3
english-2tc (calibration): count 14, within default 13, within exception 0, outside 1, mean time difference -0:08, mean villager difference +0.7
english-1tc-council-hall (holdout): count 7, within default 7, within exception 0, outside 0, mean time difference -0:10, mean villager difference -0.8
abbasid-eco-wing-2tc (calibration): count 6, within default 4, within exception 0, outside 2, mean time difference +0:02, mean villager difference -0.7
abbasid-3-4-tc (holdout): count 14, within default 10, within exception 0, outside 4, mean time difference +0:16, mean villager difference -2.2

By kind
age: count 7, within default 5, within exception 0, outside 2, mean difference -0:02
building: count 9, within default 7, within exception 0, outside 2, mean difference +0:12
tech: count 3, within default 3, within exception 0, outside 0, mean difference +0:01
villagers: count 21, within default 17, within exception 0, outside 4, mean difference -0.7
gatherers: count 8, within default 8, within exception 0, outside 0, mean difference -0.1
banked: count 3, mean difference +14.6
```

No transcription was corrected. The builds and inputs are the same as at e73a982 (the guide files' diff holds only `tolerance` lines).

### Raw gather rates and capacities: sources tried on 2027-01-01

| source | result |
|---|---|
| `ageofempires.fandom.com` Resource page, its `api.php`, and the Villager page | refused by the environment's proxy (403) |
| `liquipedia.net`, `www.ageofempires.com`, `aoe4.dev`, `data.aoe4world.com` | refused by the proxy (403) |
| web.archive.org copy of the fandom Resource page | request failed; the proxy output does not name its reason |
| `https://aoe4world.com/explorer/civs/english/units/villager` | read; no gather rate or carry capacity |
| `aoe4world/data` villager entry (the stored snapshot) | no gather rate |
| `aoe4world/explorer` patch notes, commit 6ac2091, to patch 17.1.12388 | no base rate for these nodes; one villager wood rate, 0.63 to 0.60, listed for the Knights Templar only |
| `aoemods/attrib` commit b8cce48 (game attributes, build 14681, May 2022), `ebps/races/english/units/unit_villager_1_eng.json` | tree, farm, sheep, gold, stone 0.75; berries 0.66; deer 0.825; boar 0.9; capacity 10, hunted 25 |
| `SichYuriy/aoe4-production-calculator` | net rates only, already the cross-check |

The attributes match every stored rate and capacity except berries, which changed in 12.0.1974 as the stored source already says. They support the values but are too old to cite for the current patch, so no value or `source` changed.

### Trials, evidence, rounds and holdout

Written and run in the scratch directory, not committed. Sums are `abs(difference) / default tolerance`. In the evidence lines each guide has its summed signed miss on the checkpoints the value moves (positive slow, negative fast, `none` when nothing moves), and only the larger ranges are printed.

```
old calibration english-1tc: sum 2.5333 problems 0
old calibration english-2tc: sum 6.8000 problems 0
old calibration abbasid-eco-wing-2tc: sum 3.8333 problems 0
old holdout english-1tc-council-hall: sum 3.8333 problems 0
old holdout abbasid-3-4-tc: sum 11.2000 problems 0
old calibration sum 13.1667; old holdout sum 15.0333
evidence walkSeconds (old 5): 600 trial values, 427 allowed
   0..0: [["english-1tc","1.533"],["english-2tc","0.033"],["abbasid-eco-wing-2tc","1.100"]] ALLOWED
   0.1..3.7: [["english-1tc","1.533"],["english-2tc","-0.967"],["abbasid-eco-wing-2tc","1.100"]] ALLOWED
   3.8..4.6: [["english-1tc","1.533"],["english-2tc","-0.967"],["abbasid-eco-wing-2tc","none"]]
   4.7..4.7: [["english-1tc","1.533"],["english-2tc","-0.733"],["abbasid-eco-wing-2tc","none"]]
   4.8..4.9: [["english-1tc","1.533"],["english-2tc","-0.567"],["abbasid-eco-wing-2tc","none"]]
   5.1..5.1: [["english-1tc","none"],["english-2tc","-3.300"],["abbasid-eco-wing-2tc","none"]]
   5.2..5.2: [["english-1tc","none"],["english-2tc","-3.733"],["abbasid-eco-wing-2tc","none"]]
   5.3..5.5: [["english-1tc","1.533"],["english-2tc","-3.467"],["abbasid-eco-wing-2tc","none"]]
   5.6..5.8: [["english-1tc","1.533"],["english-2tc","-4.467"],["abbasid-eco-wing-2tc","none"]]
   5.9..7.6: [["english-1tc","1.533"],["english-2tc","-4.467"],["abbasid-eco-wing-2tc","1.100"]]
   7.7..9: [["english-1tc","1.533"],["english-2tc","-4.467"],["abbasid-eco-wing-2tc","-0.633"]] ALLOWED
   9.1..10.2: [["english-1tc","1.533"],["english-2tc","-4.467"],["abbasid-eco-wing-2tc","-1.733"]] ALLOWED
   10.3..12.5: [["english-1tc","1.533"],["english-2tc","-4.467"],["abbasid-eco-wing-2tc","-0.633"]] ALLOWED
   12.6..18.3: [["english-1tc","2.533"],["english-2tc","-3.467"],["abbasid-eco-wing-2tc","-0.633"]] ALLOWED
   18.4..19.9: [["english-1tc","2.533"],["english-2tc","-3.467"],["abbasid-eco-wing-2tc","0.367"]]
   20..34.6: [["english-1tc","2.533"],["english-2tc","-3.467"],["abbasid-eco-wing-2tc","-0.633"]] ALLOWED
   34.7..38.5: [["english-1tc","2.533"],["english-2tc","-3.467"],["abbasid-eco-wing-2tc","0.367"]]
   38.6..52: [["english-1tc","2.533"],["english-2tc","-3.467"],["abbasid-eco-wing-2tc","-0.633"]] ALLOWED
   52.1..60: [["english-1tc","2.533"],["english-2tc","-3.467"],["abbasid-eco-wing-2tc","0.367"]]
evidence sheep.walk (old 2.86): 599 trial values, 423 allowed
   0.06..2.56: [["english-1tc","none"],["english-2tc","none"],["abbasid-eco-wing-2tc","1.100"]]
   2.66..2.96: [["english-1tc","none"],["english-2tc","none"],["abbasid-eco-wing-2tc","none"]]
   3.06..3.76: [["english-1tc","none"],["english-2tc","none"],["abbasid-eco-wing-2tc","1.100"]]
   3.86..3.86: [["english-1tc","none"],["english-2tc","-0.400"],["abbasid-eco-wing-2tc","1.100"]]
   3.96..4.36: [["english-1tc","none"],["english-2tc","-0.133"],["abbasid-eco-wing-2tc","1.100"]]
   4.46..4.46: [["english-1tc","1.533"],["english-2tc","-0.133"],["abbasid-eco-wing-2tc","1.100"]]
   4.56..4.56: [["english-1tc","1.533"],["english-2tc","-2.633"],["abbasid-eco-wing-2tc","1.100"]]
   4.66..4.66: [["english-1tc","1.533"],["english-2tc","-3.467"],["abbasid-eco-wing-2tc","1.100"]]
   4.76..4.86: [["english-1tc","1.533"],["english-2tc","-3.467"],["abbasid-eco-wing-2tc","-0.633"]] ALLOWED
   4.96..5.06: [["english-1tc","1.533"],["english-2tc","-4.467"],["abbasid-eco-wing-2tc","-0.633"]] ALLOWED
   5.16..5.56: [["english-1tc","2.533"],["english-2tc","-4.467"],["abbasid-eco-wing-2tc","-0.633"]] ALLOWED
   5.66..6.56: [["english-1tc","2.533"],["english-2tc","-4.467"],["abbasid-eco-wing-2tc","-1.733"]] ALLOWED
   6.66..6.86: [["english-1tc","2.533"],["english-2tc","-4.467"],["abbasid-eco-wing-2tc","-0.633"]] ALLOWED
   6.96..14.76: [["english-1tc","2.533"],["english-2tc","-3.467"],["abbasid-eco-wing-2tc","-0.633"]] ALLOWED
   14.86..20.26: [["english-1tc","2.533"],["english-2tc","-3.467"],["abbasid-eco-wing-2tc","0.367"]]
   20.36..40.66: [["english-1tc","2.533"],["english-2tc","-3.467"],["abbasid-eco-wing-2tc","-0.633"]] ALLOWED
   40.76..48.16: [["english-1tc","2.533"],["english-2tc","-3.467"],["abbasid-eco-wing-2tc","0.367"]]
   48.26..59.96: [["english-1tc","2.533"],["english-2tc","-3.467"],["abbasid-eco-wing-2tc","-0.633"]] ALLOWED
evidence berry.walk (old 3.73): 599 trial values, 0 allowed
   0.03..4.23: [["english-1tc","none"],["english-2tc","none"],["abbasid-eco-wing-2tc","1.100"]]
   4.33..4.43: [["english-1tc","none"],["english-2tc","none"],["abbasid-eco-wing-2tc","-0.633"]]
   4.53..4.53: [["english-1tc","none"],["english-2tc","none"],["abbasid-eco-wing-2tc","-1.733"]]
   4.63..5.23: [["english-1tc","none"],["english-2tc","none"],["abbasid-eco-wing-2tc","-0.633"]]
   5.33..8.13: [["english-1tc","none"],["english-2tc","none"],["abbasid-eco-wing-2tc","0.367"]]
   8.23..11.23: [["english-1tc","none"],["english-2tc","none"],["abbasid-eco-wing-2tc","-0.633"]]
   11.33..13.13: [["english-1tc","none"],["english-2tc","none"],["abbasid-eco-wing-2tc","0.367"]]
   13.23..18.23: [["english-1tc","none"],["english-2tc","none"],["abbasid-eco-wing-2tc","-0.633"]]
   18.33..20.13: [["english-1tc","none"],["english-2tc","none"],["abbasid-eco-wing-2tc","0.367"]]
   20.23..29.13: [["english-1tc","none"],["english-2tc","none"],["abbasid-eco-wing-2tc","-0.633"]]
   29.23..30.63: [["english-1tc","none"],["english-2tc","none"],["abbasid-eco-wing-2tc","0.367"]]
   30.73..48.33: [["english-1tc","none"],["english-2tc","none"],["abbasid-eco-wing-2tc","-0.633"]]
   48.83..59.93: [["english-1tc","none"],["english-2tc","none"],["abbasid-eco-wing-2tc","-0.633"]]
evidence deer.walk (old 5.67): 599 trial values, 0 allowed
   0.07..20.87: [["english-1tc","none"],["english-2tc","none"],["abbasid-eco-wing-2tc","none"]]
   20.97..31.57: [["english-1tc","none"],["english-2tc","-2.500"],["abbasid-eco-wing-2tc","none"]]
   32.47..59.97: [["english-1tc","none"],["english-2tc","-3.900"],["abbasid-eco-wing-2tc","none"]]
evidence boar.walk (old 5.67): 599 trial values, 0 allowed
   0.07..59.97: [["english-1tc","none"],["english-2tc","none"],["abbasid-eco-wing-2tc","none"]]
evidence farm.walk (old 3.01): 599 trial values, 0 allowed
   0.01..59.91: [["english-1tc","none"],["english-2tc","none"],["abbasid-eco-wing-2tc","none"]]
evidence wood.walk (old 6.02): 599 trial values, 0 allowed
   0.62..1.52: [["english-1tc","0.000"],["english-2tc","-4.133"],["abbasid-eco-wing-2tc","none"]]
   1.62..5.62: [["english-1tc","0.000"],["english-2tc","-1.633"],["abbasid-eco-wing-2tc","none"]]
   5.72..5.82: [["english-1tc","0.000"],["english-2tc","-0.833"],["abbasid-eco-wing-2tc","none"]]
   5.92..5.92: [["english-1tc","none"],["english-2tc","none"],["abbasid-eco-wing-2tc","none"]]
   6.12..6.22: [["english-1tc","none"],["english-2tc","-0.800"],["abbasid-eco-wing-2tc","none"]]
   6.32..6.52: [["english-1tc","none"],["english-2tc","-1.633"],["abbasid-eco-wing-2tc","none"]]
   6.62..8.32: [["english-1tc","none"],["english-2tc","-2.633"],["abbasid-eco-wing-2tc","none"]]
   8.42..19.42: [["english-1tc","none"],["english-2tc","-5.133"],["abbasid-eco-wing-2tc","none"]]
   19.52..42.62: [["english-1tc","none"],["english-2tc","-5.133"],["abbasid-eco-wing-2tc","1.100"]]
   42.72..59.92: [["english-1tc","none"],["english-2tc","-4.133"],["abbasid-eco-wing-2tc","1.100"]]
evidence gold.walk (old 2.88): 599 trial values, 569 allowed
   0.08..1.28: [["english-1tc","1.533"],["english-2tc","-0.967"],["abbasid-eco-wing-2tc","none"]]
   1.38..2.28: [["english-1tc","1.533"],["english-2tc","-0.167"],["abbasid-eco-wing-2tc","none"]]
   2.38..2.68: [["english-1tc","1.533"],["english-2tc","0.667"],["abbasid-eco-wing-2tc","none"]] ALLOWED
   2.78..2.78: [["english-1tc","1.533"],["english-2tc","0.267"],["abbasid-eco-wing-2tc","none"]] ALLOWED
   2.98..2.98: [["english-1tc","none"],["english-2tc","-0.400"],["abbasid-eco-wing-2tc","none"]]
   3.08..3.58: [["english-1tc","1.533"],["english-2tc","-0.133"],["abbasid-eco-wing-2tc","none"]]
   3.68..3.88: [["english-1tc","1.533"],["english-2tc","-0.133"],["abbasid-eco-wing-2tc","-0.633"]] ALLOWED
   3.98..4.18: [["english-1tc","1.533"],["english-2tc","-0.967"],["abbasid-eco-wing-2tc","-0.633"]] ALLOWED
   4.28..6.58: [["english-1tc","1.533"],["english-2tc","-4.467"],["abbasid-eco-wing-2tc","-0.633"]] ALLOWED
   6.68..8.38: [["english-1tc","1.533"],["english-2tc","-3.467"],["abbasid-eco-wing-2tc","-0.633"]] ALLOWED
   8.48..8.48: [["english-1tc","1.533"],["english-2tc","-3.467"],["abbasid-eco-wing-2tc","-1.733"]] ALLOWED
   8.58..18.08: [["english-1tc","1.533"],["english-2tc","-3.467"],["abbasid-eco-wing-2tc","-0.633"]] ALLOWED
   18.18..59.98: [["english-1tc","2.533"],["english-2tc","-3.467"],["abbasid-eco-wing-2tc","-0.633"]] ALLOWED
evidence stone.walk (old 2.88): 599 trial values, 0 allowed
   0.08..3.08: [["english-1tc","none"],["english-2tc","none"],["abbasid-eco-wing-2tc","none"]]
   3.18..16.78: [["english-1tc","none"],["english-2tc","-5.133"],["abbasid-eco-wing-2tc","none"]]
   16.88..59.98: [["english-1tc","none"],["english-2tc","-5.133"],["abbasid-eco-wing-2tc","1.100"]]
evidence sheep.dropOff (old 0): 300 trial values, 227 allowed
   0.1..0.1: [["english-1tc","none"],["english-2tc","none"],["abbasid-eco-wing-2tc","none"]]
   0.2..0.9: [["english-1tc","none"],["english-2tc","none"],["abbasid-eco-wing-2tc","1.100"]]
   1..1: [["english-1tc","none"],["english-2tc","-0.400"],["abbasid-eco-wing-2tc","1.100"]]
   1.1..1.5: [["english-1tc","none"],["english-2tc","-0.133"],["abbasid-eco-wing-2tc","1.100"]]
   1.6..1.6: [["english-1tc","1.533"],["english-2tc","-0.133"],["abbasid-eco-wing-2tc","1.100"]]
   1.7..1.7: [["english-1tc","1.533"],["english-2tc","-2.633"],["abbasid-eco-wing-2tc","1.100"]]
   1.8..1.8: [["english-1tc","1.533"],["english-2tc","-3.467"],["abbasid-eco-wing-2tc","1.100"]]
   1.9..2: [["english-1tc","1.533"],["english-2tc","-3.467"],["abbasid-eco-wing-2tc","-0.633"]] ALLOWED
   2.1..2.2: [["english-1tc","1.533"],["english-2tc","-4.467"],["abbasid-eco-wing-2tc","-0.633"]] ALLOWED
   2.3..2.7: [["english-1tc","2.533"],["english-2tc","-4.467"],["abbasid-eco-wing-2tc","-0.633"]] ALLOWED
   2.8..3.7: [["english-1tc","2.533"],["english-2tc","-4.467"],["abbasid-eco-wing-2tc","-1.733"]] ALLOWED
   3.8..4: [["english-1tc","2.533"],["english-2tc","-4.467"],["abbasid-eco-wing-2tc","-0.633"]] ALLOWED
   4.1..11.9: [["english-1tc","2.533"],["english-2tc","-3.467"],["abbasid-eco-wing-2tc","-0.633"]] ALLOWED
   12..17.4: [["english-1tc","2.533"],["english-2tc","-3.467"],["abbasid-eco-wing-2tc","0.367"]]
   17.5..30: [["english-1tc","2.533"],["english-2tc","-3.467"],["abbasid-eco-wing-2tc","-0.633"]] ALLOWED
evidence berry.dropOff (old 0): 300 trial values, 0 allowed
   0.1..0.5: [["english-1tc","none"],["english-2tc","none"],["abbasid-eco-wing-2tc","1.100"]]
   0.6..0.7: [["english-1tc","none"],["english-2tc","none"],["abbasid-eco-wing-2tc","-0.633"]]
   0.8..0.8: [["english-1tc","none"],["english-2tc","none"],["abbasid-eco-wing-2tc","-1.733"]]
   0.9..1.5: [["english-1tc","none"],["english-2tc","none"],["abbasid-eco-wing-2tc","-0.633"]]
   1.6..4.4: [["english-1tc","none"],["english-2tc","none"],["abbasid-eco-wing-2tc","0.367"]]
   4.5..7.5: [["english-1tc","none"],["english-2tc","none"],["abbasid-eco-wing-2tc","-0.633"]]
   7.6..9.4: [["english-1tc","none"],["english-2tc","none"],["abbasid-eco-wing-2tc","0.367"]]
   9.5..14.5: [["english-1tc","none"],["english-2tc","none"],["abbasid-eco-wing-2tc","-0.633"]]
   14.6..16.4: [["english-1tc","none"],["english-2tc","none"],["abbasid-eco-wing-2tc","0.367"]]
   16.5..25.4: [["english-1tc","none"],["english-2tc","none"],["abbasid-eco-wing-2tc","-0.633"]]
   25.5..26.9: [["english-1tc","none"],["english-2tc","none"],["abbasid-eco-wing-2tc","0.367"]]
   27..30: [["english-1tc","none"],["english-2tc","none"],["abbasid-eco-wing-2tc","-0.633"]]
evidence deer.dropOff (old 0): 300 trial values, 0 allowed
   0.1..15.2: [["english-1tc","none"],["english-2tc","none"],["abbasid-eco-wing-2tc","none"]]
   15.3..25.9: [["english-1tc","none"],["english-2tc","-2.500"],["abbasid-eco-wing-2tc","none"]]
   26.8..30: [["english-1tc","none"],["english-2tc","-3.900"],["abbasid-eco-wing-2tc","none"]]
evidence boar.dropOff (old 0): 300 trial values, 0 allowed
   0.1..30: [["english-1tc","none"],["english-2tc","none"],["abbasid-eco-wing-2tc","none"]]
evidence farm.dropOff (old 0): 300 trial values, 0 allowed
   0.1..30: [["english-1tc","none"],["english-2tc","none"],["abbasid-eco-wing-2tc","none"]]
evidence wood.dropOff (old 0): 300 trial values, 0 allowed
   0.1..0.2: [["english-1tc","none"],["english-2tc","-0.800"],["abbasid-eco-wing-2tc","none"]]
   0.3..0.5: [["english-1tc","none"],["english-2tc","-1.633"],["abbasid-eco-wing-2tc","none"]]
   0.6..2.3: [["english-1tc","none"],["english-2tc","-2.633"],["abbasid-eco-wing-2tc","none"]]
   2.4..13.4: [["english-1tc","none"],["english-2tc","-5.133"],["abbasid-eco-wing-2tc","none"]]
   13.5..30: [["english-1tc","none"],["english-2tc","-5.133"],["abbasid-eco-wing-2tc","1.100"]]
evidence gold.dropOff (old 0): 300 trial values, 293 allowed
   0.1..0.1: [["english-1tc","none"],["english-2tc","-0.400"],["abbasid-eco-wing-2tc","none"]]
   0.2..0.7: [["english-1tc","1.533"],["english-2tc","-0.133"],["abbasid-eco-wing-2tc","none"]]
   0.8..1: [["english-1tc","1.533"],["english-2tc","-0.133"],["abbasid-eco-wing-2tc","-0.633"]] ALLOWED
   1.1..1.3: [["english-1tc","1.533"],["english-2tc","-0.967"],["abbasid-eco-wing-2tc","-0.633"]] ALLOWED
   1.4..3.7: [["english-1tc","1.533"],["english-2tc","-4.467"],["abbasid-eco-wing-2tc","-0.633"]] ALLOWED
   3.8..5.5: [["english-1tc","1.533"],["english-2tc","-3.467"],["abbasid-eco-wing-2tc","-0.633"]] ALLOWED
   5.6..5.6: [["english-1tc","1.533"],["english-2tc","-3.467"],["abbasid-eco-wing-2tc","-1.733"]] ALLOWED
   5.7..15.2: [["english-1tc","1.533"],["english-2tc","-3.467"],["abbasid-eco-wing-2tc","-0.633"]] ALLOWED
   15.3..30: [["english-1tc","2.533"],["english-2tc","-3.467"],["abbasid-eco-wing-2tc","-0.633"]] ALLOWED
evidence stone.dropOff (old 0): 300 trial values, 0 allowed
   0.1..0.2: [["english-1tc","none"],["english-2tc","none"],["abbasid-eco-wing-2tc","none"]]
   0.3..13.9: [["english-1tc","none"],["english-2tc","-5.133"],["abbasid-eco-wing-2tc","none"]]
   14..30: [["english-1tc","none"],["english-2tc","-5.133"],["abbasid-eco-wing-2tc","1.100"]]

round 1: start sum 13.1667; 1939 trials, 1914 rejected
   walkSeconds: 427 trials; best accepted none; lowest rejected 3.7 -> 13.2667 (leaves default: english-2tc/castle); 3.4 -> 13.3333 (leaves default: english-2tc/castle)
   sheep.walk: 423 trials; best accepted 4.76 -> 12.2667, 5.06 -> 12.3000, 4.86 -> 12.3333; lowest rejected 5.26 -> 12.7667 (leaves default: english-1tc/villagers-26); 5.16 -> 13.3000 (leaves default: english-1tc/villagers-26)
   gold.walk: 569 trials; best accepted 2.38 -> 12.6333, 2.48 -> 12.7667, 2.58 -> 12.8333; lowest rejected 6.68 -> 15.9000 (leaves default: english-2tc/abbey-of-kings, english-2tc/wood-gatherers, english-2tc/feudal); 6.78 -> 15.9667 (leaves default: english-2tc/abbey-of-kings, english-2tc/wood-gatherers, english-2tc/feudal)
   sheep.dropOff: 227 trials; best accepted 1.9 -> 12.2667, 2.2 -> 12.3000, 2 -> 12.3333; lowest rejected 2.4 -> 12.7667 (leaves default: english-1tc/villagers-26); 2.3 -> 13.3000 (leaves default: english-1tc/villagers-26)
   gold.dropOff: 293 trials; best accepted 0.8 -> 12.9667, 0.9 -> 13.0333, 1 -> 13.1667; lowest rejected 3.8 -> 15.9000 (leaves default: english-2tc/abbey-of-kings, english-2tc/wood-gatherers, english-2tc/feudal); 3.9 -> 15.9667 (leaves default: english-2tc/abbey-of-kings, english-2tc/wood-gatherers, english-2tc/feudal)
   keep sheep.walk = 4.76, sum 12.2667, evidence english-2tc, abbasid-eco-wing-2tc

round 2: start sum 12.2667; 1939 trials, 1919 rejected
   walkSeconds: 427 trials; best accepted none; lowest rejected 2.7 -> 13.9333 (leaves default: english-1tc/villagers-26, abbasid-eco-wing-2tc/feudal); 2.9 -> 13.9667 (leaves default: english-1tc/villagers-26, abbasid-eco-wing-2tc/feudal)
   sheep.walk: 423 trials; best accepted 5.06 -> 12.3000, 4.86 -> 12.3333, 4.96 -> 12.4000; lowest rejected 5.26 -> 12.7667 (leaves default: english-1tc/villagers-26); 2.86 -> 13.1667 (leaves default: english-2tc/villagers-50, abbasid-eco-wing-2tc/feudal)
   gold.walk: 569 trials; best accepted 2.38 -> 11.0333, 2.48 -> 11.1000, 2.58 -> 11.1667; lowest rejected 6.68 -> 15.9000 (leaves default: english-2tc/abbey-of-kings, english-2tc/wood-gatherers, english-2tc/feudal); 6.78 -> 15.9667 (leaves default: english-2tc/abbey-of-kings, english-2tc/wood-gatherers, english-2tc/feudal)
   sheep.dropOff: 227 trials; best accepted none; lowest rejected 1.9 -> 15.4667 (leaves default: english-1tc/villagers-26, english-2tc/abbey-of-kings, english-2tc/feudal); 2 -> 16.2000 (leaves default: english-1tc/villagers-26, english-2tc/abbey-of-kings, english-2tc/feudal)
   gold.dropOff: 293 trials; best accepted 0.8 -> 12.4000, 0.9 -> 12.4000, 1 -> 12.4667; lowest rejected 3.8 -> 15.9000 (leaves default: english-2tc/abbey-of-kings, english-2tc/wood-gatherers, english-2tc/feudal); 3.9 -> 15.9667 (leaves default: english-2tc/abbey-of-kings, english-2tc/wood-gatherers, english-2tc/feudal)
   keep gold.walk = 2.38, sum 11.0333, evidence english-1tc, english-2tc

round 3: start sum 11.0333; 1939 trials, 1914 rejected
   walkSeconds: 427 trials; best accepted none; lowest rejected 2.7 -> 13.9333 (leaves default: english-1tc/villagers-26, abbasid-eco-wing-2tc/feudal); 2.8 -> 13.9333 (leaves default: english-1tc/villagers-26, abbasid-eco-wing-2tc/feudal)
   sheep.walk: 423 trials; best accepted 4.86 -> 11.1000, 4.96 -> 11.2000, 5.06 -> 11.2333; lowest rejected 2.86 -> 12.6333 (leaves default: english-2tc/villagers-50, abbasid-eco-wing-2tc/feudal); 5.26 -> 12.7667 (leaves default: english-1tc/villagers-26)
   gold.walk: 569 trials; best accepted 2.48 -> 11.1000, 2.58 -> 11.1667, 2.68 -> 12.2667; lowest rejected 6.68 -> 15.9000 (leaves default: english-2tc/abbey-of-kings, english-2tc/wood-gatherers, english-2tc/feudal); 6.78 -> 15.9667 (leaves default: english-2tc/abbey-of-kings, english-2tc/wood-gatherers, english-2tc/feudal)
   sheep.dropOff: 227 trials; best accepted none; lowest rejected 1.9 -> 15.4667 (leaves default: english-1tc/villagers-26, english-2tc/abbey-of-kings, english-2tc/feudal); 2 -> 16.2000 (leaves default: english-1tc/villagers-26, english-2tc/abbey-of-kings, english-2tc/feudal)
   gold.dropOff: 293 trials; best accepted 0.8 -> 12.2667, 0.9 -> 12.2667, 1 -> 12.2667; lowest rejected 4.3 -> 15.9000 (leaves default: english-2tc/abbey-of-kings, english-2tc/wood-gatherers, english-2tc/feudal); 4.4 -> 15.9667 (leaves default: english-2tc/abbey-of-kings, english-2tc/wood-gatherers, english-2tc/feudal)
   stop: no lower sum

holdout with {"sheep.walk":4.76,"gold.walk":2.38}: english-1tc-council-hall 5.4333, abbasid-3-4-tc 23.1000; sum 28.5333 (old 15.0333); unreached false; problems false
   undo gold.walk 2.38
holdout with {"sheep.walk":4.76}: english-1tc-council-hall 5.4333, abbasid-3-4-tc 23.1000; sum 28.5333 (old 15.0333); unreached false; problems false
   undo sheep.walk 4.76
FINAL {}
```

The holdout result was checked without the script, by editing `rules/base.json` in the scratch checkout and running `npm run guide-check`: with the sheep walk at 4.76 s, Council Hall Feudal goes from 10 s early to 22 s late, and 3-4 TC Feudal from 0 to 18 s late with its later Town Centers also later. Adding the gold walk changes no holdout checkpoint, which is why the two holdout sums are equal.

## Exceptions

| guide | checkpoint | miss | value | cause |
|---|---|---|---|---|
| `english-1tc` | feudal | +23 s | 25 | simulator-gap |
| `english-2tc` | villagers-50 | +3 | 3 | guide-approximate |
| `abbasid-eco-wing-2tc` | feudal | -16 s | 20 | guide-approximate |
| `abbasid-eco-wing-2tc` | second-town-center | +33 s | 35 | guide-inconsistent |
| `abbasid-3-4-tc` | second-town-center | +33 s | 35 | guide-approximate |
| `abbasid-3-4-tc` | villagers-44 | -4 | 4 | guide-inconsistent |
| `abbasid-3-4-tc` | villagers-58 | -4 | 4 | guide-inconsistent |
| `abbasid-3-4-tc` | villagers-78 | -4 | 4 | guide-inconsistent |

The guides carried no exception before, so none was reset or removed. Summary: 48 enforced checkpoints, 40 within default, 8 within exception; largest Feudal miss 23 s, largest Castle miss 25 s.

## Tests run

- `npm test` at the tip: 156 files passed, 1 skipped; 5210 tests passed, 2 skipped (the live Blob tests, a listed tooling gap).
- `lib/aoe4-build-order/search/examples.test.ts` passed inside that run; no rerun was needed.
- `npx tsc --noEmit` clean; `npm run lint:dup` 0 clones in both runs; `npm run guide-check` exit 0.
- `npx next build`: compiled. It ran before the last amend, which changed only `guides.test.ts`.
- No acceptance spec was added or edited, so I ran none, and saw none of the nine known failures. No engine, rules, page or route file changed. `acceptance/aoe4-guide-check-cli.spec.ts` derives its expected exit status from the report; I read it and did not run it.
- Invariants encoded: A1 (the gather and walk numbers equal their recorded values or name their fit). A3 is relied on by the committed-summary test.

### Pre-existing tests edited

No assertion or expected value of a pre-existing test changed. `data.test.ts` and `simulate-house-gate.test.ts` lost a local helper and import the same function from `test-helpers.ts`.

### Pinned outputs

- `guides.test.ts` "keeps the build and inputs each guide was transcribed with": digest of `{ build, inputs }` per slug, from the stored guide files: english-1tc `d92e0ef4886db088`, english-2tc `58eae094bd96bbeb`, english-1tc-council-hall `44748fd19f64cc72`, abbasid-eco-wing-2tc `d54cb11d7e37a114`, abbasid-3-4-tc `d360d3ee276d9f50`.
- `summary.json`: `summarizeGuides` over the five guides on patch 17.1.12388.

## Doc claims

`docs/aoe4-build-order.md`
- "Only the guides with the role `calibration` may move a number ... pushes none of their checkpoints out of its default tolerance", "The guides with the role `holdout` tune nothing ... a change that raises their total miss is undone": the procedure of this ticket; the source format, calibration-only and 0.1 s parts are checked by `guides.test.ts:fitProblems`.
- "No number carries a fit today, because the changes the calibration guides asked for made the holdout guides worse": `rules/base.json` has no `guide fit`; fit log above.

`data/aoe4-build-order/README.md`
- "It rewrites `guides/summary.json`, which holds the patch and the guides' checkpoint counts; `npm test` fails while that file is out of date": `cli-run.ts:runGuideCheck`, `guides.test.ts` "has the committed summary".
- "The guide tests fail on a file that is not listed, a build that fails its civ's checks, any problem `compareGuide` reports, an enforced checkpoint that is not reached or is outside its tolerance, and a `summary.json` that is out of date": the tests of `guides.test.ts`.
- "A stored guide's `build` and `inputs` are pinned": the digest test.
- "a test fails on a value larger or smaller than the rounded miss": `guides.test.ts` "are each the size of their miss".
- "Remove an exception when its miss is within the default, where it is a problem": `compare.ts:unneededException`.
- The fit table and its bullets: fit log above. "No value of the base walk passed ... out of its default tolerance or leaves one unreached": round 1 rejected all 427 supported values, 96 for a checkpoint leaving its default and 331 for one unreached.
- "`unit_villager_1_eng.json` ... equal the values in `rules/base.json`, except berries at 0.66" and the other source bullets: the table of sources above.

Comments
- "Every hand-entered value under node, with its dotted path": `test-helpers.ts:handValues`.
- "A change of game numbers retunes a build; it never lowers these": `production-floors.test.ts` "%s has each of its floors, none below its limit".
- "A build changes only when its transcription was wrong, never to bring a checkpoint closer": the rule in the data README, held by the digest test.
- "A miss as an exception states it: seconds rounded up to a multiple of 5, villagers as they are": `guides.test.ts:exceptionValue`.
- "The gather and walk numbers before any was fitted to guides. Every drop-off was 0": `rules/base.json` at e73a982.
- "What is wrong with the gather and walk numbers as a record of what was fitted to guides and what was not, one line per case": `guides.test.ts:fitProblems`.

Exception reasons (`reason` in the guide files), from a probe run of each guide
- 1TC Feudal: the Abbey starts at 2:24 after 84 s short of food and gold, and takes 1:59 with three builders.
- 2TC villagers: town centers produce without a gap in the run.
- Eco Wing Feudal: `economic-wing-1` costs 100 s; the 12 villager trigger fires at 2:00.
- Eco Wing Town Center: 6 villagers plus one every 20 s is 19 at 4:35; the run has 21 at 5:00 and starts the building at 5:08.
- 3-4 TC Town Center: build time 165 s x 3 / 12 is 41 s with 10 builders; the run starts it at 5:17.
- 3-4 TC villagers: 85 s x 3 / 20 is 12.75; from 8:40 the run adds 14 and 20 villagers, as the guide does.

## Mutation checks

`at 6acc5a58b97e3b318aaf9fc6f363017c987d9d67 9d8894d1f8a27fd9`

All breaks ran in the `mutate-SGS-284` scratch, at the tip commit, provisioned with `bin/link-node-modules.sh .` (the lockfile install). Each break ran its own test alone (`vitest run <file> -t <name>`), failed with one `AssertionError` at the line given, and was reset before the next. `tree-record.py` on the task checkout gave an empty status listing and hash `6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` before and after; the two match (the first was taken at aa2ea91, before an amend that changed only GT; the tree was clean both times). GT = `lib/aoe4-build-order/guides/guides.test.ts`.

| item | break | failing line |
|---|---|---|
| `lib/aoe4-build-order/guides/guides.test.ts:187` | `lib/aoe4-build-order/guides/guides.ts:10` list 3 guides | `lib/aoe4-build-order/guides/guides.test.ts:188` |
| claim lib/aoe4-build-order/guides/guides.test.ts:187 | at least 4: `lib/aoe4-build-order/guides/guides.ts:10` list 3 guides | `lib/aoe4-build-order/guides/guides.test.ts:188` |
| claim lib/aoe4-build-order/guides/guides.test.ts:187 | at most 6: `lib/aoe4-build-order/guides/guides.ts:10` list 7 guides | `lib/aoe4-build-order/guides/guides.test.ts:189` |
| `lib/aoe4-build-order/guides/guides.test.ts:188` | `lib/aoe4-build-order/guides/guides.ts:10` list 3 guides | `lib/aoe4-build-order/guides/guides.test.ts:188` |
| `lib/aoe4-build-order/guides/guides.test.ts:189` | `lib/aoe4-build-order/guides/guides.ts:10` list 7 guides | `lib/aoe4-build-order/guides/guides.test.ts:189` |
| `lib/aoe4-build-order/guides/guides.test.ts:192` | `data/aoe4-build-order/guides/english-2tc.json:7` role holdout | `lib/aoe4-build-order/guides/guides.test.ts:199` |
| claim lib/aoe4-build-order/guides/guides.test.ts:192 | has the guide: `lib/aoe4-build-order/guides/guides.ts:10` left out of GUIDES | `lib/aoe4-build-order/guides/guides.test.ts:199` |
| claim lib/aoe4-build-order/guides/guides.test.ts:192 | from its URL: `data/aoe4-build-order/guides/english-2tc.json:4` url and build.source end in /other | `lib/aoe4-build-order/guides/guides.test.ts:199` |
| claim lib/aoe4-build-order/guides/guides.test.ts:192 | with its role: `data/aoe4-build-order/guides/english-2tc.json:7` role holdout | `lib/aoe4-build-order/guides/guides.test.ts:199` |
| `lib/aoe4-build-order/guides/guides.test.ts:193` | `data/aoe4-build-order/guides/english-2tc.json:7` role holdout; `data/aoe4-build-order/guides/english-2tc.json:4` url and build.source end in /other; `lib/aoe4-build-order/guides/guides.ts:10` left out of GUIDES | `lib/aoe4-build-order/guides/guides.test.ts:199` |
| `lib/aoe4-build-order/guides/guides.test.ts:194` | `data/aoe4-build-order/guides/english-1tc.json:8` role holdout; `data/aoe4-build-order/guides/english-1tc.json:4` url and build.source end in /other; `lib/aoe4-build-order/guides/guides.ts:10` left out of GUIDES | `lib/aoe4-build-order/guides/guides.test.ts:199` |
| `lib/aoe4-build-order/guides/guides.test.ts:195` | `data/aoe4-build-order/guides/abbasid-eco-wing-2tc.json:8` role holdout; `data/aoe4-build-order/guides/abbasid-eco-wing-2tc.json:4` url and build.source end in /other; `lib/aoe4-build-order/guides/guides.ts:10` left out of GUIDES | `lib/aoe4-build-order/guides/guides.test.ts:199` |
| `lib/aoe4-build-order/guides/guides.test.ts:196` | `data/aoe4-build-order/guides/english-1tc-council-hall.json:7` role calibration; `data/aoe4-build-order/guides/english-1tc-council-hall.json:4` url and build.source end in /other; `lib/aoe4-build-order/guides/guides.ts:10` left out of GUIDES | `lib/aoe4-build-order/guides/guides.test.ts:199` |
| `lib/aoe4-build-order/guides/guides.test.ts:197` | `data/aoe4-build-order/guides/abbasid-3-4-tc.json:7` role calibration; `data/aoe4-build-order/guides/abbasid-3-4-tc.json:4` url and build.source end in /other; `lib/aoe4-build-order/guides/guides.ts:10` left out of GUIDES | `lib/aoe4-build-order/guides/guides.test.ts:199` |
| `lib/aoe4-build-order/guides/guides.test.ts:199` | `data/aoe4-build-order/guides/english-1tc.json:4` url and build.source end in /other | `lib/aoe4-build-order/guides/guides.test.ts:199` |
| `lib/aoe4-build-order/guides/guides.test.ts:202` | `data/aoe4-build-order/guides/english-1tc-council-hall.json:7` Council Hall made calibration | `lib/aoe4-build-order/guides/guides.test.ts:203` |
| claim lib/aoe4-build-order/guides/guides.test.ts:202 | at least two: `data/aoe4-build-order/guides/english-1tc-council-hall.json:7` Council Hall made calibration | `lib/aoe4-build-order/guides/guides.test.ts:203` |
| `lib/aoe4-build-order/guides/guides.test.ts:203` | `data/aoe4-build-order/guides/english-1tc-council-hall.json:7` Council Hall made calibration | `lib/aoe4-build-order/guides/guides.test.ts:203` |
| `lib/aoe4-build-order/guides/guides.test.ts:206` | `data/aoe4-build-order/guides/abbasid-3-4-tc.json:127` both age 3 checkpoints made age 4 | `lib/aoe4-build-order/guides/guides.test.ts:207` |
| claim lib/aoe4-build-order/guides/guides.test.ts:206 | a Castle Age checkpoint: `data/aoe4-build-order/guides/abbasid-3-4-tc.json:127` both age 3 checkpoints made age 4 | `lib/aoe4-build-order/guides/guides.test.ts:207` |
| `lib/aoe4-build-order/guides/guides.test.ts:207` | `data/aoe4-build-order/guides/abbasid-3-4-tc.json:127` both age 3 checkpoints made age 4 | `lib/aoe4-build-order/guides/guides.test.ts:207` |
| `lib/aoe4-build-order/guides/guides.test.ts:211` | `data/aoe4-build-order/guides/english-2tc.json:17` first trigger count changed | `lib/aoe4-build-order/guides/guides.test.ts:212` |
| claim lib/aoe4-build-order/guides/guides.test.ts:211 | the build of each guide: `data/aoe4-build-order/guides/english-2tc.json:17` first trigger count changed; `data/aoe4-build-order/guides/english-1tc.json:17` first trigger count changed; `data/aoe4-build-order/guides/abbasid-eco-wing-2tc.json:17` first trigger count changed; `data/aoe4-build-order/guides/english-1tc-council-hall.json:17` first trigger count changed; `data/aoe4-build-order/guides/abbasid-3-4-tc.json:15` first trigger count changed | `lib/aoe4-build-order/guides/guides.test.ts:212` |
| claim lib/aoe4-build-order/guides/guides.test.ts:211 | its inputs: `data/aoe4-build-order/guides/english-1tc.json:38` autoHouses true | `lib/aoe4-build-order/guides/guides.test.ts:212` |
| `lib/aoe4-build-order/guides/guides.test.ts:212` | `data/aoe4-build-order/guides/english-2tc.json:17` first trigger count changed; `data/aoe4-build-order/guides/english-1tc.json:17` first trigger count changed; `data/aoe4-build-order/guides/abbasid-eco-wing-2tc.json:17` first trigger count changed; `data/aoe4-build-order/guides/english-1tc-council-hall.json:17` first trigger count changed; `data/aoe4-build-order/guides/abbasid-3-4-tc.json:15` first trigger count changed; `data/aoe4-build-order/guides/english-1tc.json:38` autoHouses true | `lib/aoe4-build-order/guides/guides.test.ts:212` |
| `lib/aoe4-build-order/guides/guides.test.ts:221` | `data/aoe4-build-order/guides/summary.json:6` withinDefault 39 | `lib/aoe4-build-order/guides/guides.test.ts:222` |
| claim lib/aoe4-build-order/guides/guides.test.ts:221 | equal to the committed file: `data/aoe4-build-order/guides/summary.json:6` withinDefault 39 | `lib/aoe4-build-order/guides/guides.test.ts:222` |
| claim lib/aoe4-build-order/guides/guides.test.ts:221 | on the current data: `data/aoe4-build-order/rules/base.json:31` sheep walk 4.76, summary not rewritten | `lib/aoe4-build-order/guides/guides.test.ts:222` |
| `lib/aoe4-build-order/guides/guides.test.ts:222` | `data/aoe4-build-order/guides/summary.json:6` withinDefault 39; `data/aoe4-build-order/rules/base.json:31` sheep walk 4.76, summary not rewritten | `lib/aoe4-build-order/guides/guides.test.ts:222` |
| `lib/aoe4-build-order/guides/guides.test.ts:231` | `lib/aoe4-build-order/guides/guides.test.ts:228` round down | `lib/aoe4-build-order/guides/guides.test.ts:237` |
| claim lib/aoe4-build-order/guides/guides.test.ts:231 | rounds as the row says, one break per row: `lib/aoe4-build-order/guides/guides.test.ts:228` round down; `lib/aoe4-build-order/guides/guides.test.ts:228` keep the sign; `lib/aoe4-build-order/guides/guides.test.ts:228` always the next multiple; `lib/aoe4-build-order/guides/guides.test.ts:228` round villagers to 5 too | `lib/aoe4-build-order/guides/guides.test.ts:237` |
| `lib/aoe4-build-order/guides/guides.test.ts:232` | `lib/aoe4-build-order/guides/guides.test.ts:228` round down | `lib/aoe4-build-order/guides/guides.test.ts:237` |
| `lib/aoe4-build-order/guides/guides.test.ts:233` | `lib/aoe4-build-order/guides/guides.test.ts:228` keep the sign | `lib/aoe4-build-order/guides/guides.test.ts:237` |
| `lib/aoe4-build-order/guides/guides.test.ts:234` | `lib/aoe4-build-order/guides/guides.test.ts:228` always the next multiple | `lib/aoe4-build-order/guides/guides.test.ts:237` |
| `lib/aoe4-build-order/guides/guides.test.ts:235` | `lib/aoe4-build-order/guides/guides.test.ts:228` round villagers to 5 too | `lib/aoe4-build-order/guides/guides.test.ts:237` |
| `lib/aoe4-build-order/guides/guides.test.ts:237` | `lib/aoe4-build-order/guides/guides.test.ts:228` round villagers to 5 too | `lib/aoe4-build-order/guides/guides.test.ts:237` |
| `lib/aoe4-build-order/guides/guides.test.ts:240` | `data/aoe4-build-order/guides/english-1tc.json:44` english-1tc feudal 30 | `lib/aoe4-build-order/guides/guides.test.ts:248` |
| claim lib/aoe4-build-order/guides/guides.test.ts:240 | not larger: `data/aoe4-build-order/guides/english-1tc.json:44` english-1tc feudal 30 | `lib/aoe4-build-order/guides/guides.test.ts:248` |
| claim lib/aoe4-build-order/guides/guides.test.ts:240 | not smaller: `data/aoe4-build-order/guides/english-1tc.json:44` english-1tc feudal 20 | `lib/aoe4-build-order/guides/guides.test.ts:248` |
| claim lib/aoe4-build-order/guides/guides.test.ts:240 | villager miss in whole villagers: `data/aoe4-build-order/guides/english-2tc.json:77` english-2tc villagers-50 5 | `lib/aoe4-build-order/guides/guides.test.ts:248` |
| `lib/aoe4-build-order/guides/guides.test.ts:247` | `data/aoe4-build-order/guides/abbasid-3-4-tc.json:117` every tolerance removed | `lib/aoe4-build-order/guides/guides.test.ts:247` |
| `lib/aoe4-build-order/guides/guides.test.ts:248` | `data/aoe4-build-order/guides/english-1tc.json:44` english-1tc feudal 30; `data/aoe4-build-order/guides/english-1tc.json:44` english-1tc feudal 20 | `lib/aoe4-build-order/guides/guides.test.ts:248` |
| `lib/aoe4-build-order/guides/guides.test.ts:329` | `data/aoe4-build-order/rules/base.json:291` gold camp walk 2.38, no fit source | `lib/aoe4-build-order/guides/guides.test.ts:330` |
| claim lib/aoe4-build-order/guides/guides.test.ts:329 | equal their old values: `data/aoe4-build-order/rules/base.json:291` gold camp walk 2.38, no fit source | `lib/aoe4-build-order/guides/guides.test.ts:330` |
| claim lib/aoe4-build-order/guides/guides.test.ts:329 | or say which guides: `data/aoe4-build-order/rules/base.json:376` walkSeconds source is a malformed guide fit | `lib/aoe4-build-order/guides/guides.test.ts:330` |
| `lib/aoe4-build-order/guides/guides.test.ts:330` | `data/aoe4-build-order/rules/base.json:291` gold camp walk 2.38, no fit source; `data/aoe4-build-order/rules/base.json:376` walkSeconds source is a malformed guide fit | `lib/aoe4-build-order/guides/guides.test.ts:330` |
| `lib/aoe4-build-order/guides/guides.test.ts:333` | `lib/aoe4-build-order/guides/guides.test.ts:298` need three guides | `lib/aoe4-build-order/guides/guides.test.ts:339` |
| claim lib/aoe4-build-order/guides/guides.test.ts:333 | two guides are enough: `lib/aoe4-build-order/guides/guides.test.ts:298` need three guides | `lib/aoe4-build-order/guides/guides.test.ts:339` |
| claim lib/aoe4-build-order/guides/guides.test.ts:333 | calibration guides: `lib/aoe4-build-order/guides/guides.test.ts:295` take holdout guides | `lib/aoe4-build-order/guides/guides.test.ts:339` |
| claim lib/aoe4-build-order/guides/guides.test.ts:333 | steps of 0.1 s: `lib/aoe4-build-order/guides/guides.test.ts:294` steps of 0.2 s | `lib/aoe4-build-order/guides/guides.test.ts:339` |
| `lib/aoe4-build-order/guides/guides.test.ts:339` | `lib/aoe4-build-order/guides/guides.test.ts:298` need three guides | `lib/aoe4-build-order/guides/guides.test.ts:339` |
| `lib/aoe4-build-order/guides/guides.test.ts:370` | `lib/aoe4-build-order/guides/guides.test.ts:295` any stored guide accepted; `lib/aoe4-build-order/guides/guides.test.ts:310` other places not read | `lib/aoe4-build-order/guides/guides.test.ts:370` |
| `lib/aoe4-build-order/guides/guides.test.ts:393` | `data/aoe4-build-order/guides/english-1tc.json:43` english-1tc tolerance removed | `lib/aoe4-build-order/guides/guides.test.ts:395` |
| claim lib/aoe4-build-order/guides/guides.test.ts:393 | reached: `data/aoe4-build-order/guides/english-2tc.json:47` White Tower step removed | `lib/aoe4-build-order/guides/guides.test.ts:395` |
| claim lib/aoe4-build-order/guides/guides.test.ts:393 | within its tolerance: `data/aoe4-build-order/guides/english-1tc.json:43` english-1tc tolerance removed; `data/aoe4-build-order/guides/abbasid-3-4-tc.json:125` 3-4 TC villagers-58 exception 3 | `lib/aoe4-build-order/guides/guides.test.ts:395` |
| `lib/aoe4-build-order/guides/guides.test.ts:395` | `data/aoe4-build-order/guides/english-1tc.json:43` english-1tc tolerance removed; `data/aoe4-build-order/guides/english-2tc.json:47` White Tower step removed | `lib/aoe4-build-order/guides/guides.test.ts:395` |
| `lib/aoe4-build-order/production-floors.test.ts:20` | `lib/aoe4-build-order/production-floors.ts:11` villager: 61 lowered by 1 | `lib/aoe4-build-order/production-floors.test.ts:23` |
| claim lib/aoe4-build-order/production-floors.test.ts:20 | has each of its floors: `lib/aoe4-build-order/production-floors.ts:12` crossbowman floor deleted | `lib/aoe4-build-order/production-floors.test.ts:23` |
| claim lib/aoe4-build-order/production-floors.test.ts:20 | none below its limit, ENG Spear/Longbow into MAA/Crossbow, one break per floor: `lib/aoe4-build-order/production-floors.ts:11` villager: 61 lowered by 1; `lib/aoe4-build-order/production-floors.ts:12` spearman: 8 lowered by 1; `lib/aoe4-build-order/production-floors.ts:12` longbowman: 8 lowered by 1; `lib/aoe4-build-order/production-floors.ts:12` 'man-at-arms': 21 lowered by 1; `lib/aoe4-build-order/production-floors.ts:12` crossbowman: 13 lowered by 1; `lib/aoe4-build-order/production-floors.ts:13` foodPerMinute: 780 lowered by 1 | `lib/aoe4-build-order/production-floors.test.ts:23` |
| claim lib/aoe4-build-order/production-floors.test.ts:20 | none below its limit, ENG Knight/Longbow (King's Palace), one break per floor: `lib/aoe4-build-order/production-floors.ts:16` villager: 61 lowered by 1; `lib/aoe4-build-order/production-floors.ts:17` longbowman: 36 lowered by 1; `lib/aoe4-build-order/production-floors.ts:17` knight: 23 lowered by 1; `lib/aoe4-build-order/production-floors.ts:18` foodPerMinute: 1180 lowered by 1 | `lib/aoe4-build-order/production-floors.test.ts:23` |
| claim lib/aoe4-build-order/production-floors.test.ts:20 | none below its limit, ENG 1TC, one break per floor: `lib/aoe4-build-order/production-floors.ts:21` villager: 50 lowered by 1; `lib/aoe4-build-order/production-floors.ts:22` spearman: 39 lowered by 1; `lib/aoe4-build-order/production-floors.ts:22` longbowman: 39 lowered by 1; `lib/aoe4-build-order/production-floors.ts:23` foodPerMinute: 490 lowered by 1 | `lib/aoe4-build-order/production-floors.test.ts:23` |
| claim lib/aoe4-build-order/production-floors.test.ts:20 | none below its limit, ENG 1TC Council Hall, one break per floor: `lib/aoe4-build-order/production-floors.ts:26` villager: 50 lowered by 1; `lib/aoe4-build-order/production-floors.ts:27` spearman: 60 lowered by 1; `lib/aoe4-build-order/production-floors.ts:27` longbowman: 60 lowered by 1; `lib/aoe4-build-order/production-floors.ts:28` foodPerMinute: 900 lowered by 1 | `lib/aoe4-build-order/production-floors.test.ts:23` |
| `lib/aoe4-build-order/production-floors.test.ts:23` | `lib/aoe4-build-order/production-floors.ts:11` villager: 61 lowered by 1; `lib/aoe4-build-order/production-floors.ts:12` crossbowman floor deleted | `lib/aoe4-build-order/production-floors.test.ts:23` |
| `lib/aoe4-build-order/production-floors.test.ts:26` | `lib/aoe4-build-order/production-floors.ts:33` cap 2700 | `lib/aoe4-build-order/production-floors.test.ts:27` |
| claim lib/aoe4-build-order/production-floors.test.ts:26 | no more than 2600: `lib/aoe4-build-order/production-floors.ts:33` cap 2700 | `lib/aoe4-build-order/production-floors.test.ts:27` |
| `lib/aoe4-build-order/production-floors.test.ts:27` | `lib/aoe4-build-order/production-floors.ts:33` cap 2700 | `lib/aoe4-build-order/production-floors.test.ts:27` |

The fit-source rows at GT:347 to 366 are typed `it.each<...>` and the item script does not list them, so they follow here. Each break is a working but wrong version of one rule in `fitProblems`.

| row | break | failing line |
|---|---|---|
| "may not have a source with no old value" | `lib/aoe4-build-order/guides/guides.test.ts:264` old value optional in GUIDE_FIT | `lib/aoe4-build-order/guides/guides.test.ts:370` |
| "may not have a source with no reason" | `lib/aoe4-build-order/guides/guides.test.ts:264` reason optional in GUIDE_FIT | `lib/aoe4-build-order/guides/guides.test.ts:370` |
| "may not have a fit marked as verified" | `lib/aoe4-build-order/guides/guides.test.ts:297` unverified not read | `lib/aoe4-build-order/guides/guides.test.ts:370` |
| "may not have one guide, named twice" | `lib/aoe4-build-order/guides/guides.test.ts:298` names counted, not guides | `lib/aoe4-build-order/guides/guides.test.ts:370` |
| "may not have a holdout guide" | `lib/aoe4-build-order/guides/guides.test.ts:295` any stored guide accepted | `lib/aoe4-build-order/guides/guides.test.ts:370` |
| "may not have a guide that is not stored" | `lib/aoe4-build-order/guides/guides.test.ts:299` only holdouts refused | `lib/aoe4-build-order/guides/guides.test.ts:370` |
| "may not have one and a half steps" | `lib/aoe4-build-order/guides/guides.test.ts:300` any size from half a step | `lib/aoe4-build-order/guides/guides.test.ts:370` |
| "may not have a fit that changed nothing" | `lib/aoe4-build-order/guides/guides.test.ts:300` zero steps accepted | `lib/aoe4-build-order/guides/guides.test.ts:370` |
| "may not have a changed base walk with no fit" | `lib/aoe4-build-order/guides/guides.test.ts:287` old value not compared | `lib/aoe4-build-order/guides/guides.test.ts:370` |
| "may not have a fitted capacity" | `lib/aoe4-build-order/guides/guides.test.ts:310` other places not read | `lib/aoe4-build-order/guides/guides.test.ts:370` |
| "may not have a walk fitted to the camp alone" | `lib/aoe4-build-order/guides/guides.test.ts:306` camp and Town Center not compared | `lib/aoe4-build-order/guides/guides.test.ts:370` |
| "may not have a calculator claim beside a fitted drop-off" | `lib/aoe4-build-order/guides/guides.test.ts:275` drop-off left out of rateChanged | `lib/aoe4-build-order/guides/guides.test.ts:370` |
| "may not have a calculator claim beside a fitted walk" | `lib/aoe4-build-order/guides/guides.test.ts:275` walk left out of rateChanged | `lib/aoe4-build-order/guides/guides.test.ts:370` |
| "may not have a calculator claim beside a changed raw rate" | `lib/aoe4-build-order/guides/guides.test.ts:275` rate left out of rateChanged | `lib/aoe4-build-order/guides/guides.test.ts:370` |
| "may not have a calculator claim beside a changed capacity" | `lib/aoe4-build-order/guides/guides.test.ts:275` capacity left out of rateChanged | `lib/aoe4-build-order/guides/guides.test.ts:370` |

## Invariant check

- A1: upheld. No number entered code; test constants only repeat shipped data.
- A2, A3: no engine or data change.

## Unverified assumptions added to the ticket

None.

## Defects fixed in code this ticket adds or changes

None.

## Out-of-scope findings

None new. The notes from the guide gates did not come into play, since no number changed: every step of `abbasid-3-4-tc` that has to start still does, and the English 2 TC sheep still outlast the 11:00 checkpoint.

One point for the next design rather than a defect: the calibration guides pull both ways. `english-1tc` reaches Feudal 23 s late while `english-2tc` and `abbasid-eco-wing-2tc` are on balance ahead on the checkpoints the sheep walk moves, so walk and trip seconds alone cannot satisfy them, and the sheep change that helps them starves both holdouts of food.

## Verdict
verdict: needs_review
tip: 6acc5a58b97e3b318aaf9fc6f363017c987d9d67
