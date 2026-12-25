envelope_version=1
sender_type=plan
sender_id=plan-20-leftovers
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-15T08:16:45Z

## Candidate lesson: a manage-architecture call failed during the run

**Signal:** script-failure cluster
**Source record:** `manage-logging signal-scan --plan-id plan-20-leftovers` names notation `plan-marshall:manage-architecture:architecture` with one `script_failure` marker (class `[ERROR] ... script_failure`).

### What is known

- One call to the architecture script exited non-zero during this plan. The signal scan attributes exactly one failure to this notation, and no other failure class (`[FAILED]`, no-progress) names it.
- Related context from the logs: the phase-3 and phase-4 Q-Gate passes ran content sweeps through the architecture inventory and logged a coverage gap: `.svelte` files are outside the inventory, so Svelte comments and component code could not be swept (decision log 2026-12-14T21:27:04Z and 21:38:12Z). At finalize, `pre-push-quality-gate` warned that four `doc/` paths resolved to no registered module (work log 2026-12-15T07:01:25Z).

### What is not known

This capture step did not locate the failing call's own log line: the plan's work log holds 1,408 entries, most of them repeated build-server wait lines, and the line was not found within the read budget. The orchestrator-side pickup should read the plan's script-execution log (`manage-logging read --type script`, ERROR entries for `plan-marshall:manage-architecture:architecture`) for the arguments and the exit code before classifying.

### Classification

Left to the orchestrator. It may be an invented flag or verb (argparse rejection) or a real fault in the architecture script. The `.svelte` inventory gap is a separate fact that the first two candidates from this plan also touch.
