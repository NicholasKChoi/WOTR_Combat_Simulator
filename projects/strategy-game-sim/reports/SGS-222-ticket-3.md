# SGS-222 ticket (re-spec 1)

File: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-222-use-set-runs.md

Folded in the three [mechanical] gaps from SGS-222-spec-gate-2:

- Lint criterion now names REPO.md `commands.lint` (`npx tsc --noEmit && npm run lint:dup`), since the root `package.json` has no `lint` script.
- 400 rule now keys on the HTTP status. `readOutcome` returns `rejected` for a 400 with a parseable non-empty `issues` body and `failed` with `status: 400` otherwise; both are cached. The controller reads the status from the `failed` outcome, and `readOutcome` is exported. Criterion 2 gained a case for a 400 with an invalid body.
- New criterion: an `onChange` test (identical list or name-only change fires zero times; a real status or result change fires).
- Added a one-line note that `ARCHITECTURE.md` and `lib/aoe4-build-order/README.md` are named only as not edited.

Type, size, risk (standard), dependencies and diagram are unchanged. Re-spec 1 section appended.

Lint: no errors. Two sibling-overlap warnings against SGS-221 stand. Both files are named only to say SGS-222 does not edit them, so the tickets can run in parallel.

## Verdict

verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-222-use-set-runs.md
risk: standard
questions: 0
