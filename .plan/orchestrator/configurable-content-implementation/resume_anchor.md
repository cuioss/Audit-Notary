RESTART POINT 2026-12-25: PLAN-01 (#239), PLAN-02 (#238), PLAN-04 (#246), PLAN-11 (#252) and PLAN-17 (#256) are landed, analyzed and archived. The corpus is cleaned up and epic.md is condensed (history.md holds the verbatim record).
STATE: PLAN-03 (branch feature/03-incidents-follow-the-contract, #247) runs: open, checks green, its run waits for its last local gate and then queues the merge itself. PLAN-18 and PLAN-19 are new; thirteen plans are staged. Scope 3 (operator, 2026-12-25).
NEXT ACTION: PLAN-18 is emitted and runs beside PLAN-03; mark it running on the operator's word. When PLAN-03 lands: analyze it, land the ledger, emit PLAN-05.
ORDER: PLAN-05, PLAN-12, PLAN-19, PLAN-06, PLAN-07, PLAN-08, PLAN-09, then PLAN-10 and PLAN-13 to PLAN-16; one at a time, because each changes the web app or the mock. PLAN-18 runs beside any of them except PLAN-06.
EMIT FORM: /land-spec <spec path>, without a model and without an effort (operator, 2026-12-25), lane runbook, until further notice. /land-spec reads the spec from main, so the ledger is landed before a plan starts. The ledger pull request carries skip-bot-review.
OPEN FOR THE OPERATOR: who holds the signing key without a path restriction (ADR-0008, Open Points), before part 4 is planned; whether the seven wording minors of PLAN-11's landing are corrected before part 4 is built from that text.
NOT STAGED, with what each waits for: the table in epic.md, Queue annotations.
A SECOND orchestrator session may write in the shared ledger worktree: check git status there and commit only your own paths.
