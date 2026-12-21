# SGS-258 review 4

- Ticket: SGS-258 (Feature, risk standard, M18). Branch `sgs-258-abbasid-data`, tip `9dae7e8edcda37c6a329ec4eba5eabb4378e4bf2`, base `origin/main`. First review: the whole branch was reviewed, not in delta mode.
- Scratch: `worktrees/review-sgs-258-abbasid-data`. Diff: `git diff origin/main...HEAD` (22 files, one commit).
- Ran in the scratch: `npx tsc --noEmit` (clean), `npm run lint:dup` (0 clones), `npm test` (132 files passed, 1 skipped; 4270 passed, 2 skipped, which are the known `blob-build-store.live.test.ts` skips), `npx next build` (succeeded). `mutation-items.sh check` over `origin/main` with `SGS-258-implementer-3.md` exited 0 with no output, so the hash is current and every listed item has a row.
- UI inspection: not run. The diff changes no UI (no component, style, markup or page file).

## Blocking findings

1. `data/aoe4-build-order/rules/abbasid.json:5,15,29,36,43,50,55,60,69` - contract - None of the nine `source` strings names a page or a read date. Each says "not read from a page by the implementer 2026-12-20 (no web access)" and points back to the design's value. Scope says: "Each carries a `source` naming the page and date read (as `rules/english.json` does), and `unverified: true` unless the source read confirms it; when a source contradicts a design value, stop and report it". The design leaves "The Abbasid starting-value sources" to this ticket, and Layouts says "the ticket verifies the starting values". - Why it matters: the check that would catch a design value that is wrong for Abbasid (starting resources, villager split, scout, supply, the House of Wisdom age) never happened, and the file now records the values as sourced only by the design. Criterion 9 still passes, because it only checks for a non-empty `source` and a boolean `unverified`. - Direction: read real sources for each value and write each `source` the way `rules/english.json` does (page title, section, read date). Possible sources: the fandom pages "Abbasid Dynasty", "Capital Town Center", "Town Center (Age of Empires IV)", "House (Age of Empires IV)", "Scout (Age of Empires IV)" and "House of Wisdom", read with whatever web tool the session has. For the civ overview, `gh api -H "Accept: application/vnd.github.raw" "repos/aoe4world/data/contents/civilizations/abbasid.json?ref=4152ba70724e8561c919032e6f0d3c5fbbd26c59"` is reachable from this sandbox. Keep `unverified: true` where no source confirms a value. If a source contradicts a design value, stop and report it as the ticket says. If no page can be reached, report `blocked` and name the missing access; do not ship placeholder sources.
2. `data/aoe4-build-order/rules/abbasid.json:5,15,29,36,43,50,55,60,69` - convention - The shipped data file contains process history and pointers into factory files: "by the implementer", "the design's Abbasid starting value", "the design's Abbasid supply value", "(design M18)". The common.md rule on shipped artifacts bars milestone ids, factory pointers and process history from shipped files. - Why it matters: maintainers read this file without factory context, and "the design" points to nothing in the repo. - Direction: when you rewrite the sources for finding 1, state only the fact: the page and date read, the snapshot entry checked (for example "snapshot capital-town-center-1 is age 1"), or, per the README's Hand-entered values rule, plainly that no source lists the value. Leave out "implementer", "design" and "M18".
3. `lib/aoe4-build-order/refresh-snapshot.test.ts:138` and `:172` - test - Two assertions the diff adds or changes have no failing break in the implementer's record. `:138` is the `untouched()` call in "names both civs for an unknown cost key on an entry that carries both codes"; criterion 4's "the same holds when the unknown key is on an entry that carries both codes" rests on it. `:172` is the `untouched()` call that replaces the earlier one-file assertion in the pre-existing usage table. `mutation-items.sh` does not list helper calls, so the script check passes, but by reading, every assertion in the checked unit needs a row whose failing line is that assertion. - Why it matters: nothing shows that these two all-or-nothing checks can fail. - Direction: run two breaks in the mutation scratch and add an item row for each. For `:138`: in `refresh-snapshot.mjs`, run the `writeFileSync` loop (lines 54-58) before `problems(snapshots)` is checked at line 50. The stderr and code assertions at `:133`-`:134` still pass, and `untouched()` at `:138` fails because both files no longer hold `previous contents\n`. For `:172`: at `refresh-snapshot.mjs:28`, write `''` to `<outDir>/english.json` before returning the usage line. Then `:172` fails because `english.json` goes from `previous contents\n` to `''`.

## Acceptance criteria

1. pass - `model.test.ts:6-24`. The `in CIV_NAMES` alternative fails the `constructor`, `__proto__` and `toString` rows. A plain-object index (`CIV_NAMES[value] !== undefined`) would make `'constructor'` true and fail the same rows.
2. pass - `abbasid-snapshot.test.ts:12` (the keys equal `CIV_IDS`, no more and no fewer); `check-freshness.test.ts:168-178` (`filterCiv` for `en` and `ab`, in order, including the two-code entry `d`; `CIV` and `filterEnglish` are not exported).
3. pass - `refresh-snapshot.test.ts:89-103`. Lines 95-96 check each civ's entries and upstream order, and the `both` entry is in both files. Line 98 checks that the whole `source` is equal, `fetchedAt` included.
4. pass on the code; the test record is incomplete (finding 3). Lines 105-118 (English-only key), 120-127 (Abbasid-only key) and 129-139 (two-code entry) cover the cases, and `untouched()` checks both files' previous bytes. Line 141 is the `fr` case.
5. pass - `refresh-snapshot.test.ts:149-159` (both rows), `:161-173` (usage), `:175-180` (whole-file overwrite, with a stale existing Abbasid file as the precondition).
6. pass - `check-freshness.test.ts:102-112` (fresh, and fails under the `en` filter for both civs because the Abbasid fakes have cost 2 and code `ab`), `:126-134` (only Abbasid), `:136-145` (both), `:147-158` (three unreachable cases), `:159-164` (unreachable beats stale, with stale asserted first).
7. pass - `abbasid-data.test.ts:24-46`, `abbasid-snapshot.test.ts:17-30`.
8. pass - `data.acceptance.test.ts:36-38`. The English commit, patch and count pins (`:33`, `:40-`) are unedited.
9. pass as worded - `abbasid-data.test.ts:50-90`. The Scope requirement on source content fails separately (finding 1).
10. pass - `abbasid-data.test.ts:94-153`. In-place application fails `:96` and `:109`, an override in one index only fails `:98` or `:108`, and the unknown key fails `:130`. The schema rows are at `:140-148`, and absence is accepted at `:150-153`.
11. pass - `abbasid-data.test.ts:157-160`.
12. pass - `english.json` differs only in `source.fetchedAt` (checked in the diff). Only the Scope-named tests were edited (`check-freshness.test.ts`, `refresh-snapshot.test.ts`, the `data.acceptance.test.ts` export pin plus one added test). `model.test.ts` and `effects.test.ts` only gained tests. The full `npm test` passes.
13. pass - README file table, Checking for staleness (worst-exit rule), Refreshing steps 3-5 (one run for every civ, all-or-nothing, the `<code>`/`<civ>` verbatim check), and the `entryAgeOverrides` paragraph with the House of Wisdom. The docs' Data sources, Model rules and CivRules seams no longer treat English as the only civ. The workflow step is renamed. The comments are updated. No entry count or time is quoted.
14. pass - see Invariants.

## Invariants touched

- A1 (game numbers from versioned data): holds. Abbasid costs come from the patch-labeled snapshot, and hand values come from `rules/abbasid.json`. No literal was added to engine code.
- A2 (resources never negative): holds. No payment code was touched.
- A3 (same input, same timings): holds. `withEntryAges` (`data.ts:147-155`) is deterministic. The copied entries are what `byId` and `byBaseId` hold, and they are frozen by `entries.forEach(deepFreeze)` (`data.ts:186`). Nested objects shared with the originals are frozen through the copies. No clock or randomness was added.
- spec-checklist: Contracts holds (`CIV_IDS`, `DEFAULT_CIV`, `CIV_NAMES`, `isCivId`, `CIV_CODES`, `filterCiv`, `refreshSnapshot(args, fetchImpl, outDir)`, `checkFreshness(snapshots, fetchImpl)` and `entryAgeOverrides` match design/M18.md Contracts). Scope holds (no `golang/`, no out-of-scope ticket file touched; see the PROJECT.md note below). Naming holds. A1-A3 hold.

## Bot reconciliation

No `reviewBot.cli` or `rulesFile` is configured, so the section was skipped.

## Non-blocking notes

- `data.ts:160-162`: the `buildGameData` comment still says "The snapshot, base and civData passed in are frozen in place". The original object of an overridden entry (the imported `house-of-wisdom-2`) is no longer frozen; only its copy is. GameData stays fully frozen, so A3 holds. Before this diff the snapshot's arrays were not frozen either. If you touch the comment, consider: "...are frozen in place, except an entry with an age fix, which is indexed as a frozen copy so the snapshot object keeps its upstream age; pass copies to keep them writable."
- `abbasid-data.test.ts:133-137` compares `ENGLISH.byId` ages with the same imported objects the loader indexes, so an in-place age change to English entries would pass. A copy-based change is caught, and English has no override, so no realistic path hits this today.
- `refresh-snapshot.test.ts:96`: the "one file per civ" break (Abbasid file not written) fails through `JSON.parse` of `previous contents` inside the assertion line rather than through the assertion's comparison. It still fails for the right reason.
- `refresh-snapshot.mjs:54-58`: an I/O failure on the second `writeFileSync` leaves the first civ written. The ticket asks only that every check run before any write, so this is outside the contract.
- `data-schema.ts`, `data.ts`, `effects.ts`: `SnapshotEffect.select` became optional. This is outside the files Scope names, but it is required for criterion 7: the real snapshot has `city-planning-2` and `public-libraries-4` `hitpoints` effects with no `select`. `hitpoints` is in `IGNORED_EFFECT_PROPERTIES`, and `selects` treats a missing select as selecting nothing. `OverlayEffect` inherits the optional type, but its schema still requires `select`.
- Out of scope, for the manager: `PROJECT.md` Out of scope still lists "AoE4 civilizations other than English", which the owner-confirmed M18 milestone (2026-12-19) supersedes. The manager should update PROJECT.md. The REPO.md CI note is handled by the ticket's `On merge`.
- Out of scope, for M19: upstream `civilizations/abbasid.json` lists Abbasid berry bonuses (+25% gather, +3 carry) and "cannot gather from Boar". The engine does not model these yet. Builds that put Abbasid villagers on boar will simulate although the game forbids it.

## Coverage

- Reviewed: all 22 changed files. For `abbasid.json`, the whole file was not read; the checks were the `select`-less effects, the House of Wisdom and starting entries, and the tests over it.
- Siblings compared: `rules/english.json` (source style); `data.ts` `checkStartingUnits` (helper placement); `check-freshness.test.ts` and `refresh-snapshot.test.ts` existing tables (test layout); `data.test.ts` (data test style).
- REPO.md review checklist: did "Every diff" (build run; no page is touched, so no page load) and "AoE4 build order" (no copied helper or tolerance; the docs were checked against the code). No other section's paths are touched. The LSP tool was not available.
- Not reviewed: nothing else.

## Required fixes

- [ ] data/aoe4-build-order/rules/abbasid.json:5 - Rewrite all nine hand-value `source` strings (lines 5, 15, 29, 36, 43, 50, 55, 60, 69) so each names the page, section and read date it came from, as `rules/english.json` does. Use the fandom Abbasid, Capital Town Center, Town Center, House, Scout and House of Wisdom pages with the session's web tool; `gh api` can reach the upstream `civilizations/abbasid.json` at commit 4152ba7. Keep `unverified: true` unless the source confirms the value. If a source contradicts a design value, stop and report it. If no page is reachable, report `blocked` naming the missing access instead of shipping placeholder sources.
- [ ] data/aoe4-build-order/rules/abbasid.json:69 - In the rewritten sources, drop every factory reference ("by the implementer", "the design's ... value", "(design M18)"). State only the page and date read, the snapshot entry checked, or plainly that no source lists the value.
- [ ] lib/aoe4-build-order/refresh-snapshot.test.ts:138 - Add mutation-record item rows for the `untouched()` assertions at `:138` and `:172`. For `:138`: run the `writeFileSync` loop in `refresh-snapshot.mjs` (lines 54-58) before the `problems(snapshots)` check at line 50; `:133`-`:134` still pass and `:138` fails (both files change from `previous contents\n`). For `:172`: at `refresh-snapshot.mjs:28`, write `''` to `<outDir>/english.json` before returning the usage line; `:172` fails (`english.json` changes from `previous contents\n` to `''`).

## Verdict

verdict: REQUEST_CHANGES
tip: 9dae7e8edcda37c6a329ec4eba5eabb4378e4bf2
text-only: no
