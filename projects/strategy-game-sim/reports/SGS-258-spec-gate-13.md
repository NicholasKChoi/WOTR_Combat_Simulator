# SGS-258 spec gate 13 (re-spec 2, path fix)

Checked at origin/main after `git fetch`. The ticket has no Depends-on. ticket-lint exits 0 with no errors and no warnings.

## Findings

- The one gap from gate 11 is closed. Every mention of the English overlay in Scope now uses the full path `data/aoe4-build-order/rules/english.json`. The only bare `rules/english.json` left is the Re-spec 2 log line, which is history, not Scope.
- Re-spec 2 changes paths only, so the earlier gate results on items 1 to 17 stand. Gate 11 checked item 17 (rule exceptions) for the widened `unverified` rule and found no statement left out.
- Risk is `standard`, so item 16 does not apply. Open questions: none.

## Notes

- None.

## Verdict
verdict: READY
