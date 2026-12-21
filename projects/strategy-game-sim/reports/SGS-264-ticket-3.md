# SGS-264 ticket (re-spec 1)

Ticket: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-264-english-page-confirmed-labels.md`

## Summary

I re-specced "Label the English hand values a cited page confirms as verified", a Chore in aoe4-build-order (Milestone none, Risk standard, LOC 0 business logic, Depends on none). The re-spec folds in the three gaps from `reports/SGS-264-spec-gate-2.md`. I read `rules/english.json`, `rules/abbasid.json`, `lib/aoe4-build-order/data.test.ts`, `lib/aoe4-build-order/data.acceptance.test.ts` and `docs/aoe4-build-order.md` at origin/main.

- **Gap 1 (untagged), fixed at the cause.** The ticket let the outcome of the page reads decide the expected set, and that made the pin circular.
  - Scope now fixes the six English paths in a table, each with the page title it already cites: `english.startingState.units`, `english.startingState.buildings`, and `english.supply.capital-town-center`, `town-center`, `house`, `kings-palace`.
  - Both label pins now assert one fixed `false` set of nine paths: those six plus the three `base.gatherNodes.*.capacity` paths.
  - I dropped the "stays true" fallback. Any page that does not confirm its value, contradicts it, or whose host is refused now blocks, with no partial set.
- **Gap 2 [mechanical].** Criterion 3 is now criterion 4. It names the existing capacity-source assertion in `lib/aoe4-build-order/data.test.ts` (`owner, in-game observation 2026-10-30`), which stays unchanged and passes.
- **Gap 3 [mechanical].** There is a new criterion 3 and a new Scope rule. Each of the six English `source` strings must contain its cited page title and a `read YYYY-MM-DD` date later than 2026-10-30. This rule fails at the base, because every English source there reads `read 2026-10-30`.
- **Test paths.** The ticket now gives the full paths of both tests (`lib/aoe4-build-order/...`) and of the acceptance `falseAt` list.

The fixed path names match how both tests build their paths: `handValues` in data.test.ts and `walk` in data.acceptance.test.ts both join keys under a `base` or `english` prefix.

Searches for tests, docs and comments the change alters:
- Only the two label pins read English `unverified`.
- The only doc sentence the change makes untrue is the Data sources sentence in `docs/aoe4-build-order.md`.
- The data README's "Hand-entered values" section already allows `false` for a cited page.
- The `HandValue` doc comments in the model and schema modules name the field only.
- No rule-exception statements are involved.

Diagrams: none (the ticket has the one-line "no diagram required" sentence).

Open questions: none.

Overlap: none with open tickets. My first lint run warned `sibling-overlap` with SGS-261, SGS-262 and SGS-263. The only cause was that Scope named `lib/aoe4-build-order/model.ts` to say it stays unchanged. I reworded that line without the path, and the lint now prints nothing.

Lint: `ticket-lint.py --graph ... --spec /home/choin/git/WOTR_Combat_Simulator origin/main <ticket>` printed no errors or warnings.

The ticket is `standard` risk, so I skipped the item 1-15/17 self-check; spec-gate runs it. No scratch checkout was made.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-264-english-page-confirmed-labels.md
risk: standard
questions: 0
