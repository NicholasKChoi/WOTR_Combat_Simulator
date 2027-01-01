# SGS-282 review (after rework 1)

- Branch `sgs-282-abbasid-guides`, tip `a93f50c809f1239c868a9093c37f55b6d52d3296`, base `origin/main`. Full review.

## Blocking findings

None.

## Fixes required by review 6

1. Second farm step: done. `abbasid-3-4-tc.json:102` has `repeat` 19 and the choice at `:146` is the dictated text. In a probe on the branch every step starts, both in the comparison run (1000 s) and at 3600 s. The last farm copy starts at 959 s. 57 villagers are on food at the end of the run, one of them on berries, so the 56 farms match the choice's claim.
2. Test exemption: done. `guides.test.ts:45-47` exempts only `pause` and the Military Wing. The implementer records `repeat` 19 to 22 failing at `guides.test.ts:108` with step 89 copies 20, 21 and 22.
3. The 3:30 choice: done, verbatim, at `:137`. Steps 13 and 14 both start at 211.8 s, and the trigger kinds are `time`, `villagers`, `depleted` and `bank` (`schema.ts:351`), so the sentence is true.

The rework commit changes nothing else.

## Acceptance criteria

1. Eco Wing listed with role, patch, url, apiUrl, automatic houses and six checkpoints: **pass**. `guides.test.ts:50-67, 94-101`; values equal Scope.
2. 3-4 TC listed with role, patch, url, `autoHouses: false` and fourteen checkpoints: **pass**. `guides.test.ts:69-91, 94-101`; values equal Scope, including each Town Center `instance` and `event`.
3. No problems, nothing `not-reached`, every step started, Military Wing step present: **pass**. The probe shows an empty `problems` list, every checkpoint reached and no unstarted step for both guides. The tests are `guides.test.ts:103-109` and `:113-116`, plus the existing "is free of problems" loop.
4. Every page line accounted for: **pass**. I fetched both live pages again and checked each line against its step, `notExpressed` or `choices` entry. Every forced change in Scope is in `choices`: the early house, the Town Center builders and the builder split for the 3-4 TC, and the mill for the Eco Wing.
5. No INVARIANTS.md regressions: **pass**.

## Invariants

- A1 holds: no game number enters simulation code. The files hold guide statements and build steps.
- A2 and A3 hold: the engine, schema and comparison are unchanged.
- The S, W and H invariants are outside the diff's paths.

## Tests and mutation record

- `mutation-items.py check` over both implementer reports exits 0 and prints nothing: every item has a row and the newest hash is current.
- By reading, each claim row in the rework report fails on the assertion that checks its claim. The claims cover listing, role, patch, both addresses, house setting, checkpoints, waiting steps, skipped steps and the Military Wing.
- No pre-existing test is edited, and no tolerance exception is set.

## Linter, tests and build

- `npx tsc --noEmit && npm run lint:dup`: clean, 0 clones.
- `npx vitest run lib/aoe4-build-order/guides`: 130 passed.
- `npx next build`: completed.

## Bot reconciliation

No review bot CLI or rules file is configured, so there are no bot findings.

## Non-blocking notes

- `repeat` 19 fits today's gather and walk numbers. A later number correction that leaves fewer villagers on sheep will fail the every-step-starts test and name the copy. The ticket that corrects the numbers should expect this.
- Checkpoints outside the default tolerance today, which this ticket allows: Eco Wing Feudal (220 against 236) and 2nd Town Center start (308 against 275); 3-4 TC 2nd Town Center completion (363 against 330) and villagers at 8:40 (40 against 44), 10:00 (54 against 58) and 11:40 (74 against 78).

## Coverage

- Reviewed all four changed files, both live pages, `compare.ts`, the trigger schema, and the guide sections of both READMEs and `ARCHITECTURE.md`. None of those docs says which guides are stored, so none became untrue.
- No UI changes, so no UI inspection and no page load. No acceptance or browser tests were run.
- `REVIEW.md` does not exist at the repo root.

## Verdict
verdict: APPROVE
tip: a93f50c809f1239c868a9093c37f55b6d52d3296
