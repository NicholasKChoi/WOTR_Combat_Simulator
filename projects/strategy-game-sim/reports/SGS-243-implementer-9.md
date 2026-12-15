# SGS-243 implementer report 9 (Rework 1, text only)

- Ticket: SGS-243. Branch: sgs-243-raise-build-step-limit-to-1000. Tip: 9fc4b7dfcd271aae19feefede1d58ef2a92a178b (was fbb88482fc54162472e91b0f8bbfbde3a1c2f127; one commit on top).
- Checkout: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-243-raise-build-step-limit-to-1000
- checkout.sh task reused the checkout; tip unchanged by the call, so the own-commit check passes.

## Files touched

- lib/aoe4-build-order/README.md: replaced the "Test support" paragraph with the exact text from the Required fixes item (adds `cap-test-helpers.ts`).
- The Required-fixes box in the ticket's Rework 1 is ticked.

## Tests, mutation checks, codegen, build, lint

None run. The change is one README paragraph; no code, test or generated file changed. No test was added or edited, so there are no mutation items.

## Doc claims

- README.md "Test support": "`cap-test-helpers.ts` ... the orders at the request caps (the build with the longest paste text and saved record, and a costly build for the simulate time limits)". This is the verbatim text the review supplied. `lib/aoe4-build-order/cap-test-helpers.ts` exists in the checkout; I did not reread its contents.

## Invariant check

No code touched; no invariant affected.

## Out-of-scope findings

None.

## Verdict

verdict: needs_review
tip: 9fc4b7dfcd271aae19feefede1d58ef2a92a178b
