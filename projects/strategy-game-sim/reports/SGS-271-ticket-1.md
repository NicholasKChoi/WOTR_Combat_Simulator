# SGS-271 ticket report

File: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-271-eco-wing-2tc-reference.md`

Summary: "Ship the Abbasid Eco Wing 2TC build with its guide reference check and a browser proof of the wing age-up". Component aoe4-build-order, Feature, M19, Risk standard, about 5 lines of business logic (one import and list entry in `builds.ts`) plus one data file, tests and a Playwright spec. Depends on SGS-266, SGS-267, SGS-268, SGS-269, SGS-270. Criteria cover: list order (the Dark Age build no longer last, Abbasid builds exactly two), the build's validity and paste round trip, the reference check (Feudal within 15 s of 236 s, villagers within 1 of 17, with mutation-style cases named), the Economic Wing step producing the Feudal entry and age-up marker, no stuck or waiting step, no production-floors row, the API case, the Playwright browser proof, the page specs that loop every build, the two docs, and an English and Dark Age no-change rule.

Guide source: I had no network tool, so I did not read the guide page or API. The ticket uses the step list from the launch message as the source and says so in Context.

Owner stop rule: written in Scope. If Feudal misses by more than 15 s or villagers by more than 1, the implementer reports `blocked` with the measured values and likely cause, and does not tune hand values. I did not make this a criterion because only a reviewer reading could check it, which lint flags as review-only; it lives in Scope and the report.

Inverted tests: `builds.test.ts` "is the last shipped build and the only Abbasid one" (including `builds.at(-1)`), and `acceptance/aoe4-abbasid-shipped-build.spec.ts` "exactly one Abbasid build is shipped" (including `listBuilds().at(-1)`). That spec's 150 s tests now pick the Dark Age build by name instead of `SHIPPED[0]`.

Docs listed: `docs/aoe4-build-order-ui.md` ("five prebuilt builds" and the "Abbasid prebuilt build is a Dark Age opening" paragraph) and `data/aoe4-build-order/README.md` (new entry, plus the bar statement). A search found no other statement of the Abbasid build count.

Diagrams: none (single-component change, no diagram required).

Open questions: none.

Overlap: none. SGS-266 to SGS-270 do not edit `builds.ts`, `builds.test.ts`, the shipped-build spec or the UI doc. SGS-266 corrects the `abbasid-dark-age` README note, so this ticket leaves it alone. The sibling-overlap lint warning did not fire.

Lint: `ticket-lint.py --graph --spec` exited 0 with no warnings, after I removed the review-only stop-rule criterion.

Type: launch Feature, written Feature, no change.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-271-eco-wing-2tc-reference.md
risk: standard
questions: 0
