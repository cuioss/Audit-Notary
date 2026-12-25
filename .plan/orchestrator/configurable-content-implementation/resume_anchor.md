RESTART POINT 2026-12-25: PLAN-01 (#239), PLAN-02 (#238), PLAN-04 (#246), PLAN-11 (#252) and PLAN-17 (#256) are landed, analyzed and archived.
STATE: PLAN-03 (branch feature/03-incidents-follow-the-contract, #247) runs, open. Eleven plans are staged. Scope 3 (operator, 2026-12-25), two free slots and nothing that may use them: PLAN-05 depends on PLAN-03, PLAN-12 changes the mock's data beside it.
NEXT ACTION: analyze PLAN-03 when it lands, then emit PLAN-05. Before PLAN-12, PLAN-06 or PLAN-10 is emitted, read its spec against the library's new form of links (epic.md, Watches, the library's #236).
EMIT FORM: /land-spec <spec path>, without a model and without an effort (operator, 2026-12-25), lane runbook, until further notice. /land-spec reads the spec from main, so the ledger is landed before a plan starts. The ledger pull request carries skip-bot-review.
HANDLE-OPEN 2026-12-25 is complete: eight items decided by the orchestrator, six by the operator (epic.md, Decisions).
FOLLOW-UPS of handle-open are written and staged (operator, 2026-12-25): deliverable 6 in PLAN-05 and in PLAN-08; PLAN-11 (documents), PLAN-12 (the library's keyword), PLAN-13 to PLAN-16 (SAMM tailoring, after PLAN-08).
The ledger landed with #250; PLAN-05 and PLAN-08 with their sixth deliverable and PLAN-11 to PLAN-16 are on main.
OPEN FOR THE OPERATOR (epic.md, Watches): the missing texts of the violation codes into PLAN-07 and KIND_REQUIRED into PLAN-09; a small plan for what the library's #236 changes; the web tests near their limit.
NOT STAGED, with what each waits for: the table in epic.md, Queue annotations.
A SECOND orchestrator session may write in the shared ledger worktree: check git status there and commit only your own paths.
