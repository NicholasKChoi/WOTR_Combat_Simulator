# Architecture

This site is a collection of independent apps for strategy games. Each app models one part of a game
with randomness, either to estimate odds or to make fair random picks. A landing page links to each app.

This file says where things go. It does not list every file; use `git ls-files` for that.

## Stack

- Next.js 16, Pages Router. Deployed on Vercel from `main`; every PR gets a preview deploy.
- React 19. TypeScript 7, `strict: true`. `tsconfig.json` only type-checks
  `.ts`/`.tsx`, so write new files as `.ts`/`.tsx`.
- Node 24.x (`engines.node` in `package.json`).
- Styling: Bootstrap 5 utility classes plus CSS modules. Combine class names with `classnames` (`cn`).
  The site root font size is 18px (`styles/global.css`), so 1rem is 18px: convert rem figures at 18.
- `golang/` is a retired prototype. It is not deployed and not maintained.

## Where files go

| Kind of file | Location | Notes |
|---|---|---|
| App page | `pages/apps/<app>.tsx` | One page per app. Renders inside `Layout`. Its URL is `/apps/<app>`. |
| App UI components | `components/apps/<app>/` | Used only by that app. |
| App logic (simulation, rules, stats) | `lib/<app>/` | Plain TypeScript with no React or Next imports, so it can be tested and reused by API routes. |
| AoE4 saved-build storage | `lib/aoe4-build-order/build-store.ts`, `blob-build-store.ts`, `editable-store.ts`, `save-rate-limit.ts` | `build-store.ts` is the `BuildStore` seam with its memory and file stores, `blob-build-store.ts` is the Vercel Blob store and the only non-test source file that imports `@vercel/blob`, and `save-rate-limit.ts` is the per-client save limit and set-list limit, each on its own counter in the store. Named builds and build sets share each store's keyed create, read, replace and delete code, mapped onto the `BuildStore` methods by `editableStoreMethods` in `editable-store.ts`; each store also lists its build-set ids (`listSetIds`). Behavior is in the [Storage section](docs/aoe4-build-order-format.md#storage) of the format doc. |
| AoE4 route logic | `lib/aoe4-build-order/api-route.ts`, `builds-routes.ts`, `named-builds.ts`, `named-builds-routes.ts`, `build-sets.ts`, `build-sets-routes.ts`, `build-set-list.ts` | `api-route.ts` holds what every AoE4 route shares (`RouteReply<Body>` and `sendReply`, whose body type each route handler's response type must include; `issuesError`; the 405 and not-an-object answers) and imports no server-only module, because browser-safe `saved-builds.ts` imports it. `builds-routes.ts`, `named-builds-routes.ts` and `build-sets-routes.ts` are the builds, named-builds and build-sets route logic as plain functions that return a reply. `builds-routes.ts` also holds the shared reply helpers `errorReply`, `storageUnavailable` and `idFailure`, and the create, read and write path both editable kinds use (`EditableKind`, `createEditable`, `readOrDeleteEditable`, `checkWriteCredentials`, `writeNextRevision`). `named-builds.ts` is browser-safe and holds the named-build ids, edit secrets, shapes and header parsers; `build-sets.ts` is browser-safe and holds the build-set record, bounds, keys and request check, reusing those ids and secrets; `build-set-list.ts` holds the set list behind `GET` on the build-sets collection (query check, member-reading summaries, filters, paging and a per-store cache). The route files under `pages/api/aoe4-build-order/` only adapt `req` and `res`: they call these functions and `sendReply`. |
| AoE4 civ data and catalog | `data/aoe4-build-order/aoe4world/<civ>.json`, `data/aoe4-build-order/rules/<civ>.json`, `lib/aoe4-build-order/data.ts`, `lib/aoe4-build-order/civ-catalog.ts` | The per-civ data files are `aoe4world/<civ>.json` (the upstream snapshot) and `rules/<civ>.json` (the rules overlay). `loadGameData(civ)` in `data.ts` and `civCatalog` and `catalogForRequest` in `civ-catalog.ts` are the one place a catalog is built for a civ. A build's civ, not a hardcoded one, picks the data and catalog on the server and the page: no module builds an English-only catalog, and the page and the routes read a civ's catalog through `civ-catalog.ts`, and the search loads the data of the civ its template's `civ:` line names. Behavior is in the [format doc](docs/aoe4-build-order-format.md) and the [UI doc](docs/aoe4-build-order-ui.md). |
| AoE4 wait wording | `lib/aoe4-build-order/wait-detail.ts` | The one home of what a step waits for: the detail builders the handlers call, a detail's breakdown reason and target key, and `waitDetailText`, its words. Browser-safe, because the page imports it for the step annotations: it imports only types from `simulate.ts` and takes values only from `model.ts`, `engine-common.ts`, `landmarks.ts` and `effects.ts`. Behavior is in the [Wait details section](docs/aoe4-build-order-format.md#wait-details) of the format doc. |
| AoE4 repeated steps | `lib/aoe4-build-order/repeat.ts` | The one place copies of a repeated step are made (`expandRepeats`), with the actions that may repeat and the step count after repeats that `schema.ts` caps. `simulateBuildOrder` expands the order first and runs only the copies. Browser-safe: it imports only types. Behavior is in Ordering and triggers in the [Model rules](docs/aoe4-build-order.md#model-rules). |
| AoE4 guide comparison | `lib/aoe4-build-order/guides/`, `data/aoe4-build-order/guides/` | `guide-schema.ts` is the schema and types of a published guide's file, `guides.ts` lists the guide files, and `compare.ts` runs a guide's build and measures its checkpoints against the guide, with the default tolerances and the check that no clock time of the guide sets a simulated time it is compared with. `report.ts` is the report text, `summary.ts` the summary numbers of all guides, and `cli-run.ts` the whole `npm run guide-check` command with its output and game data injected; `scripts/guide-check.ts` wires it to the process and the file system. The page does not import them, and the guide builds are not in its prebuilt list. How to add a guide is in the [data README](data/aoe4-build-order/README.md#guides). |
| AoE4 name form | `components/apps/aoe4-build-order/name-form.tsx` | The one name form for a build (input, range message, submit, Cancel, Enter and Escape) that Save as copy and Rename share, with `validBuildName`, the 1 to 100 character rule on the trimmed name. `save-build.tsx` renders it for both and holds the save, rename and conflict flow; no other module defines a build name form (the set form is `set-form.tsx`). Behavior is in the [UI doc](docs/aoe4-build-order-ui.md). |
| AoE4 data patch notice | `components/apps/aoe4-build-order/patch-notice.ts`, `data-patch.tsx` | `patch-notice.ts` decides the older-patch notice without React: `olderPatchSaves` (the saves whose recorded patch differs from the page's) and `openedSaves` (the list the page passes: the open set, then its members, else the selected entry). `data-patch.tsx` renders it: `DataPatchLine` (the patch under the Results heading) and `OlderPatchNotice`. `pages/apps/aoe4-build-order.tsx` wires them and stamps the page's patch on a successful save. Behavior is in the [UI doc](docs/aoe4-build-order-ui.md). |
| AoE4 set form | `components/apps/aoe4-build-order/set-form.tsx` | The New set and Edit set form (`SetForm`: name, three member selects, Save, Cancel, Enter and Escape) and its rules: `setRequest`, `canSaveSet`, `disabledOptionIds`, `sameMembers` and `memberOptions`, which reuses `validBuildName` from `name-form.tsx`. `pages/apps/aoe4-build-order.tsx` holds the create and edit flow. Behavior is in the [UI doc](docs/aoe4-build-order-ui.md). |
| AoE4 set browser | `components/apps/aoe4-build-order/set-browser.tsx`, `set-browser-model.ts`, `dialog-tab-wrap.ts` | The Browse sets button and dialog (`SetBrowser`: name and civ filters, paged rows, Open) over `listBuildSets` in `build-set-client.ts`. `set-browser-model.ts` holds the pure rules for which rows and notices show (`visibleRows`, `applyPage`, `browseNotices`); `dialog-tab-wrap.ts` is the one Tab wrap that this dialog and the help dialog share. `pages/apps/aoe4-build-order.tsx` holds the open handler. Behavior is in the [UI doc](docs/aoe4-build-order-ui.md). |
| AoE4 chart markers and zoom | `components/apps/aoe4-build-order/chart-markers.ts`, `chart-zoom.ts` | `chart-markers.ts` is the one home of every chart marker rule: the colours, the kind labels, which kinds are drawn and labelled, and where labels go. It also owns the page-side time mark: its colour, label and label position. No other module defines a marker colour, label or kind list. `chart-zoom.ts` is the pure time-window math (zoom, clamp, pan, the time at a pointer position, the rows in a window): no React, and no import but types. Behavior is in the [UI doc](docs/aoe4-build-order-ui.md). |
| AoE4 build search | `lib/aoe4-build-order/search/` | `template.ts` parses and expands search templates, `score.ts` scores one simulation, `optimize.ts` is the seeded search, `random.ts` its random stream, `hole-scores.ts` the best accepted score per hole value, `cli-format.ts` the command's arguments, text and save request, `cli-run.ts` the whole command with its input and output injected, `template-form.ts` the page's search form and how it composes with the template body, and `worker-protocol.ts` the messages between the page and the search worker. None imports `node:*`, `fs`, `process` or React, so they stay browser-safe; `scripts/build-search.ts` is the only file that reads files, the network and `process.argv`. Rules are in [docs/aoe4-build-order-search.md](docs/aoe4-build-order-search.md). |
| AoE4 page search | `components/apps/aoe4-build-order/search-run.ts`, `search-panel.tsx`, `search-table-model.ts`, `search-worker-handler.ts`, `search.worker.ts`, `search-add-to-set.ts` | The page's Search view: `search-run.ts` the run controller, `search-panel.tsx` the view, `search-table-model.ts` the results table, `search-worker-handler.ts` one search run, and `search-add-to-set.ts` the Add to set decisions. `search.worker.ts` is the repo's one Web Worker: the only `new Worker` call is the page's `createWorker` in `pages/apps/aoe4-build-order.tsx`, and the worker imports `lib/` code only (through `search-worker-handler.ts`), never React. Behavior is in the [UI doc](docs/aoe4-build-order-ui.md#searching-from-the-page). |
| Local saved builds | `.builds-local/` | Git-ignored. The file store writes here; see the [Storage section](docs/aoe4-build-order-format.md#storage) for when and how to override it. |
| App API route | `pages/api/<app>/<action>.ts` | A thin handler: validate input, call `lib/<app>/`, return JSON. Every file under `pages/api/` becomes a public route, so put only route handlers here. |
| App static data (unit stats, map pools) | `data/<app>/` | Versioned data files. When the data comes from a game patch or season, label it with that. |
| App design doc | `docs/<app>.md`, or `docs/<app>-<topic>.md` files beside it when one file is too long | The app's purpose, the rules it implements, and its edge cases. Reviews judge behavior against it. |
| API spec | `docs/api/openapi.json` | One OpenAPI (JSON) spec for every route under `pages/api/`. Update it in the same change as the route. |
| Shared UI | `components/` (outside `components/apps/`) | For example `layout.js`. |
| Shared helpers | `utils/` | Code used by more than one app. |
| Styles | `styles/` for global and shared modules; `<component>.module.css` next to a component. | |
| Static assets | `public/` | Served from the site root. |
| Acceptance tests | `acceptance/` | End-to-end tests that drive the running site over HTTP and through the browser. |
| Scripts | `scripts/` | Scripts run by hand or through an npm script (for example `npm run smoke:preview`). Not deployed and not imported by the app. A `.mjs` script runs with Node and `tsconfig.json` does not type-check it, so it imports nothing from `lib/`, `components/` or `pages/`. A `.ts` script runs with `tsx`, is type-checked by `tsc`, and may import from `lib/`, as `scripts/build-search.ts` does. |

## Rules

- **Apps are independent.** An app never imports another app's `components/apps/<app>/`, `lib/<app>/`,
  or `data/<app>/`. Code that two apps need moves to `utils/` or shared `components/`.
- **Every app is reachable.** A new app adds a link in `pages/index.js` and wraps its page in `Layout`.
- **Every simulation is bounded.** Every numeric input and every iteration count has a maximum that is
  checked before the work starts.
- **Game rules live in the design doc.** A change to an app's rules updates the `docs/<app>*.md` file that states the rule in the same PR.
- **The AoE4 build order is checked for copied code.** `npm run lint:dup` runs two jscpd configs and fails
  if either finds a clone. `.jscpd.json` checks the AoE4 lib, components, API route and `acceptance/` for
  blocks of at least 8 lines and 70 tokens. `.jscpd.tests.json` checks the same paths, limited to test files
  and test helpers, for blocks of at least 5 lines and 70 tokens. Shared test helpers live in
  `lib/aoe4-build-order/test-helpers.ts`, `components/apps/aoe4-build-order/storage-test-helpers.ts`,
  `components/apps/aoe4-build-order/fetch-test-helpers.ts` and `acceptance/helpers.ts`.
- **Acceptance tests scroll hover and focus targets into view instantly.** Playwright `hover()` and `focus()`
  scroll the page when the target is out of view, and the Bootstrap stylesheet makes that scroll smooth. Rows
  then slide under the still pointer and fire late `pointerenter` events that change state after an assertion
  passed. A test scrolls its targets into view with `scrollIntoView({ behavior: 'instant' })` on the element
  before the hover and focus sequence, as `acceptance/aoe4-build-order-step-band.spec.ts` does, so no step
  scrolls. `scrollInstantly` in `acceptance/helpers.ts` is different: it scrolls the window to a y offset,
  not to a target.
- **The AoE4 build-order page is desktop-only.** It is supported from 1200 px wide. Below that the page keeps
  its 1200 px layout and the document scrolls sideways, with no notice. Its CSS has no viewport media queries or
  container queries, and its acceptance specs use viewports 1200 px wide or wider, except the one spec that checks
  the below-minimum behavior, `acceptance/aoe4-min-width.spec.ts`.

## Adding an app

1. Write `docs/<app>.md` (split it into `docs/<app>-<topic>.md` files if it grows too long): its purpose, the rules it models, its inputs and their limits, and what it reports.
2. Put the logic in `lib/<app>/`, the page in `pages/apps/<app>.tsx`, and the components in `components/apps/<app>/`.
3. If it needs a server route, add `pages/api/<app>/<action>.ts` and describe it in `docs/api/openapi.json`.
4. Link it from `pages/index.js`.
5. Add acceptance tests under `acceptance/`.

## Existing code that predates this layout

These files work as they are. Move them only as part of a change that already touches them.

- The WOTR combat simulator's logic and army model live in `lib/combat-simulator/`, and
  `pages/api/fight.ts` is its route handler.
- The existing pages and components are `.js`.
