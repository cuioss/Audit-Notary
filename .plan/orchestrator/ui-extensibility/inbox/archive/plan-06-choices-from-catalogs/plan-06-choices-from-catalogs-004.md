envelope_version=1
sender_type=plan
sender_id=plan-06-choices-from-catalogs
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-21T09:47:44Z

## Candidate lesson: Q-Gate finding d16c73 (3-outline, warning)

**Context:** ADR-0007 (section "Structure Held in Code at This Decision") lists the `types.ts` constants that PLAN-06 moves. It said `WORKFLOW_STATES` stays in code. This plan removed `WORKFLOW_STATES` and kept `PROTECTION_DIMENSIONS`, so the ADR would have contradicted the code. Deliverable 9 did not list the ADR.

**What happened:** The outline Q-Gate flagged it. ADR-0007 was added to deliverable 9 and updated in place: the PLAN-06 row and the stays-in-code sentence now match what was done. Resolved as taken_into_account.

**For future plans:** ADRs are living documents in this project. When a plan departs from what an ADR or its staged spec predicts, add the ADR to the documentation deliverable. Do not leave it for the pull request description.
