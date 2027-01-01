# SGS-284 review (delta, text-only rework 1)

- Branch `sgs-284-fit-gather-and-walk-numbers`, tip `91b85546793540670dc05bbf9ead019d8575fe96`, delta from `6acc5a58b97e3b318aaf9fc6f363017c987d9d67` (bounced by SGS-284-review-6.md).
- Result: APPROVE. The four Required fixes landed verbatim and the change (one commit, `91b8554`) touches nothing else.

## Blocking findings

none

## Required fixes of review-6

Each replacement string was compared by script with the file at the tip.

| fix | result |
|---|---|
| `data/aoe4-build-order/guides/english-2tc.json:77` `villagers-50` reason | verbatim on that line, JSON parses |
| `data/aoe4-build-order/guides/abbasid-3-4-tc.json:123` `villagers-44` reason | verbatim on that line, JSON parses |
| `data/aoe4-build-order/guides/abbasid-eco-wing-2tc.json:35` `second-town-center` reason | verbatim on that line, JSON parses |
| `data/aoe4-build-order/README.md:468` wood rate sentence | verbatim, old sentence gone, wrapped as the surrounding lines |

The facts review-6 listed to keep are all in the new texts. No value, `cause`, digest or `summary.json` changed.

## Acceptance criteria

No criterion is tagged `(rework N)`, and the only respec tags predate the first review. Verdicts are carried from review-6, except 12.

1. Fit source format and unfitted values: pass (carried).
2. Sums as shipped against `was`: pass, not applicable without a fitted number (carried).
3. Evidence test: pass, not applicable (carried).
4. Guide `build` and `inputs` pinned: pass (carried).
5. No enforced checkpoint outside or unreached, no problems: pass (carried).
6. Exception value equals the rounded miss: pass (carried).
7. Set-level rules: pass (carried).
8. `summary.json` committed and fresh: pass (carried).
9. Report holds the fit record, exceptions and sources; `guide-check` exits 0: pass (carried; implementer-7 records exit 0 at this tip).
10. Floors and cap: pass (carried).
11. Prebuilt bars and suites: unit pass (carried; implementer-7 records 5210 passed at this tip). Acceptance suite `unverified`: this gate does not run it.
12. Model doc and data README: pass. The finding 4 sentence, its only failure, is replaced.
13. No invariant regressions: pass. Only `reason` strings and README prose changed, so A1, A2 and A3 hold as in review-6.

## Tests

- No test file changed in the delta. The branch's test diff against `origin/main` is the one review-6 reviewed.
- `mutation-items.py check` over `origin/main` with implementer-5 and implementer-7 exits 0.

## Bot reconciliation

No review bot CLI or rules file is configured.

## Non-blocking notes

The notes in review-6 stand. None added.

## Coverage

- Reviewed the four changed files' delta.
- Not rerun here: lint, unit tests, `guide-check`, build (implementer-7 records them passing at this tip).
- UI inspection not run: the delta changes no UI.

## Verdict
verdict: APPROVE
tip: 91b85546793540670dc05bbf9ead019d8575fe96
