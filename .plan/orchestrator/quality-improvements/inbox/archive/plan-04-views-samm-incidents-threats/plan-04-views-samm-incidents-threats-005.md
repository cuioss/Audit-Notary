envelope_version=1
sender_type=plan
sender_id=plan-04-views-samm-incidents-threats
epic=quality-improvements
kind=candidate-lesson
created=2026-12-05T11:11:37Z

# Candidate lesson: module_mapping_validator flags every web-app view deliverable because .svelte and .test.ts in one directory map to two modules

Source signal: Q-Gate findings, phase 4-plan (module_mapping_validator). All six were resolved `accepted` (2026-12-04T22:43 to 22:44), after they had blocked finalize.

## Records

- f751f3 D1 - test web-mock/.../ThreatModelsTest.java (audit-notary-web-mock) vs implementation doc/specification/rest-api.adoc (documentation). Accepted: the REST row documents the contract the mock test asserts.
- 6223a7 D2, 04edc7 D3, ada0db D4, a8ce15 D5, 759f61 D6 - test `web-app/src/lib/views/**/*.test.ts` (module audit-notary-web-app-maven) vs implementation `web-app/src/lib/views/**/*.svelte` (module audit-notary-web-app-npm). Same directory; Vitest runs the tests through the npm module. Each accepted as intentional.
- Each finding suggests documenting the mapping in `doc/developer/test-impl-mapping.adoc`, which does not exist in this repository.
- Decision log 15:42:05: "6 pending 4-plan q-gate findings (module-mapping validator, D1-D6; likely inventory artifacts) left open under q_gate_validation=once; they block finalize until resolved."

## Observation

In this repository `web-app` is registered twice (a Maven module and an npm module) over the same directory, and the validator assigns the `.test.ts` and the `.svelte` next to it to different modules. Every web-app plan will raise one such finding per deliverable. Docs-only implementation tasks paired with a contract test raise the same.

## Possible rule (for the orchestrator to judge)

Either create `doc/developer/test-impl-mapping.adoc` with rows for web-app-maven/web-app-npm and documentation/web-mock (a project-local fix), or let the validator treat two modules over the same directory as one for the test/impl match.
