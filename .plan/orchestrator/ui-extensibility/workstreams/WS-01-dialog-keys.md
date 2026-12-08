# WS-01: Dialogs save from the keyboard

epic: ui-extensibility

> Charter document for one workstream. Lives at `workstreams/WS-01-dialog-keys.md` and is tracked in the
> `workstreams[]` field of the epic header, `status.json`.

## Charter

Every dialog of the web app that has a save act saves on Cmd+S (Mac) / Ctrl+S, implemented once in the dialog kit;
Return stays free for multi-line fields; the behaviour is documented and tested. Closed when PLAN-01 has landed.

## Scope

- In scope: `web-app/src/lib/components/Dialog.svelte`, its 14 host files, the dialog tests, the end-to-end dialog
  checks, `doc/concepts/visual-design.adoc`, `doc/specification/web-app.adoc`, `web-app/README.adoc`, the design skill.
- Out of scope: document sheets (not dialogs; their save stays the act in the status, as the design skill decided),
  any new dialog the other workstreams add (they follow the kit's contract once PLAN-01 has landed).

## Plans

| Plan | Status | Notes |
|------|--------|-------|
| PLAN-01-dialog-save-shortcut | staged | Cmd/Ctrl+S saves a dialog; Return free for text areas; docs and tests; a changed dialog asks before it closes (owner, 2026-12-08) |

## Sequencing and Surface Notes

- Touches `forms/TableField.svelte` and `forms/RowEditor.svelte`, which PLAN-04 (combobox) and PLAN-08 (tag field) do
  not change; PLAN-06 changes the threat editors (`ThreatTable.svelte`, `CountermeasureEditor.svelte`) too: sequence
  by the gate.
