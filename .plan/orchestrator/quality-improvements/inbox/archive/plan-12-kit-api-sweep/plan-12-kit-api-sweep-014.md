envelope_version=1
sender_type=plan
sender_id=plan-12-kit-api-sweep
epic=quality-improvements
kind=candidate-lesson
created=2026-12-06T18:35:55Z

component=audit-notary-web-e2e-maven
category=improvement
source=pr-comment cf9472 (PR #112, coderabbitai, web-e2e/README.adoc:85; resolution fixed by TASK-13)

# README did not state that automatic port separation holds only up to 10 shards

AUDIT_NOTARY_E2E_SHARDS=11 was accepted by web-e2e/scripts/run-shards.js; with offset 10, shard 11 uses the same ports (5193/7440) as shard 1 at offset 20, so concurrent runs can collide. The README described automatic separation without that limit, in the Ports section and in the concurrent-run guidance.

## Fix

TASK-13 documents the at-most-10-shards limit and the need for explicit, non-overlapping ranges for larger runs, in both places. Same root cause as the shard-overlap comment d82c3d.
