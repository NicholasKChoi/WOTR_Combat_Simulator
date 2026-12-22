# Rebase report: sgs-270-golden-age-orchard (base-behind-merge)

| branch | new tip | PR base | footer |
|---|---|---|---|
| sgs-270-golden-age-orchard (#276) | b79640b35ab3eef56eff0a84701d99b3166ae5f5 | main | skipped (single PR) |

Origin tip was 66ba0c0 as expected. Merged origin/main as a merge commit; plain push.

Conflicts resolved mechanically, keeping both sides:
- data/aoe4-build-order/README.md, docs/aoe4-build-order.md: abbasid.json description lists main's two civ effects and `forbiddenNodes` plus the branch's `goldenAge` and `orchardFood`.
- lib/aoe4-build-order/data.ts: CivData doc comment names both sets of fields.
- lib/aoe4-build-order/abbasid-data.test.ts: hand-value count 32 (base 27, main +3, branch +2; the merged abbasid.json holds 32 source entries). Not run, since builds are left to CI.
- data-schema.ts and abbasid.json auto-merged and keep both sides' fields.

Both origin/main and the old branch tip are ancestors of the new tip.

## Verdict
verdict: DONE
pushed: sgs-270-golden-age-orchard b79640b35ab3eef56eff0a84701d99b3166ae5f5
