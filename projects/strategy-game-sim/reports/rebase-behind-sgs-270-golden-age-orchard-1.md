# Rebase report: sgs-270-golden-age-orchard onto origin/main (base-behind-conflict)

PR #276, base main, DIRTY, graph row in_review. Old parent tip (fork point): 51814b3. Five own commits (664fa5d..5fd8a63), no merge commits.

Replaying the first commit (664fa5d) conflicts in six files, and the conflict is semantic, not mechanical. Both sides added overlapping features in the same places:

- `data/aoe4-build-order/rules/abbasid.json`: main adds `techEffectOverrides`, `techRequires` and `researchGrants`; the PR adds `goldenAge` and `orchardFood`, at the same insertion point.
- `lib/aoe4-build-order/data-schema.ts` and `lib/aoe4-build-order/data.ts`: the schema entries, the `CivData` interface and its doc comment, and the load-time validation in `buildGameData` collide.
- `lib/aoe4-build-order/abbasid-data.test.ts`: both sides add whole describe blocks. The hand-value count assertion (`toHaveLength(27)` on main against `10` on the PR) has to be recomputed from the merged rules file.
- `data/aoe4-build-order/README.md` and `docs/aoe4-build-order.md`: prose that both sides rewrote, including the PR's "Abbasid has no effects" wording, which main has made stale.

Merging these needs judgment about behavior and recomputed expected values, so the rebase was aborted. Nothing was pushed, and `origin/sgs-270-golden-age-orchard` is untouched at 5fd8a63. Later commits in the series (tests, docs) will likely conflict in the same files. The PR needs a hand rebase or a re-implementation pass on top of current main.

| branch | new tip | own commits | PR base | footer updated |
|---|---|---|---|---|
| sgs-270-golden-age-orchard | none (unpushed) | 5 | main | n/a (no stack) |

## Verdict
verdict: ABORTED
at: sgs-270-golden-age-orchard
reason: semantic conflicts in abbasid.json, data.ts, data-schema.ts, abbasid-data.test.ts and two docs files, where both sides add overlapping Abbasid rules fields
