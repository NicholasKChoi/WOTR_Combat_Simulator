# Simplify pass, batch SGS-241 (member trim, branch sgs-241-record-data-patch)

Loaded common.md, LESSONS.md (one Playwright lesson, not applicable), styleSources ARCHITECTURE.md and tsconfig.json.
Invoked /simplify with the Skill tool on diff 7e92950..HEAD (tip 92dd8908c7133e3c6088bc0dec99df579793f937), data snapshot excluded.

Reviewed the non-test source: saved-builds.ts, schema.ts, build-sets.ts, build-sets-routes.ts and the two build-sets API pages.
- Reuse: storedDataPatchSchema is defined once and shared by saved builds and build sets. The set schema reuses the named-build shape fields. Nothing is re-implemented.
- Simplification: no redundant state or duplicated logic. DATA_PATCH_MAX_CHARS is exported, but the tests use it.
- Efficiency: englishCatalog() is called once per request in each page.
- Altitude: the patch is stamped where the record is built (catalog.dataPatch, deps.dataPatch), not patched in at the edges.

No edits were made. No tests were run, since nothing changed. No commit, nothing pushed.

simplify-proof: sgs-241-record-data-patch no-change /simplify reviewed the branch diff and changed nothing.
