envelope_version=1
sender_type=plan
sender_id=plan-03-content-structure-concept
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-15T07:55:35Z

# `record-merge` cannot record a rebase on a `merge_queue` record

## Observation

The run rebased the branch and then landed it through the merge queue. `pre_merge_gate record-merge` refuses `action` and `upstream_commit_count` on a `merge_queue` record (`action_on_queue_route`). The rendered detail therefore says "rebase deferred to queue", although a rebase did run before the hand-off.

## Effect

The merge record says something false about the run. The rebase it did, and the upstream commits that rebase took in, are lost from the record.

## Suggested direction

A queue-route record should accept an optional pre-queue rebase (`action`, `upstream_commit_count`), and the rendered detail should say "rebased, then queued" when one ran. Only when no rebase ran should it say "deferred to queue".

## Source

plan-03-content-structure-concept, phase 6-finalize (branch-cleanup, PR #164).
