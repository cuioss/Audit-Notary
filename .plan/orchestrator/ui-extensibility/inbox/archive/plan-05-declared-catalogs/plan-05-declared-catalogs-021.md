envelope_version=1
sender_type=plan
sender_id=plan-05-declared-catalogs
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-15T07:06:57Z

component=plan-marshall:execute-task
category=improvement
confidence=high
source=plan-retrospective (request-result-alignment, chat-history-analysis)

# Track an owed screenshot critique to closure instead of carrying it in prose

## Context

D4 and D5 required the screenshot critique of the Catalogs lens and the pickers (project rule: every web-app look change goes through /audit-notary-design with its screenshot critique). TASK-7's leaf reported it could not capture it ("no browser and no long-running mock/dev server inside a dispatched envelope") and marked it owed. TASK-9's leaf, in the same kind of envelope, started the mock and dev server and captured the pickers at 1440/1024/390 px. The lens list columns, a read-only reading of a reference and a held retired entry were never captured, and the plan merged without them.

## Root cause

The owed critique lived only in hand-back prose and decision-log text. No finding or task state carried it, so nothing gated the PR on it. Leaves also disagreed about whether a dispatched envelope can run the browser.

## Proposed action

When a task's verification criterion cannot be met in the leaf, record it as a pending finding (or keep the task in verification_owed) so the orchestrator must close it or record an explicit waiver before create-pr. State once, in the design skill or the execute-task standard, whether a dispatched leaf may start the mock and dev server for screenshots.

## Evidence

- aspect: request_result_alignment: gap "D4/D5 verification: screenshot critique recorded in the task"
- decision.log 23:50:45Z (TASK-7: critique NOT captured) and 00:11:50Z (TASK-9: captured, three views not captured)
