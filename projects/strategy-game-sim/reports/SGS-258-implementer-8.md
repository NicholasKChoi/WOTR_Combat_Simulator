# SGS-258 implementer report 8 (Rework 1)

- Ticket: SGS-258, risk standard, Rework 1 (from `reports/SGS-258-review-4.md`).
- Branch: `sgs-258-abbasid-data`, base `origin/main`.
- Tip: `8e0b77a5b053b240ca29b08c9137e8155fba7760` (one new commit on top of `9dae7e8`).
- Checkout: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-258-abbasid-data`. `checkout.sh task` printed `reused ... 9dae7e8e...`. The checkout has no `origin/sgs-258-abbasid-data` ref, so no pre-call record or own-commit check applies.

## Rework checklist

- [x] `rules/abbasid.json` sources: all nine rewritten (page, section, read date 2026-12-21). I read the pages through `https://ageofempires.fandom.com/api.php?action=parse&page=<Title>&prop=wikitext&format=json&redirects=1` with `NODE_USE_ENV_PROXY=1` and `ageofempires.fandom.com` allowed (every call returned 200). Each page confirmed the owner's finding; none contradicts a design value:
  - "Abbasid Dynasty", section "Starting resources": `{{Resources|food = 200|wood = 200|gold = 100}}`. No stone listed, so stone 0 stays `unverified: true` and the source says no page read lists it.
  - "Scout (Age of Empires IV)" intro: "Every player starts with one Scout, except the Mongols, ... Malians ... and Scots"; infobox Civilization "All except Malians and Scots". `unverified: false`.
  - "Capital Town Center" Overview: "the only building with which almost every civilization starts". `unverified: false`.
  - "Capital Town Center" and "Town Center (Age of Empires IV)" infobox `Pop = 10`. `unverified: false`.
  - "House (Age of Empires IV)" intro: "increases a player's population cap by 10"; Malians 5. `unverified: false`.
  - "House of Wisdom" intro: "It can be built in the Dark Age"; infobox `Age = Dark Age`. `unverified: false`.
  - Age 1 and 6 villagers on sheep: the "Abbasid Dynasty" page has no starting-age or starting-villager line. Both stay `unverified: true`; their sources say so plainly. I did not re-read "Early Economy" or "Sheep", so the sources cite only the Abbasid page read and say that the value is the English start.
- [x] Factory references dropped: no "implementer", "design" or "M18" remains in any of the nine sources (they cite pages, dates, snapshot entries, or say no page lists the value).
- [x] `refresh-snapshot.test.ts:138` and `:172` mutation rows: already done in report 5 (both fail on their own `untouched()` call); the test file is unchanged, so they stand.

## Files touched

- `data/aoe4-build-order/rules/abbasid.json`: nine `source` strings rewritten; `unverified` is now `false` for scout, `capital-town-center` building, the three supply rows and the House of Wisdom override, `true` for age, resources (stone), villagers.

## Tests run

- `npx vitest run lib/aoe4-build-order data/aoe4-build-order`: 77 files passed, 1 skipped; 2754 passed, 2 skipped. The rules-file tests (every hand value has a non-empty `source` and a boolean `unverified`) pass.
- Only a JSON data file changed; build and lint are not affected and were not rerun (report 3 recorded them clean at `9dae7e8`).

## Pre-existing tests edited

None.

## Doc claims

None added or changed outside the `source` strings, each backed by the page read quoted above.

## Pinned outputs

None.

## Mutation checks

Items list: `at 8e0b77a5b053b240ca29b08c9137e8155fba7760 41ea63e3ce3a0a5c`

The hash equals the one in reports 3 and 5: no test file changed. The full table is in `SGS-258-implementer-3.md` (every item) and `SGS-258-implementer-5.md` (rows for `refresh-snapshot.test.ts:138` and `:172`). No break was rerun in this pass; the breaks of those reports ran in the `mutate-SGS-258` scratch with `tree-record.sh` matching before and after.

## Codegen, build, lint

Not rerun (data-only change); see report 3.

## Invariant check

A1, A2, A3: unchanged; only `source` and `unverified` metadata moved, no value changed.

## Unverified assumptions added

None.

## Defects fixed in code this ticket adds or changes

None.

## Out-of-scope findings

None new. Upstream `civilizations/abbasid.json` Berry-bush bonuses (route to M19) were already noted in review 4.

## Verdict

verdict: needs_review
tip: 8e0b77a5b053b240ca29b08c9137e8155fba7760
