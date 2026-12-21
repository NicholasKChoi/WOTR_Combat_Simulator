# SGS-264 spec gate (4)

Lint (`ticket-lint.py` at origin/main) printed no errors or warnings. I read `rules/english.json`, `data.test.ts`, `data.acceptance.test.ts` and `docs/aoe4-build-order.md` at origin/main.

## Notes

- All three gaps from spec-gate-2 are closed. Scope fixes the nine-path `false` set, and the "stays true" fallback is gone, so any unconfirmed page blocks. Criterion 4 names the existing capacity-source assertion (`data.test.ts` lines 114-116). A source rule over the six English paths (page title plus a read date later than 2026-10-30) now covers the source text.
- Grounding holds. The six paths exist with `unverified: true`, and each `source` at the base already names the page title the table gives, with `read 2026-10-30`. Path naming matches both tests (`english.` prefix from `handValues` and from the acceptance `walk`). Both pins sit at the sites Scope names (`data.test.ts` lines 102-116, `data.acceptance.test.ts` lines 121-139).
- The only stale doc is `docs/aoe4-build-order.md` lines 118-122, which Scope covers. The other "unverified" mentions concern base values and node amounts. The data README line 235-237 already allows `false` for a cited page. No code, component or acceptance spec reads English `unverified`. Other test hits are fixtures that push their own rows.
- Strictly read, item 13 treats a Chore that edits pre-existing assertions as a Type question. Here the two edits are the label pins, which must follow the data relabel. Criterion 1 names them and the owner decision (Q187) fixes the behavior, so I did not raise a gap.
- The unverified assumption (fandom MediaWiki API reachable) is listed, and the stop-and-report rule covers a refused host.
- Risk standard is right. Nothing touches a critical path, and the A1 invariant is named.

## Verdict
verdict: READY
