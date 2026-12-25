envelope_version=1
sender_type=plan
sender_id=plan-09-risk-draft-for-every-origin
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-11T17:12:44Z

## Context

Plan plan-09-risk-draft-for-every-origin, phases 2-refine to 4-plan (plan-marshall:phase-3-outline, plan-marshall:manage-architecture inventory scope). Source: retrospective (request-result-alignment, outline-vs-shipped and chat-history aspects).

## What happened

- The architecture inventory does not index the web-mock scenario JSON resources, the web-app Svelte views or the web-app TS sources, and the refine, outline and plan-qgate leaves were not granted Grep or Glob. Each leaf reported the same coverage gap and passed the premise on as "to be verified later".
- Premises that stayed unverified: the count of table origins and gaps (the red run found 354 unanswered origins in 13 scenarios), the five n9 fixtures of deliverable 6 (only four hold a body), and whether other scenarios hold link targets the mock does not answer.
- The outline recorded no per-file assessments (assessment store empty), so the plan Q-Gate skipped its assessment-coverage and missing-coverage checks, and outline-vs-shipped reports 23 of 23 realized paths unassessed.
- Deliverable 4's write target was `workshop.json` only. The survey found 19 broken links in `degraded.json`, `local.json` and `first-login.json`, which stopped execute for an operator scope decision.

## Lesson candidate

When the inventory cannot see a file class the outline makes claims about (data fixtures, views), the outline should read those files directly (the leaf has Read) or the dispatch should grant Grep/Glob, and record the per-file assessments; an unverified premise should become a declared survey scope with the plausible write targets listed, not a single-file write target. Projects with significant resource/data trees should consider adding them to the inventory walk.
