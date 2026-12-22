# SGS-271 spec gate (run 4)

ticket-lint at origin/main: no errors, no warnings. Dependencies SGS-266..270 are not integrated, so contract names were checked against `design/M19.md`, as in run 2.

## Notes

- The one gap from run 2 is closed. Re-spec 1 lists the unit tests that loop over every shipped build (skip, series, repeat, wait details, snapshot change, simulate API, schema, saved builds) with a rule and a criterion. I confirmed every named file exists at origin/main.
- I searched origin/main for tests that pin the build count or read the last build. The only ones are `builds.test.ts:195` and `acceptance/aoe4-abbasid-shipped-build.spec.ts` (`SHIPPED[0]`, line 15), and both are in Scope. Other `.length` or `toHaveCount` hits are unrelated. `aoe4-save-status` and `search/template.test.ts` only assert `> 0` or `> 1`.
- Stale docs are the ones Scope names: `docs/aoe4-build-order-ui.md` lines 266 and 271. I found no others.
- The ticket's own wording ("examples, not a closed list") plus the rule for a failing test is acceptable. It pins no count or index.

## Verdict
verdict: READY
