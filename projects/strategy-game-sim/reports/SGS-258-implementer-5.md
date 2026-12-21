# SGS-258 implementer report 5 (Rework 1)

- Ticket: SGS-258 (Add Abbasid game data, civ ids, per-civ snapshot refresh and freshness check), risk standard, Rework 1 (from `reports/SGS-258-review-4.md`).
- Branch: `sgs-258-abbasid-data`, base `origin/main`.
- Tip: `9dae7e8edcda37c6a329ec4eba5eabb4378e4bf2`. No new commit. This pass changed no file.
- Checkout: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-258-abbasid-data`. `checkout.sh task ... sgs-258-abbasid-data origin/main` printed `reused ... 9dae7e8e...`. The checkout has no `origin/sgs-258-abbasid-data` ref, so no pre-call record or own-commit check applies (common.md Checkouts, Skips). The tip did not move.

## Outcome per Required fix

1. `rules/abbasid.json` sources (page, section, read date): **blocked, not done.** This session has only Read, Write, Edit and Bash. It has no web-fetch tool. common.md bars `curl` and `wget`, and `gh` reaches only GitHub. So none of the fandom pages the fix names can be read: "Abbasid Dynasty", "Capital Town Center", "Town Center (Age of Empires IV)", "House (Age of Empires IV)", "Scout (Age of Empires IV)" and "House of Wisdom".
   The one reachable source is the upstream civ file. I read it on 2026-12-20 with `gh api -H "Accept: application/vnd.github.raw" "repos/aoe4world/data/contents/civilizations/abbasid.json?ref=4152ba70724e8561c919032e6f0d3c5fbbd26c59"`. It lists none of the nine hand values: no starting age, resources, villager split, starting scout, starting building, population per building, or House of Wisdom build age. It has only the civ overview and the `techtree`. It does not contradict any design value either. The snapshot entries do not state these values either:
   - `capital-town-center-1`, `town-center-1` and `house-1` say only "increases your maximum Population", with no number.
   - `scout-1` is an `ab` unit, but nothing gives a starting count.
   - `house-of-wisdom-2` is `age: 2` with class `wonder_feudal_age`.
   So no real source can back any of the nine strings. As the fix and the caller say, I did not ship placeholder sources.
2. Drop the factory references from the sources: **not done.** This fix applies to the strings rewritten under fix 1. Rewriting them now without a page read would ship the placeholder sources review rejected. The next pass, once it has web access, does fixes 1 and 2 together.
3. Mutation rows for `refresh-snapshot.test.ts:138` and `:172`: **done.** Both breaks ran in the `mutate-SGS-258` scratch, and each failed on its own `untouched()` call (rows below). No test file changed, so the items hash is the same as report 3's.

## Files touched

None in this pass.

## Tests run

- Scratch baseline: `npx vitest run lib/aoe4-build-order/refresh-snapshot.test.ts`, 21 passed.
- The two breaks below ran with `-t` filters for their tests: 1 failed and 20 skipped, then 4 failed (the 4 usage rows) and 17 skipped.
- The full suite was not rerun, since no file changed since report 3 and review 4 (132 files passed, 1 skipped; 4270 passed, 2 skipped).

## Pre-existing tests edited

None in this pass. Report 3 lists the edits made on the first pass.

## Doc claims

None added or changed in this pass.

## Pinned outputs

None.

## Mutation checks

Items list: `at 9dae7e8edcda37c6a329ec4eba5eabb4378e4bf2 41ea63e3ce3a0a5c`

This is the same tip and hash as report 3. Report 3's table still covers every other item. This pass adds the two rows Rework 1 asks for. Both breaks ran in the scratch `mutate-SGS-258`, made with `checkout.sh scratch "$PROJECT_DIR" mutate-SGS-258 sgs-258-abbasid-data sgs-258-abbasid-data`, never in the task checkout. The task checkout's status listing was empty, so nothing was copied in or committed.
- Provisioning: `bash /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/bin/link-node-modules.sh .` through `run.sh`, which links node_modules from the per-lockfile cache, not from the task checkout. No codegen is set.
- Each break was reset with `git checkout -- data/aoe4-build-order/refresh-snapshot.mjs` and `git diff --exit-code` (clean).
- `tree-record.sh` on the task checkout gave an empty status listing and `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both before the scratch was made and after it was removed. The two match.
- The scratch was removed with `checkout.sh remove` (`removed .../mutate-SGS-258`).

The `untouched()` helper's `expect` is at `refresh-snapshot.test.ts:81`. The vitest stack names the call site as the test's own line, and that is the failing line given below.

| item | break (file:line, change) | failing line |
|---|---|---|
| lib/aoe4-build-order/refresh-snapshot.test.ts:138 | refresh-snapshot.mjs:49-58 the `writeFileSync` loop moved before `problems(snapshots)` and its refusal; `:133` and `:134` still pass; `english: expected '{\n "source": ...' to be 'previous contents\n'` | lib/aoe4-build-order/refresh-snapshot.test.ts:138 |
| lib/aoe4-build-order/refresh-snapshot.test.ts:172 | refresh-snapshot.mjs:28 `writeFileSync(join(outDir, 'english.json'), '')` before the usage return; all four usage rows fail with `english: expected '' to be 'previous contents\n'` | lib/aoe4-build-order/refresh-snapshot.test.ts:172 |

## Codegen, build, lint

- Not rerun. No file changed in this pass, and report 3 and review 4 record tsc as clean, `lint:dup` with 0 clones, `next build` as passing and `npm test` as passing at this tip.

## Invariant check

- A1, A2, A3: unchanged from report 3. No code changed.

## Unverified assumptions added

None.

## Defects fixed in code this ticket adds or changes

None in this pass.

## Out-of-scope findings

- None new. The upstream `civilizations/abbasid.json` lists "Gather from Berry Bushes +25% faster but cannot gather from Boar" and "Berry carry capacity increased +3". Review 4 already routed these to M19.

## What the manager must act on

To finish fixes 1 and 2, `rules/abbasid.json` needs a pass with a way to read web pages. Either of these works:
- Run the rework in a session that has a web-fetch tool, or that allows the six fandom pages (`aoe4.fandom.com` or `ageofempires.fandom.com`).
- Have the owner supply the page text, or the values with their sources and read dates. The owner could also confirm that "no source lists the value" is acceptable for each value, as `rules/english.json` does for stone 0.

The mutation rows for fix 3 are in this report and need no rerun unless a test file changes.

## Verdict

verdict: blocked
tip: 9dae7e8edcda37c6a329ec4eba5eabb4378e4bf2
reason: rules/abbasid.json sources need page reads, but this session has no web-fetch tool (curl and wget are barred, gh reaches only GitHub), and the one reachable source, upstream civilizations/abbasid.json at 4152ba7, lists none of the nine hand values; fix 3 mutation rows are done
