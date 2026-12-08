# Triage research 3 (frame depth)

Source: the last two bullets of BACKLOG.md. Nothing filed. No repo files read beyond the backlog text, so cited lines are the backlog's claims (unverified). `decided.sh` not called: neither item's `blocks` names a ticket or milestone id.

## Item 1

question: Unused import in the build-order test file: fix as a standalone chore?
kind: decision
blocks: backlog
options: A) Standalone bug: fix as a bug ticket | B) Standalone chore: delete the import, nothing visible changes | C) Debug, cause unknown: investigate first | D) Milestone: plan as a larger piece | E) Docs: documentation change only | F) Drop: leave the import and forget it
recommendation: B: it is one unused import in a test file; no user or owner sees any change. Priority low.
priority: low

Body:
You decide whether a one-line cleanup is worth a PR to review; nothing else waits on it.
- The AoE4 build-order set-open test file imports a text-format helper it never uses (components/apps/aoe4-build-order/set-open.test.ts, line 6). Already on main; found in an earlier ticket's review.
- Nothing visible changes either way. Backlog priority: low.

## Item 2

question: AoE4 results column overflows by 6 px at 1200 and 1280 px: fix as a standalone bug?
kind: decision
blocks: backlog
options: A) Standalone bug: fix the overflow in its own ticket and PR | B) Standalone chore: tidy only, nothing visible changes | C) Debug, cause unknown: investigate before fixing | D) Milestone: plan as a larger layout piece | E) Docs: documentation change only | F) Drop: accept the horizontal scroll
recommendation: A: you see a horizontal scrollbar on the default page at common laptop widths, and the cause is plain (a 540 px minimum width in a 534 px column). Priority medium.
priority: standard

Body:
You decide whether a visible layout defect is worth a PR now; nothing else waits on it.
- The results column has a minimum width of 540 px but its column is 534 px at 1200 and 1280 px, so the default page scrolls sideways by 6 px (results.module.css, line 6). It fits at 1800 px.
- It appeared once the Key results table began showing without a pin. Backlog priority: medium.
- Fix is small: lower the minimum width or widen the column.

## Summary
- Item 1: recommend B (chore), priority low.
- Item 2: recommend A (bug), priority medium (board priority standard).
