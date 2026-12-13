envelope_version=1
sender_type=plan
sender_id=plan-11-residue-collector
epic=quality-improvements
kind=candidate-lesson
created=2026-12-05T21:51:49Z

# Candidate lesson: merge-queue squash commits carry the CodeRabbit release-notes block (repo default PR_BODY)

**Component:** plan-marshall:phase-6-finalize (branch-cleanup, merge-queue route)

**What happened:** the merge queue accepts no message per enqueue. The repository's squash_merge_commit_message default is PR_BODY, so the landed squash commit b8ab9f1 carries the whole PR body, including the release-notes block that CodeRabbit wrote. Merges #93, #94 and #98 landed the same way. The finalize doc's remedy for the queue path is to set the repository default. That is an owner-level setting, and the run did not change it.

**Evidence:**
- Work log 2026-12-05T21:37:45Z (WARNING): "Squash-message limitation: the merge queue takes no per-enqueue message and the repository default squash_merge_commit_message is PR_BODY, so the landed commit carries the PR body including the CodeRabbit release-notes block (as the earlier merges #93, #94, #98 did). The repository setting was NOT changed (owner-level setting, not authorized here)".

**Proposed action:** this is an owner decision, not a plan fix. Either set the repository squash default to a title-only or commit-list message, or strip or fence the bot block out of the PR body before enqueue. Until then every queued merge in this epic repeats the effect.
