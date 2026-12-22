# Rebase report: sgs-269-berries-no-boar (PR 275, base-behind-conflict)

PR 275 is open, draft, based on main, DIRTY. Its graph row is in_review. The branch has no merge commits.
`origin/sgs-269-berries-no-boar` was at e9473f4, the expected tip.

Rebasing the 3 own commits onto `origin/main` conflicts at the first commit (07b8152) in 5 files:

- `data/aoe4-build-order/README.md`: the `rules/abbasid.json` row and the `techEffectOverrides` / `forbiddenNodes` prose both rewrite the same sentences.
- `docs/aoe4-build-order.md`: the overlay-file description and `SUPPORTED_EFFECT_PROPERTIES` list. main adds `techEffectOverrides` and `woodCost`, `goldCost`, `stoneCost` and `foodCost`. The branch adds `forbiddenNodes` and `berryCarryCapacity`.
- `lib/aoe4-build-order/abbasid-data.test.ts`: the hand-value count is 11 on main and 12 on the branch. The merged count depends on how many hand values both sides add, so I can't pick it without running the test.
- `lib/aoe4-build-order/data-schema.ts` and `lib/aoe4-build-order/data.ts`: both sides add a new optional field to the civ rules schema and interface.

Class: semantic. Both sides changed the Abbasid rules model, and `rules/abbasid.json` auto-merged. The merged doc wording and the hand-value count need judgment, not a mechanical edit. I ran `git rebase --abort` and pushed nothing. `origin/sgs-269-berries-no-boar` is unchanged at e9473f4.

| branch | new tip | own commits | PR base | footer updated |
|---|---|---|---|---|
| sgs-269-berries-no-boar | none (unpushed) | 3 | main | no (single PR, no stack) |

## Verdict
verdict: ABORTED
at: sgs-269-berries-no-boar
reason: semantic conflicts with main's techEffectOverrides work in data.ts, data-schema.ts, the abbasid test count and the docs; nothing pushed
