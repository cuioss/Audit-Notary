envelope_version=1
sender_type=plan
sender_id=plan-03-content-structure-concept
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-15T07:55:19Z

# Pre-push build-verdict cannot read a `-Ppre-commit` quality-gate ledger row

## Observation

In this repo the quality gate is the canonical `quality-gate` command (`verify -Ppre-commit`). The pre-push build-verdict tie does not accept that ledger row as a verdict (`build_verdict_no_gate_arm`). After every commit or rebase the run had to start a plain `verify` in addition to the quality gate. Both the force-push and the push also needed the gate stamp set again on the new HEAD.

## Effect

Every HEAD change cost two full Maven builds instead of one. The gate stamp had to be re-set by hand before each push.

## Suggested direction

The pre-push verdict should accept a green `quality-gate` row on the same HEAD as a gate arm, because it runs a superset of `verify`. If not, the pre-push gate should name the canonical it needs, so the run does not find out by being refused.

## Source

plan-03-content-structure-concept, phase 6-finalize (pre-push gate, PR #164).
