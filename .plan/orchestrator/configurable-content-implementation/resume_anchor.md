RESTART POINT 2026-12-26: PLAN-01, 02, 03 (#247), 04, 11, 17 and 18 (#263) are landed, analyzed and archived. WS-01 and WS-02 have no open plan.
STATE: PLAN-12 is in review (#265, branch feature/12-catalog-keyword-of-the-library); its row is still staged, because the operator has not said that it runs. Scope 3 (operator, 2026-12-25).
NEXT ACTION: PLAN-05 is emitted; mark it and PLAN-12 running on the operator's word. When PLAN-12 lands, analyze it and emit PLAN-19 only after PLAN-05 has landed as well: PLAN-19 changes over 100 files of the mock and runs alone.
ORDER: PLAN-12, PLAN-05, PLAN-19, PLAN-06, PLAN-07, PLAN-08, PLAN-09, then PLAN-10 and PLAN-13 to PLAN-16; one at a time after PLAN-05, because each changes the web app or the mock.
EMIT FORM: /land-spec <spec path>, without a model and without an effort (operator, 2026-12-25), lane runbook, until further notice. /land-spec reads the spec from main, so the ledger is landed before a plan starts. The ledger pull request carries skip-bot-review.
OPEN FOR THE OPERATOR: who holds the signing key without a path restriction (ADR-0008, Open Points), before part 4 is planned; whether the seven wording minors of PLAN-11's landing are corrected before part 4 is built from that text; whether the verdicts of the check at 087865c8 may be stamped.
NOT STAGED, with what each waits for: the table in epic.md, Queue annotations.
A SECOND orchestrator session may write in the shared ledger worktree: check git status there and commit only your own paths.
