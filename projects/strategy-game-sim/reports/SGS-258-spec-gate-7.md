# SGS-258 spec gate 7 (re-spec check of Rework 1)

ticket-lint (`--graph`, base `origin/main`) exited 0 with no errors or warnings. Code read at `origin/main` and, for the rework's file and line pointers, at the task checkout tip 9dae7e8.

## Findings

- The rework's pointers hold at the tip. The nine `source` strings sit at `rules/abbasid.json` lines 5, 15, 29, 36, 43, 50, 55, 60 and 69. `refresh-snapshot.mjs` has the usage return at line 28, `problems(snapshots)` at line 50 and the `writeFileSync` loop at lines 54-58. `untouched()` is called at `refresh-snapshot.test.ts` lines 138 and 172.
- The rework is buildable without guessing. It names:
  - the page, section and expected `unverified` value for each of the nine hand values;
  - the exact MediaWiki API URL form and the host to allow;
  - the stop rules: `blocked` naming the host if refused, and report any value a page contradicts;
  - what to drop from the sources (factory references).
- Both mutation-record fixes name a concrete break and the assertion that must fail (`:138`: write loop before the problems check; `:172`: write `''` to `english.json` before the usage return). Both are valid mutations of existing code.
- The rework does not contradict the body. Scope and criterion 64 already require a `source` and an `unverified` boolean on every hand value. Open questions is `none`. Risk `standard` stays correct: no critical path or strong-model trigger is touched.

## Notes (non-blocking)

- `Unverified assumptions` does not list the new Fandom API read (`ageofempires.fandom.com` answers `api.php?action=parse` and the pages hold the quoted text). No test fakes or exercises it, and the ticket already says to report `blocked` if the host is refused. Add it to the field if the ticket is touched again.
- No test checks the content of the nine `source` strings. Only a reviewer can confirm the page, section and date are present. That is acceptable because the strings are prose, and criterion 64 only requires a non-empty `source`.

## Verdict
verdict: READY
