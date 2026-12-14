# SGS-240 spec gate, pass 4

Base `origin/main` (fetched). The dependency SGS-239 has no branch yet (needs_spec), so I read its ticket instead of its tip. The ticket lint printed no errors and no warnings.

## Notes

- Item 1 (grounded scope):
  - Every named file and export exists at the base. These are `refresh-snapshot.mjs`, `check-freshness.mjs`, `snapshot-source.mjs`, `data.acceptance.test.ts`, and `test-helpers.ts` with `ENGLISH`, `editGameData`, `effectStateOf`, `researchedOf` and `inputsFor`.
  - The same holds for `researchMarkerKind`, `isLandmark`, `modifiedValue`, `SUPPORTED_EFFECT_PROPERTIES`, `buildGameData`, `listBuilds` and `simulateBuildOrder`.
  - `snapshot-change.test.ts` is marked new.
  - The base `data.acceptance.test.ts` test "records a complete source with a full commit sha" has the weak `patch.length > 0` check that the ticket replaces. The counts `[43, 30, 69, 11]` match.
- Item 13 (correct as written):
  - The base snapshot is on `17.0.12182` and `e89f01e5`.
  - The base monk-3 carries `land_military` and `find_non_siege_land_military`. The base arrowslits-2 lacks `scar_rogue_exclude`. The base longbowman-2 has one `productionVariations` entry, venue `council-hall`, costing 38 food and 47.5 wood. All three match the design, so the preconditions fail at the base and the tests can fail.
  - No code in `lib`, `components` or `pages` reads `productionVariations`, `weapons` or entry `description`. The `.description` hits are OpenAPI operations.
  - `researchMarkerKind`, `isLandmark` and `selects` in `effects.ts` are the only readers of `classes`, as the ticket says.
  - In the mutation criteria, the longbowman council-hall build is a prebuilt build, so a read of the variation does move its result.
- Item 11 (docs): a search of the tracked files for `17.0.`, `12182`, `e89f01e` and "Update 17" found the old patch and commit only in `english.json`. The other hits are lockfile versions. `docs/aoe4-build-order.md` line 138 describes the refresh generally and stays true. The README step 4 stays as written, per the ticket.
- Item 14 (throwaway work): no open ticket removes or replaces the code this one touches. SGS-241 only reads `source.patch` from the snapshot.
- Items 3 to 10, 12 and 15 to 17 are clean.
  - Open questions are none.
  - Risk is `high`, which is at or above what the content requires.
  - The diagrams rule does not fire.
  - `On merge: none` is valid.
  - No input validation is added.
  - The unverified assumptions list the network and upstream behavior.
  - No rule exception is added.
  - Item 16 hotspots:
    - "17.1 moves no simulated result" is covered by the class-reader and unread-fields tests, each with a base-failing precondition and a mutation criterion.
    - The exact patch and commit pins are tests.
    - The "english.json equals upstream" claim rests on the `check-freshness.mjs` run, not a unit test, because it needs the network. It is a runnable command that a reviewer can rerun, and the weekly workflow repeats it. I accept it.
- Non-blocking: in the class-reader test, "every English technology effect and every civ overlay effect is active" should also set `coverage` to 1 for each `nearBuilding` building. Otherwise a `nearBuilding` effect weighs 0 and the effect is inactive. The four overlay effects with `nearBuilding` select `mill`, not a class on the changed entries, so the test is not weakened today.
- Non-blocking: the sandbox and the network note in Scope are accurate for the implementer. This gate did not run the refresh.

## Verdict

verdict: READY
