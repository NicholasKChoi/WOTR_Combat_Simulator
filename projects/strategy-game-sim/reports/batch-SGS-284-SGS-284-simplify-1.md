# Simplify pass: batch SGS-284-SGS-284

Member: `sgs-284-fit-gather-and-walk-numbers` (trim), base `origin/main`, tip `6c0100a78391584ccd815f21a722d9b5fd3d1472`.

No trim was skipped. No member depends on this one, so nothing was rebased. Nothing was committed or pushed. No tests were run, since no file changed.

The `/simplify` skill ran as a single pass in this context (no Agent tool, so no four-agent fan-out) over `git diff origin/main...HEAD`.

simplify-proof: sgs-284-fit-gather-and-walk-numbers no-change The /simplify single-pass review of reuse, simplification, efficiency and altitude found nothing worth changing.

## Considered and left

- Reuse: the diff already moves `digest` and `handValues` into `lib/aoe4-build-order/test-helpers.ts` instead of copying them.
- `acceptance/aoe4-guide-check-cli.spec.ts` checks the exception sizes and the summary that `guides.test.ts` also checks. It does so through the CLI, a separate layer, so both stay.
- `lib/aoe4-build-order/guides/guides.test.ts`: "has at least two holdout guides" overlaps the named-guide table, and the ticket's criteria ask for that rule by itself.
- `lib/aoe4-build-order/data.test.ts` declares its own `GATHER_NODES` although `./model` exports one. That line is not part of this diff.
