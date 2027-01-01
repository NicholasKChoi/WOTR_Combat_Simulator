# Build order simulator internals

A map of the code in this directory: which module does what, how a build order flows from pasted text to a
result, and how the event loop advances. It states no rules. The design docs are the only authority on
behavior; each section below links to the one that holds its rules.

- [Model doc](../../docs/aoe4-build-order.md): the model, data sources, depletion, technologies, CivRules
  seams and extension points.
- [Format doc](../../docs/aoe4-build-order-format.md): the build order input, the routes and the outputs.

The HTTP handlers are the files under `pages/api/aoe4-build-order/`: `simulate.ts`, `builds/`,
`named-builds/` and `build-sets/`. They are thin; the logic they call lives here. The game data files are under
`data/aoe4-build-order/` and are described in that directory's own `README.md`. The command-line entry
points are `scripts/build-search.ts` (`npm run build-search`), which runs the build search below, and
`scripts/guide-check.ts` (`npm run guide-check`), which reports the simulator against the published guides.

## Module map

Test files (`*.test.ts`, `*.acceptance.test.ts`) sit beside the module they cover and are not listed.

### Text and checking

Rules: [Build order input](../../docs/aoe4-build-order-format.md#build-order-input).

- `parse-text.ts`: the paste grammar, text to `BuildOrder` and back (`parseBuildOrderText`,
  `formatBuildOrderText`). It checks grammar only; ids, bounds and cross-field rules are left to `schema.ts`.
- `text-to-build.ts`: `textToBuildOrder`, the paste-to-build conversion. It parses with `parse-text.ts`, then
  checks the result with `checkBuildOrder`, and returns the order with its line map or the issues sorted by line.
- `schema.ts`: the zod checks. `checkBuildOrder` and `checkSimInputs` validate a build order and the
  simulation inputs against a catalog; `buildOrderCatalog` derives that catalog from the game data. It also
  owns `SIM_INPUT_BOUNDS`, `INPUT_DEFAULTS` and the `BuildOrder`, `BuildStep`, `BuildStart` and `Trigger` types.
- `repeat.ts`: `expandRepeats`, the one place copies of a repeated step are made, and `expandedStepCount`, the
  step count after repeats that `schema.ts` caps. Browser-safe: it imports only types.
- `civ-catalog.ts`: `civCatalog`, each civ's catalog built once and reused by the route handlers, and
  `catalogForRequest`, the catalog of the civ a request body's `buildOrder.civ` names, or of the default civ.
- `step-options.ts`: `stepOptions`, the lists of actions, ids and triggers a step may use, which `schema.ts`
  builds its catalog on.

### Types and data

Rules: [Data sources](../../docs/aoe4-build-order.md#data-sources).

- `model.ts`: the shared types and constants: node and resource ids, `SimInputs`, `SimulationResult` and the
  series, step timing, warning, issue and marker types.
- `api.ts`: the request and response types of the simulate route and the saved-builds routes. The OpenAPI
  document is the contract; this file mirrors it.
- `data.ts`: the `GameData`, snapshot and rules types, `buildGameData`, and `loadGameData`, which reads the
  data files and caches the result.
- `data-schema.ts`: zod schemas for the three data file shapes (snapshot, base rules, civ rules).

### The engine

Rules: [Model rules](../../docs/aoe4-build-order.md#model-rules).

- `simulate.ts`: `simulateBuildOrder`, the event loop, the engine state, the step handlers for `produce`,
  `pause`, `rally`, `build` and `move`, production queues and result assembly. See [The event loop](#the-event-loop).
- `engine-common.ts`: cost and payment helpers (`costOf`, which takes a unit's raw cost from the snapshot's
  `productionVariations` row for its producing building when there is one; `modifiedCostOf`, which passes that
  per-unit cost through the active cost effects, floors it at 0 and scales it by the unit count, and which every
  engine payment and affordability check reads; `canAfford`, `canAffordHeld`, `payCost`), the
  resource tolerance, `instanceFree`, the one test of whether a building instance is free for a step, and small
  bookkeeping shared by handlers.
- `gather.ts`: `effectiveGatherRate`, the per-villager rate for a node.
- `construction.ts`: `constructionSeconds`, build time for a number of builders, and
  `modifiedConstructionSeconds`, which passes it through `constructionModifier` for the engine and the
  auto-house planner.
- `houses.ts`: `planAutoHouse`, the automatic house planning.
- `depletion.ts`: the finite node stock, draw-down, run-out times, idle arrivals and the depletion results and
  warnings. Rules: [Depletion](../../docs/aoe4-build-order.md#depletion).
- `effects.ts`: the overlay effect interpreter (`modifiedValue`, `modifiedValues`) and `classifyTech`, which sorts a technology
  into supported and ignored effects. Rules: [Technologies](../../docs/aoe4-build-order.md#technologies).
- `research.ts`: the `research` step handler, which waits on a `techRequires` tech not yet researched and
  takes the first free instance of its candidate buildings, the research completion (which spawns a tech's
  `researchGrants` units through the engine's `spawn` member), unit upgrade conversion and the research notes.
- `wait-detail.ts`: what a waiting step waits for: the builders a handler calls to describe a failed check
  (`ageWait`, `buildingWait`, `busyWait`, `techWait`, `resourceWait`, `villagerWait`, `populationWait`), the key and
  breakdown reason of a detail, and its words (`waitDetailText`). Browser-safe: its only value imports are
  `model.ts`, `engine-common.ts`, `landmarks.ts` and `effects.ts`.
- `civ-rules.ts`: the `CivRules` hook interface and `civRules`, the per-civilization lookup. Rules:
  [CivRules seams](../../docs/aoe4-build-order.md#civrules-seams).
- `abbasid-rules.ts`: `ABBASID_RULES`, the Abbasid Golden Age (`gatherRateModifier`, `constructionModifier`)
  and the first mill's orchard (`onBuildingComplete`), with every number read from `rules/abbasid.json`. Rules:
  [CivRules seams](../../docs/aoe4-build-order.md#civrules-seams).
- `landmarks.ts`: the class-name rule that identifies a landmark.
- `age-up.ts`: `advanceAge`, the one age advance that a landmark's completion and an age-up technology's
  research completion both take. Rules: [Model rules](../../docs/aoe4-build-order.md#model-rules).
- `markers.ts`: chart marker kinds and ordering for age-ups and research; a research marker carries the unit
  line it upgrades.
- `unit-lines.ts`: `unitLineName`, the display name of a unit line, which `simulate.ts` puts on every
  `unitsProduced` series.
- `production-buildings.ts`: which buildings produce units, and their per-sample count series.
- `format-time.ts`: `formatMinSec`, the time text used in messages and the text format.

### Saved builds and routes

Rules: [Route](../../docs/aoe4-build-order-format.md#route), with
[Builds routes](../../docs/aoe4-build-order-format.md#builds-routes),
[Named builds routes](../../docs/aoe4-build-order-format.md#named-builds-routes) and
[Build sets routes](../../docs/aoe4-build-order-format.md#build-sets-routes).

- `api-route.ts`: what every route shares: the reply shape, `sendReply`, the method-not-allowed and issue
  errors. Browser-safe.
- `builds-routes.ts`: the save and read replies for saved builds, the error helpers every builds route reuses,
  and the create, read and write path (`EditableKind`) that the named-builds and build-sets replies share.
- `named-builds-routes.ts`: the create, read, update, rename and delete replies for named builds.
- `build-sets-routes.ts`: the create, list, read, update and delete replies for build sets.
- `build-set-list.ts`: the set list: its query schema, the set summaries, the name and civ filters, offset
  paging, the scan cap and the per-store cache that set creates and updates clear.
- `saved-builds.ts`: the saved-build record, its content-addressed id, storage keys and the checks a save
  request must pass.
- `named-builds.ts`: named-build ids, edit secrets, stored and public shapes, storage keys and header parsers.
- `build-sets.ts`: the build-set record and bounds, its storage key, key prefix and page path, and the checks a
  set request must pass. Browser-safe.
- `build-store.ts`: the `BuildStore` interface, the memory and file stores and `buildStoreFromEnv`, which picks
  the store for the environment. Named builds and build sets share the stores' keyed code; each store also lists
  its set ids (`listSetIds`) and keeps the save and set-list rate counters.
- `editable-store.ts`: `editableStoreMethods`, which maps one kind's keyed create, read, replace and delete onto
  the named-build and build-set methods of a `BuildStore`.
- `blob-build-store.ts`: the Vercel Blob `BuildStore`.
- `save-rate-limit.ts`: the per-client save limit and set-list limit, each on its own counter kept in the
  `BuildStore` as serverless instances share no memory.
- `builds.ts`: `listBuilds`, the prebuilt build orders from `data/aoe4-build-order/builds/`.

### Build search

Rules: [the build search doc](../../docs/aoe4-build-order-search.md). Every module here is browser-safe: none imports `node:*`, `fs`, `process` or React.

- `search/template.ts`: `parseSearchTemplate` and `expandSearchTemplate`, the template grammar (holes, `#if`, `#repeat`, `#search` directives), with `readSearchDirectives` (the `#search` lines of a text), `parseTemplateSeconds` (the template's m:ss time grammar), `holeUses` (where a body uses each name, read with the parser's own line grammar), `holeValueCount` (how many values a values text gives, through the parser's `holeValues`) and `combinationCount` (the product of those counts over the form's rows).
- `search/template-form.ts`: the page's search form (`SearchForm`), written as `#search` lines and composed with the template body (`composeSearchTemplate`), `#search` lines moved from a body into the form (`importSearchDirectives`), and template issues mapped back to a form field or body line (`locateTemplateIssue`).
- `search/search-marks.ts`: `searchLineMarks`, the holes behind each output line of a searched build (the holes its body line uses plus those of its enclosing `#if` and `#repeat` blocks, read through `holeUses`), which the page shows as marks after Apply or Add to set.
- `search/worker-protocol.ts`: the message shapes between the page and the search worker (`SearchWorkerRequest`, `SearchWorkerMessage`, `SearchProgress`).
- `search/hole-scores.ts`: `holeScores`, the best accepted score per hole value over a search's candidates.
- `search/score.ts`: `scoreSearchResult`, the score and constraints of one simulation.
- `search/optimize.ts`: `searchBuilds`, the seeded sweep, neighbour and pair moves, and restarts.
- `search/random.ts`: `seededRandom`, the seeded random stream.
- `search/cli-format.ts`: the command's argument parsing, log and summary text, and the save request.
- `search/cli-run.ts`: `runBuildSearch`, the whole command with its file reader, writer, `fetch` and game data injected.

`scripts/build-search.ts` is the command's entry point (`npm run build-search`); it wires `runBuildSearch` to the file system, the network and the process.

The page's Search view ([Searching from the page](../../docs/aoe4-build-order-ui.md#searching-from-the-page)) runs the same search in the browser through these modules under `components/apps/aoe4-build-order/`:

- `search-run.ts`: `createSearchRun`, the run controller (start, stop, and the run state).
- `search-panel.tsx`: `SearchPanel`, the Search view's form, body, run controls and table.
- `search-table-model.ts`: `searchTableModel`, what the results table shows.
- `search-worker-handler.ts`: `handleSearchStart`, one search run with its messages posted.
- `search.worker.ts`: the Web Worker entry, which runs `handleSearchStart` with `loadGameData`, so each run loads the data of its template's civ.
- `search-add-to-set.ts`: `bestBuildName`, `addToSetPlan` and `addToSetFailureMessage`, the Add to set decisions.

### Published guides

Rules for a guide file: [Guides](../../data/aoe4-build-order/README.md#guides) in the data README.

- `guides/guide-schema.ts`: `guideFileSchema`, the zod schema of one file in `data/aoe4-build-order/guides/`, and the
  types it gives (`Guide`, `Checkpoint` and their parts).
- `guides/guides.ts`: `listGuides`, the guides from `data/aoe4-build-order/guides/`.
- `guides/compare.ts`: `compareGuide`, which checks and runs a guide's build and returns each checkpoint's guide value,
  simulated value, difference, tolerance and status, with the problems of the guide itself; `circularityProblems`, the
  `time` triggers that could set a time the guide is compared with; and `defaultTolerance` with `DEFAULT_TOLERANCES`.
- `guides/report.ts`: `reportLines`, the command's report: each guide's checkpoints and problems, then counts and mean
  differences per guide and per checkpoint kind.
- `guides/summary.ts`: `summarizeGuides` and `GuideSummary`, the checkpoint counts by status and the largest Feudal and
  Castle miss.
- `guides/cli-run.ts`: `runGuideCheck`, the whole command with its line writer, file writer, guides and game data
  injected: arguments, comparison, report, `--write` and the exit code.

`scripts/guide-check.ts` is the command's entry point (`npm run guide-check`); it wires `runGuideCheck` to the process,
the file system, `listGuides` and `loadGameData`.

### Test support

`test-helpers.ts`, `route-test-support.ts`, `blob-fake-test-helpers.ts`, `cap-test-helpers.ts` and `production-floors.ts` are used only by tests and acceptance specs: engine run helpers, route reply fakes, the in-memory Blob fake, the orders at the request caps (the build with the longest paste text and saved record, and a costly build for the simulate time limits), and the production floor checks for the English prebuilt orders.

## Data flow

Rules: [Build order input](../../docs/aoe4-build-order-format.md#build-order-input) and
[Outputs](../../docs/aoe4-build-order-format.md#outputs).

- Parse: pasted text goes through `parseBuildOrderText` in `parse-text.ts`, which checks grammar only and yields a
   `BuildOrder` (with a line map).
- Check: `checkBuildOrder` in `schema.ts` checks the `BuildOrder` against the catalog from `buildOrderCatalog`.
   `checkSimInputs` does the same for the simulation inputs.
- Simulate: `simulateBuildOrder` writes out the checked order's repeats, then runs it over the game data and
   inputs.
- Result: a `SimulationResult`: the series sampled over time, the step timings, depletions, warnings and
   markers.

Call sites:

- `textToBuildOrder` runs the parse and check stages for a paste. The page and its auto-run call it in the browser;
  `saved-builds.ts` calls it to confirm a saved build reopens.
- The simulate handler in `pages/api/aoe4-build-order/simulate.ts` takes an already parsed `buildOrder` in the
  request body and never parses text; a body with a `text` field is rejected. It runs the check stage
  (`checkBuildOrder` on the body's `buildOrder`, `checkSimInputs` on its `inputs`) against
  `catalogForRequest(body)`, then the simulate stage on `loadGameData` of that catalog's civ, and replies with the result, or with the issues from either check.

## The event loop

`simulateBuildOrder` first writes out each repeated step as consecutive copies (`expandRepeats` in `repeat.ts`)
and runs only that expanded order, so every step index in the result is an index into it. It builds the engine,
then repeats until the last sample time is reached.

- `runInstant` settles everything that happens at the current time, in this order: collect run-outs, a house
   pass, `offerSteps`, `applyDueEvents`, a second house pass, a second `offerSteps` (events change population,
   supply and builders, so a step refused before them is offered again), `startProduction`, and a final
   house pass.
- The series are sampled for every sample time up to the current time (`sampleTimes` lays them out).
- `nextWake` picks the next time anything can change: the next sample, the next run-out, the next scheduled
   event, the wake time of the armed step's trigger, the time each waiting need becomes affordable, and the
   skip instant (`armedAt + skipAfterSeconds`) of each waiting step with `skipAfterSeconds`.
- Income is credited up to that time, wait time is accrued to the steps still waiting, and the clock moves.

Where the pieces plug in:

- `offerSteps` offers reaction steps, then the step at the cursor. Each step goes to its handler in
  `stepHandlers` (`produce`, `pause`, `rally`, `research`, `build`, `move`); `research` is
  `researchHandler` from `research.ts`. Once `runInstant` has left no event due at the current time and a
  waiting step's `armedAt + skipAfterSeconds` has come, the loop runs `runInstant` once more with a skip pass
  (`skipPassDue`): `'cursor'` while the cursor step's skip is due, else `'reactions'`. In that run's second
  `offerSteps` (the one after `applyDueEvents`), `offerStep` skips a step of that kind that did not start: it
  sets `skippedAt`, sets no reserve or hold for it, and the cursor moves on in the same pass; a skipped
  reaction is not offered again. While an event is due, or a reaction skip is still due after a `'cursor'`
  pass, the loop runs the instant again, so a zero-second walk the step after a cursor skip starts arrives
  before any reaction skip is decided. Rules:
  [Ordering and triggers](../../docs/aoe4-build-order.md#model-rules).
- A handler that cannot start a step returns what the step waits for as a wait detail built with `wait-detail.ts`.
  `offerStep` stores it as `waitingFor`, and `accrueWait` adds each waiting interval's seconds to `waitBreakdown`
  by reason and to `waitDetails` by target. Rules:
  [Wait details](../../docs/aoe4-build-order-format.md#wait-details).
- A `produce` or `research` step starts only on free instances (`instanceFree`). While a `produce` waits for a
  busy building, `offerSteps` records the instances it holds in `held`, `startProduction` pays nothing for the
  order of a held instance, and `houseDemand` leaves that order's rate out of the projected population.
  Rules: [Queues](../../docs/aoe4-build-order.md#model-rules).
- Payment checks come from `engine-common.ts` (`canAfford`, `canAffordHeld`, `payCost`) and are used by the
  handlers and by production, on costs from `modifiedCostOf`; step reserves, order needs, the auto-house hold
  and `planAutoHouse` read the same modified cost. A need that cannot be met feeds `nextWake`, so the wait is
  reported rather than the spend happening early.
- Depletion: `collectRunOuts` and `recordRunOuts` in the loop use `depletion.ts`, and `nextWake` asks it for
  the next run-out.
- Effects and rates: `gather.ts` and the production time calculation read `modifiedValue` from `effects.ts`,
  and `modifiedCostOf` reads `modifiedValues`, which modifies every cost property in one pass; `civ-rules.ts` hooks are called through the engine's rules.
- Houses: `runHousePass` calls `planAutoHouse` in `houses.ts`.
- Result assembly, after the loop ends: each step gets its final status (`skipped` when it has a `skippedAt`),
  then the depletion results, the step-stuck warnings, the step-skipped warnings and the farm idle warnings
  are sorted into `warnings`, and the series, markers, notes and
  step timings are returned as the `SimulationResult`. `unitSeries` builds `unitsProduced` with `unitLineName`.

## Where to change what

The model doc's [Extension points](../../docs/aoe4-build-order.md#extension-points) table names the seam for
each kind of addition, and [CivRules seams](../../docs/aoe4-build-order.md#civrules-seams) covers the hooks.
In terms of files:

- A new step action: its type in `schema.ts` and an entry in `stepHandlers` in `simulate.ts`; each of the
  handler's `started: false` returns names a `detail` built with the `wait-detail.ts` builders.
- A new wait detail kind: its type in `model.ts`, then its builder, breakdown reason, key and words in
  `wait-detail.ts`; a route change also updates `docs/api/openapi.json`.
- A new civilization rule: a hook in `civ-rules.ts`, called from the engine.
- A new data field: its type in `data.ts` and schema in `data-schema.ts`, then the data file under
  `data/aoe4-build-order/`.
- A new result series: the type in `model.ts`, then `simulateBuildOrder`; a route change also updates
  `docs/api/openapi.json` and `api.ts`.
