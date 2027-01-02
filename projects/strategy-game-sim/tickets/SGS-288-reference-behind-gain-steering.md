# SGS-288: Measure a candidate against the reference: behind rejection, gain score, optimizer steering

- **Type**: Feature
- **Component**: aoe4-build-order
- **Milestone**: M22
- **Priority**: medium
- **Risk**: high
- **Invariants**: AoE4 Build Order Simulator (A1, A2, A3)
- **Unverified assumptions**: none
- **LOC estimate**: 400 (`search/reference.ts` new ~150; `score.ts` ~70; `optimize.ts` ~130; `cli-format.ts` and `search-table-model.ts` behind entries ~30; business logic only, tests excluded. One unit: the behind measure, the score and the optimizer's move rule share one contract and none works alone)
- **Depends on**: SGS-286, SGS-287
- **On merge**: none
- **Source**: design/M22.md (Contracts "Types", Behavior rules "grid", "reference simulation", "behind", "least-behind order", "optimizer `beats`", "least-behind outcome", "gain"); criteria M22.1, M22.2, M22.3, M22.4

## Context

A search template can now carry a parsed `SearchReference` (SGS-287) and every simulation has a `villagersAlive` series (SGS-286), but nothing measures a candidate against the reference. This ticket adds the pure measure (`BuildCurves`, `behindMeasure`, `gainOf`, `compareBehind`), the `behind` rejection and `gain` score term in `score.ts`, and reference simulation, steering and least-behind reporting in the optimizer. It lands in the search's decision path (`beats`, which candidate becomes best), so a template with no reference must search, score and report exactly as it does today.

## Scope

Paths are under `lib/aoe4-build-order/search/` unless given in full. Names and shapes are the design's Types block; the end state of SGS-286 (`SimulationResult.villagersAlive`) and SGS-287 (`SearchReference`, `SearchTemplate.reference`, `gridTimes`, `ScoreCategory`, a `gain` score spec with `times: []`, and the score guard that gives `gain` `spendTerms` `[]`) is assumed.

- `reference.ts` (new), pure, no engine calls:
  - `BuildCurves` and `buildCurves(result, times)`: each value is the last sample at or before the grid time (as `scoreSearchResult` reads `spent` today). Fields: `times`, `military` (cumulative `spent.military`), `villagersAlive`, `banked` (from `result.floating`, per `ResourceKind`), `ages` (`result.ages` as is).
  - `BehindMeasure` and `behindMeasure(candidate, reference, spec)`:
    - `spend`: over grid times t with `spec.protect.from ≤ t ≤ spec.protect.to`, the shortfall is reference military minus candidate military; `spend` is the largest positive one with its time (earliest time on a tie), `null` when none is positive.
    - `ages`: one entry per age in the reference's `ages` except its first entry (the start age), in that order; `lateBy` is candidate `reachedAt` minus reference `reachedAt` (negative when earlier), `null` when the candidate never reaches the age. Ages the reference never reaches have no entry. Ages are checked regardless of `protect`.
    - `feasible`: every `lateBy` non-null and at most `spec.tolerance.seconds`, and `spend` null or its amount at most `spec.tolerance.resources`.
  - `gainOf(candidate, reference)`: the mean over every grid time (not only `protect`) of candidate military minus reference military.
  - `compareBehind(a, b, spec)`: negative when `a` is less behind. Keys in order, lower is less behind: the count of ages never reached; the sum over ages of `max(0, lateBy − tolerance.seconds)` (never-reached ages add nothing here); `max(0, spend.amount − tolerance.resources)` (0 when `spend` is null). Equal on every key returns 0.
- `score.ts`:
  - `CandidateRejection` gains the two `behind` shapes of the design (`shortfall: 'age'` with `age`, `lateBy`, `tolerance`; `shortfall: 'spend'` with `amount`, `at`, `tolerance`).
  - `ScoreBreakdown` gains `behind: BehindMeasure | null` and `gain: number | null`. `scoreSearchResult(result, template, reference?)` takes the reference's `BuildCurves`: it samples the candidate on `reference.times` and fills both fields; without `reference` both are `null`. `invalidBreakdown` sets both `null`.
  - A candidate rejected for `age` or `stall` keeps `behind` and `gain`. Rejection precedence is `invalid`, `age`, `stall`, `behind`; an infeasible measure is a `behind` rejection naming the first failing check (ages in age order, then spend), carrying the tolerance the check was held to.
  - With a `gain` score spec the score is `gain` minus the float penalty (the SGS-287 placeholder of `-floatPenalty` is replaced); `spendTerms` stays `[]`. Other categories score as today.
- `optimize.ts`:
  - `Search` constructor: when `template.reference` is non-null, simulate the reference once at the template duration from `textToBuildOrder(reference.text)` with the search's catalog, inputs and data, sample it with `buildCurves` on `gridTimes(reference, durationSeconds)`, and keep the curves. This is not a candidate and does not count against the budget or the cache. A reference text that fails `textToBuildOrder` here throws (SGS-287 already rejected such text). Then call `options.onReference(curves)` once, before the first candidate; `null` without a reference.
  - `score`: pass the reference curves to `scoreSearchResult`; `onCandidate(candidate, curves)` gets the candidate's `BuildCurves` (the ones `scoreSearchResult` sampled or an equal resample), `null` without a reference or without a result.
  - `beats` with a reference: an accepted breakdown beats anything except a holder with an accepted score higher than or equal to its own. A behind-only breakdown (its only rejection is `behind`) beats no holder, a holder rejected for another kind, and a behind-only holder it is strictly less behind than (`compareBehind` < 0). Every other rejected breakdown beats nothing. `improved` still means a new best accepted candidate. The current point moves by this rule, so the search steers to less-behind points while no accepted point exists.
  - `SearchOutcome` gains `reference` (the curves, or `null`), `leastBehind` (the least-behind behind-only candidate over the whole search by `compareBehind`, the earlier index on a tie; `null` when no candidate is behind-only) and `leastBehindText` (its expanded paste text). They are reported whether or not `best` exists.
  - `SearchOptions.onCandidate` becomes `(candidate, curves: BuildCurves | null)`; `onReference` is added. One-argument callbacks stay valid.
  - Without a reference no candidate is behind-only, so `beats` reduces to today's rule and every candidate, score and outcome field other than the new nulls is unchanged.
- Callers the new `behind` kind breaks (`tsc`), written in final form here so no later ticket rewrites them:
  - `cli-format.ts` `rejectionText`: a `behind` entry, and an exported helper that turns a `BehindMeasure` (or the behind rejection) into the behind text of the design: `spend -<amount> at <m:ss>`, `age <k> +<s>s`, `age <k> not reached`, and `ahead` when the measure has no shortfall. For a measure it names the first check in rejection order (ages in age order, then spend) that shows any shortfall, so an accepted candidate that is late within tolerance still shows its lateness. The CLI ticket reuses the helper for candidate lines and the summary; the rejection line begins `rejected behind` and contains the helper's text. `rejectionTally` needs no change beyond the wider kind type.
  - `components/apps/aoe4-build-order/search-table-model.ts` `REJECTION_NAMES`: `behind: 'behind the reference'`.
- Fixtures that build a `ScoreBreakdown` literal add `behind: null, gain: null`, and fixtures that build a `SearchOutcome` literal add `reference: null, leastBehind: null, leastBehindText: null` (a missing field is a type error). Rule: every test or helper literal typed as either. Examples: breakdown in `search/score.test.ts`, `search/cli-format.test.ts`, `search/hole-scores.test.ts`, `components/apps/aoe4-build-order/search-test-helpers.ts`; outcome in `search/cli-format.test.ts` (the `summaryLines` `outcome` builder and the `noBestLines` call) and the `optimize.test.ts` "returns nothing for a budget of 0" `toStrictEqual` on the whole outcome. Callers of `scoreSearchResult`, `searchBuilds` or `onCandidate` compile unchanged.
- The `spend -<amount>` text formats `<amount>` with the same number formatting `cli-format.ts` already uses for spend and score amounts.
- Docs and comments this makes untrue: search for `scoreSearchResult`, `CandidateRejection`, `onCandidate`, `beats` and "best" in `docs/aoe4-build-order-search.md`, `lib/aoe4-build-order/README.md`, `data/aoe4-build-order/README.md` and the doc comments in `score.ts` and `optimize.ts`. The doc comments of `CandidateRejection`, `ScoreBreakdown`, `scoreSearchResult`, `beats`, `SearchOutcome` and `searchBuilds` in the two source files are updated here. The markdown docs describe the directives and output as a whole and are rewritten by the M22 docs ticket; nothing in them is false until a template can carry a reference, which SGS-287 already allows but which only this ticket makes act, so the docs ticket owns them.
- Tests (table style, `it.each`, as in the neighbouring tests):
  - `reference.test.ts` (new): hand-made `BuildCurves`, plus one run of a real English prebuilt build sampled on a grid. A test that pins a whole breakdown literal (`score.test.ts` "whole breakdown" cases) gets `behind: null, gain: null`, and one that pins a whole outcome literal gets `reference: null, leastBehind: null, leastBehindText: null`; every other existing test in `score.test.ts`, `optimize.test.ts`, `examples.test.ts` keeps its assertions.
  - `score.test.ts`, `optimize.test.ts`: cases below.

**Out of scope:** CLI loading of a `build` reference and CLI output lines (`candidateLine`, `summaryLines`, `noBestLines`), the sample template, the worker, form, page and docs; using `villagersAlive` or `banked` as a constraint; `protect` narrowing anything but the spend check. Other findings are reported, not fixed.

## Diagrams

```mermaid
flowchart LR
  T[parsed template with SearchReference] --> C[Search constructor]
  C -->|simulate once, buildCurves on gridTimes| R[reference BuildCurves]
  R -->|onReference| W[caller]
  subgraph per candidate
    E[expand + simulate] --> S[scoreSearchResult: buildCurves, behindMeasure, gainOf]
    R --> S
    S -->|breakdown: behind, gain, rejection| B[beats: accepted / behind-only rules]
    B --> M[move current point, best, leastBehind]
  end
  S -->|onCandidate with curves| W
```

```mermaid
stateDiagram-v2
  [*] --> NoneAccepted
  NoneAccepted --> NoneAccepted: behind-only strictly less behind than holder, current point moves
  NoneAccepted --> HasBest: accepted candidate, best and current point set
  HasBest --> HasBest: accepted with a higher score
```

## Acceptance criteria

- [ ] (respec 1) A template with no reference searches exactly as at the base: every candidate's point, phase, score, rejection and `improved`, and `best`, `bestText`, `evaluated`, `stoppedBy`, are equal to their base values on the existing `optimize.test.ts` landscapes; `behind`, `gain`, `reference`, `leastBehind`, `leastBehindText` are `null`, and `onReference` is called once with `null` before the first candidate.
- [ ] `buildCurves` reads each grid time from the last sample at or before it: a test on a result whose sample times do not coincide with the grid (a 5 s sample against a 10 s grid, and a grid time between two samples) fails if it reads the next sample or interpolates. A test on a real prebuilt English build checks the length equals `gridTimes` for the duration and `villagersAlive` at the first grid time is at least the start villager count.
- [ ] `behindMeasure` `spend`: a test fails if the shortfall is read outside `protect` (a dip just before `from` and just after `to` is ignored, one on the boundary counts), if the smallest instead of the largest shortfall is taken, if a tie does not return the earliest time, or if a candidate ahead at every protected time does not give `spend` null.
- [ ] `behindMeasure` `ages`: a test covers an age reached earlier (negative `lateBy`), equal (0), later, and never (`lateBy` null); an age the reference never reaches has no entry; the start age has no entry; the result is in age order. With tolerance S seconds, a candidate late by exactly S is feasible and late by S+1 is infeasible; with `spend` tolerance R, a shortfall of exactly R is feasible and R+1 is not. A test fails if a never-reached age is treated as feasible, and if ages are skipped outside the `protect` window.
- [ ] `gainOf` of identical curves is 0; for curves that differ it is the mean over all grid times, including times outside `protect` and negative values when the candidate is behind. A test fails if the mean is taken over `protect` only or over the sum.
- [ ] `compareBehind` orders by the three keys in order: a candidate missing an age ranks behind one that reaches every age however small the other lateness; among equal never-reached counts the smaller total lateness over tolerance wins; then the smaller spend over tolerance wins; equal on all three returns 0. Lateness within tolerance does not count, so two candidates late by less than the tolerance compare equal on the lateness key. A test fails if keys are applied in another order or the tolerance is not subtracted.
- [ ] `scoreSearchResult` with a reference: `behind` and `gain` are filled; an infeasible candidate's rejection is `behind` naming the first failing check (ages in age order before spend), with the tolerance it was held to; a candidate failing both an age and the spend check names the age. A candidate that also fails `age` (the template's own deadline) or `stall` is rejected for that kind, not `behind`, and still has `behind` and `gain` filled; an `invalid` candidate has both `null`. Without a reference `behind` and `gain` are `null` and the rest of the breakdown equals its base value.
- [ ] A `gain` template scores `gain − floatPenalty` for an accepted candidate (a test sets the float weight above 0 and checks both terms), has `spendTerms` `[]`, and a reference identical to the candidate's own build gives `gain` 0 and is feasible at tolerance 0.
- [ ] Reference simulation: a test counts simulations (or the `evaluated` count and budget) and shows the reference is simulated once per search, is not in `evaluated` or `candidates`, and does not use up budget (a budget of N still evaluates N candidates).
- [ ] Steering: on a small template whose reference is ahead of every point, `best` is `null`, `leastBehind` is the behind-only candidate `compareBehind` ranks least behind (the lowest index among equals), `leastBehindText` is that candidate's expanded text, and the search moves toward less-behind points: a test where the start point is more behind than a neighbour shows the current point moves to the neighbour (the next move is taken from it), and it fails when `beats` returns false for every rejected candidate as at the base. A behind-only candidate never replaces a holder that is accepted; a candidate rejected for `age`, `stall` or `invalid` never becomes the holder over a behind-only one; an accepted candidate that is also within tolerance sets `best`, `improved` is true only for it, and `leastBehind` still reports the least-behind behind-only candidate when `best` exists.
- [ ] `onCandidate` receives curves for a candidate with a result under a reference and `null` for an `invalid` candidate and without a reference; `onReference` receives the reference curves once and before any `onCandidate`; a one-argument `onCandidate` still works.
- [ ] (respec 1) A `behind` rejection renders as a line beginning `rejected behind` followed by the behind text (`spend -<amount> at <m:ss>`, `age <k> +<s>s`, or `age <k> not reached`), tested through `candidateLine` or whichever exported function prints a rejection (`rejectionText` is not exported at the base); the exported behind-text helper returns `ahead` for a measure with no shortfall and names the first shortfall in age-then-spend order otherwise; `REJECTION_NAMES` has `behind` (`behind the reference`), and a search-table-model test with a `behind` tally shows `behind the reference: <n>`.
- [ ] (respec 1) `npx tsc --noEmit` and the unit suite pass; no existing assertion changes except the added `null` values of the new fields (`behind`, `gain` on breakdowns; `reference`, `leastBehind`, `leastBehindText` on outcomes) in whole-object literals.
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Re-spec 1 - 2027-01-02

- Underspecified: the fixture list omitted `SearchOutcome` literals (`cli-format.test.ts`, `optimize.test.ts` budget-0 case), so the "no assertion changes" criterion was false; spend amount formatting and the `rejectionText` test route were unstated.
- Changed: Scope fixtures now a rule for both literal kinds, formatting line added, criteria 1, 11 and 12 reworded.
- No branch work exists; nothing else changes.
