# SGS-270 review 8 (delta, text-only rework)

Tip reviewed: c02a0a894037979c38802e1b76faaa431909d143. Delta `664fa5d..c02a0a8` touches only `docs/aoe4-build-order.md` and `lib/aoe4-build-order/README.md`.

## Required fixes from review 6
- docs/aoe4-build-order.md:603 rule 4: landed verbatim (re-wrapped only). True per `effects.ts:68-70` (`overlaid` covers an overlay row or `goldenAge.boostedBy`).
- docs/aoe4-build-order.md:610 age-up paragraph: landed verbatim. True per the same clause; `rules/abbasid.json` boostedBy is administration-wing.
- lib/aoe4-build-order/README.md:79: split into two bullets, as dictated.
- docs/aoe4-build-order.md:124 hand-value labels: landed verbatim. True per `data-schema.ts:11,104-113` (`goldenAge` carries one source/unverified pair on the object).

Facts that had to survive (HandValue and overlay-row labels, the unverified list, the sheep/deer/boar and English/Abbasid confirmed values, the admiralty note wording, the economic/military/culture `hitpoints` note) are all still present. The delta changes nothing else.

## Blocking findings
None.

Acceptance criteria, invariants and bot: unchanged from review 6; the delta is Markdown only and touches no code or test (mutation record hash unchanged per implementer report 7).

## Verdict
verdict: APPROVE
tip: c02a0a894037979c38802e1b76faaa431909d143
