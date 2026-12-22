# SGS-269 review 14 (delta: Rework 3, merge of origin/main carrying SGS-268)

Branch `sgs-269-berries-no-boar`, reviewed tip `a8575d8b67080684bfc903c834c0064e9e2ff10c`. It is a two-parent merge: `83332b2` (the last approved tip) and `40ad40b` (`origin/main` with SGS-268). The author is `choinickolas@gmail.com`. Scratch: `review-sgs-269-berries-no-boar`. Delta baseline: `83332b25`.

## Method
- `git show --cc HEAD` on the four conflicted files: `data.ts`, `abbasid-data.test.ts`, `data/aoe4-build-order/README.md` and `docs/aoe4-build-order.md`.
- Side-by-side check. I sorted the changed lines of `git diff 32c978a 83332b2` (the branch change at approval) and of `git diff 40ad40b HEAD` (the branch change now). Both are 20 files, +358/-43. The two lists differ only on the four conflict lines below. No hunk from either side was dropped, and the merge added nothing else. That includes the test paths: the only changed test line is the hand-value count.
- `git merge-tree --write-tree HEAD origin/main` against the current `origin/main` (`7eb3a39`, one docs-only commit past `40ad40b`) gives a clean tree with no conflicts.

## Conflict resolutions
- `lib/aoe4-build-order/data.ts:85`: the `CivData` doc comment lists forbidden nodes, tech requirements and research grants. Each one matches an optional field in the interface (`forbiddenNodes`, `techRequires`, `researchGrants`). Holds.
- `lib/aoe4-build-order/abbasid-data.test.ts:72`: the count is now 30. Main has 27, and the branch adds 3 (two berry effect rows and `forbiddenNodes`). The test passes at the tip. The ticket's Existing-tests rule names this count as a mechanical rebase edit. Implementer-13 records break D1 (remove `forbiddenNodes`, count 29) failing at `:72`. Holds.
- `data/aoe4-build-order/README.md:12`: the row reads: two berry overlay effects, no upgrade targets, `entryAgeOverrides`, `techEffectOverrides`, `forbiddenNodes`, `techRequires`, `researchGrants`. Main's "an empty `effects` list" wording was correctly dropped. The file's keys are `startingState, supply, effects (2), forbiddenNodes, upgradeTargets ({}), entryAgeOverrides, techEffectOverrides, techRequires, researchGrants`, so every statement in the row is true.
- `docs/aoe4-build-order.md:114-120`: the optional-field list names `entryAgeOverrides`, `techEffectOverrides`, `forbiddenNodes`, `techRequires` and `researchGrants`. It still says Abbasid has two civ effects and no upgrade targets, so its upgrades are `unsupported-tech`, and it keeps the `forbiddenNodes` sentence. All of it is true against `rules/abbasid.json`.
- A grep of `docs/`, `data/`, `lib/aoe4-build-order/*.md`, `ARCHITECTURE.md` and `README.md` finds no claim that Abbasid has no effects or an empty effects list. One hit, `docs/aoe4-build-order.md:648` ("the administration wing has no effects"), is about a different entry.
- Auto-merged files: `docs/api/openapi.json` against main differs only by `unavailable-node` in the `BuildOrderIssue.code` enum and its description, with no version bump. `model.ts` adds only the union member.

## Interaction with SGS-268
- None of main's new Abbasid tests or specs depend on berry or boar values. `aoe4-abbasid-wing-gating.spec.ts` moves villagers only between sheep, gold and wood. `research-gate.test.ts` has no berry or boar reference. `simulate-cost-effects.test.ts:180`, "leaves the berry rate unchanged", compares the rate before and after Agriculture on the same civ data, so the berry bonus applies on both sides and the test passes.
- Research waits and `researchGrants` do not touch node-ref validation, and `schema.ts` is unchanged by the merge. `tsc` is clean, so no `BuildOrderCatalog` literal on main lacks the new field.

## Acceptance criteria
This is delta mode. No criterion is tagged `(rework N)`. The one `(respec 1)` criterion (English data unchanged; existing English tests pass with unchanged assertions; English `catalog.forbiddenNodes` is `[]`) passes: the merge changes no English test assertion, and `forbidden-nodes.test.ts:51` passes.

Rework 3 Required fix (merge `origin/main` as a merge commit, resolve, fix breakage, run the tests): **pass**. The tip is a two-parent merge, with no rebase or force-push. Lint and unit tests are green (below).

All other criteria passed at `e9473f4`/`83332b2` (reviews 8 and 11, acceptance-tests 9 and 12). The side-by-side check shows the branch change is otherwise identical.

## Invariants touched
- A1 holds: the merge adds no literal to simulation code.
- A2 holds: the merge adds no spend path on the branch side.
- A3 holds: the merge adds no randomness or clock.
- The berry overlay rows (gather properties) and SGS-268's `techRequires`/`researchGrants` are independent.

## Linter and tests
- `npx tsc --noEmit`: clean.
- `npm run lint:dup`: 0 clones.
- `npx vitest run lib/aoe4-build-order`: 83 files passed (1 skipped); 3045 tests passed, 2 skipped. The skips are the known `blob-build-store.live` skips listed under Tooling gaps.
- I ran no acceptance or browser tests, per the gate's rules.

## Mutation record
- Ran `mutation-items.sh check --skip-hash` over `origin/main`, with every implementer report (5, 7, 10, 13). It printed nothing and exited 0.
  - `--skip-hash` applies because acceptance-test reports 9 and 12 exist.
  - I passed 15 `--skip-item` flags for the `acceptance/aoe4-abbasid-no-boar-api.spec.ts` items, which acceptance-test-9 names as its own.
- The changed item `abbasid-data.test.ts:72` has break D1 failing on its own line. The claim rows for `:89` (D3, D4) point at the assertions that check those claims.

## Bot reconciliation
None: `reviewBot.cli` is empty.

## UI inspection
Not run: the delta changes no UI.

## Blocking findings
none

## Non-blocking notes
- `origin/main` has moved to `7eb3a39` (a docs-only README commit). `git merge-tree` against it is clean, so the PR should merge without another rebase.

## Coverage
- Reviewed: the merge commit's combined diff on the four conflicted files, the before/after comparison of the full branch change (test paths included), the auto-merged `openapi.json` and `model.ts` against main, `rules/abbasid.json` keys, and main's new Abbasid tests and specs for berry or boar dependence.
- Not reviewed: SGS-268's own changes, which were reviewed under that ticket.
- REPO.md's "Every diff" step to run `next build` and load pages: skipped. The delta has no UI, and implementer-13 records `npx next build` passing.

## Verdict
verdict: APPROVE
tip: a8575d8b67080684bfc903c834c0064e9e2ff10c
