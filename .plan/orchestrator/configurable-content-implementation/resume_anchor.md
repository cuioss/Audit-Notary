RESTART POINT 2026-12-26: PLAN-01, 02, 03, 04, 11, 12 (#265), 17 and 18 are landed, analyzed and archived. WS-01 and WS-02 have no open plan.
STATE: PLAN-05 runs (operator, 2026-12-26), branch feature/05-rail-from-the-configuration, from 4d654a2c. PLAN-20 (x-person to gdr-person, about 26 files) is emitted and may run beside it; mark it running on the operator's word. Scope 3 (operator, 2026-12-25); nothing else is ready.
NEXT ACTION: analyze PLAN-05 and PLAN-20 as they land, land the ledger, and emit PLAN-19 when both have landed. PLAN-19 changes about 300 files in four parts and runs alone.
ORDER: PLAN-05 and PLAN-20, PLAN-19, PLAN-06, PLAN-07, PLAN-08, PLAN-09, then PLAN-10 and PLAN-13 to PLAN-16; one at a time, because each changes the web app or the mock.
EMIT FORM: /land-spec <spec path>, without a model and without an effort (operator, 2026-12-25), lane runbook, until further notice. /land-spec reads the spec from main, so the ledger is landed before a plan starts. The ledger pull request carries skip-bot-review.
OPEN FOR THE OPERATOR: who holds the signing key without a path restriction (ADR-0008, Open Points), before part 4 is planned; whether the seven wording minors of PLAN-11's landing are corrected before part 4 is built from that text; the two questions on the own entry and the prefill (epic.md, Watches).
NOT STAGED, with what each waits for: the table in epic.md, Queue annotations.
A SECOND orchestrator session may write in the shared ledger worktree: check git status there and commit only your own paths.
