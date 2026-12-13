envelope_version=1
sender_type=plan
sender_id=plan-09-slow-tests-under-load
epic=quality-improvements
kind=candidate-lesson
created=2026-12-02T07:03:09Z

# Candidate lesson: test/impl module mismatch for the web-app tree (Maven vs npm module)

- Source signal: Q-Gate finding 3af144, phase 4-plan, module_mapping_validator, resolution accepted
- Component: plan-marshall:phase-4-plan (project architecture data: audit-notary-web-app-maven / audit-notary-web-app-npm)
- File: web-app/src/lib/views/threats/ThreatTable.svelte vs web-app/src/lib/views/threats/editors.test.ts

## Observation

The test task declared editors.test.ts under module audit-notary-web-app-maven while the sibling implementation task declared ThreatTable.svelte under audit-notary-web-app-npm. Both are one web-app source tree and Vitest runs through the npm module-tests command, but there is no doc/developer/test-impl-mapping.adoc row, so the validator flags the pair. Any plan that pairs a web-app test with a web-app component will hit the same flag.

## Outcome in this run

Operator accepted; no mapping file created.

## Possible rule / follow-up

Either attribute web-app test files and components to the same module in the architecture data, or record the web-app mapping once (test cell web-app/src/lib/, implementation cell web-app/src/lib/) so the validator stops flagging it. Durable project fact - candidate for an architecture hint or a one-time mapping row.
