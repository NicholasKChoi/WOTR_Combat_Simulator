# SGS-263 review 3

Tip reviewed: 955c97bfb706255a374d7c114267da7874876fb4 (one commit on origin/main d767502). Scratch: review-sgs-263-civ-playwright.

## Blocking findings

None.

## Acceptance criteria

- buildOrderFrom follows the text's civ: pass. `helpers.ts` converts against `civCatalog(textCiv(text))`, keeps the lazy require and the throw with the issues' messages. New cases in `aoe4-build-order-from.spec.ts` cover the Abbasid text (civ `abbasid`), the same id with no civ line (throws), and English. Mutation record shows the Abbasid case failing under an English-only helper.
- Pick and run: pass (`aoe4-civ.spec.ts:66`). Asserts the English precondition, then the civ line, steps, posted civ and results, then English again.
- Validation by civ: pass (`:83`). Asserts the issue and no run under English, then that choosing Abbasid clears it and runs.
- Reopen: pass (`:97`, `:111`). `?n=` shows the select, the `civ: abbasid` start and the posted civ. `?b=` shows the select and reads the posted civ.
- Mixed set: pass (`:122`). Checks two legend items, both civs posted, the select disabled, and the shown value changing on `switchToMember`. The implementer dropped "no issue shown" and the switch-back because no break could fail them on their own line. This is acceptable under the rule that a test must be able to fail.
- Keyboard: pass (`:138`). Label Civ, Tab from the Build select, and ArrowDown that rewrites the text and runs.
- Each case asserts its precondition and has mutation records: pass. `mutation-items.sh check` against the base and implementer-2 report returned rc=0 with no output (every item has a real failing line, hash current).
- ARCHITECTURE.md row: pass. I read each claim against the code. The data files exist, `civ-catalog.ts:11` is the only non-test `buildOrderCatalog(loadGameData(...))` for a civ, and the simulate, builds and page paths use `catalogForRequest` or `civCatalog`. The search picks data by `textCiv(templateText)` (`search-worker-handler.ts:29`, `cli-run.ts:43`). No count of civs or files is quoted. The implementer narrowed the ticket's search sentence to what the code does.
- Pre-existing assertions unchanged, lint passes: pass. The diff only adds tests to `aoe4-build-order-from.spec.ts`. `npx tsc --noEmit && npm run lint:dup` is clean (0 clones), run by me.
- Invariants A1, A2 and A3: hold. No product code is touched.

## Bot reconciliation

No `reviewBot` CLI configured. Nothing to reconcile.

## Non-blocking notes

- Per-test timeout of 120 s matches `aoe4-set-member-dropdown.spec.ts`.
- UI inspection not run: the diff changes no UI (tests, a helper and docs only).
- Chore check: no product behavior changes, and no pre-existing assertion is edited.

## Coverage

Reviewed all four changed files in full, the lint, the mutation-record check, and the code behind the ARCHITECTURE claims. I ran no acceptance tests (per gate rules) and judged the specs by reading them and the implementer's record. The `.claude` task-checkout cleanup follows.

## Verdict

verdict: APPROVE
tip: 955c97bfb706255a374d7c114267da7874876fb4
