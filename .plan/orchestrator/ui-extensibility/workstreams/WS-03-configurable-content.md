# WS-03: Configurable content

epic: ui-extensibility

> Charter document for one workstream. Lives at `workstreams/WS-03-configurable-content.md` and is tracked in the
> `workstreams[]` field of the epic header, `status.json`.

## Charter

The shell keeps its fixed parts (Due, Catalogs, Reports, Settings) in code. Code and structure are separated (owner,
2026-12-09, decision (i)): structure (what is used and shown, and how it is named) always lives in the configuration, with no
hidden default; where the configuration and the catalogs sit — `content`, beside `persons` for personal data — is
PLAN-18's ADR (owner, 2026-12-09, decision (o)). Content elements are of two kinds (decision (h); names of (j), PLAN-15):
- **Modules** (SAMM, threat models, incident reporting, ISMS) are complete and ship with their code; their switch,
  module parts and module settings are structure.
- **Document categories** (simple, customised) are structure only, with one display descriptor (label and description
  per language, icon, colour), shown in the generic documents view.
Both are placed in the rail by one order-and-group list.
First the design (PLAN-15, PLAN-18, PLAN-03, PLAN-16, PLAN-17, documents only, each reviewed by the owner in its pull
request), then the implementation plans cut from them. Closed when those implementation plans have landed.

## Scope

- In scope: the line between code and structure and the names (PLAN-15); the repository topology ADR (PLAN-18); the
  concept, ADR and requirements of the configurable structure (PLAN-03); the administration views (PLAN-17); later the shell
  (`shell/nav.ts`, `NavRail`, `BottomBar`, `CommandPalette`), routing (`routes.ts`, `AppRouter.svelte`,
  `canonical-addresses.json`), the category definitions and `audit-notary.yaml`, the modules' parts and settings and
  the administration views (an overview to switch content elements on and one configuration view per element,
  decision (n)), the configuration form, the mock; SAMM's tailoring (PLAN-16).
- Out of scope: the catalogs' own descriptor (WS-02 defines it, this workstream reuses it); building the repository
  topology (a later epic, staged after PLAN-18 lands).

## Plans

| Plan | Status | Notes |
|------|--------|-------|
| PLAN-15-code-structure-and-names | staged | Documents only: the ADR of code and structure, the terms page, AUN-GEN-1, the inventory of structure in code |
| PLAN-18-repository-topology | staged | Documents only: ADR — `persons` for personal data, `content` for the configuration, every catalog and the documents (decision (o)) |
| PLAN-03-content-structure-concept | staged | Documents only: modules and document categories, module parts and settings, ADR, requirements (administration views split off to PLAN-17, decision (r)) |
| PLAN-16-samm-tailoring-concept | staged | Documents only: SAMM tailoring (business functions such as Governance and security practices such as Threat Assessment left out; two levels), the scoring rule, provisional requests (decision (k)); live tailoring, one per installation (decision (s)) |
| PLAN-17-administration-views | staged | Documents only: the overview of content elements and one configuration view per element, with wireframes (decision (n), split off PLAN-03 by (r)) |

## Sequencing and Surface Notes

- PLAN-15 first: PLAN-02 and PLAN-03 use its names and its line between code and structure.
- PLAN-18 right after PLAN-15: PLAN-02 and PLAN-03 write where the catalogs and the configuration live against it.
- PLAN-03 after PLAN-02 (shared descriptor and files). The implementation plans are staged after PLAN-03 lands
  (decided 2026-12-08; nothing staged on an undecided design).
- PLAN-16 after PLAN-03 (it writes SAMM's tailoring in PLAN-03's module-settings format); its implementation plans are
  cut after the owner's review.
- PLAN-17 after PLAN-16: it draws SAMM's view with PLAN-16's tailoring section. Documents chain: 15 → 18 → 02 → 03 → 16
  → 17, one slot of the three (decision (w)).
