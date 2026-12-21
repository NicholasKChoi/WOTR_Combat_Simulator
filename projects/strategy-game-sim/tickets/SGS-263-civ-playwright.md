# SGS-263: Cover the civ picker in Playwright, pick the acceptance helper's catalog by the text's civ, and describe two civs in ARCHITECTURE.md

- **Type**: Chore
- **Component**: aoe4-build-order
- **Milestone**: M18
- **Priority**: medium
- **Risk**: low
- **Invariants**: AoE4 Build Order Simulator A1, A2, A3
- **Unverified assumptions**: the Abbasid paste text the spec uses (starting from the design's sample: `civ: abbasid`, `start -> sheep`, a House of Wisdom build at 0:00) converts and simulates with no issue against the Abbasid data and routes that SGS-258 and SGS-259 ship, and an Abbasid-only id in it fails against the English catalog (the spec first asserts both, so a text that proves nothing fails loudly); a native `<select>` takes Tab focus and Playwright's `selectOption` fires the `change` event the page's handler reads in Chromium; a build saved through the named-builds route with `civ: 'abbasid'` comes back through `?n=` with the same civ (the routes' round trip is SGS-259's, exercised here for real by the spec)
- **LOC estimate**: 20 (business logic: `buildOrderFrom` in `acceptance/helpers.ts` about 12, `ARCHITECTURE.md` one table row; the new spec is about 120 lines of test code, excluded)
- **Depends on**: SGS-261
- **On merge**: none
- **Source**: M18.5 (Playwright covers picking Abbasid and simulating a build; ARCHITECTURE.md describes two civs) of `MILESTONES.md`; `design/M18.md` Behavior rules (page civ select, set compare, saves) and the M18.5 row of the Modules table; outline F of `plans/M18-20261221.md`

## Context

After SGS-258 to SGS-261 the page lets the owner pick a civ, but no browser test drives it, and the acceptance helper `buildOrderFrom(text)` still converts every text against the English catalog, so any spec that feeds it a `civ: abbasid` text throws `unknown civ`. This ticket adds one spec for the picker's three user-visible paths (pick and run, reopen a saved link, a mixed set), makes `buildOrderFrom` follow the text's civ, and adds the civ data and catalog to ARCHITECTURE.md's module table. It changes no product behavior.

## Scope

All paths are under the repo root; code is read at `origin/main`, with SGS-258 to SGS-261 as their tickets describe them. Names are used exactly: `CIV_IDS`, `CIV_NAMES`, `DEFAULT_CIV`, `CivId` (`lib/aoe4-build-order/model.ts`, SGS-258); `civCatalog(civ)` (the new `civ-catalog` module under `lib/aoe4-build-order/`, SGS-259, memoized per civ); `textCiv(text)` (`lib/aoe4-build-order/parse-text.ts`, SGS-260); the `CivSelect` (`data-testid="civ-select"`, visible label `Civ`, one option per `CIV_IDS` entry showing `CIV_NAMES[id]`, in the run bar after the Build select and the member picker and before the duration field, disabled while a set is open or a load runs, SGS-261).

This is a Chore: no code a user runs changes, and pre-existing tests keep their assertions. Its Type stays Chore only while that holds.

**Helper** (`acceptance/helpers.ts`, `buildOrderFrom`): the catalog it converts against is `civCatalog(textCiv(text))` instead of the one English catalog it builds and caches today (the module-level `catalog` variable and the lazy `require` of `data`). It keeps its lazy load, so specs that never convert paste (the WOTR ones) do not load game data, and it keeps its throw on a failed conversion with the issues' messages. The English result for any text without a civ line is unchanged. Update the comment above it to match. Imports of `buildOrderCatalog` and `BuildOrderCatalog` that this leaves unused go with it.

**New spec** (`acceptance/aoe4-civ.spec.ts`; shape from `acceptance/aoe4-save-open.spec.ts` and `acceptance/aoe4-set-member-dropdown.spec.ts`: `gatedTest('aoe4-civ')`, the shared helpers, a warm-up `beforeAll` like theirs for the first compile). Its Abbasid text is inline in the spec, never read from the shipped-build fixtures, so it does not depend on the Abbasid build fixture sibling. It uses `CIV_NAMES` and `CIV_IDS` from `model.ts` for labels rather than retyping them. Cases, each a test:
- **Pick and run.** On the default page the select shows English. Replace the text with the inline Abbasid text minus its civ line, or keep the default text, then choose Abbasid through the select (by its `CIV_NAMES` label). The text area's value then starts with a `civ: abbasid` line and holds the steps that were there before; a run settles (`waitForRun`) and the posted simulate body's `buildOrder.civ` is `abbasid`; the results render (a chart or the key results are visible, so the run did not end in an issue list). Choosing English again removes the civ line, the select shows English, and the next posted body's civ is `english`.
- **Validation follows the civ.** With an Abbasid-only id in the text under the English civ, the issue list shows an issue for that id and no run is posted; choosing Abbasid clears the issue and runs. This is the case that fails if the page validates against one catalog.
- **Reopen a saved link.** Pick Abbasid, save a copy through the page (`saveCopy`), and read the created id; open `?n=<id>` in a fresh page (`page.goto(`${AOE4_PAGE}?n=<id>`)`), and the select shows Abbasid, the text starts with `civ: abbasid`, and a run settles with the posted body's civ `abbasid`. Also create a `?b=` build by the API with `buildOrderFrom(inline Abbasid text)` through `postBuild` and open it with `openSavedBuild`: the select shows Abbasid. The posted body's civ is read, not assumed.
- **A mixed-civ set.** Build one English and one Abbasid named build (`createNamedFixture` with `buildOrderFrom` bodies, the English one from `saveBody`'s shape) and a set over them (`createSetAs`), open it with `openBuildSetLink`. Both runs show: the run legend (`chart-run-legend-item`) lists two runs; the simulate posts for the set carry both civs; the civ select is disabled while the set is open; switching the active member through `switchToMember` changes the select's shown value between English and Abbasid; the set loads with no issue shown.
- **Keyboard.** With no set open, focusing the Build select and pressing Tab reaches the control labelled `Civ`; and with the select focused, changing it with the keyboard (an arrow key) rewrites the text and runs, so a user never needs the mouse.

Specs that load Abbasid data or save to the stores spend the save rate budget of `client` (the `gatedTest` fixture); use `uniqueClient` fixtures as the neighbours do. Repeated setup steps are helpers in the spec or in `helpers.ts`: `npm run lint:dup` checks `acceptance/` for copied code.

**Existing spec for the helper** (`acceptance/aoe4-build-order-from.spec.ts`): add a case that `buildOrderFrom` of an Abbasid text (with an Abbasid-only id) returns an order whose `civ` is `abbasid`, and that the same text's English-only counterpart still returns `english`; the existing assertions stay as they are. The spec's loop over `listBuilds()` then also covers a shipped Abbasid build once one exists.

**Docs** (`ARCHITECTURE.md`): the table of where things go has a row per AoE4 module group and none for the per-civ game data or the catalog. Add one row for them, naming `data/aoe4-build-order/aoe4world/<civ>.json` and `rules/<civ>.json` as the per-civ data files, `lib/aoe4-build-order/data.ts` (`loadGameData(civ)`) and the `civ-catalog` module (`civCatalog`, `catalogForRequest`) as the one place a catalog is built for a civ, and that a build's civ, not a hardcoded one, picks them on the server and the page. State the rule a reader needs (no module builds an English-only catalog; the page, the routes and the search read a civ's catalog through `civ-catalog.ts`); never quote a count of civs or files. Link the format and UI docs for behavior as the neighbouring rows do. No other statement in the file is made untrue: a search of `ARCHITECTURE.md` for `english` and `catalog` found no other site.

**Docs and comments this does not make untrue** (searched): `acceptance/helpers.ts` is the only file with an English-catalog helper; `saveBody` keeps `civ: 'english'` (its saves are English by design); `docs/aoe4-build-order-ui.md` and the format doc are SGS-259 to SGS-261's.

**Sibling note for the manager** (not a Scope item): `acceptance/aoe4-build-order-from.spec.ts` and `acceptance/aoe4-build-order-client-check.spec.ts` loop every `listBuilds()` entry through `buildOrderFrom`, so the ticket that appends the shipped Abbasid Dark Age build to `builds.ts` fails both specs unless the helper change here has landed first. That ticket should depend on this one.

**Out of scope:** any product code, the Abbasid build fixture and `builds.ts`, any other acceptance spec's edits beyond `aoe4-build-order-from.spec.ts`, the format, search and UI docs, OpenAPI.

## Diagrams

Test and documentation change, no component crossing in shipped code; no diagram required.

## Acceptance criteria

- [ ] `buildOrderFrom` follows the text's civ: a text with `civ: abbasid` and an Abbasid-only id converts to an order whose `civ` is `abbasid` with no issue; the same id with no civ line throws with the issues' messages as before; an English text converts as it does today. Proven by the new case in `aoe4-build-order-from.spec.ts`, which fails if the helper converts every text against English (the Abbasid text throws).
- [ ] `acceptance/aoe4-civ.spec.ts` passes alone and covers: choosing Abbasid in the page's select adds a `civ: abbasid` first line, keeps the steps, and posts a simulate body with civ `abbasid` that settles with results shown; choosing English removes the line and the next body's civ is `english`. A test fails if the select does not rewrite the text or the posted civ stays English.
- [ ] The spec covers validation by civ: an Abbasid-only id under English shows an issue and posts no run, and choosing Abbasid clears it and runs. A test fails if the page validates against one catalog.
- [ ] The spec covers reopening: a copy saved as Abbasid reopens by `?n=` with the select showing Abbasid, the text starting with `civ: abbasid`, and a run posted with civ `abbasid`; an API-created `?b=` build with civ `abbasid` opens with the select showing Abbasid. A test fails if the saved civ is lost on the round trip.
- [ ] The spec covers a mixed set: a set of one English and one Abbasid named build shows two runs in the run legend, posts both civs, shows the select disabled while the set is open, and shows English or Abbasid in the select as the active member is switched. A test fails if one catalog serves every member (the Abbasid member would end in an error) or if the select stays enabled in a set.
- [ ] The spec covers the keyboard: Tab from the Build select reaches the control labelled `Civ`, and an arrow key on it changes the civ and runs. A test fails if the select is not in the Tab path after the Build select.
- [ ] Each case of the new spec first asserts the condition it depends on (the text's civ before the action, the issue present before the choice), so it cannot pass vacuously, and the implementer mutation-checks each case (the page's civ rewrite, the per-member catalog, the helper's catalog choice) in a scratch checkout and records the result in the report.
- [ ] `ARCHITECTURE.md` has one row that names the per-civ data files and the civ catalog module and says a build's civ picks the catalog on the server and the page; no section quotes a count of civs or files. Review reads the row against the code it names.
- [ ] Pre-existing tests keep their assertions: the only edit to an existing spec is the added case in `aoe4-build-order-from.spec.ts`, and `npm run lint` (typecheck and `lint:dup`) passes.
- [ ] No INVARIANTS.md regressions

## Open questions

none
