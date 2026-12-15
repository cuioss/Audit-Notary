envelope_version=1
sender_type=plan
sender_id=incident-report-content-language
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-15T15:24:47Z

## Candidate lesson: script_failure cluster on plan-marshall:manage-architecture:architecture

- Source: signal-scan of plan incident-report-content-language (signal 3): 3 distinct failing notations, 4 `[ERROR] ... script_failure` work-log lines in total.
- Notation: plan-marshall:manage-architecture:architecture

## Observation

At least one call of plan-marshall:manage-architecture:architecture exited non-zero during the run. Related context in the same run: phase 4-plan logged "Persona resolver module_status=unreadable for modules documentation and audit-notary-web-app-npm", which points at the per-module architecture data for those two modules. The individual failure line was not extracted here; the orchestrator can read it from the plan work log by the notation.

## For classification

Check whether the failure was an invented or mis-positioned flag of an architecture verb (agent-side anti-pattern) or a real defect in the architecture data for the documentation and audit-notary-web-app-npm modules (project-side, possibly a stale or missing derived/enriched file).
