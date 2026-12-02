# SGS-229 review 3

Tip reviewed: 8f67d6e14a6c5c28adcf116773754d2d95ba7b1a (full review, base origin/main). Test-only diff: three acceptance spec files. No UI inspection (no UI code changed); no acceptance tests run by me.

## Blocking findings

None.

## Acceptance criteria

1. zoom: non-active member run markers in window - pass (`aoe4-chart-zoom.spec.ts:142`; `readRunMarkers` vs `expectedRunMarkers`, data guards at 147-149, labels-overlap via `readMarkers` in one evaluate under poll).
2. zoom: run legend with series hidden - pass (`:160`; none / one / two windows asserted from replies, collapsed chart absent).
3. zoom: window survives member switch, roles swap - pass (`:187`).
4. labels: Age-up toggle reaches non-active age-ups on every chart, dash, no text, other kind does not touch - pass (`aoe4-marker-labels.spec.ts:307`).
5. labels: active member with no age-up marker - pass (`:327`).
6. labels: hidden kind survives switch - pass (`:341`).
7. cap: one mark per capped member on Population and Units produced, run, at, dash, none elsewhere - pass (`aoe4-population-cap-mark.spec.ts:482`). The "cap at 0 s" case is not exercised, which the ticket text only parenthesises; the checked mutation (a run gets no mark) is.
8. cap: only the active member's mark labelled, others titled, label follows switch - pass (`:488`).
9. cap: hide kinds / hover / switch leave marks in place on both charts - pass (`:509`, layout read in one evaluate).
10. cap: marks follow the window on their own time, unzoomed chart keeps all, reset - pass (`:530`).
11. cap: active member without cap, others' marks drawn, none labelled - pass (`:545`).
12. Data conditions asserted from replies, layout reads in one evaluate under poll/toPass, no skips - pass.
13. Each file passes alone / typecheck / lint:dup - `npx tsc --noEmit` and `npm run lint:dup` run by me: pass (0 clones). Spec pass claim rests on the implementer's run (62 passed); I ran no acceptance tests. No ticket id, pin or pinned wording left in new text (checked in the diff).
14. No INVARIANTS.md regressions - pass (no INVARIANTS entry lists `acceptance/**`; no production file touched).

## Mutation record

`mutation-items.sh` over the full range prints `at 8f67d6e14a6c5c28adcf116773754d2d95ba7b1a 4f0abce242b77316`, equal to the hash in the newest implementer report. No earlier acceptance-test report exists for this ticket, so the hash comparison applied and passes. Every printed item has a row whose failing `file:line` is the item's own or lies inside the item's test; none is empty. Several rows state the rejected alternative (run markers included for active member, ignore window, any hidden kind hides run markers, always apply Age-up toggle, reset hidden kinds on switch, window decision on active member's time).

## Pre-existing tests edited

Three `pin-run` steps removed and two pinned cap tests deleted: allowed by the ticket's pin-removal scope. `readMarkers` extraction keeps the old test's assertions unchanged.

## Linter

tsc and jscpd clean. No bot configured (`reviewBot.cli` empty).

## Non-blocking notes

- `memberButton` is redefined in all three specs (and `member` in two existing specs, `aoe4-build-sets.spec.ts:51`, `aoe4-build-sets-compare.spec.ts:21`). The repo has no shared helper and the ticket forbids editing helpers; consider moving it to `helpers.ts` in a later ticket.
- The comment at `aoe4-chart-zoom.spec.ts:94` lists age-up times (262/776, 379/680, 269/923). I could not run the simulator (tsx socket denied in sandbox), but the windows the tests use are consistent with those values and the tests assert the same conditions from the replies.

## Coverage

Read the whole diff of the three specs, the ticket, the implementer's report and helpers' set exports. Not reviewed: runtime behavior of the specs (not run, per gate rules).

## Verdict

verdict: APPROVE
tip: 8f67d6e14a6c5c28adcf116773754d2d95ba7b1a
