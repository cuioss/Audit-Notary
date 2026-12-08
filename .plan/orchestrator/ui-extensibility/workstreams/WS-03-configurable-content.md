# WS-03: Configurable content

epic: ui-extensibility

> Charter document for one workstream. Lives at `workstreams/WS-03-configurable-content.md` and is tracked in the
> `workstreams[]` field of the epic header, `status.json`.

## Charter

The shell keeps its fixed parts (Due, Catalogs, Reports, Settings) in code; every content element (the four delivered
categories and every custom one) is declared in the configuration repository with one display descriptor (label and
description per language, icon, colour), placed in the rail by an order-and-group list, and shown in a view it names.
First the design (PLAN-03, documents only, reviewed by the owner in its pull request), then the implementation plans
cut from it. Closed when those implementation plans have landed.

## Scope

- In scope: the concept, ADR and requirements of the configurable structure (PLAN-03); later the shell
  (`shell/nav.ts`, `NavRail`, `BottomBar`, `CommandPalette`), routing (`routes.ts`, `AppRouter.svelte`,
  `canonical-addresses.json`), the category definitions and `audit-notary.yaml`, the configuration form, the mock.
- Out of scope: the catalogs' own descriptor (WS-02 defines it, this workstream reuses it).

## Plans

| Plan | Status | Notes |
|------|--------|-------|
| PLAN-03-content-structure-concept | staged | Documents only: the configurable content model, its ADR and requirements |

## Sequencing and Surface Notes

- PLAN-03 after PLAN-02 (shared descriptor and files). The implementation plans are staged after PLAN-03 lands
  (decided 2026-12-08; nothing staged on an undecided design).
