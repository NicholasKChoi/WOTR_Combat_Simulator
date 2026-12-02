# Tech-lead report: batch SGS-226-SGS-226

Decision: no blockers, no untested hotspots. Opened one draft PR.

- #236 https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/236, base `main`, new, head `cd60ee3311bc6dc8f3f409847c29eaaa6769be4f`.

## Merge risk
**medium** - public page behavior changes and the new form writes set records through the existing set routes and the edit key into browser storage; it touches no `criticalPaths` symbol, and a revert removes the form (sets already created stay on the server).

## Review focus
- `pages/apps/aoe4-build-order.tsx:524-553` - an edit that gets a 412, 401 or 403 could leave a stale revision or a usable Edit set for a set the browser no longer owns - pinned by `acceptance/aoe4-build-sets.spec.ts`: "a 412 shows the message, closes the form, reloads the changed set, stores its name and revision, and the next save succeeds" and "a write refused with 401/403 ... marks the set shared" (mutation-checked in implementer report 11).
- `pages/apps/aoe4-build-order.tsx:490-522` - duplicate POST or reply applied after leaving during an in-flight save - pinned by `acceptance/aoe4-build-sets.spec.ts`: "a held create disables Save and a second activation sends no second POST" and "a held {create,edit} disables new-set, edit-set, the select and the picker, and leaving aborts the request".

## Reviewed
`origin/main...cd60ee3` (9 commits), 11 files, +1197/-35 (production source +401/-31 excluding acceptance spec, unit tests and docs). Invariants A1-A3 not touched. Open questions: none. Edit key handling reuses the existing My sets localStorage pattern; no secrets in logs.

## Notes
- Non-blocking: none.

## Verdict
verdict: OPENED
pr: SGS-226 236 cd60ee3311bc6dc8f3f409847c29eaaa6769be4f new
