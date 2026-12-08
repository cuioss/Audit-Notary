# WS-06: Defects found in use — new risk from a gap, the incident report preview

epic: ui-extensibility

> Charter document for one workstream. Lives at `workstreams/WS-06-defects.md` and is tracked in the
> `workstreams[]` field of the epic header, `status.json`.

## Charter

Two defects the owner hit on 2026-12-08, fixed test-first: every "add risk" link the app draws answers with a risk form
instead of a 404, and the incident report preview renders its AsciiDoc (tables included) instead of showing the source.
Each plan also searches for the same class of defect elsewhere. Closed when PLAN-09 and PLAN-10 have landed.

## Scope

- In scope: the mock's answers to the risk-draft request and its AsciiDoc renderer, the tests that pin the app and the
  mock together (web-mock JUnit and `web-e2e`), the same defect class in other places.
- Out of scope: the real server's implementation of these requests (not built yet); the English-only incident report
  (owner's earlier decision).

## Plans

| Plan | Status | Notes |
|------|--------|-------|
| PLAN-09-risk-draft-for-every-origin | staged | TDD: every gap and threat link answers a draft; consistency test over all scenarios |
| PLAN-10-asciidoc-preview-tables | staged | TDD: the mock renders tables and the constructs its fixtures use; sweep of every rendered source |

## Sequencing and Surface Notes

- Independent of every other workstream; the two plans touch different files and may run together.
