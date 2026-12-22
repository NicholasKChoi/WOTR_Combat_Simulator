# SGS-271 review 13

- Ticket: SGS-271 (Abbasid Eco Wing 2TC reference build). Type Feature, risk standard. Re-spec 2 and Rework 1 applied.
- Branch `sgs-271-eco-wing-2tc`, tip `e2fffd6cb8a8377fca90adcc7936c6211eedbb34`, base `origin/main`, not stacked.
- Mode: full review of `git diff origin/main...HEAD` (7 files, 5 commits). The change since the bounced tip `2a2934d` is one deleted line: `expect(house).toBeGreaterThanOrEqual(0)` in the mill test at `lib/aoe4-build-order/builds.test.ts:348`. It touches nothing else.

## Blocking findings

None.

## Rework 1 fix

- Review 11 finding (`builds.test.ts:348`, wrong mutation row): fixed. The implementer took the "delete the assertion" option.
  - With no house step, `findIndex` returns -1 and `steps[0]` is the `produce` step (`abbasid-eco-wing-2tc.json:13-17`), so the remaining `toMatchObject` at `:348` fails. The deleted assertion was redundant, and no claim loses its check.
  - Implementer report 12 re-ran both breaks against the tip (both house steps changed to `barracks`, and the mill building changed to `lumber-camp`), each failing at `:348`. Rows after the deleted line moved up by one line (`:351-353`), and they match the current listing.

## Acceptance criteria

1. List order (four English builds, then the Dark Age opening, then the Eco Wing 2TC; no "last" assertion): pass. Checked at `builds.test.ts:203-206`, with the swap, move and drop breaks recorded at `:205`.
2. Civ, source URL, start rally, integers only, paste round trip, valid on Abbasid data, English `unknown-id`: pass. Checked at `builds.test.ts:302-316` and the per-build `describe.each`. My run: 78 of 78 passed.
3. Feudal within 15 s of 236 s, villagers within 1 of 17: pass. Checked at `builds.test.ts:318-325`. Review 11 measured 241.07 s at the same engine, data and build; this delta changes neither. Delay and count breaks are recorded.
4. The wing step's `completedAt` equals the age-2 `reachedAt`, and an `age-up` marker sits at that time: pass (`builds.test.ts:335-343`).
5. Every non-reaction step started, none `waiting`, no `step-stuck` by 420 s, and the second Town Center completes: pass (`builds.test.ts:327-333`, through `expectAllStartedNoneStuck`).
6. No `PRODUCTION_FLOORS` row, and the table is the four English builds: pass (`builds.test.ts:351-354`).
7. Simulate API (Eco Wing 200, valid `SimulationResult`, ages `[1, 2]`; Dark Age cases unchanged and selected by name): pass, judged by reading `aoe4-abbasid-shipped-build.spec.ts:12-28` and implementer report 5's single-file run. No spec changed since.
8. (respec 2) Real page (`Age up` badge text on the Eco Wing row, zero `Age up` badges in the Dark Age control, a mutation row per rendered-text assertion): pass, judged by reading `aoe4-abbasid-wing.spec.ts:40-41,53-54`, implementer report 10's run and its rows. Report 12 carries those rows unchanged.
9. (respec 2) The mill directly after the house, from berry and back to berry: pass.
   - The single assertion at `builds.test.ts:348` checks position, building, `from` and `then`. Each claim has a row failing at `:348`.
   - Review 11's probe showed that without the mill the Fresh Foodstuffs step waits and is stuck, so criterion 5's test fails.
10. Page specs that loop over or pick a shipped build, each run alone: pass, by implementer report 5. Nothing they read has changed since.
11. (respec 1) Unit files that loop over every shipped build, none edited: pass. Report 5 ran each file alone. I re-ran the seven pure unit files (skip, series, repeat, wait details, snapshot change, schema, saved builds) at this tip: 630 passed. `simulate-api.acceptance.test.ts` was not re-run.
12. (respec 2) Docs: pass.
    - `docs/aoe4-build-order-ui.md:266-276` says six builds and gives each Abbasid build its own bar, with no measured numbers.
    - `data/aoe4-build-order/README.md:86-91,223-248` lists the mill as an approved addition not in the guide, with the reason, and says its position is chosen. Neither file states a measured result.
13. English and Dark Age results unchanged; existing tests keep their assertions apart from the two inversions: pass. No rule or data file changes apart from the new build. The Dark Age waiting and stuck assertions moved verbatim into `expectAllStartedNoneStuck`.
14. No INVARIANTS.md regressions: pass.

## Invariants touched

- A1 (game numbers only from versioned data): holds. No simulation code changed, and the build holds only the guide's times and counts.
- A2 (resources never go negative): holds. No engine change.
- A3 (deterministic): holds. No randomness or clock.

## spec-checklist

- Contracts (`lib/**`): the build name and file match the M19 design Layouts. No Key-surface name changed.
- Scope: nothing out of scope, and no `golang/` change. No open question is answered with an invented constant.
- Naming: holds.
- A1-A3: as above.

## Mutation record

- I ran `mutation-items.sh check <task checkout> origin/main` with reports `SGS-271-implementer-5.md`, `-10.md` and `-12.md`, without `--skip-hash` since no acceptance-test report exists.
  - It printed nothing and exited 0, so every item has a row and the newest hash is current. The listing reads `at e2fffd6… 5113fae60e929f25`, matching report 12.
- Reading the rows:
  - Every row's failing line is the item's own, or the assertion that checks the claim.
  - The mill claim rows ("right after the house step", "a mill", "from berry", "returning to berry") each check their claim at `:348`.
  - Rows in reports 5 and 10 at old line numbers in the moved region (`:349`, and the old `:352-354`) are superseded by report 12's rows at the current lines. They match no current item wrongly.

## Lint

`npx tsc --noEmit && npm run lint:dup` in the review scratch: zero type errors, and 0 clones.

## Bot reconciliation

No `reviewBot.cli` or `rulesFile` is configured, so there is nothing to reconcile.

## Non-blocking notes

- Carried over from review 11: `acceptance/aoe4-abbasid-wing.spec.ts:53-54` asserts the zero `Age up` count right after `showView`, with no wait for the table rows. The recorded break fails it, so there is no vacuous pass to reproduce. The implementer declined the optional wait and gave a reason, which is acceptable.
- Carried over: `data/aoe4-build-order/README.md:247` runs long, and "the owner's choice" reads slightly like process history. This is cosmetic.

## Coverage

- Files reviewed: `lib/aoe4-build-order/builds.ts`, `lib/aoe4-build-order/builds.test.ts`, `data/aoe4-build-order/builds/abbasid-eco-wing-2tc.json`, `acceptance/aoe4-abbasid-shipped-build.spec.ts`, `acceptance/aoe4-abbasid-wing.spec.ts`, `docs/aoe4-build-order-ui.md`, `data/aoe4-build-order/README.md`.
- Ran:
  - lint;
  - `builds.test.ts` (78 passed);
  - seven looping unit files (630 passed);
  - `mutation-items.sh` listing and check.
- Not run: no acceptance or browser test, per the review rules.
- UI inspection: not run. The diff changes no component, style or markup.
- REPO checklist:
  - "Every diff": no page or component is touched, and `next build` was not re-run. Report 10 records a passing build, and the only change since is one deleted test line.
  - "AoE4 build order": no copied helper or constant, and the engine doc is unaffected.
  - The other sections do not apply.
- Not reviewed: the guide page itself (no network tool).

## Verdict

verdict: APPROVE
tip: e2fffd6cb8a8377fca90adcc7936c6211eedbb34
