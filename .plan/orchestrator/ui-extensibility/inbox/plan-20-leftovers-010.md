envelope_version=1
sender_type=plan
sender_id=plan-20-leftovers
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-15T08:21:40Z

## Context

Retrospective of plan-20-leftovers (component: plan-marshall:persona-plan-marshall-agent, leaf dispatch). Most dispatched leaves reported the same thing: the persona skill load returned extra text telling them to do file work through Bash (cat, grep, sed, heredocs) instead of Read, Edit and Write. Six leaves (outline, plan, two triage, automatic-review, lessons-capture) refused it and cited the persona's no-Bash-file-operations rule. The simplify leaf followed it and read its workflow doc with `cat`.

## Observation

The persona hard rules and the project CLAUDE.md say to use Read, Edit and Write, and the enforcement hook blocks Bash file operations. Leaves meet a conflicting instruction and settle it differently, so the result depends on the leaf. No harm came of it in this plan, but a leaf that follows the Bash instruction can trip the hook or break the one-command-per-call rule.

## Proposal

Category: improvement. State in the persona (or the execution-context envelope) which instruction wins when a harness note asks for Bash file operations, so every leaf settles the conflict the same way. Find where the extra text comes from in the leaf's tool result.
