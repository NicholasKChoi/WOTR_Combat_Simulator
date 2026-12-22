# SGS-266 spec gate (8)

Base `origin/main` at af59624, unchanged since gate 6. ticket-lint: no errors; one warning (review-only, the docs criterion at line 107). That criterion is on doc text no test can run, so reviewer confirmation is allowed and it is not a gap.

## Notes

- The one gate-6 gap is closed. Re-spec 3 adds the `StepWaitEntry.detail` description (openapi.json line 7227) and the `landmark` branch descriptions (lines 6996, 7000, 7003, 7009) to the OpenAPI bullet. It also names the `waitDetails` paragraph clause in `aoe4-build-order-format.md`.
- I re-searched `landmark` and `unmodeled-age-up` over openapi.json, the docs and data README. Every hit is now in Scope: openapi 5945, 6861, 6865, 6984-7009 and 7227; format.md 201; build-order.md 18, 576 and 599.
- The gate-6 notes still hold. The classification, `advanceAge`, research completion, wait detail, catalog, step-kind and test-site sections are unchanged. The hotspots each have a failing-test criterion: advance order and guard, the last-age throw, the completion-time tie-break, and the `entry.age` guard.
- The criteria and Scope contain no closed-list, line-number or match-count pins.

## Verdict
verdict: READY
