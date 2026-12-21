# Tech-lead gate: batch SGS-259-SGS-260

## Decision

No blockers and no untested hotspots, so both drafts are open. The two tasks are independent and both are based on `main` (merge-base a84a69d), so each is a standalone PR.

## Opened PRs (bottom to top)

### SGS-259: https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/265
- Base: `main`
- Kind: new
- Head pushed: cdc68f144149ff90b5475f9f8b1ff32ce493925f

## Merge risk
**medium** - public API surface (OpenAPI enum widened, new response issue code, per-civ catalog in six routes), backward-compatible for English requests, and a revert undoes it

## Review focus
- [`lib/aoe4-build-order/civ-catalog.ts:21-25`](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/265/files#diff-14756ea3b12a172c0cd933eedb91fe47788d49091d39ff8ee6277ecbdcf0da8b) - every route picks its catalog here from an untrusted body. A lookup that matched inherited names, or threw on an odd body, would 500 the request or skip the `unknown civ` issue - check that an unknown or prototype-name civ falls back to the English catalog so validation still reports it - pinned by [`lib/aoe4-build-order/civ-catalog.test.ts`: catalogForRequest returns the default civ catalog for ...](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/265/files#diff-913362a2cd1d16af509a9962d4c58d3e3c312d1f06178003c9452d708ea6016dR27-R53)
- [`lib/aoe4-build-order/effects.ts:50-53`](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/265/files#diff-2f5d23b8e5c2c4231e7e6b7e8013022bb050f0ba61c679138d5d79cedb27e14a) - the age-up check runs before every effect rule. A substring match would reject English techs with `scar_*_age_upgrade` classes and break English builds that research them - check that the match is on the whole class string - pinned by [`lib/aoe4-build-order/effects.test.ts`: a technology with the age-up class](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/265/files#diff-e1c0e12d851c0a2db46f65ba0a7ea7af4a92e5c85941a5382b9326c3f344ea6eR86-R115)
- [`pages/api/aoe4-build-order/simulate.ts:38-39`](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/265/files#diff-578b560075c1794ae8b41fe38dc3a3da3b4f497a963ac48dba931babeb5aed34) - if the catalog and the game data came from different civs, an order would validate against one civ and simulate on the other's numbers - check that the data comes from `catalog.civ` - pinned by [`lib/aoe4-build-order/simulate-api.acceptance.test.ts`: simulate API with the civ the order names](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/265/files#diff-8868ec3efb67eaa728b9af6a1777c1ca1a74d5bd518a86bccef6cf24fa41e0d2R52-R82)

### SGS-260: https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/266
- Base: `main`
- Kind: new
- Head pushed: 338855d634794ccb87bc5b6240dea32e637cbc09

## Merge risk
**medium** - changes the paste-text grammar and formatter, a public input format every saved link and template goes through, but stays backward-compatible (English output byte-identical) and a revert undoes it

## Review focus
- [`lib/aoe4-build-order/parse-text.ts:279-333`](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/266/files#diff-f15b3276097f911e62c7bc49dd49b2f950abcd30958d1fed32c722a33f86c219R279-R333) - the parser and `textCiv` share this scan. If they disagree, the search runners load one civ's data while validation parses another, and every candidate is rejected. A second or misplaced civ line that won would silently switch the civ - check the order of the issue rules and that only the first civ line can set the civ - pinned by [`lib/aoe4-build-order/parse-text.test.ts`: civ line / textCiv agrees with the parsed civ](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/266/files#diff-fb3d7702a77a3845bb0da04cf1da7da09836b28732a7eec6511a4ca769882bcbR123-R180)
- [`lib/aoe4-build-order/parse-text.ts:500-504`](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/266/files#diff-f15b3276097f911e62c7bc49dd49b2f950abcd30958d1fed32c722a33f86c219R500-R504) - every saved build and link is formatted here. Emitting the line for English would change every stored link's text and the saved-build round-trip check - check that the line appears only when the civ is not the default - pinned by [`lib/aoe4-build-order/parse-text.test.ts`: formats every shipped English build as its start line then one formatBuildStep line per step](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/266/files#diff-fb3d7702a77a3845bb0da04cf1da7da09836b28732a7eec6511a4ca769882bcbR792-R801)
- [`lib/aoe4-build-order/search/template.ts:523-526`](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/266/files#diff-553c7da4debb9d1672d5d751e84cfc04b055893307a365e861b52e5aa31cddd5R523-R526) - a template whose civ differs from the loaded data would otherwise run a whole search whose every candidate fails validation - check that the issue is raised once, beside other issues, on the right line - pinned by [`lib/aoe4-build-order/search/template.test.ts`: the template civ](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/266/files#diff-850ebaf78da23a9b6034e9659e510601ba97f65b06a818a21064ef9e8b6239c7R426-R478)

## What I reviewed

- **SGS-259**, `a84a69d...cdc68f1` (2 commits): 32 files, +1281/-84 in total. The reviewable business logic is +56/-29 in `civ-catalog.ts`, `effects.ts`, `model.ts`, `schema.ts` and six API route files (`english-catalog.ts` is deleted). I read all of it, plus the tests that pin it: `civ-catalog.test.ts`, the `effects.test.ts` age-up block, the `simulate-api.acceptance.test.ts` civ block, and `civ-save-routes.test.ts`.
- **SGS-260**, `a84a69d...338855d` (2 commits): 17 files, +473/-37 in total. The reviewable business logic is +119/-19 in `parse-text.ts`, `model.ts`, `schema.ts`, `search/template.ts`, `search/cli-run.ts`, `search-worker-handler.ts`, `search.worker.ts` and `scripts/build-search.ts`. I read all of it, plus the `parse-text.test.ts` civ tables and formatter tests, the `template.test.ts` "the template civ" block, and the `search-worker-handler.test.ts` data block.

Checks:
- **Invariants A1, A2, A3, S3:** not touched. Neither PR changes engine code, payment or event-loop code, or any `criticalPaths` symbol. The catalog cache is a deterministic `Map`, and no new unbounded input is added.
- **Security:** `catalogForRequest` reads an untrusted body. It guards with `isRecord` and uses the `isCivId` array membership check, so inherited names fall back to English. Neither PR adds secrets, auth changes or logging.
- **Irreversibility:** none. Stored records are JSON orders with `civ`, and the English formatter output is byte-identical. The OpenAPI changes are additive: the enum is widened, and the new issue code is only emitted for Abbasid input, which was rejected before as `unknown civ`.
- **Stack check:** each branch's diff against `main` holds only its own two commits. Neither had an existing PR.
- **Issue lines:** neither ticket's Source names a `GitHub issue #<n>`, so neither body has one. SGS-259 has four Preview checks, one per ticket Unverified assumption. SGS-260 has `Unverified assumptions: none`, so its body has no Preview checks section.
- **Stack footer:** SGS-258 is integrated (PR #264 merged), so each footer lists only its own PR.

## Non-blocking notes

- **Merge conflicts between the two PRs:** both edit `lib/aoe4-build-order/model.ts` (different interfaces), `lib/aoe4-build-order/schema.ts` (`knownId` vs `toOrderIssue`), `lib/aoe4-build-order/README.md` and `docs/aoe4-build-order-format.md` (different sections). The second PR to merge will need a rebase, and the conflicts should be mechanical.
- **Abbasid saves:** an Abbasid save through `builds` or `named-builds` still answers 400 until both PRs are on `main`. With only SGS-259, the formatter drops the civ in the round-trip check, as the ticket says. With both, `checkSaveBuildRequest` formats the `civ:` line and re-parses it against the Abbasid catalog, which is consistent.
- **Partial deployment is harmless:** with SGS-260 merged alone, the page still uses the English catalog, so pasted `civ: abbasid` text shows the catalog's `unknown civ` issue on the civ line. This is graceful until the page civ picker lands in SGS-261.
- **Process:** one hash-computing Bash call in this run used a `for` loop, against the shell-shape rule. It ran without a prompt and changed nothing.

## Verdict
verdict: OPENED
pr: SGS-259 265 cdc68f144149ff90b5475f9f8b1ff32ce493925f new
pr: SGS-260 266 338855d634794ccb87bc5b6240dea32e637cbc09 new
