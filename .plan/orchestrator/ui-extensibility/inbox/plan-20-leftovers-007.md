envelope_version=1
sender_type=plan
sender_id=plan-20-leftovers
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-15T08:21:15Z

## Context

Retrospective of plan-20-leftovers (component: plan-marshall:workflow-integration-git, commit verb; consumer phase-5-execute). Each deliverable was committed on its own: 357ba1e, 46797e3, 6bf9d31, 63e7a0b, 8d929ff. The executor leaf used plain `git add` / `git commit -F` instead of the gate-bearing commit verb. It gave this reason: the verb takes no paths, so it could not be sure each deliverable's files would stay in their own commit.

## Observation

The leaf says each commit still got its own change-ledger row, and the 5-execute end-marker gate passed on both closes. The recording therefore held this time. Even so, the sanctioned verb cannot do the per-deliverable commit the execute workflow asks for, so a leaf that follows the workflow has to leave the verb to do it. The work log does not show which path produced a commit; only the leaf's hand-back says so.

## Proposal

Category: improvement. Give the commit verb a path or deliverable scope (for example a repeatable `--path` or `--deliverable`), so that a per-deliverable commit goes through the gate. Log which path produced each commit.
