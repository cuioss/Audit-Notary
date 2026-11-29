# WS-02: Views — per-lens fixes on the shared kit

epic: quality-improvements

> Charter document for one workstream — a coherent slice of the epic with its own goal
> and surface. Lives at `workstreams/WS-02-views.md` and is tracked in the
> `workstreams[]` field of the epic header, `status.json`. See
> `persona-plan-orchestrator/standards/orchestration-model.md` for the tier contract.

## Charter

Fix the UI audit findings (2026-11-29) that live in the views, using what WS-01 built: focus after acts and refusals,
announcements, the closed vocabulary instead of hand-built copies, tag and primary-act rules, wording, load failures,
phone targets and the Svelte idiom and styling sweep. The views are cut into two disjoint halves so that the two plans
can run in parallel. The workstream closes when every view-side finding has shipped.

## Scope

- In scope: `web-app/src/lib/views/` and its lenses; the REST row and mock data of UA-063.
- Out of scope: the kit and logic modules (WS-01); UA-089 (declined with design question 17). UA-053 joined PLAN-04
  with design question 9 (2026-11-29).

## Plans

| Plan | Status | Notes |
|------|--------|-------|
| PLAN-03-views-documents-directory | staged | Views I: documents, directory, catalogs, categories, configuration, access, start pages |
| PLAN-04-views-samm-incidents-threats | staged | Views II: SAMM, incidents, threats, ISMS, reports |

## Sequencing and Surface Notes

- Both depend on PLAN-01 (helper, announcer, tokens, props) and PLAN-02 (formatStamp and formatList call sites are
  already done there).
- PLAN-03 and PLAN-04 touch disjoint view directories; they share only the two message catalogues.
