# SGS-253 spec gate, report 3

Read at origin/main (no Depends-on). ticket-lint: no errors. Four warnings: two sibling-overlap with SGS-254 (judged below) and two code-search warnings on criteria 2 and 3 (they say "tests pass" and name the `search/` directory; neither is a search over code, so no gap).

## Notes

- Sibling overlap with SGS-254: SGS-253 only names `ARCHITECTURE.md` and `cli-format.ts` in Out of scope or in searches and edits neither, so the two can run in parallel.
- `readSearchDirectives` returns `rest` without line numbers, but `parseSearchTemplate` must keep original template line numbers. The implementer has to skip directive lines by their `line` (or keep a line index) rather than lean on `rest` alone. The ticket's behavior pin on issue lines covers it, so this is not a gap.
- `composeSearchTemplate` with an empty body: whether a trailing empty line follows the form lines is unstated. It only affects `text`, not `formLines`, so this is an edge note.
- Items checked and fine: scoped files and functions exist at base (`template.ts`, `SPEND_CATEGORIES` private at line 64, `test-helpers.ts` `templateOf`, two `.search.txt` files); the contract names match design/M17.md Contracts; the parser defaults quoted (1200, military at 900/1200, weight 4 from 480 to 960, stall 120, budget 1500, seed 1) match the code; `name` taking its text from the raw line matches `readSetting`; risk `standard` holds (no criticalPaths symbol touched); Unverified assumptions `none` is right (no external service); no Chore, no throwaway overlap, On merge `none` is correct.

## Spec gaps

- Scope `locateTemplateIssue` / criterion 7 (float line) - the ticket says a float-line issue is located at one of `floatWeight`, `floatFrom`, `floatTo` and fixes only the weight case. The parser messages for the time cases do not say which time failed: `expected a time as m:ss, got "x"` is the same for from and to, `float window must end after it starts` involves both, and `float window end ... is past the duration` concerns only the end. An implementer would guess the field, and a test that "locates a float-time case" has no expected value to pin. Propose: state the rule, for example the `past the duration` issue maps to `floatTo`, the `must end after it starts` issue maps to `floatTo`, and a `m:ss` issue maps to whichever of `floatFrom` or `floatTo` holds the quoted token (`floatFrom` first when both hold it). Give criterion 7 one case per branch.
- Scope `bodyIssueMessage` and `locateTemplateIssue` ("A form-located issue's text is returned as the parser wrote it") - a form-located issue can still embed body template line numbers. A start-point expansion failure is reported as a `paste` issue at line 1 (`at start point: #repeat count 99 on line 12 is outside 0..N`, `time -5 on line 12 is negative`), is located at `holes` by the ticket's own rule, and then is shown with template line 12 instead of body line `12 - formLines`. The Out of scope sentence names only the duplicate-hole case and excludes it from the rewrite. Propose: apply the `line <k>` rewrite (k > formLines) to every issue's message whatever its location, since a form-line number (k <= formLines) is untouched by it, and change criterion 8 to say that a `paste` issue located at `holes` whose message names a body line gets that body line number. Or, if the owner wants the message left alone, say so in Out of scope and drop the line-1 expansion-failure case from "rewritten" explicitly.

## Verdict
verdict: NEEDS_SPEC
gaps: 2 owner=0 mechanical=0
