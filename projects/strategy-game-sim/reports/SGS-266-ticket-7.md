# SGS-266 ticket re-spec (7)

Ticket: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-266-wing-age-up.md`, rewritten in place (Re-spec 3). Base `origin/main` at af59624, read with `git show` / `git grep`. I made no scratch checkout.

## Summary

SGS-266 (Wing age-up, aoe4-build-order, M19, Feature, risk high, LOC 120, Depends on none). I folded in the one mechanical gap from `reports/SGS-266-spec-gate-6.md`.

### OpenAPI bullet in Scope (tagged respec 3)

It now lists these `docs/api/openapi.json` descriptions:
- `StepWaitEntry.detail`, which says an age entry "takes a landmark a later interval names". It must name a landmark or an age-up tech.
- The `landmark` property's own description in the `StepWaitDetail` age variant. Scope already listed this one.
- The `baseId`, `name` and object descriptions in that variant's object branch ("baseId of the landmark.", "Display name of the landmark.", "The landmark."). These were not listed before.

### Format doc bullet in Scope

The `docs/aoe4-build-order-format.md` bullet now names the exact clause in the `waitDetails` paragraph: "an `age` entry takes the landmark a later interval names". Before, it said only "the sentence after it".

## Exhaustive wording search

I searched for `landmark`, `age-up` / `age up` / `age_up`, `next age`, `under construction`, `Feudal Age`, `Age (` and `waitDetailText`. The search covered `docs/` (including `docs/api/openapi.json`), `README.md`, `ARCHITECTURE.md`, `lib/**/README.md`, `data/**/README.md`, `lib/**/*.ts` (not tests), `components/**` and `pages/**`, all at `origin/main`.

**Sites already in Scope**
- `docs/aoe4-build-order.md`:
  - the intro "is not modeled yet";
  - "An age-up is a landmark build";
  - Ages and landmarks;
  - the Technologies item 1 and its closing `unmodeled-age-up` sentence;
  - "age-ups to all four ages via any landmark";
  - the CivRules `onAgeAdvance` sentence.
- `docs/aoe4-build-order-format.md`:
  - the `unmodeled-age-up` row;
  - the `markers` bullet;
  - the `age` row;
  - the `waitDetails` clause.
- `docs/aoe4-build-order-ui.md`: the step-kind sentence.
- `data/aoe4-build-order/README.md`: "Omitted: any wing ... (not modeled)".
- `ARCHITECTURE.md`: the wait-wording row.
- `lib/aoe4-build-order/README.md`: the `wait-detail.ts` bullet.
- `effects.ts`: the comments of `classifyTechnology` and `classifyTech`.
- `model.ts` and `schema.ts`: the `unmodeled-age-up` types and message.
- The comments of `wait-detail.ts` `ageWait`, `simulate.ts` `accrueDetail` and `model.ts` `StepWaitDetail` (re-spec 2).
- In OpenAPI: the research `tech` description and the `BuildOrderIssue.code` enum and description.
- In `step-annotations.ts`: `stepKind` and `AnnotationInput`, plus the page's `useMemo`.

**Newly added (this re-spec)**
- The three openapi descriptions of the age variant's object branch, and `StepWaitEntry.detail`.

**These stay true, so they are not in Scope**
- In the chart: the `age-up` marker kind, colour and labels (`chart-markers.ts`, `chart-runs.ts`, `line-chart.tsx`, UI doc lines on markers and run legends), `markers.ts` `ageMarker`, and the `model.ts` marker comments.
- In OpenAPI: the `ChartMarkerKind` and label descriptions.
- In `wait-detail.ts`: `waitDetailText`'s example `Castle Age (King's Palace)`, and the tie-order comment on `nextLandmark`.
- In `docs/aoe4-build-order.md`:
  - "A step that waited for an age-up therefore researches the entry of the age it reaches";
  - "at the instant of the age-up";
  - "Town centers and landmarks are ordinary buildings";
  - the construction-window sentence naming a landmark.
- The House of Wisdom notes: `data/aoe4-build-order/README.md` "completing it fires no age-up", and `docs/aoe4-build-order-ui.md` "completes at its own time without an age-up".
- Every "under construction" hit about houses and supply.

No page copy names a landmark beyond the `landmarks` prop.

The acceptance criteria are unchanged. The docs criterion already covers `docs/api/openapi.json` as a reviewer-checked doc. The diagram is unchanged. I appended `## Re-spec 3 - 2026-12-21`.

## Still pending from Re-spec 1 (for the manager)

In TASK-GRAPH.md, set SGS-267's `dependsOn` to `SGS-266`. In SGS-267's re-spec, add `Depends on: SGS-266`.

## Lint

`ticket-lint.py --graph ... --spec /home/choin/git/WOTR_Combat_Simulator origin/main <ticket>` printed no errors. One warning stands: `review-only` on the docs criterion, because no test can run doc text.

## Open questions

none

## Overlap

SGS-267, handled by the ordering set in Re-spec 1.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-266-wing-age-up.md
risk: high
questions: 0
