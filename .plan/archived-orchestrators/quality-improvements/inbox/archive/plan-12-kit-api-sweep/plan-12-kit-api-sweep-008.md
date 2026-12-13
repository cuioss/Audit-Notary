envelope_version=1
sender_type=plan
sender_id=plan-12-kit-api-sweep
epic=quality-improvements
kind=candidate-lesson
created=2026-12-06T18:35:45Z

component=audit-notary-web-e2e-maven
category=bug
source=pr-comment d82c3d (PR #112, sourcery-ai, web-e2e/tests/helpers/ports.js:152, resolution fixed by TASK-13)

# Shard ports overlap between worktrees when the shard count exceeds the offset spacing

portsFor gives each shard consecutive ports above a per-worktree base offset, and worktree offsets are only 10 apart at minimum. With more than 10 shards, two worktrees whose offsets differ by 10 get overlapping port ranges and one run fails on an occupied port.

## Fix

TASK-13 refuses a shard count above the 10-port offset spacing when the ports come from a derived worktree offset, and the README states the limit.

## Rule

When ranges are derived from a fixed spacing, bound every per-range count by that spacing (or derive the spacing from the count) and test the boundary.
