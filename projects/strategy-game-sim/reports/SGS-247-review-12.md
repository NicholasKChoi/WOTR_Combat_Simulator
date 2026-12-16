# SGS-247 review 12

- Ticket: SGS-247 (Parse and expand build-search templates), Feature, risk high.
- This is a full review after Rework 1. Review 10 bounced the branch at `7f20c12` because `listValues` merged values separated by spaces.
- Branch `sgs-247-search-template`, tip `ce6691f7e4dc8845ff5f996480db504146b68691`, base `origin/main` (`a218725`, which holds SGS-246).
- Diff `origin/main...HEAD`, three files:
  - `lib/aoe4-build-order/parse-text.ts`: two `export` keywords are added, on `quote` and `SECONDS`.
  - `lib/aoe4-build-order/search/template.ts`: new, 565 lines.
  - `lib/aoe4-build-order/search/template.test.ts`: new, 467 lines.
- The rework delta `7f20c12..ce6691f` is the one-line `listValues` fix at `template.ts:168` plus two test rows (`template.test.ts:127` and `:183`).

## Blocking findings

None.

## Rework 1 required fix

It landed as directed:
- `template.ts:168` is now `spec.join(' ').split(',').map((token) => token.trim())`.
- The directive row at `template.test.ts:183` is the verbatim row from the finding.
- A reads row at `:127` (`#search hole F 6, 8` gives `[6, 8]`) covers the second half of the new criterion.

The change touches nothing else.

## Acceptance criteria

1. Defaults: **pass**. `template.test.ts:105-120` checks every field with `toStrictEqual`, including a first-value start (F = 6) and an `= v` start (G = 2).
2. Each directive sets its field: **pass** (`:122-153`). It covers ranges with and without `step`, the overshoot case, a list in written order, `= v`, duration, score with one and with several times, float, ages sorted, `stall 0s`, budget, seed, and a name with spaces.
3. `directive` issues: **pass** (`:160-206`). Every listed case has its expected line, and both sides of every boundary are tested:
   - values 100/101 (`:129`, `:184-185`) and holes 16/17 (`:155`, `:208`);
   - budget 1/20000 and 0/20001; duration 60/3600 and 59/3601;
   - score times 8/9, and a score time past the duration;
   - the respec 1 design-table rows: hole names, the float window, a float end past the duration with the `duration` line before and after the `float` line, weights -1/0/2.5, ages 1 and 5.
4. `hole` issues: **pass** (`:212-228`). This includes case sensitivity (`:217`) and a hole declared after its use (`:224`).
5. `expr` issues: **pass** (`:230-242`).
6. `block` issues: **pass** (`:246-256`). Nesting 8 deep is accepted and 9 is rejected, with `#if` and `#repeat` mixed.
7. `empty`: **pass** (`:258-264`).
8. Every issue returned, sorted, with no paste check: **pass** (`:266-274`). The `knigt` line would raise a paste issue, and none appears.
9. `paste` issue on the template line, more than 1000 steps on line 1, and an expansion failure on line 1: **pass** (`:276-293`).
10. A cross-step `paste` issue names template lines only: **pass** (`:281-284`). The message reads `line 5 ... by line 4`, where the output lines would be 4 and 3.
11. Operators: **pass** (`:320-337`).
12. Expansion of holes: **pass** (`:339-361`).
13. `#repeat`: **pass** (`:363-372`, `:331-333`).
14. `lineMap`: **pass** (`:374-381`). The expected `[2, 3, 5, 5, 8]` is not the identity.
15. `{ok: false, reason}` cases and determinism: **pass** (`:383-405`).
16. Throws for an off-grid point: **pass** (`:407-414`).
17. Purity: **pass** (`:301-303`, `:418-433`).
18. The 1TC example: **pass** (`:436-467`).
19. (respec 2) The long-expression work bound: **pass**.
    - The expand cases are `:386-387`, and the parse case at N = 200 is `:295-299`.
    - The implementer's record shows the "visited lines only" break (`charge(out, 0)`) failing row 4.
20. (respec 2) A non-finite float weight and an unsafe `age by` time: **pass** (`:201-202`).
21. (respec 2) The capped quote: **pass** (`:203`). It expects `'xxx…'` with 40 characters plus `...`, and `quote` is imported from `parse-text.ts`.
22. `tsc` and `lint:dup` pass, every new test is in `template.test.ts`, and existing tests keep their values: **pass**.
    - Ran in the review scratch: tsc clean, jscpd found 0 clones, and `npm test` passed (116 files plus 1 skipped; 3846 tests passed, 2 skipped).
    - The only edit to an existing file is the two `export` keywords.
23. No INVARIANTS.md regressions: **pass** (see below).
24. (rework 1) Values separated by whitespace give a `directive` issue, and `6, 8` gives two values: **pass**.
    - The rows are `:183` and `:127`.
    - My probes in the review scratch:
      - `#search hole F 6 , 8` gives `[6, 8]`.
      - A tab separator (`6<TAB>8`) gives a `directive` issue.
      - `6,,8` and `6,8,` each give a `directive` issue.
      - `6, 8 = 8` gives start 8.

## Invariants touched

- **A1** (game numbers come from data): holds.
  - The module holds only search settings, which are the design's defaults and not game numbers.
  - All expanded text goes through `textToBuildOrder` with `buildOrderCatalog(data)`.
- **A3** (determinism): holds.
  - There is no clock, no randomness, and no module-level mutable state.
  - `SECONDS` has no `/g` flag, so `exec` keeps no `lastIndex` state.
  - `EXPR_TOKENS` is used only through `String.prototype.match`.
  - The rework's `listValues` change is pure.
- **S3** (bounded time): holds.
  - `charge` counts each node visit, each `#repeat` copy, and each expression's item count. The limit is `MAX_EXPANSION_WORK`, 1,200,000.
  - Text is bounded by `SIM_INPUT_BOUNDS.textChars.max`.
  - The value count is checked before values are parsed (`:169`).
- **A2 and S1**: not touched.

## Mutation record check

- `mutation-items.sh` on the task checkout against `origin/main` prints `at ce6691f7e4dc8845ff5f996480db504146b68691 2ce532f1b0ed35d4`.
- That equals the hash quoted in `SGS-247-implementer-11.md`. No acceptance-test report of this ticket exists, so I checked the rows one by one.
- Every item the script prints, T:105 through T:465 (tests, rows and assertions), has a row in implementer 11's table.
  - Each row's failing `file:line` is the item's own assertion.
  - Directive-table rows, the new T:183 included, fail at T:205.
- Every claim in a test name has a claim row: "design default", "as a directive issue", "on its line", "shortened", "as a hole issue", "on its declaration line", "#if and #repeat counted together", "every issue", "sorted by line", "skips the paste check", "paste issue", "on line 1", "passes the expansion work bound", "verbatim", "without reading its holes", "text", "lineMap", "parses", "start point", and "text the paste check accepts".
- The new row T:183 records three rejected alternatives, each failing at T:205:
  - the bounced `join('')`;
  - splitting on whitespace as a separator;
  - silently dropping malformed tokens.
- The new reads row T:127 is in a generic-typed table, which the script does not print. Its row in the record is the "missing trim" filter break, which fails at T:152.
- This is not a Bug ticket, so no regression-at-base record is needed.

## Bot reconciliation

REPO.md has no `reviewBot.cli` and no `rulesFile`, so there are no bot findings.

## Non-blocking notes

- `template.ts:168`: the issue message joins tokens with one space, so a tab-separated list is quoted as `'6 8'`, not as written. The message text is not part of the contract (design M16 Out of scope).
- `template.ts:84` and `:198-202`: an expression has no unary minus, so `{-1}` is an `expr` issue (`unexpected '-'`). The tests write `(0-7)` instead. The design says only "integers", so the future docs ticket should state this.
- Carried over from review 10, and still open:
  - `#end extra` ignores its trailing tokens.
  - `and` and `or` do not short-circuit.
  - A body line with an `expr` error leaves its holes unrecorded, so they also get a "used nowhere" issue.
  - A 9th-level block line that also has an expression error reports only the `expr` issue.
  - `#search age N by` has no bound against the duration.

## Coverage

- Read in full:
  - `template.ts`, `template.test.ts`, and the `parse-text.ts` diff;
  - the ticket, including re-specs 1 and 2 and Rework 1;
  - design M16 (Template, Exports, Criteria map, the example header);
  - review 10 and implementer 11;
  - REPO.md, CONTEXT.md, INVARIANTS.md, spec-checklist.md, LESSONS.md (its one entry is for `acceptance/**` and does not apply), and PROJECT.md.
- Siblings compared: `parse-text.test.ts:1-12` for test style (4-space indent, no semicolons, a parse-ok helper) and `text-to-build.ts:1-6` for source style.
- Ran in the review scratch:
  - `npx tsc --noEmit && npm run lint:dup`: clean.
  - `npm test`: passed.
  - `npx next build`: passed.
  - A throwaway probe test of the `listValues` edge cases, CRLF input, unary minus, and the paste-message rewrite on body text that contains the word `line`. The rewrite only maps real `line N` labels. I deleted the probe before cleanup.
- Spec checklist:
  - Contracts: the names match design M16 Exports.
  - Scope: nothing out of scope is touched, and no `golang/` file.
  - No open question is answered with an invented constant.
  - Naming is fine.
  - A1-A3 hold.
- REPO.md checklist:
  - "Every diff": the build passed. No page imports the module, so there is no page to load.
  - "AoE4 build order": no copied helper remains, since `quote` and `SECONDS` are imported. No engine rule changed. The UI items do not apply.
- UI inspection did not run, because the diff changes no UI.
- No LSP tool was available. The two new exports only add names, and `template.ts` has no importers yet.
- Shipped-artifact hygiene: the code and the commit messages contain no ticket ids, factory pointers, or PR numbers.

## Verdict
verdict: APPROVE
tip: ce6691f7e4dc8845ff5f996480db504146b68691
