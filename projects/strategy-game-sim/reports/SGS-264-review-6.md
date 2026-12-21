# SGS-264 review 6

- Branch `sgs-264-english-page-confirmed-labels`, tip 939cad773dcc3666ec82bfeef7c45b30e4b8a1ae, base `origin/main`, full review, Type Chore.
- Diff: `data/aoe4-build-order/rules/english.json`, `docs/aoe4-build-order.md`, `lib/aoe4-build-order/data.test.ts`, `lib/aoe4-build-order/data.acceptance.test.ts` (one commit).

## Blocking findings

None.

## Acceptance criteria

1. Chore, no behavior change: **pass**. The only non-test code that names `unverified` is the schema (`lib/aoe4-build-order/data-schema.ts:11`, `:95`, `z.boolean()`) and the `HandValue` type (`lib/aoe4-build-order/model.ts:91`); nothing branches on it, and no value changed, only `unverified` and `source`. The only pre-existing test edits are the two label pins Scope names (implementer report lists both); no other assertion changed. `npx next build` passes.
2. Nine-path `false` set: **pass**. A walk over `rules/base.json` and `rules/english.json` at the tip finds exactly the three `base.gatherNodes.{sheep,deer,boar}.capacity` and the six English paths `false`; every other English value (`age`, `resources`, `villagers`, `effects[0..6]`, `upgradeTargets.*`) stays `true` with source unchanged. `data.test.ts:119-121` checks `unverified === !verified.has(path)` for every found value (fails on a `true` among the six and on any extra `false`); `data.acceptance.test.ts:139` pins the sorted list of nine. Mutation record covers both directions.
3. Title and read date per English path: **pass**. `data.test.ts:128-135` checks `source` contains `"<title>"` (quoted, so the shorter `"Town Center"` fails the Town Center row) and the first `read YYYY-MM-DD` date is later than 2026-10-30 (ISO strings, lexical compare is correct). All six sources read `read 2026-12-21`. I re-read the five pages through the MediaWiki API (HTTP 200 each): Scout intro "starts with one Scout"; Capital Town Center Overview "only building with which almost every civilization starts", infobox `Pop = 10`, intro "provides ten [[population]]"; Town Center `Pop = 10`, "provides ten [[population]]"; House `Pop = 10`, "population cap by 10"; King's Palace `Pop = 10`. Each source string matches its page.
4. Capacity-source assertion unchanged: **pass**. `data.test.ts:123-125` is the same loop and literal; `ownerObserved` became an array instead of a Set, which the `for...of` iterates the same way.
5. Docs Data sources: **pass**. The paragraph no longer says supply and starting state are unverified, and names the English starting scout and building and the four supply values as page-confirmed, alongside the capacities and Abbasid values. Every doc claim checked against the data (see the note below about one claim that says less than it could).
6. No INVARIANTS regressions: **pass**.

## Invariants touched

- A1 (game numbers come only from versioned data files): holds; no number or code changed.
- A2, A3: not touched (no code).

## Bot reconciliation

No `reviewBot` CLI or rules file configured; section skipped.

## Linter

`npx tsc --noEmit`: clean. `npm run lint:dup`: 0 clones. `npx vitest run` on the two test files: 67 passed. `npx next build`: passed.

## Mutation record

`mutation-items.sh check` over `origin/main` with `SGS-264-implementer-5.md`: exit 0, no lines (every item has a row, hash current). Read the rows: each failing line is the item's own assertion; both name claims of `data.test.ts:119` and both of `data.test.ts:128` have claim rows whose failing assertion checks that claim; the "page title" claim uses the realistic wrong alternative (a shorter title substring). Breaks ran on the tip's content after the last amend.

## Non-blocking notes

- `docs/aoe4-build-order.md:119-121`: the unverified list no longer covers the Abbasid starting age, resources and villagers (still `true` in `abbasid.json`), which the old "the starting state" covered; it also never listed base gather rates, other capacities, `walkSeconds`, `villagerTarget`, `maxPopCap`, `builderScaling` (pre-existing gap, the doc treats those elsewhere). The sentence states nothing false, and the "Not every value is" list of `false` values is exact. Optional wording: "... the English upgrade targets, and the English and Abbasid starting age, resources and villagers are labeled unverified."
- `docs/aoe4-build-order.md:122`: "the English starting scout and building and its four supply values": "its" reads as if it refers to the building. Readable; not blocking.

## Coverage

- Reviewed all four changed files, the schema and model for `unverified` consumers, INVARIANTS A1-A3, spec-checklist (Contracts, Scope, Naming, A1-A3), LESSONS (no entry's `Paths:` matches beyond general ones; `acceptance/**` not touched), REPO.md Review checklist "Every diff" and "AoE4 build order".
- UI inspection not run: the diff changes no UI (data labels, tests, doc). Loading pages with `npm run dev` skipped for the same reason; no rendered text reads `unverified` or `source`.
- Data sources re-read live on 2026-12-21 for the five cited pages.

## Verdict

verdict: APPROVE
tip: 939cad773dcc3666ec82bfeef7c45b30e4b8a1ae
