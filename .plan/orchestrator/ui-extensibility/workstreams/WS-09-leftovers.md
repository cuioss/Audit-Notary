# WS-09: Leftovers — the majors, false claims and cannot-fail tests that no other staged plan carries

epic: ui-extensibility

> Charter document for one workstream. Lives at `workstreams/WS-09-leftovers.md` and is tracked in the
> `workstreams[]` field of the epic header, `status.json`.

## Charter

The standing rule of decision (ak) (operator, 2026-12-13) puts a leftover into an existing staged plan that works on a
similar surface, and into ONE specialised leftover plan when none fits, so that the review bot's hourly limit on pull
requests is spent on few, fuller plans. This workstream owns that one plan. It closes when the epic closes or when the
operator retires the rule.

## Scope

- In scope: a major defect, a false claim or a test that cannot fail, which a landing analysis, an issue gather or a
  review left without an owner and which fits no staged plan's declared surface.
- Out of scope: minors and infos (they stay in the landing record); a design decision (it is asked at the outline of the
  plan that carries the item); anything a staged plan with a similar surface can take.

## Plans

| Plan | Status | Notes |
|------|--------|-------|
| PLAN-20-leftovers | staged | The failing-`ps` case of `dev-server.test.sh` and one source for the end-to-end test counts |

## Sequencing and Surface Notes

- A staged plan may be extended up to 8 deliverables for a leftover; a launched or running plan keeps its size. After
  PLAN-20 is launched, the next leftover that fits no staged plan opens its successor and keeps filling that one.
