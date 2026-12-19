# SGS-253 spec gate, report 5

Read at origin/main (no Depends-on; fetched). ticket-lint: no errors, four warnings, judged below.

## Notes

- Lint sibling-overlap with SGS-254 (`ARCHITECTURE.md`, `cli-format.ts`): SGS-253 only names them under Out of scope or in its searches and edits neither, so the two can run in parallel.
- Lint code-search warnings on criteria 2 and 3 (lines 60 and 61): neither is a search over code. They say "tests pass" and name the `search/` directory and `data/.../search/`. No gap.
- Both gaps from report 3 are closed.
  - Float-line rules, checked against the base parser:
    - `readFloat` messages are `float weight must be a number ... got "x"`, `expected 'from', got "x"`, `expected a time as m:ss, got "x"`, `float window must end after it starts`, and `float window end ... is past the duration`, the last one from `fitIssues`.
    - The ordered rules (empty field, window end, weight, quoted token, fallback) give a deterministic field for each. An extra weight token yields `expected 'from', got "5"`, which falls to the weight by rule 5. An empty field shifts tokens, and rule 1 catches that first.
  - `bodyIssueMessage` now rewrites `line <k>` for `k > formLines` on every issue, matching `pasteIssues` and the `ExpandFailure` messages (`on line N`).
- Minor wording: rule 4 lists `got "<token>"` and `unexpected "<token>"` as its quoted-token forms. The parser also emits `time "<token>" is past the safe integer range`, which quotes a time token. The "quotes a token" lead-in covers it, so it is not a gap. The implementer should treat it as a rule 4 case.
- Checked and fine:
  - `SPEND_CATEGORIES` is private at line 64 and used at line 311.
  - Parser defaults match the form defaults: stall 120, budget 1500, seed 1, `DEFAULT_SCORE` military 900/1200 with float 4 from 480 to 960.
  - Both shipped `.search.txt` files use only shapes the importer reads. Their holes are `5..10`, `4..24 step 2` and comma lists, with `= start`. They also use name, duration, score, float, age, stall and budget.
  - Exported names match design/M17.md Contracts (`bodyIssueMessage` is at line 52).
  - No existing test or file references `readSearchDirectives` or `template-form`.
  - Risk `standard` is right (no criticalPaths symbol).
  - Unverified assumptions `none`, On merge `none`, and the Diagrams skip are all right.
  - No Chore, no throwaway overlap, and no open question.
  - LOC 240 is under the cap.
  - The `#search` directives themselves add no rule exceptions.

## Verdict
verdict: READY
