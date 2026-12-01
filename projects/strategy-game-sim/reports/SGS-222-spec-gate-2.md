# SGS-222 spec gate (round 2)

Read at origin/main. The ticket lint gave two sibling-overlap warnings against SGS-221. They are not real overlaps: SGS-222 names `ARCHITECTURE.md` and `lib/aoe4-build-order/README.md` only to say it does not edit them. The ticket could say so in one line.

## Notes

- `settledFields` takes a `LiveInput` whose duration is a string, and members carry `durationSeconds` as a number. The implementer converts with `String(durationSeconds)`. `durationError` then rejects 1.5, NaN and out-of-bounds values, so the "whole number in bounds" case holds.
- `readOutcome` in `auto-run.ts` is not exported, and the ticket already says to export what is missing.
- Docs search: `docs/aoe4-build-order-ui.md` and `lib/aoe4-build-order/README.md` mention auto-run only as UI text and in a `textToBuildOrder` note, so no doc goes stale. The ticket's claim holds for the files it names.
- The controller method names and output shape are left to the implementer on purpose. A one-line signature sketch would keep the controller test and the hook aligned, but it is not required.
- Risk standard is right: none of the `criticalPaths` or `strongModelTriggers` apply from what the ticket changes.
- No open questions, dependencies or diagrams are missing. The hotspot item (item 16) does not apply at standard risk.

## Spec gaps

- Acceptance criteria 8 - the criterion says `npm run lint (typecheck and lint:dup)`, but the root `package.json` has no `lint` script, only `lint:dup`. REPO.md `commands.lint` is `npx tsc --noEmit && npm run lint:dup`. An implementer could not run the criterion as written. - Replace `npm run lint` with the repo's lint command (REPO.md `commands.lint`: typecheck plus `lint:dup`) and name it that way. [mechanical]
- Rules, 400 handling - the ticket says a 400 is `failed` and cached. The reused `readOutcome` returns `rejected` only when the 400 body parses to a non-empty `issues` array. A 400 with an unparseable or empty body comes back as `failed` with `status: 400`. The ticket does not say whether that case is cached, so the implementer must guess between keying the cache on the HTTP status and on the outcome kind. - Add a criterion for a 400 reply whose body is not valid rejection JSON, stating that it is `failed` and cached, because the rule keys on the status code. Then say how the controller sees the status: either the shared helper exposes it, or the rule is stated on the outcome. [mechanical]
- Rules, last bullet (`onChange` fires when an output entry changes, not on a member list that changes nothing) - no acceptance criterion covers it, so a controller that fires on every `setMembers` passes every listed test. - Add a unit test criterion: setting an identical member list, or one that changes only a name, calls `onChange` zero times. The same test checks that a real status or result change calls it. [mechanical]

## Verdict

verdict: NEEDS_SPEC
gaps: 3 owner=0 mechanical=3
