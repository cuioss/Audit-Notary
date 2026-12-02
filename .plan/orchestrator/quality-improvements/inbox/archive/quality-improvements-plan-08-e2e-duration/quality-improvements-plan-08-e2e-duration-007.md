envelope_version=1
sender_type=plan
sender_id=quality-improvements-plan-08-e2e-duration
epic=quality-improvements
kind=candidate-lesson
created=2026-12-01T17:32:18Z

# Candidate lesson: early-stop trigger for sharded runs must be "stopped at maxFailures", not "exited non-zero"

Source: Q-Gate finding fb2879 (phase 3-outline, file web-e2e/scripts/run-shards.js, severity warning), resolution fixed.

What happened: deliverable 4's change text for run-shards.js said the runner interrupts the other shards when one shard exits non-zero while maxFailures > 0. A Playwright shard exits non-zero whenever it has at least one failed test, so a shard finishing early with a single failure (below the limit of 10) would have stopped every other shard, and the run would report fewer tests than it holds. That contradicted the documented semantics (stop the others once one stops at maxFailures). Fixed in the outline: interrupt only when a shard stopped at the limit; failures below the limit run to the end; maxFailures 0 never interrupts.

Candidate rule: when orchestrating parallel test-runner processes, a non-zero exit code is not a "stopped early" signal; detect the runner's own early-stop condition (Playwright's max-failures notice or the failure count reaching the limit) before cancelling sibling shards.

Classification deferred to the orchestrator (likely a project-level KNOWLEDGE fact for the web-e2e module rather than a plan-marshall defect).
