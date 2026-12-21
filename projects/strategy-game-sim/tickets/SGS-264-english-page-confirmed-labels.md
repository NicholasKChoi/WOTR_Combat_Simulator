# SGS-264: Label the English hand values a cited page confirms as verified

- **Type**: Chore
- **Component**: aoe4-build-order
- **Milestone**: none
- **Priority**: low
- **Risk**: standard
- **Invariants**: AoE4 Build Order Simulator A1
- **Unverified assumptions**: `ageofempires.fandom.com` answers the MediaWiki `api.php?action=parse&prop=wikitext` read from the sandbox with the host allowed (the unit tests read only the committed JSON, so only the implementer's page reads show it)
- **LOC estimate**: 0 (business logic: none; `rules/english.json` labels and `source` strings, two test pins and two doc sentences)
- **Depends on**: none
- **On merge**: none
- **Source**: BACKLOG.md item "Relabel English same-page values" (follow-up of SGS-258), owner decision Q187 (2026-12-21): a cited page read counts as verified

## Context

`data/aoe4-build-order/rules/english.json` marks every hand value `unverified: true`, but six of them (the starting scout and building, the four supply rows) cite a single wiki page that states the value, which the owner now counts as verified; the Abbasid overlay already labels its page-confirmed values `false`. No code reads `unverified`, so this changes no simulation result, route output or rendered text; it changes labels, `source` strings and the tests and docs that pin them.

## Scope

All paths are under the repo root.

**Data** (`data/aoe4-build-order/rules/english.json`): relabel exactly these six hand values, each from the page it already cites (respec 1):

| Path (as the label tests name it) | Cited page title |
|---|---|
| `english.startingState.units` (one scout) | `Scout (Age of Empires IV)` |
| `english.startingState.buildings` (`capital-town-center`) | `Capital Town Center` |
| `english.supply.capital-town-center` | `Capital Town Center` |
| `english.supply.town-center` | `Town Center (Age of Empires IV)` |
| `english.supply.house` | `House (Age of Empires IV)` |
| `english.supply.kings-palace` | `King's Palace` |

For each, re-read the page through the MediaWiki API (`https://ageofempires.fandom.com/api.php?action=parse&page=<Title>&prop=wikitext&format=json&redirects=1`; the `/wiki/` HTML is refused; the host must be allowed for the command), set `unverified` to `false`, and rewrite `source` to contain the page title as in the table, the section or infobox field that states the value, and the read date as `read YYYY-MM-DD`, as `data/aoe4-build-order/rules/abbasid.json` does. When any of the six pages does not state its value, contradicts it, or the host is refused, stop and report `blocked` naming the path and the page or host; never relabel from memory and never ship a partial set (respec 1).
- Every other English hand value stays `true` with its `source` unchanged: `startingState.age`, `resources` (stone 0 is the owner's answer), `villagers`, every `effects` row and every `upgradeTargets` entry (their sources are snapshot text and design choices, not a single page read).

**Tests that pin the labels** (respec 1): both get the same fixed expected `false` set of nine paths: the six English paths in the table plus the three owner-observed capacities `base.gatherNodes.sheep.capacity`, `base.gatherNodes.deer.capacity`, `base.gatherNodes.boar.capacity`. Their names and comments stop saying only owner observation gives `false`.
- `lib/aoe4-build-order/data.test.ts`, the "hand-entered values" describe: its `ownerObserved` set and "marks only the owner-observed carry capacities as verified". Its existing capacity-source assertion (each of the three capacity paths has `source` exactly `owner, in-game observation 2026-10-30`) stays as it is. It gains a rule over the six English paths: each `source` contains that path's cited page title from the table and a `read YYYY-MM-DD` date later than 2026-10-30 (every English source at the base reads `read 2026-10-30`, so a source left unrewritten fails).
- `lib/aoe4-build-order/data.acceptance.test.ts`, "every value-bearing object has a source and verified flag, false only for owner-observed capacities": its `falseAt` expected list becomes the nine paths.
- Search found no other test reading English `unverified` (the Abbasid tests pin their own values; other `unverified: true` hits are fixtures that push their own rows).

**Docs untrue after this** (the implementer writes the replacement against the data): `docs/aoe4-build-order.md` Data sources, the sentence that says supply and the starting state are labeled unverified and lists which values are not (it must name the English page-confirmed values as verified, alongside the carry capacities and the Abbasid values). The other "unverified" mentions in that doc concern base gather rates, trip defaults, effect bonuses and node amounts, which this ticket does not touch. The data README's "Hand-entered values" section already allows `false` for a cited page and stays unchanged; the `HandValue` doc comments in the model and schema modules name the field only and stay unchanged (no code change).

**Out of scope:** the `effects`, `upgradeTargets`, `age`, `resources`, `villagers` values above; `rules/base.json`; the Abbasid overlay; any code; snapshot files.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] This is a Chore: no simulation result, route response or rendered text changes, and every pre-existing English data, schema and simulation test keeps its assertions except the two label pins Scope names (the implementer lists each edit).
- [ ] (respec 1) The `false` hand values across `rules/base.json` and `rules/english.json` are exactly the nine paths Scope lists (the six English paths and the three owner-observed capacities); both label pins assert this set, so a test fails if any of the six English paths is still `true` and also fails if any other value, such as `resources`, `age`, `villagers` or an `effects` row, is `false`.
- [ ] (respec 1) For each of the six English paths, a test fails unless its `source` contains the cited page title Scope's table gives that path and a `read YYYY-MM-DD` date later than 2026-10-30.
- [ ] (respec 1) The existing capacity-source assertion in `lib/aoe4-build-order/data.test.ts` (the three `base.gatherNodes.*.capacity` paths have `source` `owner, in-game observation 2026-10-30`) stays unchanged and passes.
- [ ] `docs/aoe4-build-order.md` Data sources no longer says the English supply and starting state are all labeled unverified, and names the page-confirmed ones as verified (review-checked).
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Re-spec 1 - 2026-12-21

- Underspecified: the expected `false` set followed whatever the page reads relabeled (a circular pin, and a "stays true" fallback that contradicted the stop-and-report rule), criterion 3 named no test, and the `source` text check was reviewer-only.
- Changed: Scope fixes the six English paths with their cited page titles and the nine-path `false` set, drops the fallback so any unconfirmed page blocks, names the existing capacity-source assertion, and adds a test rule that each English `false` source has its page title and a read date later than 2026-10-30.
- Branch work: none yet.
