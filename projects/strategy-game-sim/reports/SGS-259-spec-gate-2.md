# SGS-259 spec gate (report 2)

Read at `origin/main` (fetch of the state branch could not update its local ref; irrelevant to code). The Depends-on SGS-258 is a draft with no branch, so I read its ticket for the end state the ticket assumes (`CivId`, `CIV_IDS`, `DEFAULT_CIV`, `isCivId`, `CIV_FILES`/`CIV_RULES` rows, `ABBASID`). SGS-259's assumptions match it.

ticket-lint: no errors. Five `sibling-overlap` warnings against SGS-260 (see Notes); judged below.

## Checks

1. Grounded scope: every named file and function exists at the base (`english-catalog.ts`, the six route files, `simulate.ts` hardcoded `loadGameData('english')` + `englishCatalog()`, `classifyTech`, `TechSupport` at `model.ts:277`, issue codes at `model.ts:249`, `RejectedTech` at `schema.ts:160`, `knownId`, `orderObject` civ check at `schema.ts:546`, `step-options.ts` filter on rejected). New files are marked new.
2. Criteria testable. The English data has no `age_up_upgrade` class, only `scar_{dark,feudal,castle,imperial}_age_upgrade`, so the exact-match rule and the "English unchanged" claim hold. The ticket's test-dependence search matches mine: `englishCatalog` is read only by `aoe4-step-cap-saves.spec.ts`, `build-sets-api.test.ts`, `english-catalog.test.ts` and the route files; `2.11.0` is pinned in exactly the four named specs (`fight-api-spec-surface.spec.ts` only checks `toBeTruthy`); `aoe4-simulate-api-quoted-ids.spec.ts` and `schema.test.ts` use `french` or arbitrary strings, never `abbasid`, as the unknown civ. No criterion pins a count, line number or closed list.
3. Open questions: none in the ticket or PROJECT.md.
4. Invariants A1-A3 named; nothing contradicts them (no number moves into code; the class check is data-driven).
5. Contracts: `civCatalog`, `catalogForRequest`, `civ-catalog.ts`, the `unmodeled-age-up` text, `rejectedTechs` code union and OpenAPI 2.12.0 match `design/M18.md` lines 69-77, 90-92, 105, 113-116.
6. Size 90 LOC business logic, depends on SGS-258 only. Fine.
7. Diagrams: not triggered.
8. Decisions: PROJECT.md Decisions has nothing on this. (See Notes on the Out of scope line.)
9. On merge `none`: the ticket adds no command, harness or design doc. Correct.
10. Risk `high` is at least what the ticket needs; no understatement.
11. Docs: I grepped for `englishCatalog`, `english-catalog`, "English is the only", `english.json`, `unknown-tech-effect`, `age_up` across docs, README files, ARCHITECTURE.md and `page-help.tsx`. Every stale site is in Scope: `docs/aoe4-build-order.md:13,17` and the `classifyTech` list near line 566; `docs/aoe4-build-order-format.md:172, 238` and the Route paragraph; `lib/aoe4-build-order/README.md:33, 157`; OpenAPI lines 4789, 4827, 4831, 5101, 6015-6019, 5343. `docs/aoe4-build-order-format.md:12` and `README.md:130` are deliberately left to SGS-260 (its ticket lists them). `docs/aoe4-build-order-ui.md:43,96` ("English catalog", "English data's choices") describe the page, which a later ticket (SGS-261) changes; they are not made untrue by this ticket. `ARCHITECTURE.md`, root `README.md` and `page-help.tsx` have no English-only or `englishCatalog` text.
12. Input validation: no field added at a trust boundary; `catalogForRequest` reads one string field.
13. Correct as written: quoted names match the base (`knownId` reads `property` from `rejectedTechs`; `rejectedTechsOf` keys by baseId and takes the first rejection; `stepOptions` drops any baseId with a rejected entry, so wings leave the pickers with no edit; `checkSaveBuildRequest` runs `checkBuildOrder` before the paste round trip, so criterion 5's 400 `unknown-id` on an English-only id is reachable while an Abbasid 200 is not, as the ticket says). Type Feature is right.
14. No throwaway work: M19 replaces the class check later, which the design plans; nothing open removes this ticket's code.
15. Unverified assumptions cover the data file, `buildOrderCatalog`/engine on Abbasid data, and Next body parsing.
16. High-risk hotspots each have a failing-test criterion: per-civ cache (criterion 1), prototype-safe lookup (2), simulate picks data by civ (3), save routes do not keep the English catalog (5), build-sets patch stamp (6), class check ordered before effect checks and exact class match (7), real wing data rejected and absent from `techs` (8, 9). No action a revert cannot undo.
17. Exception clauses: none added against a rule stated elsewhere.

## Notes

- Sibling overlap with SGS-260 (both depend only on SGS-258): both edit `model.ts` (this ticket the issue-code and `TechSupport` unions, SGS-260 `BuildOrderLines`), `lib/aoe4-build-order/README.md` (different lines), and `docs/aoe4-build-order-format.md` (SGS-260's ticket says it leaves the diagram and route text to this one, and this one leaves Paste format to it). The hunks are disjoint, so they can run in parallel; a rebase conflict would be mechanical. The ticket could say so in one line.
- PROJECT.md "Out of scope: AoE4 civilizations other than English" contradicts milestone M18. It is the project file, not this ticket; the owner may want it updated.
- The Abbasid wing baseIds are unknown until the data lands; criterion 8 reads them from the file, which is the right shape.

## Verdict
verdict: READY
