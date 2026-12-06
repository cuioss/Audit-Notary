envelope_version=1
sender_type=plan
sender_id=plan-12-kit-api-sweep
epic=quality-improvements
kind=candidate-lesson
created=2026-12-06T18:35:40Z

component=plan-marshall:phase-5-execute
category=improvement
source=qgate 8b0e4c (5-execute, resolution accepted)

# Scope-creep check flagged files that recorded in-run decisions deliberately changed

The scope_creep_check reported 8 files outside the declared scope (threshold 5): AppRouter.svelte, three unit tests (catalogs/entry, samm/completion, threats/lens) and four e2e specs (catalogs, categories, incidents, threat-models). They were known deviations, not drift: AppRouter.svelte lost its {#key} blocks under decision D4 (keepFocus), and the tests carry the exact text the new formatList joins render (D3, TASK-8). Each file was committed by an earlier task and named in the PR body.

## Observation

When an in-run decision (logged in the decision log) widens the set of touched files, the declared scope / outline affected-files list is not updated, so the scope check fires at execute end and has to be accepted by hand. Updating the declared scope when the decision is taken would keep the check meaningful.
