# SGS-264 implementer report 5

- Ticket: SGS-264, branch `sgs-264-english-page-confirmed-labels`, base `origin/main`
- Tip: 939cad773dcc3666ec82bfeef7c45b30e4b8a1ae
- Checkout: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-264-english-page-confirmed-labels

## Files touched

- `data/aoe4-build-order/rules/english.json`: six hand values (`startingState.units`, `startingState.buildings`, `supply.capital-town-center`, `supply.town-center`, `supply.house`, `supply.kings-palace`) set `unverified: false`, `source` rewritten with page title, section or infobox field, and `read 2026-12-21`.
- `lib/aoe4-build-order/data.test.ts`: "hand-entered values" now expects the nine-path `false` set; new test for page title and read date later than 2026-10-30.
- `lib/aoe4-build-order/data.acceptance.test.ts`: `falseAt` expected list is the nine paths; test name updated.
- `docs/aoe4-build-order.md`: Data sources paragraph rewritten.

## Page reads (MediaWiki API, `action=parse&prop=wikitext&redirects=1`, all HTTP 200, 2026-12-21)

All six paths confirmed by their cited page, so no blocker:
- `Scout (Age of Empires IV)`: intro "Every player starts with one Scout, except the Mongols, Malians and Scots".
- `Capital Town Center`: Overview "the only building with which almost every civilization starts"; infobox `Pop = 10`; intro "provides ten population".
- `Town Center (Age of Empires IV)`: infobox `Pop = 10`; intro "provides ten population".
- `House (Age of Empires IV)`: infobox `Pop = 10`; intro "increases a player's population cap by 10".
- `King's Palace`: infobox `Pop = 10`.

Node `fetch` needed `NODE_USE_ENV_PROXY=1` to use the sandbox proxy (no curl used).

## Tests

- `data.test.ts` and `data.acceptance.test.ts`: 67 passed. Full `npm test`: 4367 passed, 2 skipped (the known live-blob skips), 133 files passed, 1 skipped.
- Invariants encoded: the `false` set across base and English is exactly the nine paths (a `true` among the six fails, any other `false` fails); each of the six sources contains its quoted page title and a `read` date later than 2026-10-30; the capacity-source assertion is unchanged.
- No acceptance (Playwright) spec added or edited.

## Pre-existing tests edited

- `lib/aoe4-build-order/data.test.ts` "marks only the owner-observed carry capacities as verified": renamed, expected set widened to nine paths; the capacity-source assertion is unchanged. Allowed by Scope.
- `lib/aoe4-build-order/data.acceptance.test.ts` "every value-bearing object has a source and verified flag...": renamed, `falseAt` list is the nine paths. Allowed by Scope.

## Doc claims

`docs/aoe4-build-order.md` (Data sources): "The overlay effect rows, the trip walk and drop-off defaults, the six starting node amounts, the English upgrade targets, and the English starting age, resources and villagers are labeled unverified." True per `rules/english.json` (`age`, `resources`, `villagers`, `effects`, `upgradeTargets` stay `true`) and `rules/base.json` (unchanged). "the English starting scout and building and its four supply values (Capital Town Center, Town Center, House, King's Palace) are confirmed by a cited page, and so are the Abbasid starting scout and building, supply and House of Wisdom age; none of these is labeled unverified." True per `english.json` and the unchanged `abbasid.json`.

## Pinned outputs

None.

## Mutation checks

`mutation-items.sh` line at the final tip: `at 939cad773dcc3666ec82bfeef7c45b30e4b8a1ae e19a1b02135bebd1`. (An earlier run at 12083933 listed an extra `expect(verified.size).toBe(9)` assertion; no break of production data can fail it, so I deleted it and amended.) The breaks ran after that amend, on the tip's content.

Run in scratch `mutate-264` (the task checkout was clean and committed, so the scratch is the branch tip). `tree-record.sh` on the task checkout before the scratch and after removing it: hash `6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times, empty status listing both times. Provisioning: `link-node-modules.sh .` via `run.sh`. Every break edits `data/aoe4-build-order/rules/english.json` in the scratch; each was reset (`git diff --exit-code` clean).

| Item | Break | Alternative | Failing assertion |
|---|---|---|---|
| lib/aoe4-build-order/data.acceptance.test.ts:121 | `startingState.units` set `unverified: true` (8 `false` paths, not 9) | n/a | lib/aoe4-build-order/data.acceptance.test.ts:139 |
| lib/aoe4-build-order/data.acceptance.test.ts:139 | `startingState.resources` set `unverified: false` (10 paths) | n/a | lib/aoe4-build-order/data.acceptance.test.ts:139 |
| lib/aoe4-build-order/data.test.ts:119 | `supply.house` set `unverified: true` | n/a | lib/aoe4-build-order/data.test.ts:121 |
| claim lib/aoe4-build-order/data.test.ts:119 "the six English values are verified" | `startingState.units` set true | n/a | lib/aoe4-build-order/data.test.ts:121 |
| claim lib/aoe4-build-order/data.test.ts:119 "only those verified (no other `false`)" | `effects[4]` set false | n/a | lib/aoe4-build-order/data.test.ts:121 |
| lib/aoe4-build-order/data.test.ts:121 | `startingState.resources` set false | n/a | lib/aoe4-build-order/data.test.ts:121 |
| lib/aoe4-build-order/data.test.ts:128 | `supply.house` source back to `read 2026-10-30` | n/a | lib/aoe4-build-order/data.test.ts:134 |
| claim lib/aoe4-build-order/data.test.ts:128 "source contains the page title" | `supply.town-center` source cites `"Town Center"`, the shorter title | substring of the right title | lib/aoe4-build-order/data.test.ts:131 |
| claim lib/aoe4-build-order/data.test.ts:128 "read date is after 2026-10-30" | `supply.house` source keeps `read 2026-10-30` | the base date | lib/aoe4-build-order/data.test.ts:134 |
| lib/aoe4-build-order/data.test.ts:131 | `supply.kings-palace` source drops its title | n/a | lib/aoe4-build-order/data.test.ts:131 |
| lib/aoe4-build-order/data.test.ts:133 | `startingState.units` source drops `(read 2026-12-21)` | n/a | lib/aoe4-build-order/data.test.ts:133 |
| lib/aoe4-build-order/data.test.ts:134 | `supply.house` old date | n/a | lib/aoe4-build-order/data.test.ts:134 |

## Build, lint, codegen

- codegen: none set. `npx next build`: passed. `npx tsc --noEmit` and `npm run lint:dup`: passed. `npm test`: passed (above).
- `git diff --stat origin/main`: only the four named files.

## Invariant check

A1 upheld: no code or game numbers changed, labels and sources only.

## Unverified assumptions

The ticket's one assumption (the fandom host answers the MediaWiki API from the sandbox) held: all five pages read with HTTP 200. Nothing added.

## Defects fixed in code this ticket adds or changes

None.

## Out-of-scope findings

None.

## Verdict

verdict: needs_review
tip: 939cad773dcc3666ec82bfeef7c45b30e4b8a1ae
