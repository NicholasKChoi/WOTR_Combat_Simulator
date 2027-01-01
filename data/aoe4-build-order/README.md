# AoE4 build order game data

Every game number the AoE4 build order simulator uses comes from `aoe4world/` and `rules/`. Code holds
none.

| file | contents |
|---|---|
| `aoe4world/english.json` | English entries (`civs` includes `en`) from [aoe4world/data](https://github.com/aoe4world/data), verbatim, plus `source`; on patch `17.1.12388`, `aoe4world/data` commit `4152ba70`. The refresh to this patch changes no result the prebuilt builds produce |
| `aoe4world/abbasid.json` | Abbasid entries (`civs` includes `ab`) from the same upstream, verbatim, with the same `source` as `english.json`: one refresh run writes both files at one commit and patch |
| `rules/base.json` | civ-agnostic hand-entered values: gather nodes, builder scaling, max population, task-switch walk |
| `rules/english.json` | English hand-entered values: starting state, supply, overlay effects, upgrade targets |
| `rules/abbasid.json` | Abbasid hand-entered values: starting state, supply, two civ overlay effects (the berry gather rate and carry capacity bonuses), an upgrade target for each of its 13 upgrades, `entryAgeOverrides`, `techEffectOverrides` (Fertile Crescent and Agriculture), `forbiddenNodes`, `techRequires`, `researchGrants`, `goldenAge` and `orchardFood` |
| `refresh-snapshot.mjs` | rewrites `aoe4world/<civ>.json` for every civ in `CIV_CODES`, or exits 1 and writes nothing when any of those civs has a cost key outside the allowed list or no entries; not imported by the app |
| `snapshot-source.mjs` | upstream repo, the four kinds, the upstream code of each civ (`CIV_CODES`), the per-civ filter (`filterCiv`), the fetch helper and the allowed cost keys (`SNAPSHOT_COST_KEYS`, with `unknownCostKeys` to find the others) that `refresh-snapshot.mjs` and `check-freshness.mjs` share; not imported by the app |
| `check-freshness.mjs` | read-only comparison of every `aoe4world/<civ>.json` with the latest `aoe4world/data` commit; not imported by the app |
| `builds/<slug>.json` | user-authored prebuilt `BuildOrder`s (paste-representable, each with a `source`); not game data and not patch-labeled |
| `guides/<slug>.json` | published build guides the simulator is compared with: a transcribed `BuildOrder`, the guide's checkpoints and its own patch label. Not game data, and not offered on the page |
| `search/<slug>.search.txt` | build-search templates the runner and the example tests read: paste text with holes and `#search` directives. They hold hand-tuned build parameters (villager counts, times, loop counts), not game data, so every game number still comes from `aoe4world/` and `rules/` |

## Checking for staleness

`node data/aoe4-build-order/check-freshness.mjs` resolves the latest commit of the snapshot's `source.repo`,
fetches the four kinds once at that commit, keeps each civ's entries (`CIV_CODES` gives the upstream code), and
compares them with that civ's `aoe4world/<civ>.json` kind by kind. Entry content and order count; `source` is
ignored. Commits that change no entry of a civ do not make its snapshot stale. It writes nothing. The workflow `.github/workflows/aoe4-data-freshness.yml` runs it weekly and
on manual dispatch. Exit codes:

The exit code is the worst over the civs and upstream: 2 beats 1 beats 0.

- 0: every civ is fresh.
- 1: at least one civ is stale; the output names each stale civ with its pinned and latest commits and the kinds that differ. Refresh the snapshots below.
- 2: upstream could not be reached or answered with an error; the snapshots' state is unknown, even when one is stale. Rerun later.

## Refreshing the snapshot

1. Pick a commit of `aoe4world/data` (usually the latest on `main`) and note its full 40-character sha.
2. Find the game patch that was live when that commit was made. The upstream files carry no patch, so use
   the official patch notes (https://www.ageofempires.com/news/) and keep the URL that names the patch.
3. Run `node data/aoe4-build-order/refresh-snapshot.mjs <sha> <patch> <patch-notes-url>`. It fetches
   `units`, `buildings`, `technologies` and `upgrades` `all.json` at that commit, keeps, for every civ in
   `CIV_CODES`, the entries whose `civs` contains that civ's code (all fields, upstream order), and writes each
   civ's `aoe4world/<civ>.json` with one `source` block shared by every file:
   `repo`, `commit`, `committedAt` (from the GitHub API), `fetchedAt` (now), `patch`, `patchSource`.
   Every check runs before any write, so either every file is written or none is. Existing files are
   overwritten, never merged. Exit codes: 0 written; 1 usage error, a civ with no entries (it prints
   `no entries for civ "<code>"`), or an entry of a civ in `CIV_CODES` with a cost key outside
   `SNAPSHOT_COST_KEYS` (food, wood, gold, stone, total, popcap, time). In the last case it prints one
   `unknown cost key <key> on <civ> <kind> <id>` line per hit. Teach the simulator the new key, add it to
   `SNAPSHOT_COST_KEYS` and `entrySchema.costs`, then rerun. A civ stays on the patch of the other: there is
   no way to refresh one civ alone.
4. Check each kind is complete and verbatim, for each civ (`<code>` is `en` or `ab`, `<civ>` is `english` or `abbasid`):

   ```sh
   curl -s https://raw.githubusercontent.com/aoe4world/data/<sha>/<kind>/all.json \
     | jq -S '[.data[]|select(.civs|index("<code>"))]' | diff - <(jq -S .<kind> data/aoe4-build-order/aoe4world/<civ>.json)
   ```

5. Run `npm test`. The data test fails on a cost key outside `SNAPSHOT_COST_KEYS`, and the data acceptance test fails when
   `abbasid.json`'s `source` differs from `english.json`'s in any field. The drift guard fails if an English technology uses an effect property that is
   neither supported nor ignored; classify it in `lib/aoe4-build-order/effects.ts` before committing.
   The reference tests fail if a rules file names an id the new snapshot no longer has.
   Each refresh also updates the patch and commit in the `aoe4world/english.json` row of the table above,
   the exact `source.patch` and `source.commit` pins in `lib/aoe4-build-order/data.acceptance.test.ts`, and
   the change list and its preconditions in `lib/aoe4-build-order/snapshot-change.test.ts`, which the refresh
   replaces with its own changes to fields a reader consumes.
   A refresh to another patch also re-derives the saved-build examples in `docs/api/openapi.json`, which the
   OpenAPI example tests in `lib/aoe4-build-order/saved-builds.test.ts` flag: every example `dataPatch` becomes
   the new patch, the `saved` record's `id` and the `created` and `exists` ids and paths become `savedBuildId` of
   that record without its `id`, and the `recordTooLarge` 413 byte counts become what `checkSaveBuildRequest`
   reports for the test's oversized request.
6. Run `npm run guide-check -- --write`. It rewrites `guides/summary.json`, which holds the patch and the guides'
   checkpoint counts; `npm test` fails while that file is out of date. A refresh can also move a guide's miss: reset the
   exceptions as described under Guides, then run the command again.

## Prebuilt builds

Each file in `builds/` is one `BuildOrder` the page offers in its prebuilt list, and one import line in
`lib/aoe4-build-order/builds.ts`. Every number is a non-negative integer, so the build re-parses from its
paste text unchanged. Ids are aoe4world `baseId`s. A guide step the paste grammar cannot express is left out,
never approximated, and is listed under its build below. Every English build meets a bar in the simulation, at default
inputs with depletion on: at 1200 s and at 3600 s no step is waiting, every non-reaction step has started, and
a reaction that is not reached is only waiting for its trigger; at both horizons every gold deposit that has
run out has a `move all` reaction from it that starts at the run-out instant, and no gold warning is a
`warning`. A farm holds one villager (the engine enforces it), so each build times its `build farm` steps so
that every villager sent to `farm` finds a built farm, and at 1200 s, 1800 s and 3600 s the run has no
`farm-idle` warning. Each English build also meets production floors and a floating cap at 1200 s (villager and unit
counts, a food rate, and a ceiling on each floating resource), set in
`lib/aoe4-build-order/production-floors.ts` and checked in `lib/aoe4-build-order/builds.test.ts`, so a build
that starves its production or leaves its economy unspent fails. A guide step that would break a bar is left
out and listed under its build with its reason. The Abbasid builds meet their own bars instead, by rule, on
Abbasid data at default inputs. The Dark Age opening, at a Dark Age horizon: every non-reaction step starts, no
step is waiting or stuck, and the age does not change. The Eco Wing 2TC, at a horizon past its second Town
Center: every non-reaction step starts, no step is waiting or stuck, and its Economic Wing research is the step
that reaches Feudal, within 15 s of the guide's Feudal time and within 1 villager of the guide's villager count
at that time (the reference check in `lib/aoe4-build-order/builds.test.ts`). Entries describe what each build file does and why; measured
results (run-out times, when a step fires, warnings' times) are not listed because they change whenever the
engine or the build is tuned, and the page shows them for any run.

- `english-1tc` "ENG 1TC", https://aoe4guides.com/builds/reinDv5vkVX6KUny571E (English, Season 13).
  Villager production is continuous from the start, following the guide's villager counts. Omitted:
  - 0:40 "termina [house] después a [mining camp][gold]" (a second villager finishes the house): no action
    adds a builder to a building already under construction. The rest of the step, going to gold at a
    mining camp, is the `build mining-camp from gold` step.
  - No step was removed for not completing.

  Transcription choices: the 0:20 villager rallies to gold (`start -> gold`) because it builds the house
  and then goes to gold; "x4 a [sheep]" at 1:00 is a rally to sheep, which holds until the 2:20 rally to
  wood; the abbey builders return to sheep and, at 4:00, build the mill and the three farms from there;
  the 5:00 builders and the 6:00 blacksmith builder come from wood; the 5:15 military production is
  continuous because the guide gives no count.

  Added after the guide (every one carries a `time` trigger of 420 s, the trigger of the guide's
  `steeled-arrow` research): two more barracks and three more archery ranges, ten `build farm` steps from
  wood, and a second `produce spearman` and `produce longbowman`. Each farm step turns a wood gatherer into
  a farmer (a farm is paid from wood, and a farm holds one villager), and the extra buildings spend the farmed
  food and part of the wood on spearmen and longbowmen. A `produce` step orders only the
  buildings that exist when it starts, so the second pair of `produce` steps sits after the buildings and
  covers them. The gold reaction stays the first reaction step, followed by one for the starting sheep:
  `whenever sheep runs out move all sheep to wood` moves the sheep gatherers to wood, so no villager is idle
  at the sheep run-out and none waits for a farm.

- `english-spear-longbow-maa-crossbow` "ENG Spear/Longbow into MAA/Crossbow", hand-authored for this
  simulator (no guide). Feudal through the Council Hall, spearmen and longbowmen from barracks and archery
  ranges, Castle through the King's Palace, then men-at-arms and crossbowmen. Villager production is
  continuous from the Town Center, whose `produce villager` step is not capped and keeps making villagers
  past the population cap, and, once built, from the King's Palace, whose default order stops at the
  simulator's 100-villager target. A blacksmith at 950 s researches the four Feudal attack and armor
  upgrades, one after the other. No rally sends villagers to gold after 700 s, so the villagers made past the
  population cap go to wood and never reach a gold deposit that has run out; the gold gatherers placed by
  700 s run `gold`, `gold#2` and `gold#3` out at about 20, 32 and 44 minutes. Omitted: the Castle blacksmith upgrades `wedge-rivets`, `balanced-projectiles`,
  `decarbonization` and `insulated-helm`. A research waits for a free blacksmith and holds back every later
  step while it waits, so four more 60 s researches would leave the last steps unstarted at 1200 s.

  Transcription choices: the `man-at-arms` step carries a `time` trigger of 681 s, the whole second after the
  King's Palace completes, because men-at-arms are a Feudal unit and would otherwise start before Castle;
  `crossbowman` is a Castle unit and waits on its age. Both steps sit before the rally at 700 s so that step
  order does not hold them back, and they replace the spearman and longbowman orders on the barracks and range
  they name. The trigger is hard-coded, so re-check it when an earlier step changes. The King's Palace is a
  villager producer, so a `rally` step sends its villagers to wood. The Town Center rallies to sheep until
  20 s, to gold from 130 s to 200 s and from 560 s to 700 s, and to wood otherwise. The build has three gold
  reactions: `gold` and `gold#2` move all gatherers to the next deposit, and `gold#3` moves them to wood.

  Farms: every farmer gets a farm of its own from a `build farm` step. The mill builder and the three farm
  builders at the mill come from sheep, and a fourth `build farm` step from sheep (returning to sheep) gives
  the mill builder a farm; every later `build farm` step takes a wood gatherer and puts it on the new farm. No
  rally sends a villager to `farm`, so the Town Center and King's Palace keep sending new villagers to wood
  (and the Town Center, at the times above, to gold). The farms are paid from the wood those gatherers cut:
  four at the mill, three at 210 s, four at 320 s, four at 380 s (before Castle), then groups at 740, 870, 890
  and 900 s that grow the food the Castle army needs.

  Production: two barracks (right after the Council Hall starts) and three archery ranges (after Feudal) run
  spearmen and longbowmen. At Castle the men-at-arms order replaces the spearman order on both barracks and
  the crossbowman order replaces the longbowman order on the first range only, so the other two ranges keep
  making longbowmen from the wood the economy gathers. At 700 s five more barracks and two more ranges are
  built from wood, and the `produce` steps at 790 s give them men-at-arms and crossbowmen by `instance` (a
  step that names an instance waits until that instance is built). The extra buildings and farms are there so
  the economy's food, wood and gold are spent on units instead of floating.

- `english-knight-longbow` "ENG Knight/Longbow (King's Palace)", `hand-authored for this simulator` (English).
  The opening is the ENG 1TC economy, with Feudal reached through `abbey-of-kings` (the same landmark as ENG
  1TC, so the first five minutes are the already-tuned opening) and Castle through `build kings-palace`. The
  5:30 rally to gold waits behind the 5:15 farm block, so it fires after 5:30 and new villagers go to gold
  then, so the King's Palace's 600 gold is paid without moving gatherers; once the palace starts, new villagers
  go to wood (the 12:00 rally to wood repeats it). The King's Palace is rallied to wood. Three stables and two archery ranges;
  the second `produce longbowman` step comes after the second range is built, because a `produce` step only
  orders the producers that exist when it starts. Explicit `build house` steps come early and in a block just
  before the King's Palace. Auto-houses plan from the start as well, so the explicit houses add supply on top
  of them.
  Farms are added in blocks of four at 10:00, 14:00, 16:00 and 18:00 (`time` 600, 840, 960 and 1080), each
  built by wood gatherers who farm them; the 10:00 block sits after the third stable and the 10:34 pair in the
  list, so it waits for both of them to start. Smaller groups of wood-and-return farms come at `time` 563
  (four) and 634 (two); the farm at `time` 740 (one) and the group at 942 (four) are built by wood gatherers
  who farm them. The groups are placed ahead of the villagers the sheep reaction sends to farm, so each of
  them finds a built farm. The four
  blacksmith techs (`steeled-arrow`, `fitted-leatherwork`, `bloomery`, `iron-undermesh`) come after
  `build kings-palace` in the list, so they queue behind the landmark instead of taking its gold first;
  `veteran-longbowmen` and the Castle blacksmith techs (`balanced-projectiles`, `wedge-rivets`,
  `decarbonization`, `insulated-helm`) follow `produce knight`. Gold: 5 deposits (`gold` to `gold#5`) run out
  by 3600 s; each has a `whenever <ref> runs out move all <ref> to <next>` reaction at the end of the list,
  and `gold#5` moves to `wood`. The five gold reactions are followed by one for the starting sheep:
  `whenever sheep runs out move all sheep to farm` moves the sheep gatherers to the farms, so no villager is
  idle through 1800 s. Omitted: none.

- `english-1tc-council-hall` "ENG 1TC Council Hall", https://www.aoeivbuilds.com/build_orders/259 ("eng 1 tc",
  English, aoeivbuilds.com, no author listed). The guide covers the first 7:30: villager production is
  continuous, two farms from sheep at the start, new villagers rally to gold from the 7th villager (who builds
  the mining camp at the 8th) and to wood from the 10th, Feudal at 2:30 with three sheep builders, then the
  lumber camp, mill, a farm, wheelbarrow, two longbowmen from the landmark at 4:29, a barracks,
  `double-broadax`, continuous longbowmen and spearmen from 6:30, and farms at 7:00 and 7:30. Omitted:
  - The guide's "push" and "attack" notes: the simulator has no combat or unit movement.
  - Houses: the guide lists them as "keep building houses"; auto-houses cover supply.

  Transcription choices: the guide names a Feudal landmark only by its units, so it is `council-hall` (the
  English landmark that produces longbowmen); the 2:30 Council Hall builders come from sheep and return to
  sheep; the villager splits the guide lists at each time are approximate, set by rallies rather than moves;
  `horticulture` is added at Feudal for the farms; the guide's Castle tech `fertilization` is kept and
  reached through an added `the-white-tower`; the order of the added blacksmith techs against the
  farms is chosen so the build keeps its production floors and floating-resource cap.

  Added after the guide (from 7:30 on): three more wood-to-farm farms at 450 s; at 600 s an archery range, a
  second barracks, four farms and continuous longbowmen and spearmen from them; at 660 s a blacksmith with
  `steeled-arrow`; at 690 s a mining camp at `gold#3` and eight wood gatherers moved there, then
  `iron-undermesh`; at 780 s `the-white-tower` (four builders from wood) for Castle, then `bloomery` and
  `fitted-leatherwork`; at 900 s five farms built from wood (returning to wood) for the sheep gatherers, then
  `fertilization`, `veteran-longbowmen`, `veteran-spearmen` and the Castle blacksmith tech `decarbonization`,
  then `lumber-preservation`, `textiles`, `specialized-pick` and two more wood-to-farm farms, then the Castle
  blacksmith techs `insulated-helm`, `balanced-projectiles` and `wedge-rivets`. Past the population cap these techs and the
  continuous longbowman and spearman production, which goes on past the cap, spend part of the economy's
  income, and the rest floats. The gold reaction `gold` to `gold#2` is the first reaction step;
  `gold#3`, `gold#4` and `gold#5` each move to the next deposit, `gold#5` to wood, and the last reaction moves
  the sheep gatherers to the farms built at 900 s.

- `abbasid-dark-age` "Abbasid Dark Age opening", hand-written from the Abbasid game data (no guide
  was transcribed, so the `source` says so). A Dark Age opening that builds the
  House of Wisdom at 0:00 and ends before any wing. Villager production is continuous from the Capital Town
  Center. The steps, in order: the House of Wisdom (`time` trigger 0, two builders from sheep, who return to
  sheep), a house from sheep, a mill from sheep whose builder then gathers berries, a rally of new villagers
  to wood from the 10th villager, and a lumber camp from wood. The House of Wisdom is built without
  advancing the age: the snapshot gives it age 2 but no `age2_landmark1` class, so `rules/abbasid.json`
  sets its entry age to 1 (`entryAgeOverrides`) and `isLandmark` is false for it, so completing it fires no
  age-up. The mill is the first, so its orchard adds `orchardFood` to the berry stock. The build stays below
  the first Golden Age tier. Omitted: any wing and other research, so the build stays in the Dark Age. Hand-written values: every step, its
  trigger and its builder count are chosen so that every non-reaction step starts and none is stuck on Abbasid
  data in the Dark Age; the 10-villager wood rally and the single house are an arbitrary reasonable opening,
  not taken from a guide.

- `abbasid-eco-wing-2tc` "Abbasid Eco Wing 2TC", https://aoe4guides.com/builds/IChzRjEYxp0swT1dkdFM (Abbasid,
  Season 11, written before patch 17.x). Follows the guide to the second Town Center. Villager production is
  continuous from the Capital Town Center. The start puts five villagers on berries and one on sheep. The
  steps, in order: the House of Wisdom at 0:00 (one builder from sheep, who returns to sheep), a house from
  berries, a mill from berries, a rally to gold at 0:20 and a mining camp with two builders from gold, a rally to
  sheep at 1:00, the `economic-wing` research at 2:10, five sheep villagers moved to wood at 2:12 and a rally to
  stone, a mining camp and a house from stone, `fertile-crescent` and `fresh-foodstuffs`, a rally to wood at 18
  villagers, and the second Town Center at 4:35 with six builders from stone, who return to wood. The guide's
  times, villager counts and builder counts are the build's trigger and builder values; no value is tuned toward
  the reference. Reaching Feudal is not a step: the Economic Wing research advances the age on completion, and
  the Fertile Crescent research waits for that wing. The build is checked against the guide's Feudal time and
  villager count within a tolerance of 15 s and 1 villager; this entry lists no measured result. Not expressed
  or omitted:
  - the guide's per-minute villager counts and food/wood/gold/stone splits: they are results of the steps, not
    steps, so the build states only the rallies and moves that produce them;
  - "until 6 are there" for the stone rally: the build rallies to stone from the Economic Wing click until the
    rally to wood at 18 villagers, which is the guide's next rally;
  - the guide's 5 villagers on wood at 2:12 are the `move 5 sheep to wood` at 2:12, and the guide's wood count at
    4:35 is not a step.

  Transcription choices: every step the guide dates uses a `time` trigger (0, 20, 60, 130, 132 and 275 s); the
  rally to wood uses the guide's 18 villagers; the Fertile Crescent and Fresh Foodstuffs steps carry no trigger,
  so they start when Feudal arrives. The mill after the house is an approved addition that is not in the guide's
  step list: the Abbasid data researches Fresh Foodstuffs at a mill, so without one that step and the second
  Town Center never start. Its position right after the house is the owner's choice, not the guide's. Omitted techs: every economy tech after Fresh Foodstuffs, and the Agriculture and Improved
  Processing the Economic Wing makes available.

## Guides

Each file in `guides/` is one published guide, and one import in `lib/aoe4-build-order/guides/guides.ts`.
`guideFileSchema` in `lib/aoe4-build-order/guides/guide-schema.ts` defines its fields and rejects unknown ones, and
`compareGuide` in `compare.ts` runs the build and measures each checkpoint. A guide's build is separate from a prebuilt
build of the same guide, which may have added steps and guide times as triggers.

The simulator follows the stored guides this closely: each enforced checkpoint is held to its default limit or a recorded
exception, both described below. The guides are run on the game data patch that `guides/summary.json` records, whatever
patch each guide was written for. The simulator is not checked against real games. The page's help dialog reads that
file.

To add a guide:

1. Write `guides/<slug>.json`. `slug` is the file name, `url` is the page a person opens and is also `build.source`,
   `patch` is the guide's own label and `readAt` the day you read it. `role` is `calibration` when numbers may be tuned
   to the guide, or `holdout` when it only checks them.
2. Transcribe every step of the guide, and stop where it stops.
   - Trigger a step on the guide's villager count. Use a guide time only when it gives no count.
   - Give the step that causes a checkpoint no trigger, or a villager or bank trigger.
   - Follow the guide's words when the simulator disagrees, and never adjust the build to bring a checkpoint closer.
   - List a step the format cannot express in `notExpressed`, and a choice that differs from the guide's words in `choices`.
   - Set `inputs.autoHouses` to `false` when the guide lists its houses.
3. List at least four checkpoints in order of time, exactly one of them the Feudal age (`age` 2). `instance` of a
   `building` checkpoint counts only the buildings the build's own steps make, in time order, so a second Town Center is
   `town-center` instance 1.
4. Keep the guide's clock out of the times it is compared with. `compareGuide` reports a problem when:
   - a `time` trigger equals the `at` of any checkpoint;
   - a step that causes an `age`, `building`, `tech` or `unit` checkpoint has a `time` trigger;
   - such a step starts no later than a `time` trigger on a step before it in the list.
5. Add the import to `guides.ts`, pin the digest of the guide's `build` and `inputs` in
   `lib/aoe4-build-order/guides/guides.test.ts`, run `npm run guide-check -- --write` and run `npm test`. The guide tests
   fail on a file that is not listed, a build that fails its civ's checks, any problem `compareGuide` reports, an enforced
   checkpoint that is not reached or is outside its tolerance, and a `summary.json` that is out of date.

A stored guide's `build` and `inputs` are pinned. They change only to correct a transcription, citing the line of the
guide it got wrong, and never because a checkpoint misses.

The default tolerance is 15 s or 1 villager up to and including the guide's Feudal time, and 30 s or 2 villagers after it.
A checkpoint that misses by more may have a `tolerance` exception: a `value` (the miss rounded up to the next 5 s or whole
villager), a `cause` and a `reason`. Exceptions are set once the game numbers are final; only the causes `older-patch`,
`guide-inconsistent` and `not-expressible` may be set with a new guide. When a change to the data or the engine moves a
miss, reset the `value` of its exception the same way, because a test fails on a value larger or smaller than the rounded
miss. Remove an exception when its miss is within the default, where it is a problem. None covers a checkpoint the run never
reaches. `banked` checkpoints are reported only and take no exception.

### Fitting the walk and trip numbers

`walkSeconds` and each node's trip walk and drop-off seconds are the only numbers that may be fitted to guides.
[Calibration and cross-check](../../docs/aoe4-build-order.md#data-sources) in the model doc has the rules. A fitted
number's `source` reads `guide fit <date>, patch <patch>: <slug>, <slug>; was <old value>; <reason>`, which the guide tests
check.

No number is fitted. The fit of 2027-01-01, on patch 17.1.12388, tried every step of 0.1 s of every candidate. The total
miss of a set of guides is the sum of each enforced checkpoint's miss divided by its default tolerance:

| guides | before | with the sheep walk at 4.76 s | with the gold walk at 2.38 s too |
|---|---|---|---|
| calibration | 13.17 | 12.27 | 11.03 |
| holdout | 15.03 | 28.53 | 28.53 |

- The sheep walk (2.86 s) went up first, on `english-2tc` and `abbasid-eco-wing-2tc`, which on balance run ahead
  of their guides on the checkpoints it moves.
- The gold walk (2.88 s) then went down, on `english-1tc` and `english-2tc`, which on balance run
  behind on the checkpoints it moves.
- No third change lowered the calibration total.
- The holdout guides got worse with both changes and with the first one alone, so both were undone. Nothing else is tried
  because of a holdout result.
- No value of the base walk passed: each one that two calibration guides support pushes a checkpoint out of its default
  tolerance or leaves one unreached.
- The walk and drop-off of berries, deer, boar, farms, wood and stone have no value that two calibration guides support.
- No drop-off value of sheep or gold gave a lower total than the walk kept in the same round.

## Search templates

Each file in `search/` is a build-search template. Its `= v` start values transcribe a public guide build, so
the search begins at the guide's build and looks for a better one; the start values are not the best point a
hand search found. Measured results (a search best, a score, a Feudal time) are not listed because they change
whenever the engine or a template is tuned.

- `english-1tc-council-hall.search.txt`, https://www.aoeivbuilds.com/build_orders/259, the same guide as
  `builds/english-1tc-council-hall.json`. Start `F 7, W 18, B 240, R 6, farms 4, barracks 1`: `F 7` is the
  guide's rally to gold after 7 villagers (the mining camp at 8 and the rally to wood at 10 follow from it),
  and the guide has no villager count for the farm batch, the barracks, the rebalance or the tail, so those
  holes start at the hand search's values. Not expressed: the guide's push and attack notes and houses (as in
  the prebuilt build), and the guide's Castle tech `fertilization`.
- `english-2tc-abbey.search.txt`, https://macromindgg.com/build-orders/english-2-tc (Patch 17.0, updated
  30 Nov 2026). Start `F 10, S 4, D 8, B 420, W 14, R 6, farms 6, barracks 1, R2 4`: `F 10` puts the first
  stone villager at the guide's 13th, `S 4` and `D 8` are the guide's four stone miners and eight villagers
  placing the second Town Center on the deer, `B 420` is the nearest list value to the barracks at 7:15, and
  the mill, the rebalance moves and the tail are not in the guide, so `W`, `R`, `farms`, `barracks` and `R2`
  start at the hand search's values. The stone miners are one rallied villager plus `S-1` moved from sheep,
  as in the guide. Not expressed:
  - the 3 sheep villagers moved to wood at 3:00 (a fixed count on top of `S-1` could leave too few sheep
    villagers at low `F`, and the move would then wait to the end of the run);
  - the Abbey builders going to wood at 4:45 rather than back to gold, since the body has no later step
    that puts villagers on gold;
  - the stone miners leaving at 4:50 (the template moves them to wood at 300 banked stone);
  - villagers 21 to 24 to food and the 8 villagers sent to gold from 6:10;
  - the farm ring when the deer runs out;
  - The White Tower and Castle Age.

## Writing a good build

Guidance for authoring a build, prebuilt or shared. Unlike the bar under Prebuilt builds, it is not checked by
a test: it is the target to tune toward. A good build ends its run in a steady state, where production spends
roughly what the economy gathers, resource by resource.

- **End with little floating.** At the run's last sample (1200 s by default), aim for each resource's float
  under about 500, well inside the 2600 cap the tests enforce on English prebuilt builds. Over the last two to three minutes, each
  resource's gather rate and spend rate should roughly match, and no float should be climbing.
- **Plan for production past the population cap.** The simulator has no combat, so no unit dies. Once
  `populationCapReachedAt` is set and supply is at the cap, `produce` steps and continuous orders skip the supply check, and the units
  past 200 stand in for the combat losses the simulator does not model. Supply and auto-houses still stop at
  the cap. Keep enough production running past the cap to spend the income, or it floats.
- **Give every resource a sink.** Castle units like the man-at-arms, crossbowman and knight cost no wood. Once
  the last farms and buildings are paid, wood gatherers only float, so move them to the resource production
  is short of (usually gold or food). Gatherers on a resource with no consumer are wasted.
- **Time gold to its use.** Mine gold when something will spend it: a landmark, a technology or a gold unit.
  Gold gathered for a Castle army before Castle floats while production waits on the age. Research pending
  Feudal blacksmith and economy technologies as soon as their building is up, so that gold is spent.
- **Build enough production to spend the income.** Add producers until production can use more of each
  resource than the economy gathers, so the economy, not idle buildings, sets the pace. A `produce` step
  covers only the instances that exist when it starts, so add one after each new production building.
- **Check the run's table, not just the end.** Read float, gather rate and spend rate per minute, and step
  waits. A step waiting on `resources` shows what is short; a float that keeps rising shows what is over.

### Improving on a build you play

To make a build you already play better, search for builds that are never worse than it at any point and
better somewhere: curve dominance, with your build as the reference. A build that passes is a pure efficiency
gain, since it gives up nothing at any timing.

1. **Calibrate first.** Simulate your build and compare it with a replay of yours: age-up times, villager count
   at 5 and 10 minutes, and the first military unit out. If the simulated build is, say, 15 s faster than you
   play it, a gain the search finds may only be the simulator's optimism. Close that gap (with `walkSeconds`,
   triggers and step order) before you trust a result.
2. **Record the reference's curves** on a fixed grid, such as every 10 s to 1200 s: cumulative military spend,
   villager count (a proxy for the economy), resources banked and the age-up times.
3. **Make "never behind" a constraint, not a score.** A candidate is behind when its military spend falls below
   the reference's at any grid time, or it reaches an age later. A candidate that is never behind is feasible;
   among the rest, prefer the smallest shortfall. Score the feasible ones by their gain (the area between their
   military spend curve and the reference's), with average float over the middle of the game as a second goal.
   Every feasible build that is best on both beats your build outright.

What it finds, and what it does not:

- Strict dominance at every grid time is a high bar. It finds free efficiencies: a tighter production queue,
  better gatherer allocation, less idle Town Center time, a house placed early enough that production is never
  supply blocked.
- It does not find strategic alternatives. One more villager usually means slightly less army at 7:00 and more
  at 12:00, so it fails "never behind" even when it is better overall. To loosen it, allow a tolerance (behind
  by up to, say, 100 resources or 5 s), or require "never behind" only in a protected window, such as the time a
  typical Feudal rush lands, and let the curve dip outside it.
- Distrust a large gain. Ask what the found build does that you would not do in a game. The larger the gain
  over a calibrated reference, the likelier it relies on something the simulator gets wrong, such as perfect
  walk times or no reaction delay.

The build search (`docs/aoe4-build-order-search.md`) has no reference-build constraint yet. Today it gets
partway: `#search age <n> by <m:ss>` with the reference's age-up times keeps candidates from aging up later,
and `#search score military at ...` with times on the grid rewards spend at those times, but a candidate can
still fall behind at one time and make it up at another.

## Hand-entered values

Each hand-entered leaf is a `HandValue`: `{ "value": ..., "source": "...", "unverified": true }`.
`source` names where the number came from (page, section, date read, patch if stated), which guides it was fitted to,
or says plainly that there is none. `unverified` is `false` only for a value someone checked in the current game or a cited page
confirms, with `source` naming who or which page (and section) and when. Overlay effects in
`data/aoe4-build-order/rules/english.json` use the aoe4world `effects` schema
plus `grantedBy`, an optional `condition`, `source` and `unverified`.

`entryAgeOverrides` in a civ's rules file maps a baseId to the age every entry of that baseId reports, where
upstream's age is wrong. The loader applies it to a copy of each entry, in both `byId` and `byBaseId`, so the
snapshot file keeps the upstream age; a key that names no baseId in the snapshot is a load error. Abbasid sets
`house-of-wisdom` to age 1: upstream lists `house-of-wisdom-2` at age 2, but the building is built in the Dark Age.
A refresh that corrects the age upstream makes the data test for the override fail, so the override is revisited.

`forbiddenNodes` in a civ's rules file is a hand value (`value`, `source`, `unverified`) listing gather node ids the civ's villagers cannot gather; an id that is not a gather node fails the file schema, and the field is absent for English. Abbasid lists `boar`: a build order naming it in a node position is an `unavailable-node` validation issue, and the step and start pickers leave it out.

`techEffectOverrides` in a civ's rules file maps a technology entry id to the effect rows that replace its
upstream `effects`, where upstream codes them wrong. Each row is an aoe4world effect with a required `select`,
plus its own `source` and `unverified`. The loader replaces the effects on a copy of the entry, in both `byId`
and `byBaseId`, so the snapshot file keeps the upstream effects; an id that names no snapshot entry, or names
one that is not a technology, is a load error. Abbasid replaces `fertile-crescent-2` (upstream: `foodCost`
x0.7 on buildings that cost wood) with `woodCost` x0.7 on house, mill, lumber camp, mining camp, dock and
town center, plus `stoneCost` x0.7 on the town center alone (the discount takes 30% of its stone as well as its wood), and `agriculture-3` (upstream: `foodGatherRate` x1.15, which raises every food node) with
`farmGatherRate` x1.15 on the villager, which only the farm node reads.

`techRequires` maps a tech baseId to the baseId of the tech that must be researched first; a `research` step
of the tech waits on it, reserving nothing. Abbasid gates each House of Wisdom wing's three techs behind that
wing, as each wing's snapshot description lists them. `researchGrants` maps a tech entry id (one tier, such as
`military-wing-2`) to the units, by unit baseId and count, that spawn at the House of Wisdom instance at the
instant that entry's research completes; Abbasid has a row for each Military Wing tier, the tier 4 row
unverified. A `techRequires` key or value that is no technology baseId (`techRequires: unknown tech "<id>"`),
a `researchGrants` key that is no entry id (`researchGrants: unknown entry "<id>"`) and a granted baseId that
is no unit (`researchGrants: unknown unit "<id>"`) are load errors; the schema rejects a count that is not an
integer of at least 1.

`goldenAge` and `orchardFood` in `rules/abbasid.json` hold the Abbasid Golden Age and orchard numbers that the
Abbasid civ rules read. `goldenAge` is one object, not a `HandValue`, so it carries `source` and `unverified`
itself: `countClass` (the snapshot class a building needs to count, `golden_age_tier_1_building_abb`), `tiers`
(each the `buildings` count that reaches it, with an optional `gatherRate` and `constructionRate`), `boostedBy`
(the Administration Wing) and `boost`. `orchardFood` is the food the first mill adds to the berry stock. The
schema rejects tiers not strictly ascending by `buildings`, a `buildings` that is not an integer of at least 1, a
rate or `boost` that is not positive, and a negative `orchardFood`; a `boostedBy` that is not a technology
baseId of the snapshot, or a `countClass` no snapshot entry has, is a load error naming the field and the value.
Every value in both is a hand value no page was read to confirm, so both are labeled unverified.

### Sources tried for the raw gather rates

On 2027-01-01 no source with a patch label was found that gives a different rate or carry capacity, so none changed.

- The fandom pages the rates cite could not be opened from the environment of the search.
- [aoemods/attrib](https://github.com/aoemods/attrib) at commit `b8cce48`, game attributes extracted from build 14681
  (May 2022), gives every node's rate and carry capacity in `ebps/races/english/units/unit_villager_1_eng.json`. They
  equal the values in `rules/base.json`, except berries at 0.66, the rate before update 12.0.1974. The build is too old to
  cite for the current patch.
- The aoe4world villager entry, its page and the patch notes in [aoe4world/explorer](https://github.com/aoe4world/explorer)
  (to patch 17.1.12388) give no base rate for these nodes. The villager wood rates in those notes, 0.65 to 0.63 in
  13.1.4420 and 0.63 to 0.60 in 15.1.6970, are listed for the Knights Templar only.

## Known data gaps

- `crosscut-saw-4`: its description adds +5 wood carry capacity, but its `effects` hold only
  `woodGatherRate` x1.15. It is classified from `effects`, so the +5 is not simulated; that would need a
  per-resource carry capacity property.
- `shaft-mining-3`: its `effects` are empty upstream. Its +15% gold and stone gather rate comes from the
  two overlay rows in `data/aoe4-build-order/rules/english.json`.
- The five starting sheep are not units. They are the `sheep` gather node, with a finite starting total
  from `rules/base.json` (owner-supplied, unverified) that runs out like any finite node; herding is
  still not modeled.
