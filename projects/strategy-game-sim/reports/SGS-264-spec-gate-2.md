# SGS-264 spec gate (2)

Lint at origin/main printed no errors or warnings. I read `rules/english.json`, `data.test.ts`, `data.acceptance.test.ts` and `docs/aoe4-build-order.md` at origin/main.

## Notes

- The data README line 235-237 already allows `false` for a cited page, so leaving it unchanged is right.
- `docs/aoe4-build-order.md` lines 118-122 are the only stale sentence I found. The other "unverified" mentions (lines 36, 129-140, 483, 517) concern base values and the node amounts, which this ticket does not touch.
- Nothing in components, app, lib code or acceptance specs reads English `unverified`. The only readers are the two pins Scope names. The other `unverified: true` hits are fixtures in tests that push their own rows.
- The scope sites exist. The six candidate paths, the two tests and the doc sentence match the ticket's descriptions.
- Unverified assumptions are listed.
- Risk is standard, and nothing touches a critical path.

## Spec gaps

- Acceptance criteria 2 and Scope "Tests that pin the labels" - the expected `false` set is "the English paths this ticket relabels", and a candidate whose read fails stays `true`. The set therefore depends on the page reads. That makes the pin circular (the test follows whatever the implementer relabeled), and Scope contradicts itself: a refused host or a contradicting page means "stop and report blocked", yet an unconfirmed candidate "stays true". An implementer has to guess which applies, and could relabel quietly from a thin read. Proposed fix: Scope fixes the expected set as exactly `english.startingState.units`, `english.startingState.buildings` and `english.supply.{capital-town-center,town-center,house,kings-palace}`, plus the three owner-observed capacity paths. Drop the "stays true" fallback for candidates, and keep the stop-and-report rule when any page does not confirm. Criterion 2 then names these six paths as the pinned set.
- Acceptance criteria 3 - "The English rules and base capacity pin still holds the owner-observed capacities as `false`" is unclear about which test it means. Proposed fix: say the existing capacity-source assertion in `data.test.ts` ("owner, in-game observation 2026-10-30" for the three `base.gatherNodes.*.capacity` paths) stays and passes. [mechanical]
- Acceptance criteria 2 (source text) - "a `source` naming page, section or infobox field, and read date" is confirmable only by a reviewer reading the diff. The data is a runnable JSON file, so a test can load it. Proposed fix: add a rule to the pin test that every `false` English path's `source` contains a read date matching `\d{4}-\d{2}-\d{2}` later than 2026-10-30 and the cited page title. Alternatively state that the `source` check is reviewer-confirmed and justify it. This is `[mechanical]`: add that assertion rule to the criterion. [mechanical]

## Verdict
verdict: NEEDS_SPEC
gaps: 3 owner=0 mechanical=2
