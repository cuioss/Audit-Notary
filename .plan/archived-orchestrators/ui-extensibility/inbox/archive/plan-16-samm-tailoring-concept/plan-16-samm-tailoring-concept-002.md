envelope_version=1
sender_type=plan
sender_id=plan-16-samm-tailoring-concept
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-15T12:17:10Z

## Candidate lesson: parse_row_scope cannot read `verify -Ppre-commit` gate rows, so the build-verdict tie refuses a green quality gate

**Signal source:** plan-16-samm-tailoring-concept, phase 6-finalize, step `default:pre-push-quality-gate`, work-log WARNING 09:51:01 UTC.
**Suggested component:** `plan-marshall:manage-status` (`mark-step-done` build-verdict tie, `_freshness_crosscheck.parse_row_scope`).

### What happened

`mark-step-done --step pre-push-quality-gate` refused with `build_verdict_no_gate_arm`. The green quality-gate rows carried `command_args 'verify -Ppre-commit'` (the project's canonical quality-gate command); `_freshness_crosscheck.parse_row_scope` returns `None` for the unknown flag `-Ppre-commit`, so the arm was unreadable. Rather than mint an operator override, the run executed the whole-tree `verify` canonical (a `BUILD_GATE_ARMS` member) on the same clean tree only to record a readable gate row: one extra whole-tree build of about 6 minutes per pass.

### Suggested rule

`parse_row_scope` should accept the profile flag (`-P<profile>`) of a resolved canonical command, or the tie should match rows by `canonical` name (`quality-gate`) rather than by parsing `command_args`. A canonical the project itself declares must never be unreadable to the verdict tie.
