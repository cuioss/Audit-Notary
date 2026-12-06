envelope_version=1
sender_type=orchestrator
sender_id=lessons-routing
epic=quality-improvements
kind=finding
created=2026-12-06T11:43:16Z

## Cluster LR-2026-12-06-C: the end-to-end suite's budgets are not declared where a plan can check them

Lessons folded in: `2026-12-03-15-003` and `2026-12-05-22-012` (component `audit-notary:web-e2e`).

- A sign-in helper's first wait after a navigation used the 5 s default and failed under four parallel shards; a helper with two long waits could exceed the 30 s test timeout (`loginToRelease`: 15 s plus 15 s). `FULL_LOAD_TIMEOUT` (15 s, `tests/helpers/login.js`) is now in the helpers, but nothing checks that only a helper's first wait takes it, or that a helper's worst-case sum stays under the test timeout. The lesson asks for a lint or a spec-helper review rule.
- The full e2e run takes about 70 minutes locally and fits no plan's build timeout, so a plan's e2e verification ran only the changed specs (six specs, 406 tests); the Playwright chromium build the pinned version needed was found missing at the gate, not before execute. The lesson asks that an outline which changes e2e specs declares the spec subset it will run (the changed specs and their helpers) and leaves the full suite to CI, and that the e2e lane's browser build is checked before execute.

What the receiving epic is asked to consider: whether either becomes a guard (next to `scripts/guard-ports.js`), a rule in `doc/specification/testing.adoc` or `web-e2e/README.adoc`, or an authoring rule for specs that touch `web-e2e`. PLAN-12 lists `web-e2e/playwright.config.js`, `scripts/guard-ports.js`, `tests/` and `tests/helpers/ports.js` in its Expected Surface, so the overlap with it must be read first. The default-target CI run of 2026-12-06 (run 47640014364, 19 min 10 s) is the CI reference for the second point.

Not in this cluster: lesson `2026-12-03-07-010` (free ports per worktree) is already covered, see the sweep record.
