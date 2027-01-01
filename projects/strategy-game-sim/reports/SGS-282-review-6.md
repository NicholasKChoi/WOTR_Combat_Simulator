# SGS-282 review

- Branch `sgs-282-abbasid-guides`, tip `b5a967959e6da4447afade72b12ccce3fd4f78c0`, base `origin/main`. First full review.

## Blocking findings

1. `data/aoe4-build-order/guides/abbasid-3-4-tc.json:102` and `lib/aoe4-build-order/guides/guides.test.ts:45-49` - contract, test - three copies of the second farm step can never start, and the test exempts them.
   - Evidence (probe on the branch): step 89 has `repeat` 22. 19 copies start, from 840 s to 959 s. Copies 20, 21 and 22 stay `waiting` with a `step-stuck` warning. At a 3600 s horizon the same three are still waiting, so the run end is not the cause: there is no sheep villager left for them. At 100 villagers the build has 57 on food, one of them on berries, which is 56 farms; the two farm steps ask for 37 + 22 = 59.
   - The judgement call: I do not accept the exemption. Criterion 3 exempts only steps that "only carry out" the closing line, named as "villagers up to 100, then the Military Wing", because the run can end too soon for them. The farms come from the page's 7:15 line ("farms by the mill when sheep run out"), and the three copies are surplus, not late.
   - The contract can be met without a spec change. With `repeat` 19, every step starts at both 1000 s and 3600 s, and all 14 checkpoint values are identical to those at 22. The page gives no farm count, so 19 contradicts nothing on it.
   - Two sentences are also untrue: choice 12 (`:145`, "a second farm step has 22, one for each villager up to 100") and the test comment (`guides.test.ts:45`, "The 22 farms are for the villagers after the page's last count, 78"). The first farm step's 37 already covers some villagers made after 78.
   - Why it matters: an exemption keyed on `repeat === 22` also hides any other unstarted copy of that step, which is what criterion 3 asks the test to catch.
   - Direction: see Required fixes.

2. `data/aoe4-build-order/guides/abbasid-3-4-tc.json:136` - contract (text) - a forced change at 3:30 is not recorded.
   - The page says "1 wood villager builds a lumber camp at the trees, then a house, then chops again". Steps 13 and 14 both start at 211.8 s, so two wood villagers build at once.
   - No trigger kind waits for a building to finish (`time`, `villagers`, `depleted`, `bank` only), so the change is forced. Scope requires forced changes in `choices`; the implementer's map lists the line as transcribed without a note.
   - Direction: add the choice quoted under Required fixes. It replaces no existing text, so no current fact is lost.

## Acceptance criteria

1. Eco Wing listed, with role, patch, addresses, houses and six checkpoints: **pass**. `guides.test.ts:52-70, 96-103`; values match Scope.
2. 3-4 TC listed, with role, patch, url, `autoHouses: false` and fourteen checkpoints: **pass**. `guides.test.ts:71-93, 96-103`; values match Scope.
3. No problems, all checkpoints reached, every step started: **fail** (finding 1). The rest holds: both guides report no problems, no checkpoint is `not-reached`, every other step starts (Military Wing at 861 s), and the Military Wing test can fail.
4. Every page line accounted for: **fail** on one line (finding 2). I read both pages live and checked every other line against its step, `notExpressed` or `choices` entry. All the forced changes listed in Scope are in `choices`.
5. No INVARIANTS.md regressions: **pass**.

## Invariants

- A1 holds: no number enters simulation code; the files hold guide statements and build steps.
- A2, A3 hold: engine and comparison are untouched.
- The S, W and H invariants are outside the diff's paths.

## Tests and mutation record

- `mutation-items.py check` exits 0 and prints nothing, so every item has a row and the hash is current. By reading, each claim row fails on the assertion that checks its claim.
- No pre-existing test is edited. No exception (`tolerance`) is set.

## Linter and build

- `npx tsc --noEmit && npm run lint:dup`: clean, 0 clones.
- `npx vitest run lib/aoe4-build-order/guides`: 130 passed.
- `npx next build`: compiled.

## Bot reconciliation

No review bot CLI or rules file is configured.

## Non-blocking notes

- `repeat` 19 matches today's gather and walk numbers. If a later number correction leaves fewer villagers on sheep, the every-step-starts test will fail and name the copy. The ticket that corrects the numbers should expect this.
- The page's "food, wood, gold in turn" does not give its own totals. Choice 9 states this correctly.

## Coverage

- Reviewed all four changed files, both live pages, `compare.ts`, `guide-schema.ts`, the sibling guide `english-1tc.json` and the data README's Guides section, which stays true.
- No UI changes, so no UI inspection. No acceptance or browser tests were run.

## Required fixes

- [ ] data/aoe4-build-order/guides/abbasid-3-4-tc.json:102 - Change the second farm step's `repeat` from 22 to 19, and replace the choice at line 145 with: "11:40: the villagers after 78 still go to food, so a second farm step has 19, which with the first 37 gives every villager on sheep a farm once there are 100 villagers"
- [ ] lib/aoe4-build-order/guides/guides.test.ts:45 - Delete the comment line "The 22 farms are for the villagers after the page's last count, 78." and the farm clause of `closesThreeFourTc` (line 49), leaving `pause` and `military-wing`. The assertion at line 110 must then fail when `abbasid-3-4-tc.json:102` `repeat` goes from 19 to 22: the unstarted list goes from `[]` to step 89 copies 20, 21 and 22. Precondition: the build reaches 100 villagers (827 s) before the run ends (1000 s), which holds. Record that break.
- [ ] data/aoe4-build-order/guides/abbasid-3-4-tc.json:136 - (text) Insert this entry in `choices` after the "1:40: ..." entry: "3:30: one wood villager builds the lumber camp and then the house, but no trigger waits for a building to finish, so both steps come at 16 villagers and each takes its own wood villager"

## Verdict
verdict: REQUEST_CHANGES
tip: b5a967959e6da4447afade72b12ccce3fd4f78c0
text-only: no
