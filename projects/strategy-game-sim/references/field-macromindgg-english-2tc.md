# Field reference: macromindgg.com build-order page (AoE4 Build Order Simulator)

Owner-supplied UX/UI inspiration (2026-12-14). Source: https://macromindgg.com/build-orders/english-2-tc/
(read 2026-12-14; "English 2 TC", Abbey of Kings into White Tower, patch 17.0, updated 2026-11-30).
Use it in the milestone scan's field section and as idea input for the build-order page; it is not a spec.

## What the page shows

- Header: breadcrumb, civ flag, title, stat row (rank among the civ's builds, win rate, style "Boom",
  step count, patch, update date) and a one-paragraph summary of the build's shape.
- Age and landmark cards: each age-up with its time and villager count (Feudal 4:45 at 20, Castle 10:20
  at 47); landmark chips with icon and first-step time.
- "Economy over time" stacked chart: food, wood, gold, stone, building, and all villagers, 0:00-10:00.
  Clicking a step selects the chart point and vice versa; a caption gives the snapshot at that point
  ("4:45 · 20 villagers", F/W/G/S/B counts).
- Step list: numbered rows; age-ups are their own marker rows. Each step: bold time, villager-count
  badge, a sentence with inline icons (villager, sheep, wood, house, deer, ...), then a row of
  per-resource worker counts and builders after the step.
- Core instruction: times are a guide, follow the villager count.
- In-game overlay app pitch (steps shown on top of the game, ticked off as villager count rises),
  YouTube shorts behind click-to-load facades, FAQ, matchup links, more-builds list, language switcher.

## Ideas it suggests for this app

- Per-step worker-distribution row (F/W/G/S/builders) in the step table, from the sim's `gatherers`.
- Two-way link between a step row and the chart time (click step -> chart cursor; click chart -> step).
- Summary cards for age-up time and villager count at age-up, landmark chips.
- Step triggers phrased by villager count as the primary cue (the sim already supports `at N vils`).
- Build metadata header (style, patch, source, step count).
