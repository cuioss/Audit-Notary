envelope_version=1
sender_type=plan
sender_id=plan-11-tooltips-and-guidance
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-12T16:08:43Z

## Candidate lesson: outline verification omitted the request's own check commands

- Source: Q-Gate finding bc90da (phase 3-outline, warning, resolved `fixed` via TASK-4/TASK-6 edits)
- File: web-app/package.json
- Signal: signal_qgate_pending_count

### Observation

The clarified request required `npm run lint`, `npm run check` (svelte-check) and `npx vitest run --coverage` to pass, plus
fail-at-base / pass-at-head evidence for the new tests. The outline's deliverables verified only `run test` (module-tests)
and `run lint` (quality-gate). In this repository `npm run lint` runs eslint, stylelint and the text-literal lint, but not
svelte-check and not `test:coverage`, so two required checks had no deliverable backing them.

### Correction applied in-run

The task descriptions of TASK-4 and TASK-6 now require `npm run check`, `npm run lint` and `npm run test:coverage`, and name
where the fail-at-base evidence comes from.

### Possible rule

When a request names concrete check commands, the outline maps every one of them to a deliverable's verification; the web-app
canonical `lint` does not imply `check` or `test:coverage`.
