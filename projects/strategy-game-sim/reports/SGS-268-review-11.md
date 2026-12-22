# SGS-268 review 11 (delta, Rework 2 rebase)

- Branch: `sgs-268-wing-gating-grants`, tip `f5e406d52a880352ead35c96b3baf221cc2380fe` (merge of `c3c0368`, the tip that passed review and acceptance, with `origin/main` `32c978a`, SGS-267)
- Delta reviewed: the merge's conflict resolutions (`git show --remerge-diff f5e406d`) plus the two test edits the merge needed. The rest of `c3c0368..f5e406d` is SGS-267 merged as it stands. Its own review is out of scope here, but I checked how it interacts with this ticket's code.
- Scratch: `review-sgs-268-wing-gating-grants`, removed after the report.

## Blocking findings

- `data/aoe4-build-order/rules/abbasid.json:109` - convention (text) - the conflict resolution joined two lines. `techEffectOverrides` ends and `techRequires` opens on one line: `  },  "techRequires": {`. Every other top-level key in the file starts on its own line at two-space indent. The JSON still parses, so behavior is unchanged. But the file is hand-edited, and a reviewer of the PR diff will see the glitch. Direction: replace that one line with these two lines, verbatim:
  ```
    },
    "techRequires": {
  ```
  Facts that must survive: the `techEffectOverrides` object closes there, and `techRequires` follows with its 12 rows unchanged.

## Acceptance criteria

Delta mode. Rework 2 tags no criterion `(rework 2)`. Its one Required fix is checked here.

- Rework 2 fix (merge `origin/main` as a merge commit, resolve the conflicts, fix what the base change broke, run the tests): **pass**, except for the formatting finding above.
  - `f5e406d` is a true merge. Its parents are `c3c0368` and `32c978a`, and nothing was rebased.
  - `abbasid.json`: all three overlay fields are kept. `techEffectOverrides` matches main byte for byte, and `techRequires`/`researchGrants` match `c3c0368`.
  - `data-schema.ts:113-115`: all three optional fields are in `civRulesFileSchema`.
  - `data.ts`: `CivData` has `techEffectOverrides`, `techRequires` and `researchGrants`. The `TechEffectOverride` interface is intact. The `buildGameData` doc lists every rejection both sides added, and each one matches a throw (`withTechEffects`, `checkTechRequires`, `checkResearchGrants`).
  - `abbasid-data.test.ts`: both describe blocks are kept, and the closing `})` of `techRequires and researchGrants` was restored. The hand-value count is 27 (9 + 2 + 16), and the test passes.
  - `research.ts`: main's `modifiedCostOf` cost sits after this ticket's gate (`research.ts:82-85`), so a gated step still returns before any cost or reserve. The gate still reserves nothing (A2).
- Criterion "No doc names the old behavior": **pass** for the merged docs.
  - `docs/aoe4-build-order.md:114-133`: the field list names all four optional fields, and the `techRequires`/`researchGrants` sentences survive after main's `techEffectOverrides` text.
  - `docs/aoe4-build-order.md:134-138`: the unverified list keeps the `military-wing-4` grant and main's "or a `techEffectOverrides` row" wording.
  - `data/aoe4-build-order/README.md:12`: the file-table row lists every key the file has. Both paragraphs (`:263-281`) are kept.
  - `lib/aoe4-build-order/README.md:69`: the `research.ts` line is unchanged and still true.
- Criterion "No INVARIANTS.md regressions": **pass** (see Invariants).
- The other criteria passed review at `a782400`/`c3c0368`. The merge does not touch their code, apart from the `research.ts` cost line checked above.

Test edits the merge needed (ticket rule for existing tests: "a test of the changed behavior gets the new expected value; any other test keeps its assertion"):

- `lib/aoe4-build-order/simulate-cost-effects.test.ts:42`: `quiet` deletes `civData.techRequires`. This is setup only, and no assertion changed. These are cost-effect tests, not gate tests, so they keep their assertions, as the rule requires. If they researched the wing instead, the age-up would move the bank. The comment at `:23-24` is true: `research.ts` `complete` calls `advanceAge`, and the wing's cost is paid.
- `acceptance/aoe4-abbasid-cost-effects.spec.ts:101-115`: the gate decides whether Preservation of Knowledge can start, so this is a test of changed behavior and new expected values are allowed.
  - I checked the expected values against the snapshot. OPENING's `economic-wing` makes Feudal, so `culture-wing` makes Castle and the later `military-wing` resolves to `military-wing-3`. That tier costs 2400 food + 1200 gold = 3600, and x0.8 gives 2880.
  - The indexes are right: `without` = [cw, villager, house, FC, MW] at `AFTER_OPENING + 1`, and `withPok` adds PoK, so it starts at `+ 2`.
  - Villager, house and tech values are unchanged. `fertile-crescent` waits on `economic-wing`, which OPENING researches.
  - The mutation record covers `:114` with P114 (no `advanceAge`, so the wing stays tier 2 and `:114` fails) and `:115` with P115 (the PoK multiplier changed, so only `:115` fails). Both breaks are real and check the changed values.
- No other SGS-267 spec or unit test researches a gated tech without its wing:
  - Fresh Foodstuffs is ungated.
  - The Agriculture case researches `military-wing` and then `agriculture`. `agriculture` is gated on `economic-wing`, which OPENING researches.
  - The aoe4 unit suite passes (below).

`mutation-items.sh check --skip-hash <task checkout> origin/main implementer-5 implementer-7 implementer-10` printed nothing (exit 0). I passed `--skip-hash` because `SGS-268-acceptance-test-9.md` exists. No `--skip-item` was needed.

## Invariants touched

- A2 (payments never negative; the gate is a wait that reserves nothing): **holds**. The gate returns before `modifiedCostOf`, `canAffordHeld` and `reserve` (`research.ts:82-93`).
- A3 (same input, same result): **holds**. The merge adds no iteration-order dependence.

## Bot reconciliation

`reviewBot.cli` is empty, so no bot ran. `rulesFile` is empty.

## Linter

`npx tsc --noEmit && npm run lint:dup`: clean, 0 clones.

## Tests run

- `npx vitest run lib/aoe4-build-order` in the scratch: 82 files passed and 1 skipped; 2995 tests passed and 2 skipped (the accepted live blob skips).
- I ran no acceptance specs. I judged those from the implementer's run: the cost-effects spec 6/6, and the wing-gating and API-contract specs 82 passed.

## Non-blocking notes

- None.

## Coverage

- Reviewed: the remerge diff of `abbasid.json`, `data/aoe4-build-order/README.md`, `docs/aoe4-build-order.md`, `abbasid-data.test.ts`, `data-schema.ts` and `data.ts`; the two test edits; how main's change to `research.ts` and the `techRequires` gate fit together; and the merged doc paragraphs in all three READMEs and docs.
- Not reviewed: SGS-267's own code beyond its interaction with this ticket. It is already merged on main.
- UI inspection: not run. The delta changes no UI.
- REPO.md `## Review checklist`: no section applies to this delta beyond what is covered above.

## Required fixes

- [ ] data/aoe4-build-order/rules/abbasid.json:109 - (text) replace the line `  },  "techRequires": {` with two lines, verbatim: `  },` then `  "techRequires": {` (the `techEffectOverrides` object closes there and `techRequires` follows with its 12 rows unchanged)

## Verdict
verdict: REQUEST_CHANGES
tip: f5e406d52a880352ead35c96b3baf221cc2380fe
text-only: yes
