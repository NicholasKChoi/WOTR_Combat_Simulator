# SGS-263 implementer report

- Ticket: SGS-263, branch `sgs-263-civ-playwright`, base `origin/main` (d767502).
- Tip: `955c97bfb706255a374d7c114267da7874876fb4` (one commit on the base).
- Checkout: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-263-civ-playwright`

## Files touched

- `acceptance/helpers.ts`: `buildOrderFrom` converts against `civCatalog(textCiv(text))`. The module-level `catalog` variable and the lazy `data` require are replaced by a lazy require of `civ-catalog`. The unused `buildOrderCatalog` and `BuildOrderCatalog` import is replaced by `textCiv`. The comment above it is updated.
- `acceptance/aoe4-civ.spec.ts` (new): six tests (pick and run, validation by civ, `?n=` reopen, `?b=` open, mixed set, keyboard) plus a warm-up `beforeAll`.
- `acceptance/aoe4-build-order-from.spec.ts`: three added tests (Abbasid text converts as `abbasid`; the same Abbasid-only id with no civ line throws; an English text stays `english`). Existing tests untouched.
- `ARCHITECTURE.md`: one table row, "AoE4 civ data and catalog".

## Tests run

- `npx playwright test acceptance/aoe4-civ.spec.ts acceptance/aoe4-build-order-from.spec.ts` (under `run.sh`, after `link-node-modules.sh` and `npm run acceptance:setup`): 14 passed: 6 in the civ spec, 8 in the `from` spec (5 existing, 3 new).
- `npm test` (`commands.unit`): 4398 passed, 2 skipped (the 2 live-blob tests `REPO.md` Tooling gaps accepts), 1 file skipped.
- Acceptance spec files added or edited, with the single-file command and result:
  - `acceptance/aoe4-civ.spec.ts`: `npx playwright test acceptance/aoe4-civ.spec.ts` after `acceptance:setup`; 6 passed in the two-spec run (14 total with the 8 of the `from` spec).
  - `acceptance/aoe4-build-order-from.spec.ts`: `npx playwright test acceptance/aoe4-build-order-from.spec.ts`; 8 passed.
- Invariants the tests encode: the page's select rewrites the `civ:` line and keeps the steps. The posted `buildOrder.civ` follows the text. Validation follows the civ (an Abbasid-only id is an issue and posts no run under English). A saved civ survives `?n=` and `?b=`. A mixed set posts both civs and locks the select. The select is in the tab order after Build. The helper converts by the text's civ.

## Pre-existing tests edited

None. The only edit to an existing spec is the three added tests in `aoe4-build-order-from.spec.ts`.

## Doc claims

- `ARCHITECTURE.md` row "AoE4 civ data and catalog":
  - "The per-civ data files are `aoe4world/<civ>.json` (the upstream snapshot) and `rules/<civ>.json` (the rules overlay)": `data/aoe4-build-order/aoe4world/{english,abbasid}.json` and `rules/{english,abbasid}.json` exist, `base.json` aside.
  - "`loadGameData(civ)` in `data.ts` and `civCatalog` and `catalogForRequest` in `civ-catalog.ts` are the one place a catalog is built for a civ": `civ-catalog.ts:8-25` is the only `buildOrderCatalog(` call outside tests (grep of non-test sources).
  - "A build's civ, not a hardcoded one, picks the data and catalog on the server and the page": `catalogForRequest(body)` in `simulate.ts` and the builds and named-builds routes, and `catalogForText` in `auto-run.ts`.
  - "no module builds an English-only catalog": no non-test caller builds one.
  - "the page and the routes read a civ's catalog through `civ-catalog.ts`": `pages/apps/aoe4-build-order.tsx:96` and the route files. The build-sets routes call `civCatalog(DEFAULT_CIV)` for `dataPatch`.
  - "the search loads the data of the civ its template's `civ:` line names": `search.worker.ts:12` and `scripts/build-search.ts` call `loadGameData`. The design says `textCiv(templateText)` picks it; I did not re-read that wiring.
- Deviation from the ticket text: the ticket's sentence said the search reads a civ's catalog through `civ-catalog.ts`. In the code the search calls `loadGameData` directly (grep above shows no `civCatalog` use in `search.worker.ts` or `scripts/build-search.ts`). I narrowed the sentence to what the code does.
- `helpers.ts` comment: "The text's civ picks the catalog. The civ catalog module is required on first call so specs that never convert paste (the WOTR ones) do not load game data." This is true of `buildOrderFrom`, which holds the lazy `require`.

## Pinned outputs

None.

## Mutation checks

`mutation-items.sh` line at the final tip: `at 955c97bfb706255a374d7c114267da7874876fb4 afe52662ac7ea2f3`.

Checks ran in the `mutate-263` scratch checkout, never in the task checkout. `tree-record.sh` on the task checkout before: empty status listing, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`. After: the same listing and hash. The scratch was provisioned with `link-node-modules.sh .` and `npm run acceptance:setup` (no codegen set). Each break was reset with a file rewrite followed by `git diff --exit-code`. Whole-spec breaks were run as the spec file alone.

Break labels used below:
- `inv`: `auto-run.ts:88` posts the order with its civ inverted when the order has exactly one step.
- `allA`: the same line posts civ `abbasid` when the order has one step.
- `noLine`: `civ-select.tsx` `withCiv` keeps the old civ line and adds a step on an English choice.
- `slice`: `withCiv` drops the steps after the first.
- `stub`: `civ-select.tsx` `civSelectState` civ is always `english`.
- `stubA`: `civSelectState` civ is always `abbasid`.

Two timeout-only outcomes were seen early and rewritten. A break that posted the same body for both civs gave a `waitForResponse` timeout, because the page does not re-post an identical request. The `?n=` and `?b=` tests used Abbasid-only ids under a break that could only fail inside `waitForRun`'s status check. Both were reworked (shared ids in the reopen tests, the inverting break above) so the failure lands on the item's own line.

| Item | Break (file:line, change) | Alternative substituted | Failing line |
|---|---|---|---|
| `acceptance/aoe4-build-order-from.spec.ts:21` | `helpers.ts:108` catalog always `english` | the single-catalog helper | `aoe4-build-order-from.spec.ts:22` |
| claim `aoe4-build-order-from.spec.ts:21` converts a civ abbasid text with an Abbasid-only id to an Abbasid order | same break | the same single-catalog helper | `aoe4-build-order-from.spec.ts:22` |
| `acceptance/aoe4-build-order-from.spec.ts:22` | `helpers.ts:108` catalog always `english` | the single-catalog helper | `aoe4-build-order-from.spec.ts:22` |
| `acceptance/aoe4-build-order-from.spec.ts:25` | `helpers.ts:108` catalog always `abbasid` | a helper that converts everything on the other catalog | `aoe4-build-order-from.spec.ts:26` |
| claim `aoe4-build-order-from.spec.ts:25` throws for an Abbasid-only id when the text has no civ line | same break | | `aoe4-build-order-from.spec.ts:26` |
| `acceptance/aoe4-build-order-from.spec.ts:26` | `helpers.ts:108` catalog always `abbasid` | | `aoe4-build-order-from.spec.ts:26` |
| `acceptance/aoe4-build-order-from.spec.ts:29` | `helpers.ts:108` catalog always `abbasid` | | `aoe4-build-order-from.spec.ts:30` |
| claim `aoe4-build-order-from.spec.ts:29` converts a text with no civ line to an English order | same break | | `aoe4-build-order-from.spec.ts:30` |
| `acceptance/aoe4-build-order-from.spec.ts:30` | `helpers.ts:108` catalog always `abbasid` | | `aoe4-build-order-from.spec.ts:30` |
| `acceptance/aoe4-civ.spec.ts:50` | `stubA` (select shows `abbasid`) | | `aoe4-civ.spec.ts:50` |
| `acceptance/aoe4-civ.spec.ts:51` | `civ-select.tsx` English choice returns text plus a trailing newline | | `aoe4-civ.spec.ts:51` |
| `acceptance/aoe4-civ.spec.ts:62` | `simulate.ts:38` `catalogForRequest({})` | the default-catalog server | `aoe4-civ.spec.ts:62` |
| `acceptance/aoe4-civ.spec.ts:66` | `inv` | the page posting the other civ | `aoe4-civ.spec.ts:72` |
| claim `aoe4-civ.spec.ts:66` choosing a civ rewrites the civ line | `withCiv` writes `# note` before the civ line | | `aoe4-civ.spec.ts:74` |
| claim `aoe4-civ.spec.ts:66` keeps the steps | `slice` | | `aoe4-civ.spec.ts:74` |
| claim `aoe4-civ.spec.ts:66` runs on that civ | `inv` | the page posting the other civ | `aoe4-civ.spec.ts:72` |
| `acceptance/aoe4-civ.spec.ts:72` | `inv` | | `aoe4-civ.spec.ts:72` |
| `acceptance/aoe4-civ.spec.ts:73` | `stub` | | `aoe4-civ.spec.ts:73` |
| `acceptance/aoe4-civ.spec.ts:74` | `slice` | | `aoe4-civ.spec.ts:74` |
| `acceptance/aoe4-civ.spec.ts:78` | `noLine` | English choice keeps the Abbasid civ | `aoe4-civ.spec.ts:78` |
| `acceptance/aoe4-civ.spec.ts:83` | `auto-run.ts:82` catalog always `english` | one catalog for the page | `aoe4-civ.spec.ts:92` |
| claim `aoe4-civ.spec.ts:83` an Abbasid-only id is an issue under English | `issue-list.tsx` renders nothing | | `aoe4-civ.spec.ts:88` |
| claim `aoe4-civ.spec.ts:83` with no run | `auto-run.ts:88` builds a request even when conversion failed | a page that posts invalid orders | `helpers.ts:293` (`expectInvalidNoRun`, called at `aoe4-civ.spec.ts:86`) |
| claim `aoe4-civ.spec.ts:83` choosing Abbasid clears it | `auto-run.ts:82` catalog always `english` | one catalog for the page | `aoe4-civ.spec.ts:92` |
| `acceptance/aoe4-civ.spec.ts:88` | `issue-list.tsx` renders nothing | | `aoe4-civ.spec.ts:88` |
| `acceptance/aoe4-civ.spec.ts:92` | `auto-run.ts:82` catalog always `english` | | `aoe4-civ.spec.ts:92` |
| `acceptance/aoe4-civ.spec.ts:97` | `inv` | reopen posts the other civ | `aoe4-civ.spec.ts:105` |
| claim `aoe4-civ.spec.ts:97` a copy saved as Abbasid reopens by `?n=` | `inv` (reopen posts the other civ) | | `aoe4-civ.spec.ts:105` |
| claim `aoe4-civ.spec.ts:97` as Abbasid (select) | `stub` | | `aoe4-civ.spec.ts:106` |
| `acceptance/aoe4-civ.spec.ts:105` | `inv` | | `aoe4-civ.spec.ts:105` |
| `acceptance/aoe4-civ.spec.ts:106` | `stub` | | `aoe4-civ.spec.ts:106` |
| `acceptance/aoe4-civ.spec.ts:107` | `parse-text.ts:503` formatter writes `# civ` before the civ line | | `aoe4-civ.spec.ts:107` |
| `acceptance/aoe4-civ.spec.ts:111` | `inv` | | `aoe4-civ.spec.ts:117` |
| claim `aoe4-civ.spec.ts:111` an API build with civ abbasid opens by `?b=` | `inv` | | `aoe4-civ.spec.ts:117` |
| claim `aoe4-civ.spec.ts:111` as Abbasid (select) | `stub` | | `aoe4-civ.spec.ts:118` |
| `acceptance/aoe4-civ.spec.ts:113` | `builds/index.ts:14` `catalogForRequest({})` | the default-catalog save route | `aoe4-civ.spec.ts:113` |
| `acceptance/aoe4-civ.spec.ts:117` | `inv` | | `aoe4-civ.spec.ts:117` |
| `acceptance/aoe4-civ.spec.ts:118` | `stub` | | `aoe4-civ.spec.ts:118` |
| `acceptance/aoe4-civ.spec.ts:122` | `use-set-runs.ts:103` English catalog for every member | one catalog for every member | `aoe4-civ.spec.ts:129` |
| claim `aoe4-civ.spec.ts:122` runs both | `use-set-runs.ts:103` every member on the English catalog | one catalog for every member | `aoe4-civ.spec.ts:129` |
| claim `aoe4-civ.spec.ts:122` locks the civ select | `civSelectState` disabled is `busy` only | | `aoe4-civ.spec.ts:131` |
| claim `aoe4-civ.spec.ts:122` shows the active member civ | `stub` | | `aoe4-civ.spec.ts:135` |
| `acceptance/aoe4-civ.spec.ts:129` | `use-set-runs.ts:103` English catalog for every member | | `aoe4-civ.spec.ts:129` |
| `acceptance/aoe4-civ.spec.ts:130` | `allA` | | `aoe4-civ.spec.ts:130` |
| `acceptance/aoe4-civ.spec.ts:131` | `civSelectState` disabled is `busy` only | | `aoe4-civ.spec.ts:131` |
| `acceptance/aoe4-civ.spec.ts:132` | `stubA` | | `aoe4-civ.spec.ts:132` |
| `acceptance/aoe4-civ.spec.ts:135` | `stub` | | `aoe4-civ.spec.ts:135` |
| `acceptance/aoe4-civ.spec.ts:138` | select `tabIndex={-1}` | | `aoe4-civ.spec.ts:146` |
| claim `aoe4-civ.spec.ts:138` labelled Civ | `civ-select.tsx` label `htmlFor="civ-selected"` | | `aoe4-civ.spec.ts:141` |
| claim `aoe4-civ.spec.ts:138` next in the tab order after the Build select | `civ-select.tsx` select gets `tabIndex={-1}` | | `aoe4-civ.spec.ts:146` |
| claim `aoe4-civ.spec.ts:138` an arrow key changes the civ | `stub` | | `aoe4-civ.spec.ts:150` |
| claim `aoe4-civ.spec.ts:138` and runs | `inv` | | `aoe4-civ.spec.ts:149` |
| `acceptance/aoe4-civ.spec.ts:141` | label `htmlFor="civ-selected"` | | `aoe4-civ.spec.ts:141` |
| `acceptance/aoe4-civ.spec.ts:146` | select `tabIndex={-1}` | | `aoe4-civ.spec.ts:146` |
| `acceptance/aoe4-civ.spec.ts:149` | `inv` | | `aoe4-civ.spec.ts:149` |
| `acceptance/aoe4-civ.spec.ts:150` | `stub` | | `aoe4-civ.spec.ts:150` |
| `acceptance/aoe4-civ.spec.ts:151` | `slice` | | `aoe4-civ.spec.ts:151` |

Not an item of the listing but checked: `expectResultsShown` (`aoe4-civ.spec.ts:47`) fails when `pages/apps/aoe4-build-order.tsx:759` renders Results only for English (fails at line 47 in four tests). The rejected alternative for the helper's catalog choice (one English catalog) is the first row.

Assertions I removed because no break could fail them on their own line: the issue-count assertions in the set test and in a results helper, a posts-sequence assertion in the pick test, and the switch-back and re-disabled assertions in the set test.

## Codegen, build, lint

- Codegen: not set in `REPO.md`.
- Build: `npx next build` succeeded.
- Lint: `npx tsc --noEmit && npm run lint:dup` clean (0 clones).
- Unit: `npm test` as above.

## Invariant check

A1, A2, A3: no product code touched. Test and doc changes only.

## Unverified assumptions

All three listed in the ticket held in the runs: the Abbasid text converts and simulates (`start -> sheep`, `@0:00 build house-of-wisdom from sheep`, with `from sheep` required by the grammar); an Abbasid-only id fails under English; the native select takes Tab focus and `selectOption` and ArrowDown fire the page's handler; the saved civ comes back through `?n=` and `?b=`. I added none.

## Defects fixed in code this ticket adds or changes

None found.

## Out-of-scope findings

- The ticket's Docs sentence said the search reads a catalog through `civ-catalog.ts`. In the code it calls `loadGameData` directly, so I wrote the narrower sentence (see Doc claims). If the owner wants the search to go through `civ-catalog.ts`, that is a product change outside this ticket.
- `acceptance/aoe4-civ.spec.ts` sets a 120 s per-test timeout through `test.describe.configure`, so a failing `waitForRun` takes two minutes to report. That matches `aoe4-set-member-dropdown.spec.ts`.

## Verdict

verdict: needs_review
tip: 955c97bfb706255a374d7c114267da7874876fb4
