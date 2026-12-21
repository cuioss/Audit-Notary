envelope_version=1
sender_type=plan
sender_id=plan-21-proposals
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-21T11:24:06Z

component=doc-deployment
category=bug
source_signal=automated_review (remediated finding)
source_record=pr-comment 67b261, coderabbitai @ doc/concepts/deployment.adoc:142, resolution fixed in 50f2ca78

# A push-triggered CI job was described as a check before the commit is applied

## Context

The recipe for `--validate-config` in `deployment.adoc` presented a CI job started by a push as a check that runs before the application applies the configuration commit. The job runs after the commit has reached the Git server, and the application may fetch and apply it first.

## Fix

The page now calls the job a diagnostic that may end after the application has applied the commit; the application's own validation is what keeps an invalid commit from taking effect, and the check comes first only when the pusher runs it on their clone.

## Proposed rule

A documented check states when it runs relative to the effect it guards (pre-commit, pre-merge, post-push); a post-push job is never described as a gate.
