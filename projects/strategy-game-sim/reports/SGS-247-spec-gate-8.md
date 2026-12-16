# SGS-247 spec-gate report 8 (re-spec 2)

## Notes

- `ticket-lint.py` printed one warning, `loc` (estimate 500). The LOC estimate says why this is one unit: the parser and the `paste` expansion share the block tree and the expression evaluator. Accepted, as in the earlier rounds.
- Criterion 17 (`directive` issue quoting a long token) does not name the cap. It points at `model.ts` `shortText`, which at origin/main caps a quoted string at 40 characters plus `...`. A test can pin the rule "the same shortening as paste-text issues". No change needed.
- `#end` with trailing tokens is still unspecified. It can stay so.

## Checks

All 17 items pass. What I read, at `origin/main` and at the `sgs-246-skip-after-step-marker` tip (SGS-246 is not integrated):

- Item 1, 13 (grounding of the re-spec 2 change):
  - `parse-text.ts` at origin/main has `function quote` (line 29) and `const SECONDS = /^(\d+)s$/` (line 22). Neither is exported.
  - At the SGS-246 tip both are still unexported and unchanged. The tip adds a second `SECONDS` use for `skip after`, so adding the two `export` keywords on top of the SGS-246 end state is correct, and `Depends on: SGS-246` is correct.
  - `quote` returns `'end of line'` for an undefined token, else `'${shortText(token)}'`. The ticket's claim that it caps a long token through `model.ts` `shortText` matches the code. `shortText` caps at 40 characters plus `...`.
  - The `#search stall <n>s` value matches `SECONDS`, so the import of the existing pattern is right.
- Item 2: the `saved-builds.test.ts` mock of `./parse-text` spreads `importOriginal`, so the two added exports pass through it unchanged. No test enumerates `parse-text.ts` exports. The new criteria are testable:
  - the long-expression bound is an observable return within the default timeout;
  - the non-finite weight and the unsafe `age by` time are `directive` issues on named lines;
  - the capped quote is checked against the shortened text.
  The 20000-term and N = 200 figures are inputs, not stale counts.
- Item 5: `ScoreSpec` and `SearchConstraints` match the M16 design names, as in the earlier rounds. `template.ts` imports only symbols that exist at origin/main (`textToBuildOrder`, `buildOrderCatalog`, `SIM_INPUT_BOUNDS`, `SpendCategory`, `GameData`, `formatMinSec`, `ENGLISH` in `test-helpers.ts`) plus the two new exports.
- Item 8, 9: no open questions. `On merge: none` is valid.
- Item 10, 16: Risk is `high`. Every hotspot has a test that fails when the logic breaks:
  - operator precedence;
  - the work bound, including bodies that write nothing and the expression-cost count (a test fails if only visited lines are counted);
  - `lineMap` not being the identity;
  - both `paste` line-number rewrites;
  - no `paste` check while another issue exists;
  - the finiteness and safe-integer checks;
  - the capped quote.
- Item 11: no doc, README or source comment names the search module or the template, so none becomes untrue. The `lib/aoe4-build-order/README.md` `parse-text.ts` line names its main functions only, so it stays true.
- Item 14: the ticket overlaps no other open ticket. SGS-246 edits `parse-text.ts` (the `skip after` suffix) and SGS-247 stacks on it. SGS-248 reads the names this ticket fixes.
- Item 15: the `paste` check runs the real `textToBuildOrder` against `loadGameData('english')`, so `Unverified assumptions: none` holds.
- Item 17: the ticket adds no exception clause against a rule stated elsewhere.

## Verdict
verdict: READY
