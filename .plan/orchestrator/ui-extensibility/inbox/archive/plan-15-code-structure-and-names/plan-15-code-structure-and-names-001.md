envelope_version=1
sender_type=plan
sender_id=plan-15-code-structure-and-names
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-11T18:03:49Z

## Context

Plan plan-15-code-structure-and-names (epic ui-extensibility), phase 5-execute. The scope-creep check
(`plan-marshall:phase-5-execute:scope_creep_check`, rule `scope_creep_warning`) fired three times in one run:
findings 762059 (17 files outside the declared scope), 09abee (23 files) and 0dd4a8 (26 files), each with
threshold 5. All three were accepted.

## What happened

The residual files were the web-mock configuration fixtures (`web-mock/src/main/resources/scenarios/data/admin-configuration-*.json`),
the concept and specification pages (`doc/concepts/authentication-and-identity.adoc`, `doc/concepts/data-protection-and-repository-layout.adoc`,
`doc/concepts/deployment.adoc`, `doc/specification/authentication.adoc`, `doc/use-cases/02-documents.adoc`) and the web-app view
(`web-app/src/lib/views/configuration/CategoryOverview.svelte` and its test). They were changed on purpose by the PR 135
review-fix tasks (11-14, 15-20, 19-30, 23) and by an owner-approved scope extension to the web-app view. The declared
footprint was never widened after that approval, so every later check re-reported the same residual set and each needed a
manual acceptance (the third acceptance says "same residual set as 09abee").

## Candidate lesson

When the operator approves a scope extension or review-fix tasks add files mid-run, update the plan's declared footprint at
that point, so the scope-creep check does not re-fire on a residual set that has already been accepted. Alternatively the
check could suppress a residual set identical to (or a subset of) an already accepted one.

## Signal

signal_qgate_pending_count (3 of the 4 counted findings).
