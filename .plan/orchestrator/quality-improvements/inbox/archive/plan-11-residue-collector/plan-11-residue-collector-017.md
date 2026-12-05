envelope_version=1
sender_type=plan
sender_id=plan-11-residue-collector
epic=quality-improvements
kind=candidate-lesson
created=2026-12-05T21:58:08Z

# Candidate lesson: the full e2e run does not fit a plan's build timeout, so e2e deliverables need a declared spec subset

**Component:** web-e2e (Audit Notary end-to-end lane) / plan outlines that declare the e2e canonical as a deliverable's verification

**What happened:** deliverable 10's verification named the full e2e canonical (verify -Pe2e -pl web-e2e -am). The full web-e2e run takes about 70 minutes and cannot finish inside any build timeout, so the orchestrator ran only the six specs TASK-18 changed (406 tests). It also first had to install Playwright chromium build 1255 into the user cache, because the pinned Playwright 1.65.1 needed it and the machine had only 1234 and 1248. The red-against-base run of the e2e assertions and the WebKit/Firefox Toggle check were not done.

**Evidence:** decision log 2026-12-05T17:38:41Z (TASK-18 e2e verification by the orchestrator), points (1), (2) and (5).

**Proposed rule:** an outline that changes e2e specs declares the spec subset it will run (the changed specs plus their helpers) as the deliverable's verification, and leaves the full suite to CI on the PR. The e2e lane's Playwright browser build is checked (and installed if missing) before execute, not discovered at the gate.
