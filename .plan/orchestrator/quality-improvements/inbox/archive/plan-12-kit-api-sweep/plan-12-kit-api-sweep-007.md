envelope_version=1
sender_type=plan
sender_id=plan-12-kit-api-sweep
epic=quality-improvements
kind=candidate-lesson
created=2026-12-06T18:35:41Z

component=plan-marshall:phase-5-execute
category=improvement
source=qgate 9c2dcc (5-execute, resolution accepted)

# Review-fix tasks edit files outside the declared scope, and the scope check re-fires

A second scope_creep_check run reported the same 8 files as 8b0e4c plus web-e2e/scripts/run-shards.js (9 files, threshold 5). TASK-13, a review-fix task, edits run-shards.js on purpose so it imports the shard ceiling from helpers/ports.js, as the review asked. It is outside the declared scope only because the outline never listed it.

## Observation

Fix tasks created from PR review comments carry their own file set but do not extend the plan's declared scope, so each review loop produces a new scope-creep finding with the earlier accepted set repeated. The residual set changes (new hash), so the earlier acceptance does not carry over.
