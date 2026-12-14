# SGS-240: Refresh the English snapshot to patch 17.1.12388

- **Type**: Feature
- **Component**: aoe4-build-order
- **Milestone**: M15
- **Priority**: high
- **Risk**: high
- **Invariants**: AoE4 Build Order Simulator: A1, A2, A3 (the change regenerates `data/aoe4-build-order/aoe4world/english.json`, edits `data/aoe4-build-order/README.md`, and edits and adds tests under `lib/aoe4-build-order/`; A1 requires the data to be labeled with its game patch, A2 and A3 hold only if no field the simulator reads changes a result)
- **Unverified assumptions**: `api.github.com` commit `4152ba70724e8561c919032e6f0d3c5fbbd26c59` of `aoe4world/data` and its `<kind>/all.json` files on `raw.githubusercontent.com` are served unchanged when the implementer runs the refresh (the unit tests only fake `fetch`); Node 24 `fetch` reaches those hosts only with `NODE_USE_ENV_PROXY=1` and the hosts allowed for the command; the official notes page named below still names `17.1.12388` when read
- **LOC estimate**: 10 (a README statement and two test pins in `lib/aoe4-build-order/data.acceptance.test.ts`; business logic is none; the new invariance test file (~80 lines) is a test and the regenerated `english.json` diff is data, both excluded)
- **Depends on**: SGS-239
- **On merge**: none
- **Source**: design/M15.md "Starting state" (Upstream 17.1 diff) and criteria M15.1, M15.5 (data README); plans/M15-20261214.md outline B

## Context

`data/aoe4-build-order/aoe4world/english.json` is pinned to `aoe4world/data` commit `e89f01e5` (patch 17.0.12182), so the weekly `AoE4 data freshness` workflow fails; upstream HEAD `4152ba70` ("Updated to patch 17.1.12388", 2026-12-07, still HEAD on 2026-12-14) carries the 17.1 data. The design measured the 17.1 English diff (no ids added or removed; `productionVariations`, `weapons`, `description` and `classes` fields only). Of these, `classes` is read by the simulator (`researchMarkerKind` in `markers.ts`, `isLandmark` in `landmarks.ts`, and the effect selector match behind `modifiedValue` in `effects.ts`), and the design finds no reader names the removed or added classes; the other three fields have no reader. This ticket refreshes through the cost-key-guarded refresh script SGS-239 delivers, records the patch, and adds a test that proves the 17.1 changes move no simulated result.

## Scope

- Run the refresh from the repository root of the task checkout (README "Refreshing the snapshot" steps 1 to 3):
  `NODE_USE_ENV_PROXY=1 node data/aoe4-build-order/refresh-snapshot.mjs 4152ba70724e8561c919032e6f0d3c5fbbd26c59 17.1.12388 https://www.ageofempires.com/news/age-of-empires-iv-17-1-12388/`
  - Network in the factory sandbox: Node's `fetch` fails with `EAI_AGAIN` unless `NODE_USE_ENV_PROXY=1` is set, and the command needs the hosts `api.github.com` and `raw.githubusercontent.com` allowed. The same applies to `check-freshness.mjs`.
  - The patch-notes URL is the official ageofempires.com page titled "Age of Empires IV - Patch 17.1.12388"; it answered 200 and contains the string `17.1.12388` on 2026-12-14. Record that URL as `source.patchSource`.
  - The script's command line is unchanged by SGS-239; it now also exits 1 and writes nothing when an English entry carries a cost key outside `SNAPSHOT_COST_KEYS`. A refusal here is a stop, not something to work around: report it as a spec gap (the design says 17.1 adds no cost key to English entries).
- Regenerate `data/aoe4-build-order/aoe4world/english.json` from that run. Commit the file as the script wrote it (2-space indent, trailing newline, upstream order). Do not hand-edit it. `source.commit` is the full sha above, `source.patch` is `17.1.12388`, `source.fetchedAt` and `source.committedAt` come from the run.
- Verification: run `node data/aoe4-build-order/check-freshness.mjs` exiting 0 at the tip (the same comparison as README step 4), then `npm test`. If upstream HEAD moved past `4152ba70` with English changes before this runs, keep the pinned `4152ba70` and say in the report which HEAD the freshness check saw. (respec 1) README step 4 (the `curl`/`jq` diff) stays as written; this ticket does not rewrite it.
- (respec 1) Changed-field set. Compute, with a one-off command over the base file (`git show origin/main:data/aoe4-build-order/aoe4world/english.json`) and the regenerated file, the set of `(kind, id, field)` triples: for each kind, entries matched by `id`, and each top-level field whose value is not deep-equal; plus every id present in only one of the two files. Record the command and its full output in the report. The design's list is the expected set (inputs from design/M15.md "Upstream 17.1 diff"):
  - units: `productionVariations` on crossbowman-3, crossbowman-4, handcannoneer-4, longbowman-2, longbowman-3, longbowman-4; `weapons` on demolition-ship-2; `classes` on monk-3;
  - buildings: `description` on archery-range-2, council-hall-1, stable-2;
  - technologies: `description` on armored-hull-3, shipwrights-4; `classes` on arrowslits-2;
  - upgrades: none; no id added or removed.

  A computed set that differs from this list in either direction (an extra triple, or a listed triple missing) stops the ticket with a spec gap: the invariance test below covers only the listed changes. `classes` is a field the simulator reads; its two changes are covered by the class-reader test below, not by a "never reads" argument.
- (respec 1) New `lib/aoe4-build-order/snapshot-change.test.ts`: proves the refresh's listed changes move no simulated result. It holds, as input data, the refresh's changes to fields a reader consumes, with their prior values from the design: monk-3 lost the classes `land_military` and `find_non_siege_land_military`; arrowslits-2 gained `scar_rogue_exclude`. Reuse `lib/aoe4-build-order/test-helpers.ts` (`ENGLISH`, `editGameData`, `effectStateOf`, `researchedOf`, `inputsFor`) and `buildGameData` from `data.ts` rather than new fixtures (the repo's `lint:dup` jscpd check runs in `REPO.md` lint). Two tests:
  - Class readers. First asserts the shipped snapshot carries the 17.1 classes (monk-3 has neither removed class; arrowslits-2 has the added one). Then, for each changed entry, compares the shipped entry with a copy whose classes have the change reverted, through the engine's exported class readers, never a copy of their match rule: `researchMarkerKind`, `isLandmark`, and `modifiedValue` for every property in `SUPPORTED_EFFECT_PROPERTIES` with the entry as the target (its `baseId`, classes and each of its `producedBy` as `producer`), in an effect state in which every English technology effect and every civ overlay effect is active, at every age. Every pair of results is equal.
  - Unread fields. First asserts the shipped longbowman-2 council-hall production variation carries the 17.1 cost the design states (36 food, 45 wood). Then simulates every prebuilt build (`listBuilds()`) with `simulateBuildOrder` at its default inputs on the shipped game data and on game data built from the shipped snapshot with `productionVariations`, `weapons` and `description` removed from every entry, and asserts the two results are deep-equal.
- `lib/aoe4-build-order/data.acceptance.test.ts`, test "records a complete source with a full commit sha": replace the `source.patch` check that only asserts a non-empty string with an exact pin of `17.1.12388`, and pin `source.commit` to the full sha above, so a snapshot refreshed to any other patch or commit fails it. The other assertions in that file, including the entry counts `[43, 30, 69, 11]`, keep their expected values (no ids change).
- `data/aoe4-build-order/README.md` (the file SGS-239 also edits, hence the dependency): state the patch and commit the snapshot is on (`17.1.12388`, `aoe4world/data` `4152ba70`), in the file table row for `data/aoe4-build-order/aoe4world/english.json` or a short line near it, and state that a refresh to this patch changes no result the prebuilt builds produce. (respec 1) "Refreshing the snapshot" step 5 (as SGS-239 leaves it) gains what each refresh must update: the patch statement above, the exact `source.patch` and `source.commit` pins in `lib/aoe4-build-order/data.acceptance.test.ts`, and the change list and 17.1 preconditions in the new `lib/aoe4-build-order/snapshot-change.test.ts`, which a refresh replaces with its own changes to fields a reader consumes. The prebuilt-build entries and their omitted-step lists stay as they are: they carry no measured timings, and `Season 13` there names the guide's season, not the game patch.
- Docs this makes untrue: searched the root and `lib/aoe4-build-order` READMEs, `docs/`, the design docs, the help text, the code comments and the tests for `17.0`, `12182`, `e89f01e`, `patch` and `data.acceptance.test`; none states the old patch or commit outside the snapshot file, and no doc lists the data test files. The design docs describe the `source` record in general and stay correct; the one that carries a patch policy is changed by a later M15 ticket. No other doc or comment is made untrue.
- Existing tests: every pre-existing assertion keeps its expected value; the only pre-existing test file edited is `data.acceptance.test.ts`, and the implementer lists every test file it edits or adds.

**Out of scope:** any rules file (`rules/*.json`), prebuilt build, engine or exported-API change (the new test uses only what `markers.ts`, `landmarks.ts`, `effects.ts`, `data.ts`, `builds.ts`, `simulate.ts` and `test-helpers.ts` export today), any pre-existing test assertion, any doc other than the data README; the `dataPatch` field on catalogs and records; `check-freshness.mjs`; a refresh to a later upstream commit; dispatching the workflow on main (an owner action after merge).

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] `data/aoe4-build-order/aoe4world/english.json` has `source.commit` equal to `4152ba70724e8561c919032e6f0d3c5fbbd26c59`, `source.patch` equal to `17.1.12388`, and `source.patchSource` equal to the official notes URL in Scope; the data acceptance test pins patch and commit exactly and fails at the base (which holds `17.0.12182` and `e89f01e5`).
- [ ] The English entries equal upstream's English entries at that commit, in upstream order: `node data/aoe4-build-order/check-freshness.mjs` exits 0 at the tip (run with the network note above), and the implementer's report records its output and the upstream HEAD it saw.
- [ ] (respec 1) The computed `(kind, id, field)` set between the base file and the regenerated file, plus ids in only one of them, equals the design's list in Scope exactly; the report records the command and its output. Any extra or missing triple stops the ticket with a spec gap.
- [ ] (respec 1) The class-reader test in `snapshot-change.test.ts` fails at the base (the base snapshot lacks the 17.1 classes) and passes at the tip. It fails when a class reader reads a changed class: in a mutation check, (a) a modeled `productionSpeed` effect whose selector names `land_military` added to the snapshot or the civ overlay, and (b) `researchMarkerKind` returning another kind for an entry with `scar_rogue_exclude`, each make it fail.
- [ ] (respec 1) The unread-fields test in `snapshot-change.test.ts` fails at the base (the base longbowman-2 council-hall variation is not the 17.1 cost) and passes at the tip, over every prebuilt build `listBuilds()` returns. It fails when the simulator reads a stripped field: in a mutation check, production cost or time of a unit taken from its matching `productionVariations` entry makes it fail.
- [ ] Every entry's `costs` uses only the allowed cost keys, and the regenerated file passes `snapshotFileSchema` (the strict cost schema), `unknownCostKeys(englishSnapshot)` is `[]`, and the refresh run printed no `unknown cost key` line (all from SGS-239's tests, which stay green unchanged).
- [ ] No simulated result moves under the existing suite: `npm test` passes with every pre-existing assertion unchanged, in particular the rules-reference resolution in `data.test.ts`, the effects drift guard in `effects.test.ts`, and the production floors and zero-warning bars in `builds.test.ts`; the only pre-existing test file edited is `data.acceptance.test.ts`, and the implementer lists every test file it edits or adds. `npx tsc --noEmit` and `npm run lint:dup` pass.
- [ ] (respec 1) `data/aoe4-build-order/README.md` states the snapshot's patch and commit and says the refresh changes no prebuilt-build result; its "Refreshing the snapshot" steps say each refresh updates that statement, the `source.patch` and `source.commit` pins in `data.acceptance.test.ts`, and the change list in `snapshot-change.test.ts`; step 4 is unchanged; no doc names `17.0.12182` or `e89f01e5`.
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Re-spec 1 - 2026-12-14

- Underspecified: "no simulated result moves" rested on a report a reviewer reads and on `builds.test.ts` thresholds that a `classes` change could pass while still shifting a result; the ticket also wrongly grouped `classes` with fields "the simulator never reads", and never said the new exact test pins go stale at each refresh or that README step 4 stays.
- Changed: added `snapshot-change.test.ts` (class readers compared on reverted vs shipped classes through `researchMarkerKind`, `isLandmark` and `modifiedValue`; every prebuilt build simulated with the unread fields stripped), each with a 17.1 precondition so it fails at the base and a mutation criterion; criterion 3 is now a computed `(kind, id, field)` set that must equal the design list; the README step 5 addition names the test pins and change list; step 4 stays as written.
- Branch work: none exists yet; nothing to keep.
