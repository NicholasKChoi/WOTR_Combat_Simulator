# SGS-239 spec gate (round 4)

Ticket: tickets/SGS-239-snapshot-cost-key-guard.md (with Re-spec 1). Base `origin/main`, read after `git fetch`. No dependency. ticket-lint printed no errors and no warnings.

## Round 2 gap

The round 2 gap was that the write-only-on-exit-0 decision sat in an untested main guard. Re-spec 1 fixes it. The exported function now owns the write through an injectable output path, and criteria 3 to 5 observe a temp path: byte-identical on a hit or on bad arguments, holding the snapshot on a clean run. The main guard only passes argv, prints and sets the exit code. This closes the gap.

## Checks

1. Grounded scope. Every named file exists at base. `refresh-snapshot.mjs` is top-level code today (argv parse, fetch, write, `process.exit`), as Scope says. `check-freshness.mjs` has the `import.meta.url === pathToFileURL(process.argv[1]).href` guard. `getJson(url, fetchImpl)` takes an injected fetch. `refresh-snapshot.test.ts` is new. The usage line quoted in the ticket matches the base.
2. Testable criteria.
   - Both new `data.test.ts` `rejects` rows pass at base and fail under the change. The base `z.object` strips `oliveoil`, and `total` is not in the schema, so a snapshot without it still parses.
   - Criteria 1 to 5 name tests that fail on the realistic wrong implementations: sorting or deduplicating hits, guarding before `filterEnglish`, writing before the guard, writing despite a hit.
   - The `structure` test in `check-freshness.test.ts` bans write calls only in `check-freshness.mjs` and `snapshot-source.mjs`. It also requires `refresh-snapshot.mjs` to import the shared source and not define `KINDS`, `CIV`, `REPO`, `getJson` or `filterEnglish`. Scope's claim that the function-with-write change breaks no structure test holds.
   - No other test depends on the change. `snapshotFileSchema` is used only in `data.test.ts`. `snapshotFileSchema` is typed `z.ZodType<Snapshot>`, and an output with an extra `total` is assignable, so `tsc` stays green. `SnapshotEntry` is a hand-written interface in `data.ts`, so fixtures in `effects.test.ts`, `simulate.test.ts` and others need no `total`.
   - The doc criterion (8) is prose and may be reviewer-confirmed.
3. Open questions: none.
4. Invariants A1 to A3 are named and not contradicted. No simulation value changes.
5. Contracts match design/M15.md "Cost-key guard": the list, `unknownCostKeys`, the strict seven-key schema, and the stderr line format. The design's M15.2 row requires an exported function taking `fetchImpl` plus a main guard, which the ticket does.
6. Size is about 100 LOC. No dependency.
7. Diagrams: none needed.
8. Decisions: the runtime loader stays unchecked, per the design Defaults.
9. On merge `none`, in the right form.
10. Risk `standard` holds. No `criticalPaths` symbol is touched and no strongModelTrigger applies. Item 16 does not apply.
11. Docs. I searched for `refresh-snapshot`, "Refreshing the snapshot", "Game data snapshot" and `popcap` in the `.md` files. The stale statements are the data README rows at lines 11 and 12, steps 3 and 5, and `docs/aoe4-build-order.md` line 89. The two script headers are also stale. All are in Scope. Nothing else is left out.
12. Input validation. The costs object has seven fields, flat, and zod is already used.
13. Correct as written. The quoted facts match base: `KINDS` order, `filterEnglish`, the `getJson` signature, `costOf` reading four resource keys, and the existing structure tests. This is a Feature, which is correct since it changes script output.
14. No throwaway work. SGS-240 depends on this ticket and edits none of the same code.
15. Unverified assumptions list the zod `strictObject` behavior and upstream cost keys that a fake only imitates.
17. The ticket adds no exception clause.

## Notes (non-blocking)

- `SNAPSHOT_COST_KEYS` lives in a `.mjs` the app does not import, while `data-schema.ts` spells the seven keys again. Nothing ties the two lists together. The implementer could add a data-test row that the strict schema's `costs` shape keys equal `SNAPSHOT_COST_KEYS`. That is optional and does not block.
- `SnapshotEntry.costs` stays without `total`, though loaded entries carry it at runtime. That is harmless today.
- The function name and outcome shape are left to the implementer. The tests are written with it, so this is fine.

## Verdict
verdict: READY
