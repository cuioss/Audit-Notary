# WS-04: Selecting a person

epic: ui-extensibility

> Charter document for one workstream. Lives at `workstreams/WS-04-person-picker.md` and is tracked in the
> `workstreams[]` field of the epic header, `status.json`.

## Charter

A person is picked through a combobox of the form kit that types ahead over names and initials and groups its results
by team, teams first; the same combobox serves later multi-value pickers (tags). Closed when PLAN-04 has landed.

## Scope

- In scope: a new `Combobox` component, `forms/PersonPicker.svelte` rebuilt on it, the directory request it narrows
  with, the design skill's decided rule on the person picker, the documentation and tests.
- Out of scope: tag pickers (WS-05 reuses the component), the catalog picker's migration (PLAN-05 decides).

## Plans

| Plan | Status | Notes |
|------|--------|-------|
| PLAN-04-combobox-person-picker | staged | Combobox in the kit; person picker typed ahead and grouped by team |

## Sequencing and Surface Notes

- Independent of the concepts; PLAN-07 and PLAN-08 depend on it.
