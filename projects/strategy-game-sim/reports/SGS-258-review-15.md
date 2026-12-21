# SGS-258 review 15 (delta)

Delta mode. Review 9 cleared tip 8e0b77a5b053b240ca29b08c9137e8155fba7760 except for one owner-decision gap. The owner resolved it with Q187 option B: a cited page read counts as verified. This review checks `git diff 8e0b77a..b5335a5` (one commit, b5335a5, "docs: Allow unverified false for a value a cited page confirms") against Re-spec 1, Re-spec 2 and the `(respec 1)` part of criterion 13. It also checks that no remaining statement of the rule contradicts the new rule, and that the diff touches only docs.

## Blocking findings

None.

## Acceptance criteria

- 1-12, 14: not re-checked. Review 9 passed them at 8e0b77a, and the delta changes no code, data or test file (`git diff --stat 8e0b77a..HEAD` lists only `data/aoe4-build-order/README.md` and `docs/aoe4-build-order.md`; no `*.test.ts` or `acceptance/` path changed).
- 13 (respec 1): **pass**.
  - README Hand-entered values (README.md:237-238) now reads "`unverified` is `false` only for a value someone checked in the current game or a cited page confirms, with `source` naming who or which page (and section) and when". It allows a page confirmation and does not make in-game observation the only way.
  - docs Data sources (docs/aoe4-build-order.md:119-121) now names two kinds of exception: the sheep, deer and boar carry capacities "observed in game", and "the Abbasid starting scout and building, supply and House of Wisdom age are confirmed by a cited page; none of these is labeled unverified". In-game observation is no longer the only reason given.
  - Checked against the data at the tip. Every `"unverified": false` in `data/aoe4-build-order/rules/` is one of two kinds:
    - the three base.json carry capacities, sourced "owner, in-game observation 2026-10-30";
    - the six Abbasid values: scout (abbasid.json:37), `capital-town-center` starting building (:44), supply for `capital-town-center`, `town-center` and `house` (:51, :56, :61), and House of Wisdom age (:70). Each has a `source` naming the page, the section (intro, Overview or infobox) and the read date 2026-12-21.

    The docs list matches this set exactly, and the README rule is true of every `false` value.
  - `data/aoe4-build-order/rules/english.json` is unchanged across the branch (`git diff origin/main...HEAD` on it is empty) and has no `false` values, so neither doc claims any of its values is checked in game.
  - The `rules/abbasid.json` test is unchanged in the delta, so review 9's pass stands.
- Re-spec 2: the two bare `rules/english.json` mentions the delta touches (README.md:239, :254, and docs/aoe4-build-order.md:642) now use `data/aoe4-build-order/rules/english.json`.
- No other statement of the rule contradicts it. I searched for `unverified`, `verified`, `in game`, `in-game` and `checked in` across both docs, `docs/*.md`, `ARCHITECTURE.md`, and `model.ts` / `data-schema.ts` (the `HandValue` doc comment). Every other hit describes a specific value as unverified or owner-supplied, and none restates the false-only-if rule.
- Docs-only: yes. The diff has 7 insertions and 5 deletions in two `.md` files, and the commit message has no ticket id or factory reference.

## Invariants touched

A1, A2 and A3 are not affected: no code or data path changed in the delta. Review 9's verdicts stand.

## Mutation record

`mutation-items.sh check <task checkout> origin/main` with implementer reports 3, 5, 8 and 14 exits 0 with no output. There is no acceptance-test report for this ticket, so `--skip-hash` and `--skip-item` were not used. The task checkout's HEAD is b5335a5. No test file changed since 8e0b77a, so the earlier records still apply.

## Lint

Not re-run. `commands.lint` is `tsc --noEmit` plus jscpd over `typescript`/`tsx` in `lib/`, `components/`, `pages/api/` and `acceptance/`. Neither covers Markdown, and no code changed since review 9 ran them clean.

## Bot reconciliation

No review bot: `reviewBot.cli` and `rulesFile` are empty.

## UI inspection

Not run. The delta changes no UI.

## Non-blocking notes

- README.md:237 and docs/aoe4-build-order.md:119-120 run longer than the wrap width of the lines around them (about 105 characters). This is cosmetic, and nothing enforces wrapping in Markdown.

## Coverage

Reviewed:
- the full delta diff;
- the README Hand-entered values section and file table;
- docs/aoe4-build-order.md Data sources, CivRules seams and Extension points;
- the `unverified` flags and sources in `rules/abbasid.json` and `rules/base.json`;
- the branch-wide diff of `rules/english.json`;
- the test paths changed in the delta.

Not re-reviewed: code outside the delta (review 9 covered it).

## Verdict
verdict: APPROVE
tip: b5335a5a8ced9b653585abfbb8809b17fcd5a25c
