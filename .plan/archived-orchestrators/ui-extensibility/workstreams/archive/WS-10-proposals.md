# WS-10: Proposals — the design proposals that no other staged plan carries

epic: ui-extensibility

> Charter document for one workstream. Lives at `workstreams/WS-10-proposals.md` and is tracked in the
> `workstreams[]` field of the epic header, `status.json`.

## Charter

A proposal is an improvement to a concept, a specification or a use case that is not a defect: an ingestion message, a
landing analysis, an issue gather or the operator's own reading raised it, and it fits the surface of no other staged plan or
would push that plan past its size. Decision (ak) covers defects, so a proposal never goes to the leftover plan (PLAN-20,
WS-09). The operator asked on 2026-12-14, at `handle-open`, for one separate plan that collects such proposals, so that the
review bot's hourly limit on pull requests is spent on few, fuller plans. This workstream owns that one plan. It closes when
the epic closes or when the operator retires the rule.

## Scope

- In scope: a design proposal for a concept, a specification or a use case that was raised by an analysis, a message or the
  operator and is not a defect; the proposals of the ingestion message `data-contracts-ingestion-2026-12-14-001` first.
- Out of scope: a major defect, a false claim or a test that cannot fail (decision (ak): the staged plan with a similar
  surface, else PLAN-20); a minor or an info (it stays in the landing record); a choice inside a proposal (it is asked of
  the owner at the plan's outline); a proposal for a plan that is already running (a mailbox finding only).

## Plans

| Plan | Status | Notes |
|------|--------|-------|
| PLAN-21-proposals | staged | The configuration files as contracts: C1 to C9 of the ingestion message; C10 is PLAN-14's |

## Sequencing and Surface Notes

- A staged plan may be extended up to 8 deliverables; a launched or running plan keeps its size. After the launch the next
  proposal waits for a successor of the plan.
- PLAN-21 follows PLAN-03 and PLAN-17: it extends the concepts they settle (`configuration.adoc`, `09-categories.adoc`,
  `rest-api.adoc`).
