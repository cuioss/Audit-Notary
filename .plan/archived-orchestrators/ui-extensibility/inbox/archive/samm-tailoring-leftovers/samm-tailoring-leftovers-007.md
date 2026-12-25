envelope_version=1
sender_type=plan
sender_id=samm-tailoring-leftovers
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-20T16:03:00Z

component=plan-marshall:automatic-review
category=improvement

# CodeRabbit quota refusal after a re-push was accepted because its review was already on record

## Context

Plan samm-tailoring-leftovers, PR #185. After the fix commit 85a16537 was pushed, the second automatic-review firing saw CodeRabbit refuse on quota (account scope). Decision log 15:44:11Z: "refusal recovery ACCEPTED — bot coderabbit refused on quota (account scope) but declares review_complete_after_handling and its finished review is on record (reason=review_on_record_done, pending_findings=0); no window claimed, nothing posted".

## Observation

This worked as designed and matches the project rule (`re_review_on_branch_cleanup: false`: a review of an earlier head counts). It is recorded as a data point, not a defect: a quota refusal after a re-push is expected whenever the bot has reviewed once, and the refusal path should stay non-blocking only while `pending_findings=0` and the earlier review is on record. If CodeRabbit refuses on quota before it has ever reviewed the PR, the plan has to stop and report (AGENTS.md, Git Workflow step 6). That branch was not exercised in this run.

## Possible follow-up

The orchestrator can decide whether this is worth a lesson. One option is a test or a doc line stating both branches of the quota-refusal recovery: review on record, accept; no review on record, stop.
