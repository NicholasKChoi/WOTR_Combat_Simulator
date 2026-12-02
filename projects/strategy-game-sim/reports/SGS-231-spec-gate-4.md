# SGS-231 spec gate (report 4)

Read at origin/main. `ticket-lint.py` printed no errors and no warnings.

I probed the base in a scratch checkout, `spec-SGS-231`, which is removed. The probe ran each prebuilt build to 3600 s. Results:
- The first reaction on every build is `move all gold to gold#2`, so the print and first-gold-deposit rules select all four builds.
- Only `ENG Knight/Longbow (King's Palace)` and `ENG Spear/Longbow into MAA/Crossbow` have a `kings-palace` step.
- `ENG 1TC` and `ENG 1TC Council Hall` have no reaction off `gold#2`, and `gold#2` stays stocked at 3600 s on both. The Knight and Spear builds deplete `gold#2` at 1475 s and 1932 s.
- Gold-to-gold reaction counts are 1, 3, 3 and 2, so the several-deposits rule excludes only `ENG 1TC`.
- Only `ENG 1TC Council Hall` and the Knight build have a `from sheep` reaction.

Criterion 2's expected Spear run/skip set holds. Under the Scope rules it runs print, first-gold-deposit, blacksmith-after-palace and several-deposits, and skips sheep and second-deposit. Criterion 4's rejected-alternative mutation fails on the Knight and Spear builds, so it can fail.

Items 1, 3-12 and 14-17 pass.
- Risk `standard` is right for a tests-only change.
- `Unverified assumptions: none` is right.
- The ticket adds no exception clause to any rule.
- Docs: the ticket's claim that no doc is made untrue holds.

## Notes
- Criterion 1's clause "every check runs, not skips, on every build its rule selects" is true by construction of `it.runIf`. Criterion 2's per-build table is the real check.
- Under item 13 the Scope also edits a pre-existing assertion. It stays Chore because the change is test code only, there is no behavior to correct, and the moved assertion is still enforced for the same builds.

## Spec gaps
- Acceptance criteria 5 - "Pre-existing tests keep their assertions" contradicts Scope, which removes the `second?.depletedAt` null assertion from the first-gold-deposit test and moves it into a new test, so an implementer cannot satisfy both literally - fix: criterion 5 names the one exception, the first-gold-deposit test's second-deposit assertion, which moves to the new second-deposit test, and every other pre-existing assertion is unchanged [mechanical]

## Verdict
verdict: NEEDS_SPEC
gaps: 1 owner=0 mechanical=1
