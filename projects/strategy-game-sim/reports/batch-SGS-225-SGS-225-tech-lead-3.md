# Tech-lead gate: batch SGS-225-SGS-225

## Decision

No blockers and no untested hotspots, so I pushed the branch and opened a draft PR.

- SGS-225: https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/233
  - Base: `main`
  - Kind: `new`
  - Pushed head: `867174e06fa485b9eda0bcd36216c3260493a1f9`

### Merge risk (verbatim)

**medium** - adds a public URL key (`?s=`) that wins over `?n=` and `?b=`, plus a new select group. Existing `?n=`/`?b=` links and saves behave as before, nothing is written server-side, and a revert undoes it.

### Review focus (verbatim)

- [`components/apps/aoe4-build-order/set-open.ts:84-99`](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/233/files#diff-a2b6e55c9068d96e9f991eb2f752565444defce9776fe3a4cb3b72f2fac6af1cR84-R99) - right after a member switch, the auto-run still shows the previous member's result. If that result were drawn at the new active position, the charts would show one build's numbers under another build's name, or draw a member twice. Check that the shown result is drawn only at the position of the member it belongs to. - pinned by [`set-open.test.ts`: draws a shown result of the member just left at that member, once, and nothing at the new active member](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/233/files#diff-c31b6f9a2a57fee0e66fa5f76d08d418d96aec588ea0650bc286f6f49412c09eR198-R208)
- [`pages/apps/aoe4-build-order.tsx:415-438`](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/233/files#diff-aea44dd8df67afd590f57f83436ad63a0375df14a7656d7660754745f759188bR415-R438) - a save reply can land after the user switched members or changed the text. If the page then moved the URL to `?n=` or selected the copy, it would close the set the user is still working in. If it skipped updating the saved member's loaded text, that member's background run would use stale text. Check the `sameInput` and open-set guards. - pinned by [`aoe4-build-sets.spec.ts`: a Save a new version reply that lands after a switch updates the member it saved and keeps ?s=](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/233/files#diff-307278d33bc4bda0509fd9668878514ad65afa2b26040e4223865a385c00bde4R268-R285)
- [`components/apps/aoe4-build-order/set-open.ts:32-46`](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/233/files#diff-a2b6e55c9068d96e9f991eb2f752565444defce9776fe3a4cb3b72f2fac6af1cR32-R46) - if the open is aborted while member replies are pending and the function still resolved to an opened set, a page that was left, or a choice that was superseded, would apply stale state. Check the abort check after each await. - pinned by [`set-open.test.ts`: after an abort while member replies are held resolves to the droppable result and aborts every member signal](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/233/files#diff-c31b6f9a2a57fee0e66fa5f76d08d418d96aec588ea0650bc286f6f49412c09eR130-R141)

## Reviewed

- Commit range: `74a61d7` (merge-base with `origin/main`) to `867174e`, 13 commits.
- Files: 15 changed, +1299/-45 in total.
  - Production: `pages/apps/aoe4-build-order.tsx`, `set-open.ts` (new), `set-member-picker.tsx` (new), `build-library.ts`, `build-query.ts`, `build-input.tsx` and `workbench.module.css`, all under `components/apps/aoe4-build-order/` except the page. Together +370/-30.
  - Tests: unit tests, two new acceptance specs, and `acceptance/helpers.ts`.
  - Docs: `docs/aoe4-build-order-ui.md`.
- Stack check: one member with base `main`. Its diff holds only its own commits. All four dependencies (SGS-221 to SGS-224) are integrated.
- Invariants:
  - A1, A2 and A3: no change under `lib/aoe4-build-order/` or `data/`, so no game number, spend or simulation output changes.
  - S3: no new route. Member loads reuse the existing bounded clients.
- `criticalPaths`: no symbol touched.
- Milestone Safety and contracts: `?n=` and `?b=` links still open as before. `s` takes precedence only when it is present, and no older link carries it. The page never writes a set record.
- Security: no secrets and no new endpoints. A member's edit secret is used only when that member is in this browser's My builds, as before.
- Open questions: PROJECT.md has none, and the ticket lists none.
- Each Review focus entry has a test whose assertions fail when that logic breaks. I read the assertions of the two `set-open.test.ts` cases and the acceptance spec.
- The suite passed at `867174e`, per `reports/batch-SGS-225-SGS-225-suite-2.md`.

## Non-blocking notes

- The PR body has the attribution line above the `<!-- cf-stack -->` marker, so the stack footer still runs to the end of the body.
- Inside `openBuildSet`, member loads run under `Promise.all`. If any member loader rejected instead of resolving to `failed`, the whole open would reject and leave the page busy. The production loader (`loadNamedBuild`) resolves to `{status: 'failed'}` on a network error and never rejects. No production caller can cause this, so it is a note only.

## Verdict

verdict: OPENED
pr: SGS-225 233 867174e06fa485b9eda0bcd36216c3260493a1f9 new
