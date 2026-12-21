# SGS-258 spec gate 11 (re-spec 1, Q187 folded in)

Checked at origin/main after `git fetch`. The ticket has no Depends-on. ticket-lint reported one error and no warnings.

## Findings

- Lint error: ticket line 46 names `rules/english.json`, which does not exist at origin/main. The real path is `data/aoe4-build-order/rules/english.json`. It is a shorthand, not a missing file.
- Re-spec 1 additions (item 17, rule exceptions): the ticket widens the `unverified: false` rule to cover a value confirmed by a cited page. I grepped for statements of that rule at origin/main. Only two exist, `data/aoe4-build-order/README.md:228` ("only for a value someone checked in the current game") and `docs/aoe4-build-order.md:115` (sheep, deer and boar carry capacities "observed in game"). Both are in Scope, and neither CONTEXT.md nor design/M18.md states the rule. No statement is left out.
- Item 2, the new criterion: it is a doc criterion, so a reviewer may confirm it. The part about the six abbasid.json values is runnable data. The existing `rules/abbasid.json` test already covers a non-empty `source` and a boolean `unverified`, which is enough.
- Items 3, 4, 5, 6, 8 to 16 raise no new gap. Risk is `standard`, so item 16 does not apply. Open questions: none. On merge is a single item. Unverified assumptions list the upstream and host behavior.

## Notes

- The re-spec adds no code work, so the earlier gate results on the other items still stand.
- Optional: a test on `rules/abbasid.json` could require each `source` to be non-empty and free of factory wording. Rework 1 already asks for this by review.

## Spec gaps

- Scope, Docs paragraph (ticket line 46) - `rules/english.json` is not a path at origin/main, which is a lint error - the implementer could read it as a different file - write the full path `data/aoe4-build-order/rules/english.json` [mechanical]

## Verdict
verdict: NEEDS_SPEC
gaps: 1 owner=0 mechanical=1
