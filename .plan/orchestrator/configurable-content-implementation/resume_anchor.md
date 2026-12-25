RESTART POINT 2026-12-25: PLAN-01 (#239) and PLAN-02 (#238) and PLAN-04 are landed and archived; PLAN-03 is running. Java 27 is back in CI (#245).
STATE: PLAN-04 (#246, fd41d6e1) is landed, analyzed and archived. PLAN-03 (branch feature/03-incidents-follow-the-contract, #247) runs, open and reviewed by CodeRabbit. PLAN-11 runs since 2026-12-25 (operator). PLAN-17 is staged for a third slot (scope 3 since 2026-12-25, operator); eleven more plans are staged and each waits for PLAN-03.
NEXT ACTION: PLAN-17 is emitted; its row stays staged until the operator says that it runs. Analyze PLAN-03, PLAN-11 and PLAN-17 as each lands. Emit PLAN-05 when both have landed: it depends on PLAN-03 and shares rest-api.adoc with PLAN-11 and PLAN-17.
EMIT FORM: /land-spec <spec path>, without a model and without an effort (operator, 2026-12-25), lane runbook, until further notice. /land-spec reads the spec from main, so the ledger is landed before a plan starts. The ledger pull request carries skip-bot-review.
HANDLE-OPEN 2026-12-25 is complete: eight items decided by the orchestrator, six by the operator (epic.md, Decisions).
FOLLOW-UPS of handle-open are written and staged (operator, 2026-12-25): deliverable 6 in PLAN-05 and in PLAN-08; PLAN-11 (documents), PLAN-12 (the library's keyword), PLAN-13 to PLAN-16 (SAMM tailoring, after PLAN-08).
The ledger landed with #250; PLAN-05 and PLAN-08 with their sixth deliverable and PLAN-11 to PLAN-16 are on main.
OPEN FOR THE OPERATOR: whether the missing texts of the violation codes go into PLAN-07 and KIND_REQUIRED into PLAN-09 (epic.md, Watches).
NOT STAGED, with what each waits for: the table in epic.md, Queue annotations.
A SECOND orchestrator session may write in the shared ledger worktree: check git status there and commit only your own paths.
