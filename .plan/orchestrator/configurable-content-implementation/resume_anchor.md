RESTART POINT 2026-12-24: PLAN-02 is landed (#238) and archived; PLAN-04 is emitted.
STATE: PLAN-01 is running, its pull request #239 is open; its session was paused by the outage of the JDK download in CI (epic.md, Watches). PLAN-04 is emitted and waits for the operator's word that it runs. Seven more plans are staged. Scope 2.
NEXT ACTION: on 'PLAN-04 is running' set its row to running. When PLAN-01 lands, analyze it (sender rb-01-leftovers-of-ui-extensibility) and emit PLAN-03 after its cross-check: it shares two tests of the mock with PLAN-04.
EMIT FORM: /model fable, then /land-spec <spec path> effort=high, lane runbook, until further notice. /land-spec reads the spec from main, so the ledger is landed before a plan starts.
OPEN FOR THE OPERATOR: (1) the answers to points 172, 173, 176, 177 and 178 of rest-api.adoc, which let the SAMM tailoring (WS-05) be cut; (2) the acceptance of ADR-0008 before PLAN-10 starts; (3) where the deadline paths of AUN-IR-2 lie; (4) the capture session with /audit-notary-design; (5) the plan tags-on-documents is closed in its own session; (6) two findings for plan-marshall are not routed yet (epic.md, Watches, Tooling).
NOT STAGED, with what each waits for: the table in epic.md, Queue annotations.
A SECOND orchestrator session may write in the shared ledger worktree: check git status there and commit only your own paths.
