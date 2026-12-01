# SGS-226 spec gate (2)

Read at origin/main plus SGS-225's ticket (not integrated). ticket-lint: no errors; one warning (line 96, the docs criterion), which is acceptable because it is a doc-text criterion a reviewer may confirm.

Checked and fine: grounded names (`validBuildName`, `name-form.tsx`, `entryLabel`, `myBuildsAvailable`, `blockStorageWrites`, `gatedTest`, the ARCHITECTURE.md "AoE4 name form" row and its "no other module defines a name form" sentence all exist as quoted); design contracts and owner answer O3 and Q7/Q14 agree with the body; no open questions; Risk standard fits (LOC estimate 250, not over 250; no criticalPaths symbol touched); docs list names the stale statements; Unverified assumptions covers the happy path; no rule exceptions added; no input validation at a trust boundary added.

## Notes

- Scope's `my-sets-unavailable` notice is a new test id with no stated place. Implementer will follow `my-builds-unavailable` in `save-build.tsx`; consider naming that.
- The 412 criterion does not assert the stored My sets entry after the reload (Scope says `upsertMySet` stores the loaded name and revision). Covered in gap 1.
- Estimate sits exactly at the 250-line high-risk trigger; if the page part grows, Risk becomes high.

## Spec gaps

- Acceptance criteria - Scope states behaviors that no criterion tests: (a) a set save in flight is aborted and its answer dropped by a later choice or unmount, and the form closes when the active entry or open set changes; (b) opening one set form closes the other while the Save as copy and Rename forms stay open; (c) New set with no named build to offer says so and Save stays disabled; (d) a set created but failing to open shows the open flow's set failure message and the set stays in My sets; (e) the 412 reload stores the loaded name and revision in My sets, and the 412/401/403 message in `set-form-error` outside the closed form goes away on the next set form open, member switch, set choice or set close; (f) 401 is handled as 403 is, and the `new-set`/`edit-set` buttons are disabled while a load or save is in flight - an implementer can skip any of these and still meet every listed criterion - add a criterion (spec, or unit where pure) per case stating the observable outcome. Fix: append one criterion for each of (a) to (f) naming the case Scope already states. [mechanical]
- Acceptance criteria - the open function's new optional preferred-active-member parameter (Scope: used only when that member loaded, else the first loaded member) has no unit criterion; only the browser spec covers "active member stays active / first loaded when removed" - add a unit criterion that the open function returns the preferred member as active when it loaded, and the first loaded member when the preferred one is unavailable or absent, failing if the preferred member is ignored or chosen while unavailable. Fix: add that criterion for the case Scope already states. [mechanical]

## Verdict
verdict: NEEDS_SPEC
gaps: 2 owner=0 mechanical=2
