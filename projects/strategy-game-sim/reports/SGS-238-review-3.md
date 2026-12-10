# SGS-238 review 3

Branch `sgs-238-poll-key-only-member-series-reads`, tip 64b6c8cc9313d86b8556a92c197c0ea040f1d518, base origin/main. Chore, risk low.

## Blocking findings

None.

## Acceptance criteria

1. Pass. `acceptance/aoe4-build-sets-compare.spec.ts:383-403` now reads the legend keys and `path[data-series]` keys inside one `evaluate` per poll attempt. The `expect.poll(..., { message: 'a key only member N has' }).toBeGreaterThan(0)` retries them together until at least one owned key exists. On timeout it fails with the existing message.
2. Pass. The diff touches only the read and `owned` section. The legend item count, swatch style and colour, click removal and `aria-pressed` lines are untouched. The owned-only-by-member condition is identical: `m<mine>:<key>` present, bare key absent, `m<other>:<key>` absent. The selector `[data-testid="chart-series-legend-item"]` matches what `seriesItems` uses (line 311), scoped to the UNITS element. `key` is `owned[0]` from the last attempt, which is the one that passed.
3. Accepted on the implementer's record (the gate runs no acceptance tests). The record is 78 passed at `--repeat-each=3` for the whole file and 10 passed at `--repeat-each=5` for the targeted tests.
4. Pass. I ran `npx tsc --noEmit` and `npm run lint:dup`: both clean, 0 clones.
5. Pass. The ticket names no invariants, and only test code changed.

## Chore check

No behavior the owner sees changes. No pre-existing assertion was changed or weakened. The old `expect(owned.length)` became the poll's `toBeGreaterThan(0)` with the same message.

## Mutation record

`mutation-items.sh . origin/main` prints only `at 64b6c8cc9313d86b8556a92c197c0ea040f1d518 f82587e8d8be0347` and lists no items. The hash matches the implementer's report. No row is owed, because the poll assertion is the old assertion retargeted and the test name is unchanged.

## Bot

`REPO.md` sets no CLI (`reviewBot.cli` is empty), so the bot section was skipped.

## Non-blocking notes

- The legend selector literal is now duplicated inside the `evaluate` callback instead of using the `seriesItems` helper. This is unavoidable, because the keys and the paths must be read in one DOM pass.
- The mutable outer `owned` assigned inside the poll callback is a common pattern and is fine here.

## Coverage

Reviewed the whole diff (one file), the `seriesItems` helper, and the existing `expect.poll` style at lines 155-165 of the same spec. The UI inspection does not apply, because no UI changed. I ran no acceptance tests.

## Verdict
verdict: APPROVE
tip: 64b6c8cc9313d86b8556a92c197c0ea040f1d518
