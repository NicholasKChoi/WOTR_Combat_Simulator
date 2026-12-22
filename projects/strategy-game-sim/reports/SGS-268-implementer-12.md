# SGS-268 implementer 12 (Rework 3, text-only)

- Ticket: `tickets/SGS-268-wing-gating-grants.md`, Rework 3
- Branch: `sgs-268-wing-gating-grants`, tip `9abcd325ad84e4f8796e95ef6f27ad3eec7f6b80` (a plain commit on top of merge `f5e406d`; no rebase, no force-push, nothing pushed)
- Checkout: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-268-wing-gating-grants`
- Checkout call: `checkout.sh task` reused the checkout at `f5e406d52a880352ead35c96b3baf221cc2380fe`. The pre-call tip was the same, so the own-commit check was skipped, as the rule allows (the post-call tip equals the pre-call tip).

## Required fixes applied

- [x] `data/aoe4-build-order/rules/abbasid.json:109`: replaced `  },  "techRequires": {` verbatim with two lines, `  },` and then `  "techRequires": {`. The `techEffectOverrides` object closes at line 109, and `techRequires` opens at line 110 with its 12 rows unchanged. The box is ticked in the ticket.

## Files touched

- `data/aoe4-build-order/rules/abbasid.json`: whitespace only, one line split into two.

## Tests run

- `npx vitest run lib/aoe4-build-order/abbasid-data.test.ts lib/aoe4-build-order/research-gate.test.ts`: 2 files, 68 passed. These check that the file parses against `civRulesFileSchema` and that the `techRequires`/`researchGrants` rows are pinned.
- `npm test` (`commands.unit`): 138 files passed and 1 skipped; 4550 tests passed and 2 skipped. The skips are the accepted `blob-build-store.live.test.ts` live-blob skips (REPO.md Tooling gaps).
- I added or edited no acceptance spec.

## Pre-existing tests edited

- None.

## Doc claims

- None added or changed.

## Pinned outputs

- None.

## Mutation checks

`mutation-items.sh` at the new tip printed `at 9abcd325ad84e4f8796e95ef6f27ad3eec7f6b80 01e24a5b1764452c`. This pass changed no test file and no production code a test covers: the diff is one JSON whitespace split. The item list is therefore the same one the tables in `SGS-268-implementer-5.md`, `SGS-268-implementer-7.md` and `SGS-268-implementer-10.md` were built from and broken against. I ran no new breaks and created no `mutate-268` scratch, so there is no tree-record pair for this pass. `mutation-items.sh check` was run at the final tip over all four implementer reports. It printed nothing and exited 0.

## Codegen, build, lint

- `codegen`: not set in REPO.md.
- `build` and `lint`: not re-run. The change is JSON whitespace, so the type check and duplication check cannot see it, and the full unit suite parsed the file.

## Invariant check

- A1, A2, A3: upheld. The data and behavior are unchanged, since the parsed JSON is identical.

## Unverified assumptions added

- None.

## Defects fixed

- None beyond the required fix.

## Out-of-scope findings

- None.

## Verdict
verdict: needs_review
tip: 9abcd325ad84e4f8796e95ef6f27ad3eec7f6b80
