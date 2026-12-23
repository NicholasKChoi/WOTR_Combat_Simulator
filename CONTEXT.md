# Context

## Component model

| Component | Paths | Owns |
|-----------|-------|------|
| site | `pages/index.js`, `pages/_app.js`, `components/layout.*`, `utils/**`, `styles/**` | Landing page and routing, shared Layout, shared helpers and styles |
| wotr-combat-simulator | `pages/apps/combat-simulator.js`, `components/apps/combat-simulator/**`, `lib/combat-simulator/**`, `pages/api/fight.ts` | Army input form, `/api/fight` battle simulation, results view |
| starcraft-helper | `pages/apps/starcraft-helper.js` | Partner pairing, map strike and map pick, all client-side |
| aoe4-build-order | `pages/apps/aoe4-build-order.*`, `components/apps/aoe4-build-order/**`, `lib/aoe4-build-order/**`, `pages/api/aoe4-build-order/**`, `data/aoe4-build-order/**` | Build order input, simulation, timing report, versioned game data |

The apps don't depend on each other. The only shared code is the site component.

## Key surfaces

The request and response contract for every route under `pages/api/` lives in `docs/api/openapi.json`
on `main` (SGS-006), with shared types in `lib/combat-simulator/fight-api.ts`. That spec is authoritative;
this list only names the surfaces.

- `POST /api/fight`: WOTR combat simulator (`operationId: runFight`).
- `POST /api/aoe4-build-order/simulate` (`operationId: simulateBuildOrder`).
- `POST /api/aoe4-build-order/builds` (`operationId: saveBuild`), and `GET` and `DELETE /api/aoe4-build-order/builds/{id}` (`getSavedBuild`, `deleteSavedBuild`); handlers in `lib/aoe4-build-order/api-route.ts` and `lib/aoe4-build-order/builds-routes.ts`.
- `POST /api/aoe4-build-order/named-builds` (`createNamedBuild`) and `GET`, `PUT`, `DELETE`, `PATCH /api/aoe4-build-order/named-builds/{id}` (`getNamedBuild`, `updateNamedBuild`, `deleteNamedBuild`, `renameNamedBuild`); handlers in `lib/aoe4-build-order/named-builds-routes.ts`.
- AoE4 build checking: `lib/aoe4-build-order/schema.ts` (`checkBuildOrder`, `checkSimInputs`, `buildOrderCatalog`) and `lib/aoe4-build-order/text-to-build.ts` (`textToBuildOrder`), both zod-based.
- Routes: `/`, `/apps/combat-simulator`, `/apps/starcraft-helper`, `/apps/aoe4-build-order`.
- AoE4 build library list merges (SGS-124, beside design/M8.md C6): `withMyBuilds(list, mine)` and `withLoadedEntry(list, entry)` in `components/apps/aoe4-build-order/build-library.ts`; acceptance helper `acceptBeforeUnload(page)` in `acceptance/helpers.ts`.
- AoE4 chart view selection (SGS-137, design/M9.md C7): `gatherRatesSeries(view, run)` and `unitsProducedSeries(view, run)` in `components/apps/aoe4-build-order/result-series.ts`.
- AoE4 Units chart upgrade dots (SGS-198, beside design/M11.md C13, C16): `visibleUpgradeDots(dots, run, shown, hidden)` in `components/apps/aoe4-build-order/result-series.ts`, the rule for which upgrade dots a chart draws and at what value. Beside it in the same file: `upgradeTierName` (the tier name shown for an upgrade dot), `tierTextSlots` (groups tier texts that would overlap) and `placeTierText` (placement of one tier text).
- AoE4 M11 surfaces (SGS-200, beside design/M11.md): `waitDetailText` in `lib/aoe4-build-order/wait-detail.ts` (the wait reason text); `unitLineSeries` and `unitUpgradeDots` in `components/apps/aoe4-build-order/result-series.ts`; `MarkerControl` in `components/apps/aoe4-build-order/chart-legend.tsx` and `chart-markers.ts` (the one marker control for every chart).
- AoE4 build sets (SGS-225, beside design/M14.md): `createSetFixture(request, builds, client?)` in `acceptance/helpers.ts` (the set fixture the M14 chart and compare specs use); set library surfaces `setEntry`, `mySetEntries`, `BUILD_SET_QUERY_KEY` in `components/apps/aoe4-build-order/`.
- AoE4 compare table (SGS-227, beside design/M14.md): `compareTable`, `CompareRun` (with its `durationSeconds`) and the page's compare-run builder in `components/apps/aoe4-build-order/compare.ts`.
- AoE4 search hole readability (SGS-275, beside design/M20.md): `holeUses`, `holeValueCount` and the combination-count helper in `lib/aoe4-build-order/search/template.ts`.
- AoE4 search line marks (SGS-279, beside design/M20.md): `SearchLineMark` and `searchLineMarks` in `lib/aoe4-build-order/search/search-marks.ts`.
- AoE4 page search (SGS-256, beside design/M17.md): `SearchPanel` and `createSearchRun` in `components/apps/aoe4-build-order/`; `composeSearchTemplate` in `lib/aoe4-build-order/search/template-form.ts`; `bestBuildName` and `addToSetPlan` in `components/apps/aoe4-build-order/search-add-to-set.ts`.

## Design docs

| Topic | Doc | Authoritative for |
|-------|-----|-------------------|
| WOTR combat rules | `docs/combat-simulator.md` (on `main`, SGS-001) | Dice, leaders, casualties, round loop, input bounds, outcome reporting |
| StarCraft helper | `docs/starcraft-helper.md` | Player list, map pool source, strike limits, edge states |
| AoE4 build order | `docs/aoe4-build-order.md` (model: rules, data source, timing outputs), `docs/aoe4-build-order-format.md` (input, routes, result), `docs/aoe4-build-order-ui.md` (page behavior) (on `main`, SGS-171) | Simulation model; build format and routes; page behavior |

AoE4 behavior is also stated outside the design docs. A ticket's docs-made-untrue search covers these
too: `README.md` (Apps table), `ARCHITECTURE.md` (module rows), `lib/aoe4-build-order/README.md`
(module map and event loop), `data/aoe4-build-order/README.md` (each prebuilt build's notes, timings and
omitted techs), `components/apps/aoe4-build-order/page-help.tsx` (the help dialog text), and
`docs/api/openapi.json` (result fields).

## Test layers

What each test layer here can observe. A criterion names a layer that can see it; logic only a test
can check moves into an exported pure function a unit test calls.

- Unit (`npm test`, vitest): only `*.test.ts` under `utils/`, `lib/`, `components/`, in Node with no
  DOM. Components are tested with `renderToStaticMarkup`: one static render, so no effects or layout
  effects, no portals, no hover or focus, no state an event sets (an in-flight save, an open form), no
  computed style or layout (CSS modules give class names only), and no recharts SVG. Unexported
  functions and component locals are out of reach.
- Acceptance (`npm run acceptance`, Playwright, Chromium, `acceptance/*.spec.ts`): the real page on
  `next dev`. Computed styles, layout, hover and focus, held requests, and state after events. Text
  edits settle after the auto-run pause: wait for `auto-run-status` `data-status` before asserting on
  the converted build.
- A reload does not keep the editor text: the page starts from the first build, or the build `?n=` or `?b=`
  names, and restores nothing but the build named by `?s=`, `?n=` or `?b=`.

## Out of scope

Repo-wide: no project's tickets touch these.

- `golang/` (Go prototype and its create-react-app frontend). Not deployed, and no Go toolchain.
- StarCraft Helper: frozen. No code tickets touch `pages/apps/starcraft-helper.js` (its design doc is `docs/starcraft-helper.md`). Its invariants (H1–H3) still
  apply if a shared-code change affects it.
