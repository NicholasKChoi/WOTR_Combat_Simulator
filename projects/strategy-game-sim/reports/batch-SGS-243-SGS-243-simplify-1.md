# Simplify pass, SGS-243 (member: trim)

Ran /simplify (4 parallel cleanup agents: reuse, simplification, efficiency, altitude) on the task checkout.

Applied: saved-builds.test.ts "answers 413 by UTF-8 bytes" test computed `accepted(body)` three times; now once as `base`. Unit test file saved-builds.test.ts passes (82 tests).

Skipped (low value, test-only or pre-existing, or would widen the diff): shared over-cap source constant across three sites, shared utf8Bytes helper, reusing widestNumber/startLine in cap-test-helpers.test.ts (independent oracles are intentional), regex simplification in the request-caps contract spec, route tuple tables in acceptance specs, fastestMs run count, 512kb sizeLimit constant (Next config needs literal), generating OpenAPI text from constants (out of scope).

Altitude: step limit defined once (SIM_INPUT_BOUNDS.steps.max), no stale 200-step values.

simplify-proof: sgs-243-raise-build-step-limit-to-1000 commit d2696815d1a20c946597c51a68769a7d6c38d86b
