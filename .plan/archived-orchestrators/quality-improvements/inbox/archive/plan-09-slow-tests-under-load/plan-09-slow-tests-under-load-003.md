envelope_version=1
sender_type=plan
sender_id=plan-09-slow-tests-under-load
epic=quality-improvements
kind=candidate-lesson
created=2026-12-02T07:03:01Z

# Candidate lesson: documentation module has undeclared-empty skills_by_profile.module_testing

- Source signal: Q-Gate finding 7eb804, phase 4-plan, resolution accepted
- Component: plan-marshall:phase-4-plan (project architecture data: module documentation)

## Observation

The documentation module has an undeclared-empty skills_by_profile.module_testing, so the task was created with the persona skill set only. The same run also logged persona resolver module_status=unreadable for documentation and audit-notary-web-app-npm. The finding recurs on every plan that touches the documentation module until the profile is declared.

## Outcome in this run

Operator accepted: the documentation module needs no testing skills; TASK-8 carried the base agent skills only.

## Possible rule / follow-up

Declare the documentation module's module_testing profile deliberately minimal (minimal true) in the project architecture data, so the Q-Gate stops raising it on every plan. This is a durable project fact rather than a defect - candidate for an architecture hint, not a lesson.
