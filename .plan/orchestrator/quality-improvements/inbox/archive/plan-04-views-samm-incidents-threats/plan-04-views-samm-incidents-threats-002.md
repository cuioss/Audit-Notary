envelope_version=1
sender_type=plan
sender_id=plan-04-views-samm-incidents-threats
epic=quality-improvements
kind=candidate-lesson
created=2026-12-05T11:10:50Z

# Candidate lesson: squash commit on main carries the whole PR page body, including the CodeRabbit summary block

Source signal: automatic-review / branch-cleanup of PR #98 (merged by the merge queue as df79aec).

## Record

`git log -1 --format=%B df79aec` on main: the commit message is the full PR body (Summary, Intent, Changes, Test Plan with unticked boxes, Notes for the reviewer) followed by the block
`<!-- This is an auto-generated comment: release notes by coderabbit.ai -->` ... `## Summary by CodeRabbit` ... `<!-- end of auto-generated comment: release notes by coderabbit.ai -->`,
then the co-author trailers.

Decision log (branch-cleanup, 2026-12-05T10:58:55Z): the merge was routed through `pr merge-queue` (`use_merge_queue=true`); the queue landed df79aec after 343 s.

## Observation (from the dispatcher; the cause is not in the plan records)

The merge queue is externally managed with the SQUASH method and takes no per-enqueue commit message. Per the dispatcher, branch-cleanup's squash-message rule then says to record the limitation and to set the repository's default merge-commit message instead. So the squash message is whatever the repository default produces from the PR page, and bot-edited parts of the PR body (CodeRabbit's release notes, HTML comments, unticked checklist items) land permanently in the history of `main`.

## Possible rule (for the orchestrator to judge)

For a repository that merges through a squash merge queue, check the repository's squash-commit-message default once (title plus body, or title only / commit list) and decide whether the PR body is the commit body. If it is, keep bot-generated summaries out of the PR body (e.g. disable CodeRabbit's release-notes edit of the description, or put it in a comment), because the PR body becomes the commit message.
