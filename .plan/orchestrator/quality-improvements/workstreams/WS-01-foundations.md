# WS-01: Foundations — shared kit and logic modules

epic: quality-improvements

> Charter document for one workstream — a coherent slice of the epic with its own goal
> and surface. Lives at `workstreams/WS-01-foundations.md` and is tracked in the
> `workstreams[]` field of the epic header, `status.json`. See
> `persona-plan-orchestrator/standards/orchestration-model.md` for the tier contract.

## Charter

Fix the UI audit findings (2026-11-29) that live in what every view shares — the component kit, the shell, the
templates, the form kit, the styles and lint — and in the logic modules (formatting, dates, theme and language state,
the API client, editor state). The workstream closes when the kit offers everything the view plans need (focus helper,
shell announcer, bar-height and target-size tokens, Link target prop, TextField `url` type, a styling API instead of
`:global` reach-ins) and every kit- or logic-side finding has shipped.

## Scope

- In scope: `web-app/src/lib/components/`, `web-app/src/lib/shell/`, `web-app/src/lib/templates/`, the form kit in
  `web-app/src/lib/forms/`, `web-app/src/styles/`, `web-app/.stylelintrc.json`, `web-app/src/lib/brand/`,
  `web-app/src/lib/documents/LeaveGuard.svelte`, the logic modules (`api/`, `i18n/`, `theme.ts`, `incidents/model.ts`,
  `forms/dateTime.ts`, `configuration/period.ts`, editor state classes), and the few view call sites a kit or logic fix
  must change in the same act (named in each spec).
- Out of scope: the view-side parts of findings (owned by WS-02), the design questions (open in `epic.md`).

## Plans

| Plan | Status | Notes |
|------|--------|-------|
| PLAN-01-shared-kit | staged | Kit: focus and announcement infrastructure, dialogs, forced colours, tokens and lint, component states, idiom |
| PLAN-02-logic-modules | staged | Logic: locale formatting, save stamps, cross-tab theme and language, deadlines, API body errors, state idiom |
| PLAN-05-validation-timing | staged | Forms kit: a browser error shows after blur, then follows every input (design question 11) |

## Sequencing and Surface Notes

- PLAN-01 and PLAN-02 have no dependency on each other and form wave 1. They share `forms/PersonPicker.svelte`,
  `forms/ReadValue.svelte` and the two message catalogues, so `next` asks the operator before pairing them.
- WS-02 depends on both.
- PLAN-05 depends on PLAN-01 (SchemaForm, SchemaField and the design skill). It shares no file with PLAN-02, PLAN-03
  or PLAN-04, so it can run beside either view plan once PLAN-01 has landed.
