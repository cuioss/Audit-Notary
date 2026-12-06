<!-- GENERATED FILE — never hand-edit. Rendered from this epic's ledger (status.json, resume_anchor.md, queue/*.json) by `orchestrator regenerate-view --slug quality-improvements`. On a merge conflict in this file, do not merge it by hand: merge the source files, run `orchestrator regenerate-view --slug quality-improvements`, and `git add` the result. -->

# Queue view: Quality improvements

## START HERE

**Resume anchor**: PLAN-01 to PLAN-14 archived (thirteen shipped, PLAN-07 superseded); PLAN-13 landed 2026-12-06 as #113 (landings/PLAN-13.md). EMITTED 2026-12-06, awaiting the operator's launch (auto_emit false; record launched and running only on the operator's word): PLAN-15 docs-consolidation (/plan-marshall-runbook-lane plan=.plan/orchestrator/quality-improvements/plans/PLAN-15-docs-consolidation.md) and PLAN-18 vitest-slow-tests (/plan-marshall-runbook-lane plan=.plan/orchestrator/quality-improvements/plans/PLAN-18-vitest-slow-tests.md), parallelization scope 2, disjoint. SEQUENCED: PLAN-16 e2e-default-on-push after PLAN-15; PLAN-17 sweep-phone-touch after PLAN-16. When each lands: analyze it, retire the Watches it carries (PLAN-15: PLAN-14 residue a to f, Architecture data, lessons A, C, D, E; PLAN-16 and PLAN-17: Playwright in CI cadence, owner point 165; PLAN-18: the 7.5 s clause of the forms/ trigger). OPEN FOR THE OPERATOR: the Open Defect 'Untrue sentence on the critique page' (a one-sentence correction of doc/development/screenshot-critique.adoc, with or without the minors M-1 to M-9: fold into PLAN-15, a small plan of its own, or leave); the PLAN-13 findings (UA-110 focus ring, Add row labels, zone hint, configuration page) in the Watch 'PLAN-13 findings'; PLAN-11 residue (f) still unanswered; extract the nine plan-marshall lessons 2026-12-06-19-001 to -004, -008 to -011 and 22-001 to -009 to plan-marshall (seventeen in all); the project lesson 2026-12-06-22-010 waits for the next lessons sweep. Closeout: see epic.md Closeout (updated 2026-12-06). epic.md is 124 KB (80 KB knob): run condense when PLAN-15 and PLAN-18 have landed.
**Phase**: orchestrating
**Archived**: 14 rows in queue/archive/, 14 files in plans/archive/ and 2 charters in workstreams/archive/
**Queue** (staged, in order):
1. PLAN-15 (WS-01)
2. PLAN-16 (WS-01)
3. PLAN-17 (WS-01)
4. PLAN-18 (WS-01)

## Ordered Queue

| # | Plan | Workstream | Status | Surface (expected) | Lane |
|---|------|------------|--------|--------------------|------|
| 1 | PLAN-15 | WS-01 | staged | .claude/skills/audit-notary-design/SKILL.md; AGENTS.md; README.md; doc/README.adoc; doc/concepts/application-architecture.adoc; doc/concepts/category-incident-reports.adoc; doc/developer/test-impl-mapping.adoc; doc/specification/testing.adoc; web-e2e/README.adoc | runbook |
| 2 | PLAN-16 | WS-01 | staged | .github/workflows/e2e-sweeps.yml; doc/specification/testing.adoc; web-e2e/README.adoc | runbook |
| 3 | PLAN-17 | WS-01 | staged | web-e2e/README.adoc; web-e2e/tests/a11y-sweep.spec.js | runbook |
| 4 | PLAN-18 | WS-01 | staged | doc/development/README.adoc; web-app/vite.config.ts | runbook |
