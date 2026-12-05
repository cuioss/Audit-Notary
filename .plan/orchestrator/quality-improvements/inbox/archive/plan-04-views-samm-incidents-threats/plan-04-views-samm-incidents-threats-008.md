envelope_version=1
sender_type=plan
sender_id=plan-04-views-samm-incidents-threats
epic=quality-improvements
kind=candidate-lesson
created=2026-12-05T11:16:21Z

# Count only operator-typed turns in chat extract-signal, not subagent hand-backs

component=plan-marshall:platform-runtime
category=bug
confidence=high

## Context

The retrospective's chat-signal pre-pass for this plan reported `operator_turn_count: 41` and `gate_decision_count: 2` over 2148 raw turns. Read turn by turn, only the opening `/plan-marshall:plan-marshall` command is operator-typed. The other kept `user:` turns are harness-injected subagent hand-backs ("Another Claude session sent a message: <agent-message ...>") and background task notifications, which the harness itself marks as not user input.

## Root cause

The operator-provenance predicate of `chat extract-signal` keys on the `user` role. On the Claude target, subagent hand-backs and task notifications arrive in that role, so they pass as operator signal.

## Proposed action

Exclude turns whose body opens with the subagent hand-back frame (`Another Claude session sent a message` / `<agent-message`) or a `[SYSTEM NOTIFICATION - NOT USER INPUT]` task-notification from `operator_turn_count` and from the kept set (count them under `residual_counts` as `harness_injection`). Add a fixture test with one typed turn plus several hand-backs that expects `operator_turn_count: 1`.

## Evidence

- aspect: chat_history_analysis: operator_turn_count 41, gate_decision_count 2, reduced_bytes 187728, no_signal false; the reviewed turns are hand-backs from agent ids afe383ec..., ad79059c..., aabb9e52..., a0e65185..., a4256576..., a8003a7c..., ab0e87ef..., a6888bf9..., a05b003f..., ab6d6472..., ae6a9faf...
- Effect: `no_signal` can never fire on an orchestrated plan, and the reduced transcript (187KB here) is mostly subagent reports rather than operator signal, so Tier 1 analysis spends its budget on the wrong text.
