RESTART POINT 2026-12-27: PLAN-01 (test server) and PLAN-04 (the placement map, split from PLAN-02) run. PLAN-19 of configurable-content-implementation runs beside them: three plans, the limit, so nothing is emitted before one lands.
MAILBOX: PLAN-01's run has a message in inbox/to/rb-01-test-server about the placement map in the test server's configuration.
NEXT ACTION: wait for the landings of PLAN-01 and PLAN-04 and analyze each. Whichever lands second gives the test server's configuration its placement map; check it at the second landing. PLAN-02 follows when both have landed, then PLAN-03.
AFTER PLAN-01: read its three measurements before PLAN-02 is emitted; every later step rests on the time of a reset.
EMIT FORM: /land-spec <spec path>, without a model and without an effort, lane runbook; the ledger is landed on main before a plan starts, its pull request carries skip-bot-review.
TO APPROVE LATER: git-directory (step 4), git-forms (step 5), a renderer for AsciiDoc (step 6).
