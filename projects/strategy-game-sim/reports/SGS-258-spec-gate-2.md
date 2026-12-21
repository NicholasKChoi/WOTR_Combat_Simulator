# SGS-258 spec gate (report 2)

Ticket: SGS-258 (Feature, M18, standard). Read at `origin/main`. `ticket-lint.py` printed no errors and no warnings.

## Checked

- Grounded scope: `model.ts` (`CivId = 'english'` at line 5), `snapshot-source.mjs` (`CIV`, `filterEnglish`), `refresh-snapshot.mjs`, `check-freshness.mjs`, `data.ts` (`CIV_FILES`, `buildGameData`, `loadGameData`), `civ-rules.ts` (`CIV_RULES`), `rules/english.json`, the workflow step name and the README all exist as the ticket describes. `english.json` is already pinned at commit `4152ba70...`, so the claim that only `fetchedAt` changes holds.
- Dependent tests: a search for `CIV`, `filterEnglish`, `CIV_FILES`, `CIV_RULES` and `english.json` finds the same tests the ticket names. `refresh-snapshot-cli.test.ts` also exists, but it checks only the usage line and the import side effect, and neither changes.
- Stale docs: `docs/aoe4-build-order-format.md:238` (the diagram label "aoe4world/english.json + rules/*.json") is the only other mention. The ticket sends that file to a later M18 ticket. The OpenAPI `CivId` enum, its description "only english is supported", and `schema.ts`'s civ check are also left to a later ticket (SGS-259), so they are not stale here.
- Design agreement: Contracts, the `no entries for civ "<code>"` text, the `entryAgeOverrides` error text, and the `CIV_NAMES` strings all match `design/M18.md`. No open questions. Risk `standard` is right: none of the `criticalPaths` symbols change. Invariants A1 to A3 match the `Paths:` of `data/aoe4-build-order/**`.
- No overlap with other open M18 tickets: SGS-259 to SGS-263 touch the catalog, the routes, the paste line, the page and the build fixture. None touch the scripts or the loader.

## Notes (non-blocking)

- Design line 60 says each stale or unreachable freshness message names the civ. The ticket keeps the unreachable message "unchanged in meaning". That is harmless, because unreachable is a single upstream failure.
- The design's `house-of-wisdom` override row sets `unverified: false`. The ticket says `unverified: true` unless the source read confirms it. The ticket's rule is the safer one, and the guide sources the design cites would justify `false`. The implementer decides from the source read.
- Criterion 8 requires an Abbasid entry of every kind (units, buildings, technologies, upgrades). The `Unverified assumptions` field lists only the baseIds. If upstream has no Abbasid `upgrades`, the test fails and the implementer is blocked, with no guess involved. You could add it to the assumptions.
- The ticket does not say what stdout lines `refreshSnapshot` prints for several output files, and no criterion pins them. The implementer picks one `wrote <path>: ...` line per civ, following today's format.
- The `buildGameData` doc comment says the inputs are "frozen in place". This stays true for the snapshot object, but the ticket replaces overridden entries with copies, so the implementer should reword it. It is not listed under the docs and comments.

## Verdict

verdict: READY
