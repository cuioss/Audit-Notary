envelope_version=1
sender_type=orchestrator
sender_id=lessons-routing
epic=quality-improvements
kind=finding
created=2026-12-06T11:43:15Z

## Cluster LR-2026-12-06-A: a replacement, a guard or a documented claim is accepted without checking it against what it stands for

Lessons folded in: `2026-12-02-16-002`, `2026-12-03-07-003`, `2026-12-03-15-002`, `2026-12-05-22-011` (component `audit-notary:web-app-tests` and `audit-notary:audit-notary-design`).

One failure mode in four forms. Each time the author wrote the thing the rule asks for and did not check it against the scenario it exists for, and a review bot found what the plan's own verification did not:

- A speed-motivated replacement of a Testing Library role query by a DOM or text query dropped what the role query asserted (visibility, accessible name): three weakened assertions in PR #79.
- Tests of UI state derived from a parent value plus a local rejection marker started from one transition, not from the matrix (replace value, replace with an equal-looking value, A-B-A, incomplete input); a relocalise test used the same input before and after and passed as a no-op.
- A document said the lint enforces a rule that `web-app/.stylelintrc.json` does not (three review rounds on PLAN-01's documentation PR).
- Source-scan guards over `.svelte` files (UA-119, UA-120) were first regexes; six of eleven fixed findings of one run sat on that one file (a hand-kept directory list, a tag regex that stops at the first `>`, `$`-suffixed names, multi-declarator `let`, `$state() as T`).

Proposed rules, as the lessons state them:

1. A task that replaces an assertion for speed lists the properties the old one asserted and checks every replacement against the list, as a sweep over the whole change.
2. For UI state derived from a parent value plus a local marker, the test matrix comes first; a test of a transformation uses inputs that differ before and after.
3. A document that names a mechanism lists claim, rule, scope and a test case in the task's acceptance criteria; the review checks every claim line by line against the config before the pull request. Widen a rule only where the change is a one-line regex and the lint still passes; otherwise narrow the claim.
4. A guard that scans component source parses it with the Svelte parser, unwraps TS assertion nodes, derives its file population from the one kit inventory and ships with planted counter-examples next to the positive control.

What the receiving epic is asked to consider: whether these belong in `doc/specification/testing.adoc` (the first lesson names it as a candidate "once the owner agrees"), in the task templates of the web-app plans, or in a staged plan. Not verified by this sweep: how much of rules 3 and 4 the kit's guards and the review checklist already carry on `main`; read that before staging anything.
