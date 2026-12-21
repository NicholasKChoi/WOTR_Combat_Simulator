# SGS-258 review 9

- Ticket: SGS-258 (Feature, risk standard, M18). Branch `sgs-258-abbasid-data`, tip `8e0b77a5b053b240ca29b08c9137e8155fba7760`, base `origin/main`. This review follows Rework 1; review 4 bounced `9dae7e8`. Full gate, not delta mode, as the caller asked.
- Scratch: `worktrees/review-sgs-258-abbasid-data`. Diff: `git diff origin/main...HEAD` (22 files, two commits). The delta since `9dae7e8` touches only `data/aoe4-build-order/rules/abbasid.json`, where the nine `source` strings and six `unverified` flags changed.
- Ran in the scratch: `npx tsc --noEmit` (clean); `npm run lint:dup` (0 clones); `npm test` (132 files passed, 1 skipped; 4270 tests passed, 2 skipped, which are the known `blob-build-store.live.test.ts` skips); `npx next build` (succeeded).
- `mutation-items.sh check <task checkout> origin/main` with implementer reports 3, 5 and 8 exited 0 with no output. No acceptance-test report of this ticket exists, so I used no `--skip-hash` and no `--skip-item`.
- Source re-read: I read the six Fandom pages through `api.php?action=parse` (host `ageofempires.fandom.com`, all returned 200). Every quoted value and section checks out:
  - "Abbasid Dynasty" Starting resources: `{{Resources|food = 200|wood = 200|gold = 100}}`.
  - "Scout (Age of Empires IV)" intro.
  - "Capital Town Center" Overview: "only building with which almost every civilization starts". Infobox `Pop = 10`.
  - "Town Center (Age of Empires IV)" infobox `Pop = 10`.
  - "House (Age of Empires IV)" intro: "population cap by 10".
  - "House of Wisdom" intro: "It can be built in the Dark Age". Infobox `Age = {{4icons|Dark Age}}`.
  - No page contradicts a design value.
- UI inspection: not run. The diff changes no component, style, markup or page.

## Blocking findings

1. `data/aoe4-build-order/rules/abbasid.json:36,43,50,55,60,69` (spec gap) - contract - Six hand values now carry `"unverified": false` (scout, starting building, the three supply rows, the House of Wisdom override). Each is backed only by a Fandom page read. Two repo docs give `unverified` a different meaning, and the diff leaves both contradicted:
   - `data/aoe4-build-order/README.md:236-237` (Hand-entered values) says: "`unverified` is `false` only for a value someone checked in the current game, with `source` naming who and when."
   - `docs/aoe4-build-order.md:118-120` says: "Supply, the starting state, the overlay effect rows, ... are labeled unverified. Not every value is: the sheep, deer and boar carry capacities are observed in game and are not labeled unverified."
   - The repo's own data follows that rule. `rules/english.json:47-51` gives the same Capital Town Center supply of 10, from the same Fandom page, as `"unverified": true`. The only `false` values in `rules/base.json` cite "owner, in-game observation".
   - Why it matters: one fact, from one source, is now labeled verified for Abbasid and unverified for English. The docs tell readers that `false` means an in-game check. REPO.md's AoE4 checklist treats a doc sentence left contradicted by the code as blocking.
   - Why it is a spec gap: the ticket prescribes these flags. Rework 1 lists `unverified: false` for each of these values. Scope says "`unverified: true` unless the source read confirms it", which defines verified as confirmed by a page read. Neither code nor docs can satisfy both the ticket and the repo's rule, so the spec must choose.
   - Direction: see Spec gaps.

## Acceptance criteria

1. pass - `model.test.ts:6-24`. An `in CIV_NAMES` lookup or a plain-object index would make `constructor`, `__proto__` or `toString` true, so those rows would fail.
2. pass:
   - `abbasid-snapshot.test.ts:12`: the keys of `CIV_CODES` equal `CIV_IDS`.
   - `check-freshness.test.ts`: the `filterCiv` test covers `en` and `ab`, in order, including the two-code entry `d`.
   - `check-freshness.test.ts`: the export test checks that `CIV` and `filterEnglish` are gone.
3. pass - the `refresh-snapshot.test.ts` "writes one file per civ" test. Each civ gets its own entries in upstream order, `both` appears in both files, and the whole `source` block (including `fetchedAt`) is equal.
4. pass:
   - English-only key, Abbasid-only key and two-code entry: each case checks both files' previous bytes with `untouched()`.
   - The `:138` and `:172` rows are now in `SGS-258-implementer-5.md`. Each fails on its own `untouched()` call, and the test file is unchanged since then.
   - The `fr` entry does not refuse the run.
5. pass - the no-entries table (both rows), the usage table (fetches nothing, writes nothing), and the whole-file overwrite test (a stale existing Abbasid file is the precondition).
6. pass - the fresh, only-Abbasid, both-stale, three-unreachable and unreachable-beats-stale cases. The fresh test would fail under an `en` filter for both civs, because the fake Abbasid entries have cost 2 and code `ab`.
7. pass - `abbasid-data.test.ts:24-46`, `abbasid-snapshot.test.ts:17-30`.
8. pass - `data.acceptance.test.ts:36-38`. The English commit, patch and count pins are unedited.
9. pass as worded - `abbasid-data.test.ts:50-90`. Every hand value has a non-empty `source` and a boolean `unverified`. The labeling conflict is finding 1.
10. pass - `abbasid-data.test.ts:94-153`:
    - an in-place override fails `:96`/`:109`;
    - an override in one index only fails `:98`/`:108`;
    - an unknown key fails `:130`;
    - the schema rows are at `:140-148`, and an absent field is accepted at `:150-153`.
11. pass - `abbasid-data.test.ts:157-160`.
12. pass:
    - `english.json` differs only in `source.fetchedAt`.
    - The only edited pre-existing tests are the ones Scope names: `check-freshness.test.ts`, `refresh-snapshot.test.ts`, and the `model.ts` export pin in `data.acceptance.test.ts`.
    - `model.test.ts`, `effects.test.ts` and `data.acceptance.test.ts` only gained tests.
    - The full `npm test` run passes.
13. pass for the sections the criterion names. The README file table, Checking for staleness, Refreshing steps 3-5 and the `entryAgeOverrides` paragraph are updated. The docs' Data sources and CivRules seams no longer treat English as the only civ. The workflow step is renamed, the Scope comments are updated, and no doc quotes an entry count or a time. The `unverified` sentences in both docs are contradicted (finding 1).
14. pass - see Invariants.

## Invariants touched

- A1 (game numbers come only from versioned data): holds. Abbasid costs come from the patch-labeled snapshot, and the hand values come from `rules/abbasid.json`. No literal was added to engine code.
- A2 (resources never go negative): holds. No payment code was touched.
- A3 (same input, same timings): holds.
  - `withEntryAges` (`data.ts:147-155`) is deterministic.
  - The copies it makes are the entries `byId` and `byBaseId` hold, and `entries.forEach(deepFreeze)` freezes them.
  - No clock or randomness was added.
- spec-checklist:
  - Contracts: holds. The names match design/M18.md Contracts.
  - Scope: holds. Nothing touches `golang/` or an out-of-scope file.
  - Naming: holds.
  - A1-A3: hold.

## Bot reconciliation

No `reviewBot.cli` or `rulesFile` is configured, so this section was skipped.

## Non-blocking notes

- `rules/abbasid.json:36`: the Scout `source` puts "Every player starts with one Scout, except the Mongols, Malians and Scots" in quotation marks. The page's text interleaves clauses between those names ("..., which start with a unique unit, the Khan, Malians, which start with the Warrior Scout and Scots, ..."). The facts are right, but the quote is condensed without an ellipsis.
- `rules/abbasid.json:60`: "only the Malians differ, at 5" is looser than the page. The House page also says the Mongols and Golden Horde build no population buildings, and it has a Byzantines section. This does not affect the Abbasid value.
- `data.ts:160-162` (carried from review 4): "The snapshot, base and civData passed in are frozen in place" does not hold for the original object of an overridden entry. The next sentence makes the copy explicit, and GameData stays frozen.
- `abbasid-data.test.ts:133-137` (carried from review 4): this test compares English ages against the same imported objects the loader indexes, so an in-place edit of English entries would pass it. English has no override, so no realistic path reaches this.
- `refresh-snapshot.mjs:54-58` (carried from review 4): an I/O failure on the second write leaves the first civ written. The contract asks only that every check run before any write.
- Out of scope, for the manager: `PROJECT.md` Out of scope still lists "AoE4 civilizations other than English", which M18 supersedes.
- Out of scope, for M19: the upstream Abbasid berry bonuses and the "cannot gather from Boar" rule are not modeled.

## Coverage

- Reviewed: all 22 changed files. For the generated `aoe4world/abbasid.json`, I checked it through its tests plus the `capital-town-center-1`, `scout-1` and `house-of-wisdom-2` entries (ages 1, 1 and 2, all `ab`).
- Siblings compared:
  - `rules/english.json` and `rules/base.json` (`source` and `unverified` style);
  - `data.ts` `checkStartingUnits` (helper placement);
  - the existing `check-freshness.test.ts` and `refresh-snapshot.test.ts` tables (test layout).
- REPO.md review checklist:
  - "Every diff": build run. No page is touched, so I loaded no page.
  - "AoE4 build order": no copied helper or tolerance, and the docs were checked against the code (finding 1).
  - No other section's paths are touched.
- The LSP tool was not available.

## Spec gaps

- Does a Fandom page read count as verified for `unverified`? The owner decides. Today the ticket (Rework 1 and Scope) sets `unverified: false` for the six page-confirmed Abbasid values, while `data/aoe4-build-order/README.md:236-237` and `docs/aoe4-build-order.md:118-120` reserve `false` for in-game checks, and `rules/english.json` labels the same fandom-sourced supply `true`. Pick one: (a) keep all nine Abbasid values `unverified: true` (the repo's current rule), or (b) keep `false`, and have this ticket rewrite the README Hand-entered values rule and the docs Data sources sentence to say a value is also `false` when a cited page confirms it (and decide whether English's same-page values are relabeled, or left for a follow-up) [owner]

## Verdict

verdict: NEEDS_SPEC
tip: 8e0b77a5b053b240ca29b08c9137e8155fba7760
