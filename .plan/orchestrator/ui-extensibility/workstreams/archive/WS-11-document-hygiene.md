# WS-11: Document hygiene — the documents state the current design and carry no history

epic: ui-extensibility

> Charter document for one workstream. Lives at `workstreams/WS-11-document-hygiene.md` and is tracked in the
> `workstreams[]` field of the epic header, `status.json`.

## Charter

The owner's rule of 2026-12-15: the documents carry no history and no mention of a change, because git keeps the history, and a
corresponding page is changed with the one that changes. This workstream owns the one plan that sweeps every document for what
the epic's work left in it and writes the rule down so that a violation is found by a search. It closes with that plan.

## Scope

- In scope: the ADRs, the concepts, the specification, the use cases, the development pages, the READMEs and the conventions
  of `AGENTS.md` (one sentence).
- Out of scope: the content of a design (a rule is restated, never changed), a requirement identifier (never renumbered),
  rule 6 of `AGENTS.md` (the operator's chore pull request), and the code.

## Plans

| Plan | Status | Notes |
|------|--------|-------|
| PLAN-22-no-change-history | shipped (#234) | The final plan: the sweep of every document, after all other plans |

## Sequencing and Surface Notes

- PLAN-22 runs last: its surface is the whole of `doc/`, which every other plan of the epic that writes a page shares.
