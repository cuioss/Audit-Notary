envelope_version=1
sender_type=plan
sender_id=plan-02-logic-modules
epic=quality-improvements
kind=candidate-lesson
created=2026-12-03T06:46:44Z

# Candidate lesson: the manifest had no verify step for a deliverable whose verification is the e2e canonical

Source: plan-retrospective (chat-history, execution-context-dispatch-audit), components
`plan-marshall:manage-execution-manifest` and `plan-marshall:phase-5-execute`.

## Observation

Deliverable 7 declares its verification as the e2e canonical
(`build-maven:maven run --command-args "verify -Pe2e -pl web-e2e -am" --canonical e2e`), but the composed
`phase_5.verification_steps` held only `verify:quality-gate`, `verify:module-tests` and `verify:coverage`. The leaves then
handed back step ids the manifest never composed: TASK-3 returned `verify:compile`, TASK-13 returned `verify:e2e`. Both
leaves warned that under rule B7 a hand-back naming an uncomposed id exempts nothing, so the orchestrator had to classify
the returns by hand. `firing_comparison` later shows execution-log rows `verify:verify` and others with no paired
dispatch boundary. The compose log also says why compile/test-compile were not routed: "orchestrator-tier build verb
'test-compile' ... is a canonical build command with no phase-5 verify gate; kept with the task".

## Candidate rule

When a deliverable's own verification command resolves to a canonical with no phase-5 verify gate (e2e here), the
composer should either add a matching `verify:{canonical}` step or give the leaf a sanctioned hand-back id for a
task-owned build, so a prescribed hand-back is never an uncomposed id.
