envelope_version=1
sender_type=plan
sender_id=asciidoc-preview-tables
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-10T13:29:38Z

# Candidate lesson: Exclude subagent hand-back messages from the operator-turn count

- Source: plan-retrospective (asciidoc-preview-tables), aspect chat_history_analysis (extract-chat-signal pre-pass)
- Component: `plan-marshall:platform-runtime`
- Category: bug
- Confidence: high

## Context

`chat extract-signal` for session 5a90764d reported `operator_turn_count: 38` and kept 38 raw turns. Nearly all of
them are harness-delivered `<agent-message>` subagent hand-backs ("Another Claude session sent a message: ...
[Subagent hand-back]"); the operator actually typed only the start command and a few `continue` prompts, plus one
gate answer. The reduced transcript is therefore about 162 KB of subagent reports, and the operator signal it is
meant to isolate is diluted.

## Root cause

The operator-provenance predicate treats every `user`-role turn as operator-authored; hand-back messages arrive in
the user role but carry the harness's explicit "this was not typed by your user" frame.

## Proposed action

Classify `user`-role turns that carry the subagent hand-back frame (or `<agent-message>` envelope) as non-operator,
count them separately (for example `subagent_handback_count`), and drop or summarise them in the reduction.

## Evidence

- chat-signal pre-pass: operator_turn_count 38, gate_decision_count 1, reduced_bytes 162521, raw_turn_count 2054
- chat_history_analysis: kept turns are subagent hand-backs except the command start and `continue` prompts
