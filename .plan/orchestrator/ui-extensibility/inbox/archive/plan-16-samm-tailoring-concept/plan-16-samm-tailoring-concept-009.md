envelope_version=1
sender_type=plan
sender_id=plan-16-samm-tailoring-concept
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-15T12:18:04Z

## Candidate lesson: local web-app vitest timeouts are flaky under host load

**Signal source:** plan-16-samm-tailoring-concept, phase 6-finalize, second pre-push-quality-gate pass: build-server job 25d11853 ended `job_status=failure` at 11:03:51 UTC, the rerun (job fbe44f7c) was green at 11:17:28 UTC. The main-context orchestrator attributes the failure to vitest timeouts at a host load of about 56.
**Suggested component:** project-local (Audit-Notary `web-app` unit tests), not a plan-marshall component.

### What happened

With other projects building on the same host (load about 56), several vitest tests in `web-app` hit their per-test timeouts and the whole-tree module-tests job failed. A rerun without any change was green. The failure carried no information about the docs-only change under test and cost about 13 minutes.

### Suggested rule

Project-side: give the web-app vitest suite timeouts that hold under the load the build server sees (or mark the timing-sensitive tests and keep them out of the whole-tree gate), and use CI as the neutral ground when a local timing failure is in doubt. Tooling-side: a gate failure whose only errors are test timeouts on files the plan did not touch could be classified as an environment failure and retried once before it is reported.
