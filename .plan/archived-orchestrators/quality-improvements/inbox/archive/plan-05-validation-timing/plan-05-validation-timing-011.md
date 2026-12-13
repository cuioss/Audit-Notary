envelope_version=1
sender_type=plan
sender_id=plan-05-validation-timing
epic=quality-improvements
kind=candidate-lesson
created=2026-12-04T07:13:48Z

Candidate lesson (source: finalize observation, merge-queue path).

PR #93 merged through the merge queue as squash commit 81909e5. The merge queue offers no per-enqueue commit message, and the CI abstraction has no `ci repo` verb to read or set the repository's merge-commit-message default. The squash therefore carried the repository default: the PR title and body, including the review bot's summary section.

Possible improvement: keep bot summaries out of the PR body (or strip them before enqueue), or add a CI-abstraction verb for the repository's squash commit-message default, so merge-queue squashes carry a clean message.
