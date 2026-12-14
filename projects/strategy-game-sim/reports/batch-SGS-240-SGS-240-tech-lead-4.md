# Tech-lead gate: batch SGS-240-SGS-240

## Decision

No blockers and no untested hotspots. I pushed the branch and opened a draft PR.

- https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/248 - base `main` - new - head `25017e02faaabbd76256b9c0b03e6a3c1242a02f`

  ## Merge risk
  **low** - a revert fully undoes it, it changes no public surface and no `criticalPaths` symbol, and tests pin that every prebuilt build's result is unchanged.

  ## Review focus
  No hotspots: this is a data refresh that matches the measured upstream 17.1 diff field for field. The only changed field the engine reads (`classes`) is compared through every exported class reader, and every prebuilt build is simulated with the unread fields stripped. Both tests fail if either change moves a result.

## What I reviewed

- Commit range: `1ca0beb5aa75b183d4a33dfd93a8f02b7dca0c25...25017e02faaabbd76256b9c0b03e6a3c1242a02f` (one commit). The bottom base is the merge-base with `origin/main` and equals `origin/main`.
- Files:
  - `data/aoe4-build-order/README.md` (+5/-1)
  - `data/aoe4-build-order/aoe4world/english.json` (+66/-25, data)
  - `lib/aoe4-build-order/data.acceptance.test.ts` (+2/-2)
  - `lib/aoe4-build-order/snapshot-change.test.ts` (+88, new)
- Hand-written non-test LoC: +5/-1.
- Checked the `english.json` diff hunk by hunk against design/M15.md "Upstream 17.1 diff". It has:
  - the `source` block: commit, patch, patchSource, and the dates;
  - `productionVariations` added on crossbowman-3/-4 and handcannoneer-4, and the longbowman-2/-3/-4 council-hall cost 38/47.5 -> 36/45;
  - demolition-ship-2 weapon `max` 2 -> 1;
  - monk-3 drops `land_military` and `find_non_siege_land_military`;
  - five `description` texts;
  - arrowslits-2 adds `scar_rogue_exclude`.

  Nothing else changes.
- Class readers: a grep of `lib/aoe4-build-order`, `components/apps/aoe4-build-order` and `pages` shows that `classes` is consumed only through `modifiedValue` (effects.ts), `isLandmark` (landmarks.ts) and `researchMarkerKind` (markers.ts). `gather.ts`, `engine-common.ts` and `simulate.ts` all route classes through `modifiedValue`. The new test covers exactly these readers.
- No production code reads `productionVariations`, `weapons` or `description` (the schema and type only declare `description`), and no UI or API route renders them.
- Invariants A1-A3 hold. The data stays versioned and now carries the 17.1.12388 label, and engine and payment code is untouched. The design's Open questions are none, so none was answered unilaterally. No security, concurrency, schema, or contract change.
- Stack check: one member, base `main`, and its diff contains only its own task.

## Non-blocking notes

- The 17.1 council-hall `description` now reads "Units produced from this landmark are -10% cheaper" (it was "Longbowmen ... -5% cheaper"), and the longbowman council-hall variation costs dropped. The simulator models no council-hall production discount before or after this PR: no `rules/*.json` entry or engine code references the council hall. So the result is unchanged, but the modeled costs for council-hall production stay at base cost. This is a pre-existing modeling gap, not a regression here. It may be worth a backlog item if the prebuilt `ENG 1TC Council Hall` build's timings are meant to reflect the discount.
- Preview checks carry the ticket's three Unverified assumptions as reviewer checks: upstream commit served, `NODE_USE_ENV_PROXY=1` reaching the hosts, and the notes page naming 17.1.12388. The implementer confirmed the first two when it ran them. It did not re-fetch the notes page.

## Verdict
verdict: OPENED
pr: SGS-240 248 25017e02faaabbd76256b9c0b03e6a3c1242a02f new
