envelope_version=1
sender_type=plan
sender_id=plan-12-kit-api-sweep
epic=quality-improvements
kind=candidate-lesson
created=2026-12-06T18:35:47Z

component=audit-notary-web-e2e-maven
category=anti-pattern
source=pr-comment 1e5e3e (PR #112, sourcery-ai, web-e2e/tests/helpers/ports.js:79; resolution fixed by TASK-13)

# Code comments asserted Git and Svelte behavior without citing the source checked

New comments described Git linked-worktree metadata and Svelte raw-state proxy behavior without citing the documentation they were checked against. AGENTS.md requires every statement about an external product to cite its source, and the owner had already asked for this on PR #73 (discussion r4743112752), so this is a recurrence.

## Rule

The rule applies to code comments as well as to doc/: when a comment explains why code works around external product behavior, verify the claim and cite the documentation (URL or section) in the comment, or remove the claim.
