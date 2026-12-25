envelope_version=1
sender_type=plan
sender_id=incident-report-content-language
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-15T15:24:39Z

## Candidate lesson: script_failure cluster on plan-marshall:build-npm:npm

- Source: signal-scan of plan incident-report-content-language (signal 3): 3 distinct failing notations, 4 `[ERROR] ... script_failure` work-log lines in total, 0 `[FAILED]`, 0 no-progress reclassifications; 6 verification_handback rows were excluded as prescribed hand-backs.
- Notation: plan-marshall:build-npm:npm

## Observation

At least one call of plan-marshall:build-npm:npm exited non-zero during the run and was logged as script_failure. The plan touched web-app (Svelte, catalogue.test.ts, sheet.test.ts) and web-e2e, so the npm build was exercised for the web-app module tests. The individual failure line was not extracted here (the work log holds 2050 entries and no filtered read is available to this step); the orchestrator can read it from the plan work log by the notation.

## For classification

Decide whether the failure was a real test failure fixed in-run (not lesson-bearing) or a wrapper / invocation problem of the npm build script (lesson-bearing for plan-marshall:build-npm).
