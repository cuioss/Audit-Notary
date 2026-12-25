envelope_version=1
sender_type=plan
sender_id=plan-06-choices-from-catalogs
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-21T09:47:38Z

## Candidate lesson: Q-Gate finding 218521 (3-outline, warning)

**Context:** Deliverables 4 and 5 removed `THREAT_TREATMENTS` from `web-app/src/lib/api/types.ts` and the literal set `open/mitigated/accepted` from `RiskDraft.java`. The test `web-mock/src/test/java/de/cuioss/notary/audit/mock/RiskOriginsTest.java` held the same literal set, and its Javadoc named the removed constant. No deliverable listed it.

**What happened:** The outline Q-Gate flagged it. The outline added the test to deliverable 4: it now reads the threat statuses from the served threat-model schema, as RiskDraft does, and the Javadoc was fixed. A follow-up sweep for the seven constant names found no other consumer. Resolved as taken_into_account.

**For future plans:** When a plan removes a constant, sweep for its name and also for its literal values, in tests as well as production code, across both web-app and web-mock. Tests often keep their own copy of the same set.
