# SGS-240: Refresh the English snapshot to patch 17.1.12388

- **Type**: Feature
- **Component**: aoe4-build-order
- **Milestone**: M15
- **Priority**: high
- **Risk**: high
- **Invariants**: AoE4 Build Order Simulator: A1, A2, A3 (the change regenerates `data/aoe4-build-order/aoe4world/english.json` and edits `data/aoe4-build-order/README.md` and a test under `lib/aoe4-build-order/`; A1 requires the data to be labeled with its game patch, A2 and A3 hold only if no field the simulator reads changes)
- **Unverified assumptions**: `api.github.com` commit `4152ba70724e8561c919032e6f0d3c5fbbd26c59` of `aoe4world/data` and its `<kind>/all.json` files on `raw.githubusercontent.com` are served unchanged when the implementer runs the refresh (the unit tests only fake `fetch`); Node 24 `fetch` reaches those hosts only with `NODE_USE_ENV_PROXY=1` and the hosts allowed for the command; the official notes page named below still names `17.1.12388` when read
- **LOC estimate**: 10 (one test pin in `lib/aoe4-build-order/data.acceptance.test.ts` and a README statement; business logic is none; the regenerated `english.json` diff is data and excluded)
- **Depends on**: SGS-239
- **On merge**: none
- **Source**: design/M15.md "Starting state" (Upstream 17.1 diff) and criteria M15.1, M15.5 (data README); plans/M15-20261214.md outline B

## Context

`data/aoe4-build-order/aoe4world/english.json` is pinned to `aoe4world/data` commit `e89f01e5` (patch 17.0.12182), so the weekly `AoE4 data freshness` workflow fails; upstream HEAD `4152ba70` ("Updated to patch 17.1.12388", 2026-12-07, still HEAD on 2026-12-14) carries the 17.1 data. The design measured the 17.1 English diff (no ids added or removed; `productionVariations`, `weapons`, `description` and `classes` fields only) and found none that the simulation reads, so every simulated timing must stay as it is; this ticket refreshes through the cost-key-guarded refresh script SGS-239 delivers and records the patch.

## Scope

- Run the refresh from the repository root of the task checkout (README "Refreshing the snapshot" steps 1 to 3):
  `NODE_USE_ENV_PROXY=1 node data/aoe4-build-order/refresh-snapshot.mjs 4152ba70724e8561c919032e6f0d3c5fbbd26c59 17.1.12388 https://www.ageofempires.com/news/age-of-empires-iv-17-1-12388/`
  - Network in the factory sandbox: Node's `fetch` fails with `EAI_AGAIN` unless `NODE_USE_ENV_PROXY=1` is set, and the command needs the hosts `api.github.com` and `raw.githubusercontent.com` allowed. The same applies to the step 4 check and to `check-freshness.mjs`.
  - The patch-notes URL is the official ageofempires.com page titled "Age of Empires IV - Patch 17.1.12388"; it answered 200 and contains the string `17.1.12388` on 2026-12-14. Record that URL as `source.patchSource`.
  - The script's command line is unchanged by SGS-239; it now also exits 1 and writes nothing when an English entry carries a cost key outside `SNAPSHOT_COST_KEYS`. A refusal here is a stop, not something to work around: report it as a spec gap (the design says 17.1 adds no cost key to English entries).
- Regenerate `data/aoe4-build-order/aoe4world/english.json` from that run. Commit the file as the script wrote it (2-space indent, trailing newline, upstream order). Do not hand-edit it. `source.commit` is the full sha above, `source.patch` is `17.1.12388`, `source.fetchedAt` and `source.committedAt` come from the run.
- Instead of README step 4 (the `curl`/`jq` diff per kind), run `node data/aoe4-build-order/check-freshness.mjs` exiting 0 at the tip (the same comparison), then the step 5 `npm test`. If upstream HEAD moved past `4152ba70` with English changes before this runs, keep the pinned `4152ba70` and say in the report which HEAD the freshness check saw.
- Record the changed entries in the report: for each kind, the entry ids that differ between the base snapshot and the regenerated one, with the changed top-level field names. Expected from the design: `productionVariations` on crossbowman-3 and -4, handcannoneer-4 and longbowman-2, -3 and -4; `weapons` on demolition-ship-2; `classes` on monk-3 and arrowslits-2; `description` on archery-range-2, council-hall-1, stable-2, armored-hull-3 and shipwrights-4; no id added or removed. A changed field the simulator reads (a cost, time, effect, `baseId`, `age`, `civs`, or anything else the engine, `data.ts` or `effects.ts` loads) that the design does not list, or any pre-existing test going red, stops the ticket with a spec gap; never edit a test assertion, rules file or prebuilt build to make it pass.
- `lib/aoe4-build-order/data.acceptance.test.ts`, test "records a complete source with a full commit sha": replace the `source.patch` check that only asserts a non-empty string with an exact pin of `17.1.12388`, and pin `source.commit` to the full sha above, so a snapshot refreshed to any other patch or commit fails it. The other assertions in that file, including the entry counts `[43, 30, 69, 11]`, keep their expected values (no ids change).
- `data/aoe4-build-order/README.md` (the file SGS-239 also edits, hence the dependency): state the patch and commit the snapshot is on (`17.1.12388`, `aoe4world/data` `4152ba70`), in the file table row for `aoe4world/english.json` or a short line near it, and state that a refresh to this patch changes no timing the prebuilt builds produce. Add to "Refreshing the snapshot" step 5 that the patch statement is updated with each refresh. The prebuilt-build entries and their omitted-step lists stay as they are: they carry no measured timings, and `Season 13` there names the guide's season, not the game patch.
- Docs this makes untrue: searched the root and `lib/aoe4-build-order` READMEs, the architecture doc, the design docs, the help text and the tests for `17.0`, `12182`, `e89f01e` and `patch`; none states the old patch or commit outside the snapshot file. The design docs describe the `source` record in general and stay correct; the one that carries a patch policy is changed by a later M15 ticket. No other doc or comment is made untrue.

**Out of scope:** any rules file (`rules/*.json`), prebuilt build, engine, test assertion or doc other than the two named above; the `dataPatch` field on catalogs and records; `check-freshness.mjs`; a refresh to a later upstream commit; dispatching the workflow on main (an owner action after merge).

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] `data/aoe4-build-order/aoe4world/english.json` has `source.commit` equal to `4152ba70724e8561c919032e6f0d3c5fbbd26c59`, `source.patch` equal to `17.1.12388`, and `source.patchSource` equal to the official notes URL in Scope; the data acceptance test pins patch and commit exactly and fails at the base (which holds `17.0.12182` and `e89f01e5`).
- [ ] The English entries equal upstream's English entries at that commit, in upstream order: `node data/aoe4-build-order/check-freshness.mjs` exits 0 at the tip (run with the network note above), and the implementer's report records its output and the upstream HEAD it saw.
- [ ] The regenerated file differs from the base only in `source` and in the entries and fields the design lists; the report lists every changed entry id and field name per kind, and a field outside that list is either one the simulator demonstrably never reads (with the search that shows it) or a spec gap.
- [ ] Every entry's `costs` uses only the allowed cost keys, and the regenerated file passes `snapshotFileSchema` (the strict cost schema), `unknownCostKeys(englishSnapshot)` is `[]`, and the refresh run printed no `unknown cost key` line (all from SGS-239's tests, which stay green unchanged).
- [ ] No simulated result moves: `npm test` passes with every pre-existing assertion unchanged, in particular the rules-reference resolution in `data.test.ts`, the effects drift guard in `effects.test.ts`, and the production floors and zero-warning bars in `builds.test.ts`; the only test edited is `data.acceptance.test.ts`, and the implementer lists it. `npx tsc --noEmit` passes.
- [ ] `data/aoe4-build-order/README.md` states the snapshot's patch and commit and says the refresh changes no prebuilt-build timing, and its refresh steps say to update that statement; no other doc names `17.0.12182` or `e89f01e5`.
- [ ] No INVARIANTS.md regressions

## Open questions

none
