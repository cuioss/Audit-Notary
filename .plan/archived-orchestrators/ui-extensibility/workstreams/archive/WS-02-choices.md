# WS-02: Every choice is a state or a catalog

epic: ui-extensibility

> Charter document for one workstream. Lives at `workstreams/WS-02-choices.md` and is tracked in the
> `workstreams[]` field of the epic header, `status.json`.

## Charter

No choice in the web app is a hard-coded list or free text: every option list comes from a workflow state of the
document type or from a catalog, and every catalog is declared rather than fixed in code. The catalogs carry one
display descriptor (label and description per language, icon, colour, order) that the rest of the app reuses. Closed
when PLAN-02, PLAN-05 and PLAN-06 have landed.

## Scope

- In scope: the concept and requirements of choices, catalogs and tags (PLAN-02); the declared catalogs and their
  display in the Catalogs lens and the pickers (PLAN-05); moving every hard-coded list to a catalog or a state
  (PLAN-06); the web-mock data, the REST rows, the category definitions that deliver catalogs.
- Out of scope: tags on persons and documents (WS-05), the person picker (WS-04), the navigation (WS-03).

## Plans

| Plan | Status | Notes |
|------|--------|-------|
| PLAN-02-choices-and-tags-concept | staged | Documents only: the rule, the inventory, declared and delivered catalogs, the display descriptor, the tag model |
| PLAN-05-declared-catalogs | staged | The catalog list from the server, display attributes, order, delivered read-only catalogs |
| PLAN-06-choices-from-catalogs | staged | Threat/mitigation status, STRIDE, scope subject kinds, workflow states, service lifecycle off the constants |

## Sequencing and Surface Notes

- PLAN-02 → PLAN-05 → PLAN-06. PLAN-03 (WS-03) cites PLAN-02's descriptor, so it follows PLAN-02.
- PLAN-05 and PLAN-06 share `web-app/src/lib/api/types.ts`, `api/client.ts`, the form kit and the mock with WS-05.
