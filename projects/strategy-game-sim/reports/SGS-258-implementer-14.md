# SGS-258 implementer 14 (rework: Re-spec 1 and 2)

- Ticket SGS-258, branch `sgs-258-abbasid-data`, tip `b5335a5a8ced9b653585abfbb8809b17fcd5a25c` (parent `8e0b77a`), checkout `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-258-abbasid-data`. Committed locally; nothing pushed.
- Pass scope: the Rework 1 fixes were already done at `8e0b77a` (review 9 re-read every source and passed them). This pass is only the Re-spec 1 and 2 doc work. Only two doc files changed; no code or test file changed.

## Files touched
- `data/aoe4-build-order/README.md`: Hand-entered values rule now says `unverified` is `false` for a value checked in the current game or confirmed by a cited page, with `source` naming who or which page (and section) and when. The two bare `rules/english.json` mentions there (the Hand-entered values paragraph and the line 254 mention) now use `data/aoe4-build-order/rules/english.json`. The file-table row at line 11 stays relative to the README's directory, like its sibling rows.
- `docs/aoe4-build-order.md`: the Data sources sentence names the Abbasid starting scout and building, supply and House of Wisdom age as confirmed by a cited page and not labeled unverified, beside the in-game carry capacities; the Extension points row's bare `rules/english.json` became the full path.
- `data/aoe4-build-order/rules/english.json` is not edited.

## Doc claims
- README: "`unverified` is `false` only for a value someone checked in the current game or a cited page confirms, with `source` naming who or which page (and section) and when." True of `rules/abbasid.json`: the six `false` values (scout, starting building, three supply rows, House of Wisdom age) each cite a page, section and `read 2026-12-21`.
- docs: "the Abbasid starting scout and building, supply and House of Wisdom age are confirmed by a cited page; none of these is labeled unverified." Matches the same six `unverified: false` entries in `rules/abbasid.json`.

## Tests, codegen, build, lint
Docs-only change, so I did not rerun the unit suite, build or lint. Review 9 ran `tsc`, lint:dup, `npm test` (4270 passed) and `next build` on `8e0b77a`, and the diff to this tip touches only the two `.md` files. I ran `mutation-items.sh` at the new tip: its hash line is `at b5335a5a8ced9b653585abfbb8809b17fcd5a25c 41ea63e3ce3a0a5c`.

## Mutation checks
at b5335a5a8ced9b653585abfbb8809b17fcd5a25c 41ea63e3ce3a0a5c

No test file changed since the earlier tables, so no item was re-broken in this pass. The tables are in `SGS-258-implementer-3.md`, `SGS-258-implementer-5.md` and `SGS-258-implementer-8.md`. `mutation-items.sh check <task checkout> origin/main` with those three reports exits 0 with no output at the new tip.

## Invariant check
A1, A2 and A3 are unaffected: docs only.

## Unverified assumptions added
None.

## Defects fixed / Out-of-scope findings
None. Review 9's non-blocking notes (condensed Scout quote, `data.ts:160-162` comment, `PROJECT.md` Out of scope still listing "AoE4 civilizations other than English") are unchanged.

## Verdict

verdict: needs_review
tip: b5335a5a8ced9b653585abfbb8809b17fcd5a25c
