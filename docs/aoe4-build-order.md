# AoE4 Build Order Simulator

The model the build order simulator follows, the data it reads, its input limits and bounds, and the seams for
extending it. This is the reference reviews judge the simulator's behavior against. Each section states the
rule; the code and its tests implement it. The build order format, the routes and the result it returns are in
the [format doc](aoe4-build-order-format.md); what the page does with a result is in the
[page doc](aoe4-build-order-ui.md).
A map of the modules and the data flow in the code is in
[`lib/aoe4-build-order/README.md`](../lib/aoe4-build-order/README.md).

## Purpose and model

The simulator plays an *Age of Empires IV* build order step by step for the civilization it names: villager
production, gathering, construction, research and age-ups. It returns one deterministic result per build
order and data set: when each step started and finished and why it waited, series over time of units
produced, gather rates, resources gathered, floating resources, spending and population, chart markers for age-ups and research,
and warnings and notes. The civilizations are English and the Abbasid Dynasty (`CIV_IDS`); an Abbasid
House of Wisdom wing is an age-up technology (Ages and landmarks), and further civilizations are a later
extension through the seams in Extension points.

Unit combat stats are not modeled. There is no combat: blacksmith and other combat technologies and unit
upgrades cost resources and queue time and mark the charts, but change no unit stat (hitpoints, attack,
armor or similar).

The model treats the game as a small set of ordinary rules:

- Town centers and landmarks are ordinary buildings. They are built, produce and research like any other
  building.
- Villager producers (town center, King's Palace) are production buildings. By default each one produces
  villagers continuously ("optimal villagers") until a step changes its order. Each spawned villager walks
  to its producer's rally node.
- An age-up is a landmark build or the research of an age-up technology (an Abbasid wing). There is no
  separate age-up action.
- Every construction pulls its builders off their resource for the whole build time; they gather nothing
  while walking and building. Build time depends on the builder count.
- A finite node (sheep, berry, deer, boar, gold, stone) holds a starting stock and runs out; farm and wood
  never run out. By default the six finite nodes start at the owner-supplied, unverified amounts in
  `gatherNodes.<node>.amount` in `rules/base.json`; `inputs.nodeAmounts` overrides them per node, and a
  `null` override keeps a node infinite (see Depletion).

Every quantity that could vary between games (walk time, drop-off time, distance to each resource) is a named
simulator input, never a constant inside the step logic. The result and the API response are additive: a
later spread of outcomes is a new field beside the existing ones, not a change to them.

## Determinism, bounds and resources

- **Same input, same result.** The simulator uses no randomness and never reads the clock, so the same
  build order, inputs and data always give an identical result.
- **Game numbers come from data.** Every game number (cost, build time, gather rate, supply) is read from a
  versioned data file that records its source; no game number is written into the simulation code.
- **Resources never go negative.** A step that cannot be afforded waits until it can, and the wait shows
  in its timing as `waitSeconds > 0`.
- **Every request finishes in bounded time.** Every numeric input has a bound in `SIM_INPUT_BOUNDS`, and an
  input outside its bound is an `out-of-range` issue; nothing is simulated.

A non-integer where an integer is required, and a non-finite number, are also `out-of-range`. The bounds
apply to a pasted order too: the page converts the paste with `textToBuildOrder`, which caps it at 120,000
characters and checks each parsed line like a JSON step. The route accepts only JSON, so the character cap is
not a route bound.

| field | type | min..max | default |
|---|---|---|---|
| paste text (page-side conversion) / steps | | 120,000 chars / 1000 steps, written and after repeats | |
| `repeat` (`build`, `move`) | int | 1..200 | once |
| `skipAfterSeconds` (every action) | int | 1..3600 | never skips |
| `durationSeconds` | int | 60..3600 | 1200 |
| `Trigger.seconds` | int | 0..3600 (the largest `durationSeconds`) | |
| `Trigger.count` (villagers) | int | 1..200 (a request cap) | |
| `Trigger.atLeast` (bank) | int | 0..100,000 | |
| `produce.count`, `move.count` | int (`move.count` also `"all"`) | 1..200 | continuous (produce) |
| `builders`, `houseBuilders` | int | 1..200 | 1 |
| `instance` | int | 1..200 | every instance |
| `walkSeconds` (`SimInputs`) and per-step `walkSeconds` (`produce`, `build`, `move`, `rally`) | number | 0..60 | `rules/base.json`; step: inherit |
| `start.villagers` values | int | 0..200 | the civ split |
| `walkSecondsCamp`, `walkSecondsTownCenter` | number | 0..60 | `rules/base.json` |
| `dropOffSeconds` | number | 0..30 | `rules/base.json` |
| `influenceCoverage` values | number | 0..1 | `{ mill: 1 }` |
| `nodeAmounts` values | int or `null` (infinite) | 0..100,000 | `gatherNodes.<node>.amount` (gold's for `gold#k`); `null` is infinite |

Unknown extra properties on a build order, its `start`, its steps, their triggers and `inputs` are
ignored. Every omitted `inputs` field takes its default at any depth: `trips` merges per node and then
per field, and `influenceCoverage` and `nodeAmounts` per key, so `{ trips: { farm: { walkSecondsCamp: 3 } } }`
changes only that one value and `{ nodeAmounts: { berry: 500 } }` leaves the other nodes at their defaults. A build order with more than 1000 written steps is one `out-of-range` issue, and its steps are not
checked. When every step's fields pass, an order of at most 1000 written steps that has more than 1000 steps after
repeats is also one `out-of-range` issue on `steps`. A hole in a `steps` array (index `i` with no element) is the same `syntax` issue on step `i` as a step
that is not an object; only library callers can send one, since JSON cannot carry holes.

The result is sampled every `sampleSeconds` = 5 seconds.

## Data sources

**Game data snapshot.** Costs, build times, production times and technology effects come from a pinned
snapshot of aoe4world data (github.com/aoe4world/data), committed as one file per civ,
`data/aoe4-build-order/aoe4world/<civ>.json` (`english.json`, `abbasid.json`). Its entries are copied verbatim and
filtered to those whose `civs` contain the civ's upstream code (`en`, `ab`); each file holds
`{ source, units, buildings, technologies, upgrades }`. One refresh writes every civ's file with the same
`source`, so every civ is on one commit and one patch. The `SnapshotSource` records `repo`, `commit`, `committedAt`, `fetchedAt`, `patch` (the game patch live on
`committedAt`, since upstream files carry none) and `patchSource` (the URL stating that patch). The refresh
script and the data test reject an entry whose `costs` has a key outside food, wood, gold, stone, total,
popcap and time, because the engine pays only food, wood, gold and stone, so a new resource cost would go unpaid; the runtime loader does not check it.
A unit entry's optional `productionVariations` rows each name a producing building (`venue`, a `baseId`) and
a `costs` object with the same keys as the entry's `costs`; the data test rejects a row whose `costs` has
another key or a non-numeric value. A unit paid at a building that has a row takes that row's food, wood,
gold and stone as its base cost (the snapshot's Council Hall rows are its 10% discount); at any other building
its base cost is its entry's `costs`. Every payment and affordability check then passes that base cost
through the active cost effects (Overlay effects). Its production time and population always come from the
entry's `costs`, never from a row.

**Hand-entered rules.** Values the snapshot lacks are entered by hand in `rules/base.json` and one file per civ:

- `data/aoe4-build-order/rules/base.json`, civilization-agnostic: `gatherNodes` (per-node rate, carry
  capacity, the effect properties that modify them, drop-off buildings and trip seconds), `builderScaling`,
  `maxPopCap` (200), `villagerTarget` (100) and `walkSeconds`.
- `data/aoe4-build-order/rules/<civ>.json`, the civ's overlay (`english.json`, `abbasid.json`): `startingState`,
  `supply`, `effects`, `upgradeTargets` and the optional `entryAgeOverrides`, `techEffectOverrides`,
  `forbiddenNodes`, `techRequires`, `researchGrants`, `goldenAge` and `orchardFood`.
  Abbasid has two civ effects (berries gather faster and carry more) and an upgrade target for each of its
  13 upgrades (Hardened, Veteran and Elite tiers, each to the unit line its snapshot description names, such as
  `elite-knights-or-lancers` to `lancer`); its rules file fixes the snapshot through `entryAgeOverrides`
  and `techEffectOverrides`. `forbiddenNodes` is a hand value listing gather nodes the civ's villagers cannot
  gather: Abbasid lists `boar`, English has none. `entryAgeOverrides` maps a `baseId` to
  the age its entries report instead of the snapshot's, for an upstream age that is wrong: Abbasid's
  `house-of-wisdom` is age 1, though upstream says 2. The loader applies it to copies of the entries, in both
  `byId` and `byBaseId`. `techEffectOverrides` maps a technology entry `id` to the effect rows that replace
  its snapshot `effects`, for upstream effects that are wrong; each row is a snapshot effect with a required
  `select` and its own `source` and `unverified`. The loader applies it to copies of the entries, in both
  `byId` and `byBaseId`, so classification and evaluation read the replaced effects; an `id` that names no
  entry, or names an entry that is not a technology, is a load error. Abbasid replaces two:
  `fertile-crescent-2` becomes `woodCost` `multiply 0.7` on `house`, `mill`, `lumber-camp`, `mining-camp`,
  `dock` and `town-center`, plus `stoneCost` `multiply 0.7` on `town-center` alone, since the discount takes 30% of the
  town center's stone as well as its wood (upstream codes it as `foodCost` on buildings that cost wood), and `agriculture-3`
  becomes `farmGatherRate` `multiply 1.15` on `villager` (upstream's `foodGatherRate` raised every food node).
  `techRequires` maps a tech `baseId` to the `baseId` of the tech that must be
  researched before it (each Abbasid wing's techs to that wing), and `researchGrants` maps a tech entry `id`
  to the units, by unit `baseId` and count, that its completion spawns (the four Military Wing entries). The
  loader throws for a `techRequires` key or value that is no technology `baseId`, a `researchGrants` key
  that is no entry `id`, and a granted `baseId` that is no unit. English has neither field.
  `goldenAge` (`countClass`, `tiers`, `boostedBy`, `boost`, with its own `source` and
  `unverified`) and `orchardFood` (a hand number) feed the Abbasid rules in CivRules seams; English has neither.
  The schema rejects tiers not strictly ascending by `buildings`, a `buildings` that is not an integer of at
  least 1, a rate or `boost` that is not positive, and a negative `orchardFood`. The loader throws for a
  `boostedBy` that is not a technology `baseId` of the snapshot and for a `countClass` no snapshot entry has.

Every hand-entered value carries a `source` and an `unverified` label: its own as a `HandValue`; for an
overlay effect row or a `techEffectOverrides` row, as fields of the row itself; and for the Abbasid
`goldenAge`, one pair on that object for all its fields. The overlay effect rows, the trip walk and
drop-off defaults, the six starting node amounts, the English upgrade targets, the Abbasid `military-wing-4`
grant, the English starting age, resources and villagers, and the Abbasid `goldenAge` and `orchardFood` are
labeled unverified. Not every value is: the sheep, deer and boar carry capacities are observed in game,
the English starting scout and building and its four supply values (Capital Town Center, Town Center,
House, King's Palace) are confirmed by a cited page, and so are the Abbasid starting scout and building,
supply and House of Wisdom age; none of these is labeled unverified. The rules files are
the record of which value is which.

**Gather rates.** Raw per-resource rates come from the *Age of Empires* fandom wiki (Resource and Villager
pages): for example 0.75/s for sheep, farms, gold, stone and wood, and 0.69/s for berries since update
12.0.1974. Carry capacity is 10, and 25 for hunted meat. The trip model below combines rate and capacity.
Every node's rate and capacity (deer and boar included) and each one's source and label live in
`rules/base.json`; this doc does not restate them. The wiki-sourced gather rates are unverified, with no
patch stated.

Abbasid villagers gather berries faster and carry more from them: two civ overlay rows, a `berryGatherRate`
multiplier and a `berryCarryCapacity` change, both in `rules/abbasid.json`. The berry node lists
`berryCarryCapacity` among its `capacityProperties`, so the bonus changes no other node's capacity, and English,
with no such row, has no civ berry bonus.

**Builder scaling.** The construction formula comes from the wiki Villager page, Building construction
section, with no patch stated; it is unverified.

**Task-switch walk.** The base walk of 5 seconds per task switch (`walkSeconds` in `rules/base.json`) is an
unverified, unmeasured assumption: about 5-6 tiles at villager speed 1.12 tiles/s.

**Calibration and cross-check.** The trip walk and drop-off defaults in `rules/base.json` are tuned so
that effective rates land near the net effective rates of SichYuriy/aoe4-production-calculator; those
defaults are labeled unverified. The calculator's rates are otherwise a labeled cross-check in a test only,
and never a source of raw gather rates.

The base walk and the trip walk and drop-off seconds may be corrected from the stored published guides
(`data/aoe4-build-order/guides/`, compared by `npm run guide-check`). Only the guides with the role `calibration`
may move a number: at least two of them must miss in the same direction on checkpoints the number moves, it moves
in steps of 0.1 s, and a change is kept only when it lowers their total miss and pushes none of their checkpoints
out of its default tolerance. The guides with the role `holdout` tune nothing. They are run afterwards, and a change
that raises their total miss is undone. A fitted number names its guides and its old value in its `source` and stays
unverified: a fit to published builds is not a measurement in the game. No number carries a fit today, because the
changes the calibration guides asked for made the holdout guides worse; the
[data README](../data/aoe4-build-order/README.md#fitting-the-walk-and-trip-numbers) has the evidence. Raw gather
rates, carry capacities, node amounts and builder scaling are never fitted to guides.

Each enforced guide checkpoint is held to its default limit or a recorded exception. The patch of the game data the
guides ran on and the results are in `data/aoe4-build-order/guides/summary.json`, which the page's help dialog shows.
The simulator is not checked against real games.

**Loading.** `loadGameData(civ)` is synchronous. It builds its `GameData` indexes (`byId`, `byBaseId` in
ascending age, `supply`, `upgradeTargets`) once per civilization and returns the same deep-frozen instance
on every call. It throws for a civilization with no data and for a duplicate `id`. Every id lookup goes
through those maps, so a user id such as `__proto__` finds nothing.

**Ids.** Build orders and rules reference aoe4world `baseId`s (`villager`, `town-center`, `house`,
`wheelbarrow`, `veteran-longbowmen`), never display names. The engine resolves a `baseId` to the
civilization's entry for the current age or tier.

**Patch policy.** The data reflects the current game only. Refreshing the snapshot replaces it and records
the new commit and patch. Simulation always uses the current data; there are no older snapshots to run a
build on. Saved builds, named builds and build sets record the patch of the data they were saved on
(`dataPatch`, from the snapshot's `source.patch`), so a record can tell which patch it was made on; records
saved before this was recorded have none. Effects the snapshot states only in description
text are listed in `data/aoe4-build-order/README.md` under Known data gaps.

## Model rules

**Starting state and population.** `startingState` in the civ's rules file (`rules/<civ>.json`) has exactly the fields `age`,
`resources`, `villagers`, `units` and `buildings`. `villagers` maps each gather node to the villagers on
it at t=0. `units` maps a unit `baseId` to the count of non-villager units present at t=0; English starts
with one scout. Starting units count toward population, so English starts at 7/10 (6 villagers and 1
scout), but they are not produced. Sheep are not units: sheep are the `sheep` gather node. The
`startingState` hook of `CivRules` may override the whole object. The starting values themselves live in
the civ's rules file.

A build order's `start.villagers`, when present, replaces the civ's `villagers` split whole (omitted nodes
get 0). It is placed at t=0 with no walk, as the civ split is, and must sum to the civ's starting villager
count, the sum of `civData.startingState.villagers.value` (6 for English). `start.rally` is the rally node
for the starting villager producers. Both `start` fields are optional in the schema, and `start: {}` is
well-formed (not a `syntax` issue). An English order still needs `start.rally`, because its starting town
center is a villager producer.

**Ordering and triggers.** Steps run in list order. A trigger is one of four kinds: a time (`@m:ss`,
meaning "not before" that time), a villager count (`at N vils`, counting villagers alive), a node running
out (`depleted`, holding from the instant that node ref's stock reaches 0) or a bank amount (`bank`,
holding while the banked amount of one resource is at least `atLeast`; it reads the bank and never
changes it). A non-reaction step arms when its trigger holds and every earlier non-reaction step has
started or been skipped; a step without a trigger arms as soon as those steps have started or been skipped. Once armed, it waits while any check in the wait
reasons table ([Outputs](aoe4-build-order-format.md#outputs)) fails, then starts. `waitSeconds = startedAt - armedAt`. At the horizon, a
step that never armed is `not-reached`, a step that was skipped is `skipped`, and any other step that armed but never started is `waiting`. Each offer
runs the checks of the step's action in order (an age, then, for `research`, a required tech not yet
researched, then a missing building, then villagers or population, then resources,
then a busy building) and reports the first that fails: its reason as `waitingOn` and what it waits for
as `waitingFor`, such as the age, the required tech, the building, the villagers at a node or the resources short. Each
interval of waiting adds its seconds to `waitBreakdown` under the reason and to `waitDetails` under the
target ([Wait details](aoe4-build-order-format.md#wait-details)). Recording them changes no timing.

A step with `skipAfterSeconds` N (`skip after Ns` in paste) is skipped when it has not started N seconds
after its `armedAt`. The timer runs from `armedAt`, so a step that never arms is never skipped and stays
`not-reached`, and a started step (`in-progress` or `completed`, continuous production included) never
skips. The engine wakes at exactly `armedAt + N`. An instant offers the steps twice, around the events due
then, and runs again while one of its runs schedules an event due at that same time (a `walk 0s` move);
those offers only try to start steps. Only once no event is left due at that time does the engine run the
instant once more, this time skipping the non-reaction step whose `armedAt + N` has come if it still cannot
start. Its skip can start the next step, whose `walk 0s` arrival makes the instant run again. Only once no
non-reaction skip and no event is left due does the engine run the instant once more to skip each reaction
whose `armedAt + N` has come and that still cannot start; a reaction's skip lets no other step start.
So a step that can start at exactly `armedAt + N`, even through an event due then (a villager arriving at
its `from` node, a zero-second walk started in that instant, one started after another step's skip
included, a house completing), starts: starting wins. A
step that did not start is then `skipped` with `skippedAt = armedAt + N`, and the next step is offered in
the same instant. A skipped step spends nothing
and its waiting stops: `waitSeconds = skippedAt - armedAt`, `waitBreakdown` and `waitDetails` sum to it,
and `waitingOn` and `waitingFor` keep their last values. It gets a `step-skipped` warning (severity `info`,
`at` its `skippedAt`) and no `step-stuck` warning. A step still waiting at the horizon with
`armedAt + N` after it is `waiting`, with the `step-stuck` warning. A reaction with the field is skipped the
same way; since reactions never block, the skip only ends its wait, and a skipped reaction is not offered
again. Each copy of a repeated step has its own `armedAt` and timer.

A step marked `reaction` (only a `depleted` step may be one) arms when its trigger holds, without waiting
for earlier steps, and never delays a later step. Because run-outs apply first in the instant, its
`armedAt` is the node's `depletedAt`. Once armed it stays armed and is offered again at every later
instant until it starts, at most once. A reaction waiting on resources starts at the exact instant it
becomes affordable. At one instant, every armed reaction is offered in step order before the first
unstarted non-reaction step, so a reaction wins villagers or resources both need; several reactions on
one ref each see the villagers the earlier ones left.

At one instant, steps start (reactions first, then the rest in list order) before villagers spawn. A step armed by a spawn (a `villagers`
trigger) starts at that instant, after the spawn. So `@T rally` routes the villager spawning at T, and
`at N vils rally` routes villager N+1 onward.

A `build` or `move` step with `repeat` N runs as N consecutive copies of the step in list order, before the
next step. Each copy keeps the step's trigger and `reaction` and arms by the rules above, so a non-reaction
copy re-checks its own trigger when it is reached, after the copy before it started. Copies of a `reaction`
step all arm when their trigger holds (a `depleted` run-out arms them at that instant) and are offered in
copy order, each seeing what the earlier copies left. The result is the same as the step written out N
times, apart from each `steps` entry's `source` and `copy` and the `step-stuck` and `step-skipped` messages.

**Priority.** At most one non-reaction step is armed and not started at a time. A step waiting on
resources reserves its cost; a reaction never reserves. A producer's order skips paying its next unit if
that would drop any resource the unit costs below the reserving step's cost of that resource. Villager
payments ignore the reserve, so villager production never stops for a waiting step; the step's start is
pushed back by the food the villagers spend instead. A step waiting on supply (which happens only before the
population limit lifts, Houses and supply), on an age, on a required tech or on a building
instance that does not exist reserves nothing; a step waiting for a busy building reserves its cost, and
an instance it holds (Queues) pays nothing for its order. At one instant, steps start before orders pay,
so a step wins a tie with an order payment: an instance whose unit or research ends at that instant is
free for a waiting step before its order pays its next unit. A due auto-house also holds its cost back
from steps and non-villager orders (Houses and supply). A skipped step stops reserving and holding at its
skip instant, so a producer order its reserve held back pays at that instant.

**Queues.** Each building instance has one queue, which holds its paid units and its running research. An
instance is free for a step when nothing is paid in its queue and it is not held for another step; an
instance whose order cannot pay right now is free. A `produce` or `research` step starts only on free
instances; until then it waits on `prerequisite`, and a target that never frees leaves it `waiting` at the
horizon with the `step-stuck` warning, unless its `skipAfterSeconds` runs out first. `pause`, `rally`, `build` and `move` never wait for a building.
`pause` clears the order. A step names a building by `baseId`, which applies to every instance, or by
`instance` (1-based) for one.

Every villager producer instance starts with a continuous villager order, which a `produce` or `pause`
step replaces. A villager producer instance with no order, after a `pause` or after a counted `produce`
spawns its last unit, goes back to the continuous villager order. This default villager order pays its
next villager only while the villagers alive plus the villagers paid and in production are fewer than
`villagerTarget` (100); a `produce villager` step is not capped. A `pause` on a villager producer
therefore holds it only once that many villagers exist. On any other producer, a counted `produce` that
spawns its last unit leaves the order empty. Only a research resumes the instance's own order. A unit is paid before it is queued: its resource cost and its population are taken
together, and only when every resource covers its cost and supply has room for it (until the population limit
lifts, after which supply is not checked; Houses and supply). Each instance runs its
paid units first in, first out, one at a time. An order pays its next unit only when its instance has no
paid unit or research left and is not held.

A `produce` step targets every instance of its producer that exists when it is offered, or only instance
`instance` when that is given. It checks, in order: the unit is known and at or below the current age, a
targeted instance exists, supply has room for one unit per target (checked only before the population limit
lifts, as one check for all targets), resources cover one unit per target,
and every target is free. It starts only when every target is free at one offer; it then pays its first
unit on every target and replaces each target's order. With `instance: k` it waits only for instance k.
While the step that blocks later steps waits for busy targets, it holds the targets that are already free:
their orders pay nothing, so they stay free until the others free up. The hold is worked out again at
each offer, so it ends when the step starts, when it fails an earlier check, or when another step blocks
later steps instead. A reaction `produce` or `research` treats held instances as busy and never holds one.
A `produce` does not cover instances built after it starts. Because it starts only on idle instances, the
units the old order paid have all finished: nothing is cancelled and there is no refund. The old order's
unpaid units are dropped. A `pause` lets the unit in production and every paid unit finish. `pause`
costs nothing, completes the instant it arms, and is a no-op for an instance that does not exist (it is
not held for one built later).

A `research` step's candidate buildings are `at` if given, else the tech's `producedBy` (snapshot order).
It checks, in order: an entry of the tech is at or below the current age, the tech its `techRequires`
row names (if any) has been researched, a candidate building has an
instance, resources cover its cost, and a candidate instance is free. A step waiting on its required tech
waits on `prerequisite` with a `research` detail naming that tech, and starts at the instant that tech's
research completes if the later checks pass then; a required tech never researched leaves it `waiting` at
the horizon with the `step-stuck` warning. It takes the first free instance in
candidate order, then instance number, so while every candidate is busy it waits and takes whichever
frees first. It never holds an instance. `research` has no `instance` field, and a tech with no producing
building and no `at` never starts. With an idle capital town center and two idle town centers, `research
textiles` goes to the capital town center and `research textiles at town-center` to town center 1; with
town center 1 busy and town center 2 idle, `research textiles at town-center` goes to town center 2.

A tech can have one entry per age. Each time a `research` step is offered it researches the tech's
highest-age entry at or below the current age; that entry gives its producing buildings, cost, research
time and effects. A step that waited for an age-up therefore researches the entry of the age it reaches.
A completed research records that entry's `id` (and the tech's `baseId`), and only the effects of
researched entries apply, not those of other entries of the same tech.

A `research` step pays its cost when it starts, on an instance with nothing paid, so it starts running at
once and an instance runs at most one research. While it runs, the instance's order pays nothing, and a
`produce` or `research` step waiting for that instance keeps waiting. It never replaces the instance's
order: when the research ends, a step waiting for that instance takes it first, else the order pays its
next unit. Two researches at one instance therefore run one after the other with no gap, each paid when it
starts. A completed research adds a marker to the result's `markers`. When its entry `id` has a
`researchGrants` row, the completion also spawns the row's units at the instance that researched it, at the
same instant, in the row's order: each at the unit's highest researched tier, else its lowest-age entry (Tiers),
counted in population even past supply (no supply check and no `population` wait) and recorded in
`unitsProduced` like a produced unit. The completion runs, in order: record the research (entry `id`,
unit conversion, `baseId`), add its marker, advance the age (age-up technologies), spawn the granted units,
mark the step completed. It waits, reserving nothing, while
no target instance exists, while no entry of the tech is at or below the current age or while its required
tech is not researched; it waits, reserving its cost, while it is short of resources or no candidate instance is free.

**Tiers.** A unit's tier is the entry for the highest tier whose upgrade has been researched, else the
lowest-age entry for its `baseId`. `upgradeTargets` maps an upgrade `baseId` to the unit `baseId` it
upgrades, because aoe4world's `unlocks` is empty; the target tier is the unit entry whose `age` equals the
`age` of the upgrade entry that was researched, not of any other entry of that upgrade. A veterancy
upgrade occupies its building for its research time, during which the building trains nothing. When it completes, every spawned unit of its
target below its tier becomes that tier, at that instant. A unit takes its cost, production time and
population from the tier when it is paid, and spawns at the tier researched when it spawns, never below
the tier it was paid at. An upgrade with no unit entry at its age changes no tier and converts nothing,
and an upgrade below the tier units already hold converts nothing.

**Ages and landmarks.** A building whose `classes` match `^age[1-3]_landmark\d$` advances the age from its
`age` to `age + 1` when it completes, so any landmark reaches the next of the four ages. The age advances
only when the landmark's `age` equals the current age: a second landmark of an age already passed moves
nothing. Entries whose `age` is above the current age are unavailable. Entries of the new age are usable
at the instant of the age-up: steps and order payments are re-checked then. An age-up never changes a paid
item or a running production time; a unit paid before it spawns as the entry it was paid as. On a build's
completion the engine adds the instance, calls `onBuildingComplete`, advances the age, then calls
`onAgeAdvance`.

A technology entry whose `classes` include the whole class `age_up_upgrade` (`isAgeUpTech`; the Abbasid
wings, such as `culture-wing-1`; classes such as `scar_castle_age_upgrade` do not match) is an age-up
technology. It is researched like any technology, at the tier
of the current age, and its completion advances the age by the landmark's rule: only when the entry's `age`
equals the current age, through the same step. On its completion the engine records the research (the
researched entry and `baseId`, and its research marker), then advances the age and calls `onAgeAdvance`,
then spawns the entry's `researchGrants` units, then marks the step completed. A wing researched in the last age (tier 4) advances no age.

**Trip model.** A gathering villager repeats a cycle:

`cycle = capacity / rate + walk / moveSpeedMultiplier + dropOffSeconds`, and effective rate = `capacity / cycle`.

`rate` and `capacity` are the node's values after technology effects. `walk` is the node's
`walkSecondsCamp` when a building in the node's `dropOffs` exists (mill, lumber camp, mining camp), else
`walkSecondsTownCenter`. `moveSpeedMultiplier` is the villager `moveSpeed` multiplier from technology
effects (Wheelbarrow raises it). Income is credited continuously at the effective rate, not per trip.

**Task-switch walk.** Moving villagers between tasks costs one generic base walk, `SimInputs.walkSeconds`
(default from `rules/base.json`). A step's own `walkSeconds`, when present, overrides it for every villager
movement that step causes. The effective walk is
`(step.walkSeconds ?? inputs.walkSeconds) / moveSpeedMultiplier`, the same villager `moveSpeed` multiplier
the trip model uses, read when the walk starts. The villager is walking and gathers nothing. The
walk is paid:

- once per villager on `move`, from `from` to `to`;
- twice on `build`: once to the site, then once from the site to `then`. When `then` is the node the
  building creates (`gatherNodes.<node>.createdBy`, so `then farm` on a farm build), the builders start
  there at completion with no second walk;
- once per spawned villager, from spawn to its producer instance's rally node. The walk is
  `(source.walkSeconds ?? inputs.walkSeconds) / moveSpeedMultiplier`, where the source is the `rally` step
  or `produce` that set the rally; a `start.rally` route uses `inputs.walkSeconds / moveSpeedMultiplier`;
- for both legs by auto-house builders, at `inputs.walkSeconds / moveSpeedMultiplier` (no step to override it).

The trip model's per-node `walkSecondsCamp`, `walkSecondsTownCenter` and `dropOffSeconds` model the gather
cycle, not task switches.

**Rally rules.** A rally sends each villager a producer spawns to a gather node.

- Villager producers are the `producedBy` buildings of the civ's `villager` entries (English
  `capital-town-center`, `town-center` and `kings-palace`).
- Each producer instance holds a rally state `{ node, walkSeconds? }`.
- Two writers set it: a `rally` step, and a villager `produce` with `rally`. The last writer wins, from the
  writer's `startedAt`. A writer's scope is its `instance`, or with no `instance` every existing instance of
  the `baseId` plus the default for that `baseId`'s later instances.
- A new instance takes its `baseId` default, else `start.rally`.
- An instance-scoped rally for an instance not yet built is held for it.
- Villagers already spawned are never re-routed; `move` does that.
- A `rally` step has no cost and no supply: `startedAt = completedAt = armedAt`, `waitSeconds` is 0 and its
  status is `completed`. Its `walkSeconds` applies to the walk of every villager it routes.
- Same-instant order is in Ordering and triggers.
- The validation rules in [Issues](aoe4-build-order-format.md#build-order-input) guarantee a rally is in effect whenever a villager spawns, so the engine
  reports no rally error. If a villager spawns at a building instance with no rally anyway (an order that
  skipped validation, or a `villagerProducer` hook that makes a building a producer when there is no
  `start.rally`), the engine throws an `Error` naming the building and instance.

**Construction.** Build time with N builders = base build time x 3 / (N + 2), the `builderScaling`
numerator 3 and offset 2 in `rules/base.json`, then passed through the civ's `constructionModifier`
(CivRules seams; the Abbasid Golden Age divides it). The walk to the site is added after and never modified,
and the build time is fixed when the construction starts:

| builders | 1 | 2 | 4 | 8 |
|---|---|---|---|---|
| share of base build time | 100% | 75% | 50% | 30% |

A `build` step pays the building's cost when it starts. Its builders come from the villagers at `from`,
gathering ones first, then idle ones (Depletion); the step waits while fewer than `builders` are there. Builders count as villagers for an
`at N vils` trigger throughout. Construction starts when they arrive at the site. The building counts for
nothing until it completes: its supply, its instance and its drop-off appear at that instant, which is
also the step's `completedAt`. The builders then walk to `then` (default `from`), or start there at once
when `then` is the node the building creates. A `build` step waits while its building's entry is above the
current age, while `from` has too few villagers, or while its cost cannot be paid; only the last reserves
resources.

A `move` step waits until `count` villagers are at `from` (gathering or idle), costs nothing, and takes
them off `from` for the walk, gathering ones first. Its `completedAt` is their arrival at `to`.
`move all` takes every villager at `from` when the step starts and never waits; with none there it
starts and completes at that instant and moves nobody, so a second `move all` from the same node at the
same instant is a no-op.

**Houses and supply.** `supply` in the civ's rules file gives the supply each building provides; total
supply is capped at `maxPopCap`, 200, and never rises past it; production continues past it under the
population limit below. With `autoHouses` on (the default), the simulator builds houses on
its own so supply does not block production. The planner projects the population one window ahead. The
window is the lead, the builders' walk to the site plus the house build time with `houseBuilders` builders
(after `constructionModifier`, as the engine builds it), plus the gather time of one house's cost: for each resource of the cost, what the bank lacks divided by that
resource's current income from the current gatherers, the largest of them. The bank is the real bank, with no
step reserve taken off it, so the gather time is 0 while the cost is banked. While a resource of the cost is
short and nobody gathers it, no house is due. The projection adds to the current population the combined
rate of every producer with an order, in population per second, over the window. An instance held for a
waiting step (Queues) adds nothing, since its order pays nothing while held. Each run reads the hold the
latest step offer left, so in the instant the held step starts, the runs before the offer that starts it
still leave the instance out, and the run after production starts counts its new order. When it passes the
headroom, enough houses are due at once to cover the difference, each with its own `houseBuilders` builders;
houses run concurrently. The headroom is the supply plus the supply of the buildings under construction that
finish within the window (one finishing exactly at the window counts), so a long build such as a landmark
does not hold houses back. Every building under construction still counts toward `maxPopCap`, so planning
stops once supply plus the supply of all of them reaches 200. A house can be due before its cost is banked,
and as the bank grows and steps spend it a house can stop being due and become due again.

The population limit (a unit is paid only while supply has room for it) lifts for the rest of the run at the
first instant the spawned population (`spawnedPopulation`) has reached `maxPopCap` while supply is at
`maxPopCap`. From then on a `produce` step and an order payment skip only the supply check; every other
check still applies, so no step waits on `population` and population grows past the cap while supply stays
at it and no house is planned. The units past the cap stand in for combat losses the
simulator does not model. Before that instant the rule is unchanged: paid units still in production count
toward the supply check but not toward the spawned population, so production waits on supply until a spawn
brings the spawned population to the cap. That spawn lifts the limit within its own instant, so the
instant's second step offer and its order payments already see it. When the start population is already at
or past the cap (`populationCapReachedAt` is 0) but supply is below it, the supply check still applies,
auto-houses build up to the cap, and the limit lifts at the instant supply reaches it; without houses to
bring supply to the cap it never lifts. A `produce villager` step keeps producing past the cap; the default
villager order still stops at `villagerTarget`.

The planner runs three times in an instant: after run-outs and before the first step offer, after the
instant's events and before the second step offer, and after production starts. Each run starts every due
house it can pay for and find builders for, then sets the hold: one house's cost while the planner still
reports a house due, however many, and nothing otherwise. The hold stays as set until the next run, so a
payment between two runs does not change it. A step payment (`build`, `produce`, `research`, reactions
included) must leave the hold in the bank on each resource it spends; a resource the step does not spend is
not held, so a food-only step never waits on a wood hold. A non-villager order payment must leave both the
waiting step's reserve and the hold of each resource the unit costs. Villager order payments and explicit
`build house` steps ignore the hold. A held step waits on `resources` and starts at the instant the bank
covers its cost plus the hold. The simulation adds no stop of its own for the instant a house stops being
due; the hold is released at the next instant it already stops at. Nothing is held with `autoHouses: false`,
or while fewer villagers are gathering, walking or building than `houseBuilders` (idle villagers do not
count), since no wait can supply the builders then.

`houseBuilderSource` is the preferred node (`gold` is deposit 1). When it has fewer than `houseBuilders`
villagers gathering, builders come from the node ref with the most gatherers (ties: the first in node order,
`sheep, berry, deer, boar, farm, wood, gold, gold#2..gold#8, stone`, counting only the deposits the order
names). The source is chosen by its gatherers only, so idle villagers alone never make a node the source; at a
farm, the builders are taken from the villagers waiting idle there first, then from its gatherers. They walk
`inputs.walkSeconds / moveSpeedMultiplier` each way and return to the node they came from; returning to a
node that ran out meanwhile, or to a farm with every farm taken, leaves them idle there. A house pays its whole cost (all four resources) when it starts. A house waits only when no node
has enough gatherers or a resource of its cost is short; before the population limit lifts, supply may block
production meanwhile, and its hold
may block steps and orders. While no node has enough gatherers but at least `houseBuilders` villagers are
gathering, walking or building, the hold stays and the house starts at the instant a node has enough. Auto-houses
are not order payments: they ignore a waiting step's resource reservation, and never take a resource below
zero.

With `autoHouses` on, auto-houses plan from the start whether or not the order has `build house` steps.
Explicit `build house` steps start as ordered and add houses on top. Whichever kind it is, a house under
construction that finishes within the window counts toward the planner's headroom, so an explicit step that
starts after auto-houses already cover the demand adds a surplus house. With `autoHouses: false` no auto-house is built, and before the population
limit lifts production blocks at supply until a `build house` step adds more. No warning reports production held at the supply limit.

**Farms and mill coverage.** A farm costs its snapshot cost passed through the active cost effects, like
any building; Fertile Crescent does not select it, so an Abbasid farm stays at full price. The simulation lets one villager gather per
built farm (one per instance of `gatherNodes.farm.createdBy`, starting farms included), with no input to turn
this off. As a simulation rule, a villager that arrives, or starts, at `farm` with every farm taken waits idle
there and is put on the next farm built, the instant it completes; this is how the simulator models extra
farmers, not a claim about how AoE4 handles them. Such villagers give a `farm-idle` warning (see Idle
villagers). `influenceCoverage`
gives, per building `baseId`, the share of gatherers inside that building's influence once one exists;
the default is `{ mill: 1 }`. The Abbasid Golden Age reads `house-of-wisdom` separately, as the share of its
counted buildings, and takes 1 when the key is absent (CivRules seams).

**Overlay effects.** `effects` in the civ's rules file are `OverlayEffect` rows in the aoe4world effect
schema, each active once its `grantedBy` (`civ`, or a building or technology `baseId`) is built or
researched, and each with its own `source` and `unverified` label. An optional `condition` holds only when
all its present fields hold:

- `age`: the current age is exactly this age.
- `nearBuilding`: the effect applies to the `influenceCoverage` share of gatherers for that building.
- `producer`: holds only when the modified value is a production time at an instance of that building, or the cost of a unit paid at that building.

A modified value is the base value plus every applying `change`, then multiplied by every applying
`multiply`. A missing `influenceCoverage` entry for a `nearBuilding` counts as 0, so the effect does nothing
(the Golden Age's `house-of-wisdom` share is not a `nearBuilding` and defaults to 1).

`productionSpeed` is a speed: production time = `costs.time` divided by the product of its multipliers.
The English farm bonus near a mill is four rows, one per age, with the wiki values +20%, +25%, +30% and
+30% by age, unverified. The King's Palace villager production bonus, +10%, is a `productionSpeed`
`multiply 1.1` row on `villager`, granted by `kings-palace` and conditioned on `producer: 'kings-palace'`.

`foodCost`, `woodCost`, `goldCost` and `stoneCost` modify what an entry costs. For each resource, the
per-unit base (the producer's `productionVariations` row when there is one, else the entry's `costs`) is
modified by that resource's cost property, floored at 0, then multiplied by the unit count; costs are not
rounded. The target of a cost property is the entry being paid for, and its classes include the entry's
`type` (`technology`, `unit`, `building`, `upgrade`), so Preservation of Knowledge's selector, the class
`technology`, makes every technology 20% cheaper, House of Wisdom wings included, and no `upgrade`. The
type is added for cost properties only; no other property's target gains it. Every payment, step reserve,
order need, auto-house hold and auto-house plan reads the modified cost, so a cost technology completing
while a step waits on resources makes the step re-check at the new price at that instant. English data has
no cost effect, so every English cost is its snapshot cost.

**Coverage.** Modeled:

- villager production (town center, King's Palace +10%), continuous until `villagerTarget` (100) villagers;
- gathering sheep, berries, hunt (deer, and boar for a civ that may gather it), farms, wood, gold and stone;
- mill, lumber camp and mining camp drop-offs;
- farms (cost, one villager per built farm, extra farmers idle until a farm is built, mill coverage as an input, English farm bonus near a mill, wiki
  values +20/25/30/30% by age);
- generic military production: any production building queues any unit from the data, with continuous,
  pause and switch orders, and no combat; units produced at the Council Hall pay its discounted cost from
  the snapshot's `productionVariations`;
- age-ups to all four ages via any landmark or Abbasid House of Wisdom wing;
- the Abbasid Golden Age gather and construction tiers with the Administration Wing boost, and the first
  mill's orchard (CivRules seams);
- every technology whose effects use supported properties (gather rate, carry capacity, move
  speed, production speed, and the food, wood, gold and stone cost);
- combat-only technologies (Blacksmith, University: hitpoints, attack and similar), accepted for cost and
  queue time with the effect ignored; technologies whose effects aoe4world lists as `unknown` (such as
  `forestry-1`) are rejected with a clear error;
- unit veterancy upgrades, researched at their building from data, which move the units already spawned
  and every later one to the upgraded tier; the units-produced graph shows tiers apart;
- houses, starting state and the population cap, where supply stops and past which production continues
  once the cap is reached;
- depletion of finite nodes (Depletion), on by default: the six finite nodes start at the `rules/base.json`
  amounts, a `null` override keeps a node infinite, and `farm` and `wood` never run out.

Later: Council Hall longbow production speed, Network of Castles, Abbey of Kings. Out: sacred sites,
relics, trade, fishing and cattle, and unit combat stats (see Technologies).

## Depletion

**Stock.** Each run ref has a stock: the six finite nodes plus every gold deposit the order names
(`gold#2`..`gold#8`; deposit 1 is plain `gold`). It starts at `inputs.nodeAmounts[ref]`, whose default is
`gatherNodes.<node>.amount` in `rules/base.json` (`gold`'s for every `gold#k`), and `null` is infinite.
The six finite nodes ship owner-supplied, unverified amounts, so every ref is finite by default; a `null`
override keeps a ref infinite. `farm` and `wood` never run out. Over each interval a ref loses what its gatherers earn, the same amount credited to its resource,
and never goes below 0. Deposits draw down independently.

**Run-out instant.** The time a stocked ref reaches 0 is a wake, so a run-out lands on its exact time, not
on a sample; a stock within `RESOURCE_TOLERANCE` of 0 counts as empty, and a ref starting at 0 runs out at
t=0. Run-outs apply first in the instant, before any step: the ref's gatherers become idle there. A ref runs
out at most once and never refills.

**Idle villagers.** Idle villagers are alive: they count in `at N vils` and in population, and gather
nothing. Nothing moves them on its own, except that a farm that completes takes villagers waiting idle at `farm` (below); `move` and `build` take them from their node like gatherers. Every
arrival at a node that has run out (a spawn walking to its rally, a `move`, `build` builders at `then`, an
auto-house builder returning) leaves the villagers idle there. Likewise, an arrival at `farm` with every built
farm taken, or a starting farmer beyond the starting farms, waits idle at the farm (see Farms and mill
coverage); a farm that completes takes the waiting villagers at once, up to one per free farm. At a farm, `move`,
`build` and auto-house builders take the waiting idle villagers before the gatherers, so villagers idle there
only while every farm is taken.

**Results.** `depletions` has one entry per run ref in node-ref order: `amount` (the starting stock, `null`
when infinite) and `depletedAt` (`null` when the ref is still stocked at the horizon). `warnings` gets:

| code | severity | when |
|---|---|---|
| `node-depleted` | `warning` with villagers idle there, else `info` | once per run-out; `idleVillagers` is the idle count at the end of the run-out instant, so a step that moves them away at that instant leaves `info` |
| `idle-arrival` | `warning` | at most once per ref, at the first arrival at the depleted ref; `idleVillagers` adds up every villager that arrived idle there. The run-out's own gatherers do not count; an arrival at the run-out instant counts here and in `node-depleted` |
| `farm-idle` | `warning` | at most once per run, at the first instant a villager arrives, or starts, at `farm` with no free farm (0 for starting farmers); `idleVillagers` adds up every such villager, including those a farm takes later. Message: `3 villagers arrived at farm from 0:50 on with no free farm and wait idle until one is built.` |

Warnings are sorted by `at`; at one instant node warnings come first in node-ref order, with `node-depleted`
before `idle-arrival` for the same ref, then `farm-idle`, then `step-stuck` and `step-skipped` together by step index in the result's `steps` (after repeats).

## Severity

Every message the simulator returns has a severity level: `error`, `warning`, `info` or `debug`, most severe first.

| item | severity |
|---|---|
| request issues (`BuildOrderIssue`, in a 400) | `error`, and they have no `severity` field |
| `node-depleted` | `warning` when `idleVillagers > 0`, else `info` |
| `idle-arrival` | `warning` |
| `farm-idle` | `warning` |
| `step-stuck` | `warning` |
| `step-skipped` | `info` |
| `tech-effect-ignored`, `tech-effect-unmodeled` | `debug` |

No item in a result has `error`: an invalid request is rejected before any simulation. The page lists
`warning` messages in a warnings list and `info` messages behind a toggle, and hides `debug` messages, which appear only in the API response (see the [page doc](aoe4-build-order-ui.md#page)).

## Technologies

`SUPPORTED_EFFECT_PROPERTIES` are `foodGatherRate`, `woodGatherRate`, `goldGatherRate`, `stoneGatherRate`,
`farmGatherRate`, `berryGatherRate`, `huntGatherRate`, `carryCapacity`, `berryCarryCapacity`, `huntCarryCapacity`,
`moveSpeed`, `productionSpeed`, `foodCost`, `woodCost`, `goldCost` and `stoneCost`. `IGNORED_EFFECT_PROPERTIES` are the combat properties (`hitpoints`, `meleeAttack`,
`rangedArmor` and others), enumerated from the snapshot's English technologies in `effects.ts`.

`classifyTech` returns a `TechSupport` by checking, in this order:

1. Any effect `property` is `unknown` (`forestry-1`): rejected as `unknown-tech-effect`.
2. Any property in neither set, or a supported property whose `effect` is not `change` or `multiply` or
   whose `type` is not `passive`: rejected as `unsupported-tech`. `buildTime` is in neither set, so
   `military-academy` and `lightweight-beams` are rejected rather than silently mis-timed.
3. Any property in `IGNORED_EFFECT_PROPERTIES`: `effects-ignored`. The technology costs resources and
   queue time and applies its supported effects. Each research step of it gets one `tech-effect-ignored`
   note naming the ignored properties, reached or not, in step order, worded with the tech's `baseId`
   (`bloomery: its effect on meleeAttack is not simulated; it still costs resources and queue time.`).
4. Empty or absent `effects` (`admiralty`), no `OverlayEffect` with `grantedBy` equal to its `baseId`, and
   not the civ's `goldenAge.boostedBy`: `effects-unmodeled`. It costs resources and queue time like any
   technology, and each research step of it gets one `tech-effect-unmodeled` note with empty `properties`,
   worded with the tech's `baseId` so an API client sees its effect is not simulated (`admiralty: its effect
   is not simulated; it still costs resources and queue time.`). With such an overlay row, or as the civ's
   `goldenAge.boostedBy`, it is `supported`.
5. Otherwise: `supported`.

An age-up technology is classified by these same rules; its age-up class rejects nothing. The economic,
military and culture wings carry a `hitpoints` effect, so they are `effects-ignored` and each research step
of one gets a `tech-effect-ignored` note naming `hitpoints`; the administration wing has no effects but is
the Abbasid `goldenAge.boostedBy`, so it is `supported` and gets no note.

Notes classify a tech by its lowest-age entry, so they depend only on the build order and the data, not on
the age a step is reached at.

An upgrade (`type: 'upgrade'`) is supported if and only if `upgradeTargets` lists it; otherwise it is
rejected as `unsupported-tech` with `property: 'upgradeTargets'`. A rejection is a `BuildOrderIssue`
naming the technology and the property.

Effects stated only in a technology's description text, beside non-empty `effects`, are not detected.

Unit combat stats are not modeled. Combat technologies (blacksmith, university) and unit upgrades cost
resources and queue time and mark the charts, but change no unit stat: hitpoints, attack, armor and similar
properties are in `IGNORED_EFFECT_PROPERTIES` and never applied.

## CivRules seams

`CivRules` in `lib/aoe4-build-order/civ-rules.ts` is the set of per-civilization code hooks, all
optional:

| hook | kind | context beyond `data`, `inputs`, `time` |
|---|---|---|
| `gatherRateModifier` | value | `node`, `state` |
| `productionModifier` | value | `entry`, `producer` |
| `constructionModifier` | value | `baseId`, `state` |
| `supplyProvider` | value | `baseId` |
| `villagerProducer` | value | `baseId` |
| `dropOffRule` | value | `node` |
| `startingState` | value | none |
| `onBuildingComplete` | event | `baseId`, `instance` |
| `onAgeAdvance` | event | `age` |

A value hook is `(defaultValue, ctx) => value`; an event hook is `(state, ctx) => void`. The engine calls
every hook as `rules.hook?.(...) ?? default`, so an absent hook leaves the default behavior. The `state` of
`gatherRateModifier` and `constructionModifier` is the engine state at the call, read as an `EffectState`
(`data`, `age`, completed `buildings`, `researched`, `researchedIds`, `coverage`); `startingState` runs before
any state exists and gets none.
`onBuildingComplete` is called once per completed building, after its instance exists, and `onAgeAdvance`
after a landmark or an age-up technology moves the age, in the order given in Ages and landmarks.
`civRules('english')` returns `NO_CIV_RULES`, a frozen `{}`. English bonuses that the data can
express, such as the farm bonus and the King's Palace bonus, are `OverlayEffect` rows, not hooks.
`civRules('abbasid')` returns `ABBASID_RULES` (`lib/aoe4-build-order/abbasid-rules.ts`), which reads its
numbers from the `goldenAge` and `orchardFood` fields of `rules/abbasid.json` and does nothing for a field that
is absent:

- **Golden Age.** The points are `floor(n x f)`: `n` counts the completed building instances, starting
  buildings such as the capital town center included, whose snapshot entry has the `goldenAge.countClass`
  class (no house or farm has it), and `f` is `inputs.influenceCoverage['house-of-wisdom']`, 1 when absent.
  The points are 0 until a `house-of-wisdom` is complete. A tier is reached when the points are at least its
  `buildings`, from the instant of the building completion that reaches it; buildings are never destroyed, so a tier never
  drops. `gatherRateModifier` multiplies every node's rate by `1 + (g - 1) x m` and `constructionModifier`
  divides the build time by `1 + (c - 1) x m`, where `g` and `c` are the `gatherRate` and `constructionRate` of
  the highest reached tier that sets one (a tier without one keeps the lower tier's), and `m` is
  `goldenAge.boost` once `goldenAge.boostedBy` (the Administration Wing) is researched at any tier, else 1.
  With no tier reached the boost changes nothing.
- **Orchard.** `onBuildingComplete` for the first `mill` (instance 1) adds `orchardFood` to the `berry`
  stock's amount and remaining. An unlimited berry stock, or one that has already run out, is left as it is,
  and later mills add nothing.

`constructionModifier` must return a positive finite number; otherwise the engine throws an `Error` naming
the building.

`productionModifier` must return a positive finite number for a unit. When a unit's production time
(`costs.time`, divided by `productionSpeed`, then passed through `productionModifier`) is not a positive
finite number, the engine throws an `Error` naming the unit and the producer. The check runs when the
unit's production starts and when auto houses estimate supply demand, which covers every unit an instance
holds an unfinished order for, even one not yet paid. Technology and upgrade times are not checked.

## Extension points

Each direction below is additive: it adds data, a field or a branch at the named seam and leaves existing
fields and results unchanged.

| direction | seam |
|---|---|
| Other civilizations | a new `CivId` value in `CIV_IDS`, its code in `CIV_CODES`, `aoe4world/<civ>.json` and `rules/<civ>.json` and a row in `CIV_FILES` and `CIV_RULES`; the engine keys on ids only; `CivRules` hooks for rules the data cannot express |
| More triggers, combinators | four kinds exist (`time`, `villagers`, `depleted`, `bank`); a new `Trigger.kind` is one `triggerHolds` case and one `triggerWakeAt` case in `simulate.ts`, plus its row in the validation kind table; validation keeps rejecting unknown kinds |
| A spread of outcomes | every variable quantity is already in `SimInputs` and the simulator uses no randomness or clock; a `spread` field on `SimulationResult` and `runs` and `seed` on `SimulateRequest` |
| New step kinds (holding villagers idle, sacred sites, trade) | `BuildStep` is tagged on `action`; one handler per action |
| Military rally points, more `start` fields (resources, units) | an optional `unit` on the `rally` step; new optional `BuildStart` fields |
| More technology effects (`buildTime`, `influence`), unit combat stats and combat | move a property into `SUPPORTED_EFFECT_PROPERTIES` and the interpreter; `IGNORED_EFFECT_PROPERTIES` shrinks; combat stats also need a combat model, which does not exist |
| More English bonuses (Council Hall production speed, Network of Castles, Abbey of Kings) | `OverlayEffect` rows in `data/aoe4-build-order/rules/english.json`; no code (the Council Hall unit discount is the snapshot's `productionVariations` rows, not an overlay row) |
| Node positions, per-deposit trips | `TripInputs` (stock and run-outs already in `depletion.ts`); rates live only in `gather.ts` |
| More series or notes (rates by node, idle villagers over time) | new `SimulationResult` fields; new `BuildOrderNote` codes |
| Community build order formats | a new parser beside `parseBuildOrderText` that produces a `BuildOrder` |
