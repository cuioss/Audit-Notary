envelope_version=1
sender_type=plan
sender_id=asciidoc-preview-tables
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-10T13:29:29Z

# Candidate lesson: Wait on a running build-server job inside the leaf instead of handing back

- Source: plan-retrospective (asciidoc-preview-tables), aspects plan_efficiency, logging_gap_analysis, chat_history_analysis
- Component: `plan-marshall:build-server-client`
- Category: improvement
- Confidence: high

## Context

Phase 5 spent 16h30m wall clock over 4 closes for 25m of worked time in total across the plan. Seven of the eight
execute dispatches ended in `verification_handback`: each per-task build (quality gate, module-tests) submitted to
marshalld came back `status: running` or `queued` after the 300s wrapper limit, so the leaf returned and the
orchestrator re-attached. Separately, the host moved result-bearing Bash calls to the background after 180s although
the leaves passed explicit 240000-300000ms timeouts (npm lint, quality gate, module-tests, coverage,
`ci pr wait-for-comments`).

## Root cause

The build-consumption wrapper's 300s poll bound and the host's 180s background move are both shorter than the
per-task builds of this project (quality gate around 550s), so a `per_task` build almost never returns a verdict
inside one leaf call.

## Proposed action

Let the leaf re-poll the same job id with a bounded loop of `wait` calls up to the resolved `bash_timeout_seconds`
before returning `verification_handback`, and keep each single call under the host's background threshold. Record a
hand-back only when the resolved budget is truly exhausted.

## Evidence

- logging_gap_analysis: 5-execute termination causes 7 verification_handback, 1 voluntary_checkpoint
- plan_efficiency: wall 22h33m vs worked 25m30s; 5-execute carried 59% of tokens
- chat_history_analysis: TASK-3 leaf "module-tests ... came back status: running with job_status queued after 300s"; automatic-review leaves "moved to the background by the host after 180s"
