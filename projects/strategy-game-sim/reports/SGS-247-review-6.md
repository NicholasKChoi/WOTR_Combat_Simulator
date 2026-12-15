# SGS-247 review 6

- Ticket: SGS-247 (Parse and expand build-search templates), Feature, risk high, first review (full mode).
- Branch `sgs-247-search-template`, tip `166d634a65bdfa8fae265901ee601dce15cf6e8c`, base `origin/main`.
- Diff: two new files, `lib/aoe4-build-order/search/template.ts` (556 lines) and `lib/aoe4-build-order/search/template.test.ts` (444 lines).

## Blocking findings

1. `lib/aoe4-build-order/search/template.ts:506-509` (with `:241-254`, `:513`, `:529`, `:531`) - contract - The work bound counts only the template lines visited. It does not count the expression items evaluated on each visit. One visit can therefore cost as much as the length of its expression, and the template text has no length cap. Probe in the review scratch: a 40 KB template ran a single `expandSearchTemplate` call for **104,834 ms** before it returned `expansion visits more than 1000000 template lines`. The template was `#search hole N 0,200`, `start -> sheep`, `#repeat N`, three `#repeat 200`, then `#if N+N+…+N` (20000 terms) with an empty body, and the closing `#end`s, expanded at N = 200. `parseSearchTemplate` does the same work when the start point is N = 200 (the paste check expands it). This breaks the ticket's Expansion rule: "It must not build a huge string or loop for minutes on nested `#repeat 200` blocks, including blocks whose bodies write nothing" (S3, bounded time). The input is a template file the CLI reads, or later the M17 page text box. Why it matters: one candidate expansion (or one parse) can block the optimizer, or the M17 worker, for minutes. Direction: charge each evaluation's size to the work bound. One way: `visit(out, cost)` adds `expr.length` for every `evaluate` call, both in text parts and in `#if`/`#repeat`, so `MAX_LINE_VISITS` bounds the total items evaluated and not only the nodes visited. Rename the constant and its comment to match. Add a row to the reason table at `template.test.ts:360-367` (or a sibling row).
   - The fix it guards: drop the expression cost from the bound (so `visit` counts nodes only, as at this tip) and the row times out.
   - Precondition: N = 200, so the outer `#repeat` runs.
   - Before the fix: about 105 s, so the test times out.
   - After the fix: `{ok: false, reason}` well within vitest's 5 s default timeout.
   - criterion: new: `expandSearchTemplate` returns `{ok: false, reason}` within the test's default timeout for an `#if` whose expression sums 20000 hole terms, nested in `#repeat N` and three `#repeat 200` with an empty body (N = 200); expansion work counts expression items evaluated, not only template lines visited.

2. `lib/aoe4-build-order/search/template.ts:79` and `:320`, `:327` - correctness - `DECIMAL = /^\d+(\.\d+)?$/` accepts a digit string of any length, and `Number(weight)` turns a string of more than 308 digits into `Infinity`. Probe: `#search float weight <400 nines> from 1:00 to 2:00` parses `ok: true` with `score.floatWeight === Infinity`. The ticket's rule is "a float weight that is not a number >= 0" gives a `directive` issue. The integer paths in this module already reject non-safe values (`integer()` checks `Number.isSafeInteger`), so this is the one numeric directive with no finiteness check. Why it matters: `floatPenalty = weight × Σ floatAverages` becomes `Infinity` (or `NaN` when every average is 0). Every candidate then scores `-Infinity` or `NaN`, and the optimizer compares nonsense. Direction: in `readFloat`, give a `directive` issue when `Number(weight)` is not finite, with the same message as the negative-weight case, and add a row to the directive table at `template.test.ts:147-189`.
   - The fix it guards: removing the finiteness check makes the row fail at `template.test.ts:188`.
   - Before the fix: no issue (the template parses). After the fix: one `directive` issue on line 2.
   - criterion: new: A float weight whose value is not a finite number (for example 400 digits) is a `directive` issue on its `#search float` line.

3. `lib/aoe4-build-order/search/template.ts:102` and `:82` - checklist(AoE4 build order: copied helper or constant) - Two pieces are copied from `parse-text.ts`:
   - `quote` copies `parse-text.ts:29-34` `quote` (same name, same `'end of line'` text) and has already drifted: it drops the `shortText` cap, so a long token is quoted whole in an issue message.
   - `STALL = /^(\d+)s$/` is the same pattern as `parse-text.ts:24` `SECONDS`.

   REPO.md's AoE4 checklist makes a copied helper or constant blocking ("import or extract it instead"). Neither is exported, so the fix must change `parse-text.ts`. The ticket's Scope forbids that ("New files only; no existing file changes", plus an explicit import list that does not include `parse-text.ts`). This is a contract conflict, so it is under Spec gaps. Direction once the ticket allows it: export `quote` and `SECONDS` from `parse-text.ts` (or move them to a shared module) and import them in `template.ts`.

## Acceptance criteria

1. Defaults - pass. `template.test.ts:93-108` checks every field with `toStrictEqual`, including `= v` and first-value starts.
2. Each directive sets its field - pass. The table at `:110-140` covers range with and without step, overshoot, written list order, `= v`, duration, score with one and several times, float, ages sorted, `stall 0s`, budget, seed, and a name with spaces.
3. `directive` issues - pass. Every listed case, every boundary on both sides, and the respec 1 rows are present at `:147-193`, with their lines. Float before and after duration both report on the float line (lines 4 and 3). Weight 0 and 2.5 are accepted and stored (`:124-125`). Finding 2 adds a case.
4. `hole` issues - pass (`:195-211`, including case sensitivity at `:200`).
5. `expr` issues - pass (`:213-225`).
6. `block` issues - pass (`:227-239`, 8 accepted and 9 rejected with mixed `#if`/`#repeat`).
7. `empty` - pass (`:241-247`).
8. Every issue, sorted, and no paste check - pass (`:249-257`).
9. `paste` issue on the template line, more than 1000 steps on line 1, and expansion failure on line 1 - pass (`:259-276`). I traced the template line and output line numbers in each case: they differ.
10. Cross-step `paste` names template lines only - pass (`:264-267`). Template lines are 5 and 4; output lines would be 4 and 3.
11. Operators - pass (`:297-314`). Precedence, left associativity, division toward zero, `and` before `or` (the input separates them), every comparison over equal, smaller and larger operands, a bare `#if`, and nesting both ways.
12. Expansion of holes - pass (`:316-338`).
13. `#repeat` - pass (`:340-349`, `:308-309`). See the note on "evaluated per copy".
14. `{ok: false, reason}` cases and determinism - pass for the cases the criterion names (`:360-382`). Finding 1 shows the work bound is incomplete for a case the criterion does not name.
15. Throws for an off-grid point - pass (`:384-391`).
16. Purity - pass (`:278-280`, `:395-410`).
17. 1TC example - pass (`:413-444`).
18. `npx tsc --noEmit` and `npm run lint:dup` pass, every new test is in `template.test.ts`, existing tests unchanged - pass. I ran lint in the review scratch: tsc clean, jscpd 0 clones in both configs. Only the two new files change.
19. No INVARIANTS.md regressions - fail: the ticket's S3 work bound (finding 1).

## Invariants touched

- A1 (game numbers from data): holds. The template module holds only search settings (the design defaults), and every expanded text goes through `textToBuildOrder` with `buildOrderCatalog(data)`.
- A3 (determinism): holds. There is no clock or randomness. The only module-level regexes with `/g` are used through `String.prototype.match` or `replace`, which reset `lastIndex`. Parse and expand never mutate shared state (frozen-template test).
- A2: not touched.
- S3 (bounded time, named in the ticket's Expansion rule): does not hold for long expressions (finding 1).
- S1: holds. The only imports are siblings in `lib/aoe4-build-order/`.

## Mutation record check

- `mutation-items.sh` on the task checkout against `origin/main` gives `at 166d634a65bdfa8fae265901ee601dce15cf6e8c 49eee29c140e7119`. The same hash is quoted in `SGS-247-implementer-5.md`, and no acceptance-test report exists, so I checked the rows one by one.
- Every printed item (tests, rows and assertions from T:93 to T:442) has a row with a failing assertion at its own `file:line`.
- Test-name claims have claim rows, with one exception. For T:269 the "on line 1" claim is carried by the item row, whose break and alternative are exactly that claim. I accept it.
- This is not a Bug ticket, so there is no regression-at-base record.

## Bot reconciliation

No `reviewBot.cli` and no `rulesFile` in REPO.md, so there are no bot findings.

## Non-blocking notes

- `template.test.ts:308` ('#if per copy inside #repeat'): hole values are fixed for one point, so evaluating the `#if` once per repeat and evaluating it per copy give identical output. The row does check that the `#if` applies to every copy (it fails if only the first copy gets the line), which is the observable part of criterion 13.
- `template.ts:390-391`: when the line that opens the 9th nested block also has an expression error, only the `expr` issue is reported and the depth check is skipped. The template is rejected either way.
- CRLF templates: body lines keep their trailing `\r` in the expanded text. `textToBuildOrder` treats `\r` as whitespace (`parse-text.ts:23`), and a probe parsed and expanded a CRLF template correctly.
- `#search age N by <m:ss>` has no bound against the duration. The design states none, so a deadline past the run just never binds.
- The implementer's out-of-scope finding stands: `mutdrive.py` and `mutbatch.py` at the state-dir root are stray scratch files.

## Coverage

- Read in full: `template.ts`, `template.test.ts`, and the ticket, design M16 (Template, Behavior rules), the implementer report, REPO.md, CONTEXT.md, INVARIANTS.md, spec-checklist.md, LESSONS.md (no entry applies), PROJECT.md, and ARCHITECTURE.md (placement rules).
- Siblings compared: `parse-text.ts` (token reader, `quote`, regexes, `LineError` style), `text-to-build.ts` and `schema.ts` `located`/`toOrderIssue` (the label formats the paste rewrite must cover; both `line N` forms are handled, and no message quotes a multi-token user text that could contain `line N`), and `text-to-build.test.ts` and `format-time.test.ts` (test style: 4-space indentation, no semicolons, `it.each` tables, all matched).
- Ran in the review scratch:
  - `npx tsc --noEmit && npm run lint:dup`: clean.
  - `npx vitest run lib/aoe4-build-order/search/`: 155 passed.
  - `npx next build`: passed.
  - A throwaway probe test, deleted before cleanup, that found findings 1 and 2.
- REPO.md checklist:
  - "Every diff": the build passed. No page or component imports the new module, so there is no page to load.
  - "AoE4 build order": applied (finding 3). The UI items do not apply because the diff has no UI.
- UI inspection did not run: the diff changes no UI.
- No LSP tool was available. The module is new and nothing imports it yet, so there are no callers to miss.

## Spec gaps

- The ticket's Scope ("New files only; no existing file changes", and the import allow-list for `template.ts`) conflicts with REPO.md's AoE4 checklist rule that a helper or constant copied from another `lib/aoe4-build-order/` module is blocking. `template.ts` copies `quote` (`parse-text.ts:29`, already drifted: no `shortText` cap) and the `/^(\d+)s$/` pattern (`parse-text.ts:24` `SECONDS`). The spec must either allow exporting `quote` and `SECONDS` from `parse-text.ts` (adding `parse-text.ts` to Scope and the import list) or record an exception for these two copies. Decided by the ticket stage. [mechanical]
- The re-spec should also add the two `criterion: new:` lines from blocking findings 1 (work bound counts expression items) and 2 (a non-finite float weight is a `directive` issue). They are clear under the existing Expansion and Grammar rules and need no owner decision. [mechanical]

## Verdict
verdict: NEEDS_SPEC
tip: 166d634a65bdfa8fae265901ee601dce15cf6e8c
