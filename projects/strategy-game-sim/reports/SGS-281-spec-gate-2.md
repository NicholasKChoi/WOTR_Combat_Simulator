# SGS-281 spec-gate report

READY. A competent implementer can build this from the ticket, design/M21.md, the dependency tickets and the two live pages.

## Checked

- Base `origin/main` 2c28757. SGS-280 and SGS-282 are not integrated and have no branch, so `guides/` was judged from their tickets. `ticket-lint.py --spec` ran clean.
- Both guide pages were fetched on 2027-01-01.
  - The ticket's patch labels and stop times (11:00, 7:30) match the pages.
  - The design "Layouts" gatherer and villager values I compared match the pages. The aoeivbuilds totals are split plus builders (13, 19, 25, 28).
  - The English 2 TC page dates two houses (0:20, 3:40), then says to keep a house ahead.
- `builds/english-1tc-council-hall.json` has `time` triggers of 150, 269, 390 and 450 s, which equal this guide's checkpoint times, as Scope says.
- The 11:00 villager criterion can fail: Town Centers give 10 supply (`rules/english.json`), and without the added house steps the cap stays below 50 with `autoHouses: false`.
- `.jscpd.json` does not scan `data/`, so the guide JSON cannot trip the duplication check.

## Notes

- Criterion 1 covers role and checkpoints only. SGS-282's matching criteria also assert `patch`, `url` and `autoHouses`; adding those to the same test here would catch a dropped `autoHouses: false` on `english-2tc`, which the 11:00 criterion would not.
- "The guide does not schedule its houses" (Council Hall): the page does say "build mine and house" in the opening. That house is a guide line, so it belongs in the build as a step, with auto-houses still on.
- SGS-282 also requires that no step is left waiting or never armed at the end of the run. The same check would be useful for these two builds, where a step that never starts would otherwise pass unless a checkpoint depends on it.

## Verdict
verdict: READY
