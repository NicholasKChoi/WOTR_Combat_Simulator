# SGS-239 spec gate (round 2)

Ticket: tickets/SGS-239-snapshot-cost-key-guard.md. Base `origin/main`. Read at `origin/main` after `git fetch`. The ticket has no dependency. ticket-lint printed no errors and two sibling-overlap warnings (below).

## Checks that passed

1. Grounded scope. All files exist at base: `snapshot-source.mjs`, `refresh-snapshot.mjs`, `check-freshness.mjs`, `data-schema.ts`, `data.test.ts`, `check-freshness.test.ts`, the data README and `docs/aoe4-build-order.md` "Game data snapshot". `refresh-snapshot.test.ts` is new. `check-freshness.mjs` has the `import.meta.url === pathToFileURL(process.argv[1]).href` guard the ticket cites. `check-freshness.test.ts` already imports the `.mjs` files.
2. Criteria are mostly testable.
   - I counted the shipped snapshot: 153 entries (43+30+69+11). Every entry has exactly the seven keys, one of them in a different order, so the strict schema accepts the file.
   - Both new `rejects` rows fail at base. The non-strict schema strips `oliveoil`, and `total` is not in the schema today.
   - No existing test depends on the change. Only `data.test.ts` uses `snapshotFileSchema`. Entries from `loadGameData` will now also carry `total`, but no code or test deep-compares an entry's `costs`: `costOf` and the simulate code read named keys only. The `check-freshness.test.ts` structure tests still hold. `snapshot-source.mjs` stays write-free, and `refresh-snapshot.mjs` still imports the shared source and defines none of it.
3. No open questions.
4. Invariants A1-A3 are named and not contradicted.
5. Contracts match design/M15.md "Cost-key guard": `SNAPSHOT_COST_KEYS`, `unknownCostKeys`, the strict schema with seven keys, and the stderr line format.
6. Size is about 100 LOC. No dependency.
7. No diagram needed.
8. Decisions agree. The guard is not added to the runtime loader, per the design's Defaults.
9. On merge is `none`. No command, harness or design doc is added for the factory.
10. Risk `standard` holds, so I did not apply item 16.
    - No strongModelTrigger applies. The change is a data guard and a tooling script.
    - No `criticalPaths` symbol changes.
    - The snapshot file schema is internal. The shipped file already satisfies the new schema.
    - The launch prompt said "risk high". The ticket and TASK-GRAPH both say standard. I judged standard correct.
11. Docs. I searched `*.md`, `*.ts`, `*.mjs` and `*.yml` for the names and behaviors the ticket changes. The stale statements are all in Scope: the README table rows, steps 3 and 5, the two script headers, and the `docs/aoe4-build-order.md` paragraph. `lib/aoe4-build-order/README.md` line 46 ("zod schemas for the three data file shapes") stays true.
12. Input validation. The snapshot costs object has seven fields and uses zod already.
13. Correct as written. The quoted code facts match base: `KINDS` order, `filterEnglish`, `getJson` with `fetchImpl`, the usage line, and `getJson` on `commits/<sha>` for `committer.date`.
14. No throwaway work. SGS-240 depends on this ticket.
15. Unverified assumptions are listed: zod strictObject behavior and upstream cost keys that a fake can only imitate.
17. The ticket adds no exception clause.

## Notes (non-blocking)

- The lint sibling-overlap warnings with SGS-241 are fine to run in parallel. SGS-241 only reads `english.json` (`source.patch`). Both tickets edit `docs/aoe4-build-order.md`, but in different sections: "Game data snapshot" here and "Patch policy" there. Any conflict is mechanical.
- The `SnapshotEntry.costs` type stays without `total`, but loaded entries will carry it at runtime. That is harmless today.
- Scope leaves the function name and outcome shape (code, stderr lines, snapshot) to the implementer. That is fine because the tests are written with it.

## Spec gaps

- Acceptance criteria 3 and Scope `refresh-snapshot.mjs` - the ticket contradicts itself on how "writes nothing on refusal" is observed. Scope says the exported function "returns the outcome without writing or exiting" and only the main guard writes. Criterion 3 asks for "a test with the write seam observed or a temp output path fails if a file is written". A function that never writes cannot fail that test, so the decision that matters (write only on exit 0, leave `english.json` untouched on refusal) sits in the untested main guard. An implementer would guess one of two designs. Proposed fix: make the function own the write, with the output path (or a `write` function) as an injectable argument, so it writes only when there is no hit and returns the outcome. The main guard then only passes the real path and sets `process.exitCode`. Criterion 3 then names a test that passes a temp path (or a recording seam) and asserts it is untouched on a hit and holds the snapshot on no hit. Alternatively keep the current split, and rewrite criterion 3 as "the returned outcome carries no snapshot to write when there is a hit" plus a criterion that the main guard writes only when the code is 0, with the test that proves it named.

## Verdict
verdict: NEEDS_SPEC
gaps: 1 owner=0 mechanical=0
