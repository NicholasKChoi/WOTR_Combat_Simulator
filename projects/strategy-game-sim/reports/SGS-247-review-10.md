# SGS-247 review 10

- Ticket: SGS-247 (Parse and expand build-search templates), Feature, risk high. Full review.
- Branch `sgs-247-search-template`, tip `7f20c1251f5e693e4d422c7f92d0fe93716648eb`, base `origin/main` (`a218725`, which holds SGS-246).
- Diff `origin/main...HEAD`:
  - `lib/aoe4-build-order/parse-text.ts`: adds two `export` keywords.
  - `lib/aoe4-build-order/search/template.ts`: new, 565 lines.
  - `lib/aoe4-build-order/search/template.test.ts`: new, 465 lines.
- Review 6 found three problems: the work bound did not count expression cost, the float weight could be non-finite, and `quote`/`STALL` were copies. All three are fixed, and each fix has a test row.

## Blocking findings

1. `lib/aoe4-build-order/search/template.ts:168` - correctness - `listValues` joins the value tokens with no separator (`spec.join('')`) before it splits on commas. Two numbers separated only by a space therefore merge into one number, and no issue is reported.
   - Probe in the review scratch: `#search hole F 6 8` parses `ok: true` with `values: [68], start: 68`.
   - `#search hole F 1 0, 2` parses with `values: [10, 2]`.
   - So `#search hole B 0 180 240` would search the single value 180240.
   - Comma-and-space lists (`6, 8`) already parse correctly as `[6, 8]`. That shows tokens are meant to stay separate.
   - The design's grammar is `<v1>,<v2>,…`, and a "bad number" is a `directive` issue (design M16 Template issue table; ticket criterion 3).
   - The input is a hand-written template file. The design names its sources as the CLI and the M17 page text box.
   - Why it matters: a typo silently changes what the optimizer searches. The template still parses, and the run then scores a grid the author never wrote.
   - Direction: keep token boundaries when splitting the list. For example, `spec.join(' ').split(',').map((token) => token.trim())`. Whitespace inside one item then reaches `integer`, which rejects it with `a hole value must be an integer, got '1 2'`.
   - Add a row to the directive table at `template.test.ts:159-202`: `['a list with values separated by spaces', '#search hole G 1 2', 2, "a hole value must be an integer, got '1 2'"]`.
   - What the row guards: it fails if `template.ts:168` keeps `spec.join('')`. Precondition: `G` is used nowhere in the row's template, so the merged value is visible as a different issue.
   - At this tip: `[{code: 'hole', message: "hole 'G' is used nowhere", line: 2}]`, because `G` parses as `[12]`.
   - After the fix: `[{code: 'directive', message: "a hole value must be an integer, got '1 2'", line: 2}]`. `G` is in `names` but not in `holes`, so it raises no "used nowhere" issue.
   - criterion: new: An explicit hole value list whose values are separated by whitespace instead of a comma (`#search hole G 1 2`) is a `directive` issue on its line, not one merged value; a comma followed by a space (`6, 8`) still gives two values.

## Acceptance criteria

1. Defaults - pass. `template.test.ts:105-120` checks every field with `toStrictEqual`. It covers the first-value start (F = 6) and an `= v` start (G = 2).
2. Each directive sets its field - pass (`:122-152`). The rows cover:
   - a range with and without step, and the overshoot case;
   - a list in written order, and an `= v` start;
   - duration, score with one and with several times, float;
   - ages sorted, `stall 0s`, budget, seed, and a name with spaces.
3. `directive` issues - pass (`:159-208`). Every listed case is there, with its line, and both sides of every boundary are tested:
   - 100/101 values (`:128`, `:182-183`), 16/17 holes (`:154`, `:206`), budget 1/20000 and 0/20001;
   - duration 60/3600 (`:130-131`) and 59/3601, 8/9 score times, a score time past the duration.
   - The respec 1 rows are present. A float end past the duration is reported on the `float` line, both when `duration` comes first (line 4) and when it comes after (line 3).
   - Weights 0 and 2.5 are stored as given (`:136-137`).
   - Finding 1 adds one more case.
4. `hole` issues - pass (`:210-226`). This includes case sensitivity (`:215`) and a hole declared after its use (`:222`).
5. `expr` issues - pass (`:228-240`).
6. `block` issues - pass (`:244-254`). Nesting 8 deep is accepted and 9 is rejected, with `#if` and `#repeat` mixed.
7. `empty` - pass (`:256-262`).
8. Every issue sorted, with no paste check - pass (`:264-272`). The `knigt` body line would raise a paste issue, and none appears.
9. `paste` issue on the template line, more than 1000 steps on line 1, and an expansion failure on line 1 - pass (`:274-291`). Template line 4 against output line 3.
10. A cross-step `paste` issue names template lines only - pass (`:279-282`). Template lines are 5 and 4; the output lines would be 4 and 3.
11. Operators - pass (`:318-335`). The table covers:
    - precedence, left associativity, and division toward zero (including a negative quotient);
    - `and` before `or`;
    - every comparison over equal, smaller and larger operands;
    - a bare `#if` for 3, -2 and 0;
    - nesting both ways.
12. Expansion of holes - pass (`:337-359`, `:372-379`).
13. `#repeat` - pass (`:361-370`, `:329-330`).
14. `lineMap` - pass (`:372-379`). The expected `[2, 3, 5, 5, 8]` is not the identity.
15. `{ok: false, reason}` cases and determinism - pass (`:381-403`). Counts 0 and 200 succeed (`:361-366`).
16. Throws for an off-grid point - pass (`:405-412`).
17. Purity - pass (`:299-301`, `:416-431`).
18. The 1TC example - pass (`:434-465`). It adds a `W` rally line so `W` is used, and has no `skip after`.
19. (respec 2) Long-expression bound - pass:
    - The `expandSearchTemplate` cases are rows 3 and 4 of `:381-388`.
    - The `parseSearchTemplate` case at N = 200 is `:293-297`.
    - Row 4 returns `ok: true` if only visited lines are counted (the implementer's `charge(out, 0)` break), so it fails then. The whole file runs in under 1 s here.
20. (respec 2) A non-finite weight and an unsafe `age by` time - pass (`:199-200`).
21. (respec 2) Capped quote - pass (`:201`). It checks `'xxxx…'` with 40 characters and `...`, and `quote` now comes from `parse-text.ts`.
22. `npx tsc --noEmit` and `npm run lint:dup` pass, every new test is in `template.test.ts`, and existing tests keep their values - pass. Lint is clean in the review scratch. The only change to an existing file is the two `export` keywords, and `npm test` passes in full.
23. No INVARIANTS.md regressions - pass (see below).

## Invariants touched

- A1 (game numbers come from data): holds. The module holds only search settings, which are design defaults and not game numbers. All expanded text goes through `textToBuildOrder` with `buildOrderCatalog(data)`.
- A3 (determinism): holds.
  - There is no clock, no randomness and no module-level mutable state.
  - `charge` and `chargedValue` mutate only the per-call `Output`.
  - `SECONDS` has no `/g`, so `exec` keeps no `lastIndex` state.
  - `EXPR_TOKENS` is used only through `String.prototype.match`.
- S3 (bounded time, named in the ticket's Expansion rule): holds.
  - `charge` runs before every `evaluate` and adds `expr.length`, in body holes, `#if` and `#repeat`.
  - Each node visit and each `#repeat` copy also charge 1.
  - So the work of one expansion is at most `MAX_EXPANSION_WORK` (1,200,000) plus one expression.
  - Text is bounded by `textChars.max`, checked after each line is written.
  - Parsing is linear in the text.
- A2 and S1: not touched. All imports are siblings inside `lib/aoe4-build-order/`.

## Mutation record check

- `mutation-items.sh` on the task checkout against `origin/main` prints `at 7f20c1251f5e693e4d422c7f92d0fe93716648eb 65d9877396bd6fc8`.
- That equals the hash quoted in `SGS-247-implementer-9.md`. No acceptance-test report of this ticket exists, so I checked the rows one by one.
- Every printed item (T:105 to T:463) has a row in implementer 9's table, and each failing `file:line` is the item's own assertion. Table rows fail on their table's assertion line (T:203, T:217, T:225, T:239, T:249, T:261, T:365).
- Test-name claims have claim rows:
  - "every field ... design default", "as a directive issue", "on its line";
  - "shortened", "as a hole issue", "on its declaration line";
  - "#if and #repeat counted together", "every issue / sorted / skips the paste check";
  - "paste issue / on line 1", "passes the expansion work bound";
  - "verbatim / without reading its holes", "text / lineMap";
  - "parses / start point", "text the paste check accepts".
- Rejected alternatives are recorded wherever a criterion states a choice:
  - visited lines only (`charge(out, 0)`);
  - only the leading label rewritten;
  - case-insensitive names;
  - last-wins repeats;
  - a local quote with no cap.
- This is not a Bug ticket, so no regression-at-base record is needed.

## Bot reconciliation

REPO.md has no `reviewBot.cli` and no `rulesFile`, so there are no bot findings.

## Non-blocking notes

- `template.ts:384-387`: `#end extra` is accepted, and the trailing tokens are ignored. Directives reject extra tokens (`Args.end`), but block lines do not. The spec says nothing on this.
- `template.ts:238-239`: `and`/`or` do not short-circuit. So `#if B > 0 and 100 / B > 2` with B = 0 makes the candidate `invalid` (division by zero) instead of skipping the block. The design does not say whether they short-circuit. The future docs ticket should state it, or the score ticket should decide.
- `template.ts:284` together with `holeIssues`: when a body line has an `expr` error, the holes it names are never recorded as used. A hole used only on that line therefore also gets a "used nowhere" `hole` issue. Probe: `at {-F} vils` gives both the `expr` issue and `hole 'F' is used nowhere`. The template is rejected either way.
- `template.ts:393`: when the line that opens a 9th nested block also has an expression error, only the `expr` issue is reported (carried over from review 6).
- `#search age N by <m:ss>` has no bound against the duration. The design states none (carried over from review 6).
- The implementer's out-of-scope finding stands: `mutdrive.py`, `mutbatch.py` and loose `worktrees/` files are stray scratch files in the state dir.

## Coverage

- Read in full:
  - `template.ts`, `template.test.ts`, and the `parse-text.ts` diff;
  - the ticket, including both re-specs; design M16 (Template, Behavior rules, Modules); implementer report 9; review 6;
  - REPO.md, CONTEXT.md, INVARIANTS.md, spec-checklist.md, LESSONS.md (its one entry is for `acceptance/**` and does not apply), and PROJECT.md.
- Siblings compared:
  - `parse-text.ts:20-34` and `:204-212`. The `@m:ss` trigger reader uses a different, `@`-prefixed regex and an inline check, so it is not a copied constant. `quote` and `SECONDS` are now imported.
  - `schema.ts:36-43` (`SIM_INPUT_BOUNDS`: `repeat.max` 200, `textChars.max` 120000) and `:524-538`, `:609`, `:642`, which confirm the forms the paste rewrite must handle (`line N` and `by line M`).
  - `model.ts:30` `shortText`.
  - Long source lines match `schema.ts`, which has 16 lines over 150 characters.
- Ran in the review scratch:
  - `npx tsc --noEmit && npm run lint:dup`: clean, 0 clones.
  - `npm test`: 116 files passed and 1 skipped; 3844 tests passed and 2 skipped. The skips are the Blob live tests that REPO.md Tooling gaps accepts.
  - `npx next build`: passed.
  - A throwaway probe test, deleted before cleanup. It found finding 1 and the notes.
- Spec checklist:
  - Contracts: names match design M16 Exports.
  - Scope: nothing out of scope is touched, and no `golang/` file.
  - No open question is answered with an invented constant. `MAX_EXPANSION_WORK` is the bound the ticket asks for ("a constant ... at least that many").
  - Naming is fine.
  - A1-A3: hold.
- REPO.md checklist:
  - "Every diff": the build passed. No page imports the module, so there is no page to load.
  - "AoE4 build order": applied. No copied helper remains. No engine rule changed, so `docs/aoe4-build-order.md` is unaffected. The UI items do not apply.
- UI inspection did not run, because the diff changes no UI.
- No LSP tool was available. The two new exports are additive. `template.ts` has no importers yet.
- Shipped-artifact hygiene: no ticket ids, factory pointers or PR numbers appear in the code or the commit messages.

## Required fixes

- [ ] lib/aoe4-build-order/search/template.ts:168 - In `listValues`, keep token boundaries when splitting the value list, for example `spec.join(' ').split(',').map((token) => token.trim())`. A whitespace-only separator then reaches `integer` and becomes a `directive` issue instead of merging two numbers into one. Add the directive-table row `['a list with values separated by spaces', '#search hole G 1 2', 2, "a hole value must be an integer, got '1 2'"]` to `template.test.ts:159-202`. At this tip that row gets `[{code: 'hole', message: "hole 'G' is used nowhere", line: 2}]`, because `G` parses as `[12]`. After the fix it gets the single `directive` issue on line 2.
  criterion: new: An explicit hole value list whose values are separated by whitespace instead of a comma (`#search hole G 1 2`) is a `directive` issue on its line, not one merged value; a comma followed by a space (`6, 8`) still gives two values.

## Verdict
verdict: REQUEST_CHANGES
tip: 7f20c1251f5e693e4d422c7f92d0fe93716648eb
text-only: no
