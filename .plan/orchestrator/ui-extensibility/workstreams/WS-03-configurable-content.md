# WS-03: Configurable content

epic: ui-extensibility

> Charter document for one workstream. Lives at `workstreams/WS-03-configurable-content.md` and is tracked in the
> `workstreams[]` field of the epic header, `status.json`.

## Charter

The shell keeps its fixed parts (Due, Catalogs, Reports, Settings) in code. Content elements are of two kinds (owner,
2026-12-09, decision (h)):
- **Modules** (SAMM, threat models, incident reporting, ISMS) are complete, ship with their code, and are switched on
  and configured in the aspects each declares.
- **Content types** (simple, customised) are declared entirely in the configuration repository with one display
  descriptor (label and description per language, icon, colour) and shown in the generic documents view.
Both are placed in the rail by one order-and-group list.
First the design (PLAN-03, documents only, reviewed by the owner in its pull request), then the implementation plans
cut from it. Closed when those implementation plans have landed.

## Scope

- In scope: the concept, ADR and requirements of the configurable structure (PLAN-03); later the shell
  (`shell/nav.ts`, `NavRail`, `BottomBar`, `CommandPalette`), routing (`routes.ts`, `AppRouter.svelte`,
  `canonical-addresses.json`), the category definitions and `audit-notary.yaml`, the modules' configuration aspects and
  their sections on the settings page, the configuration form, the mock.
- Out of scope: the catalogs' own descriptor (WS-02 defines it, this workstream reuses it).

## Plans

| Plan | Status | Notes |
|------|--------|-------|
| PLAN-03-content-structure-concept | staged | Documents only: modules and content types, the module configuration surface, ADR, requirements |

## Sequencing and Surface Notes

- PLAN-03 after PLAN-02 (shared descriptor and files). The implementation plans are staged after PLAN-03 lands
  (decided 2026-12-08; nothing staged on an undecided design).
