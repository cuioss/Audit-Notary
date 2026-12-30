# WS-03: Shell and addresses

epic: configurable-content-implementation

> Charter document for one workstream. Tracked in the `workstreams[]` field of the epic header, `status.json`.

## Charter

The web app takes its lenses from the configuration and gives every page an address of one form.

## Scope

- In scope: the shell, the routes, the module registry, the mock's rail and addresses
- Out of scope: the links stored in documents (R7)

## Plans

| Plan | Status | Notes |
|------|--------|-------|
| PLAN-05-rail-from-the-configuration | shipped (#271, #274, #276) | one list for the rail, the phone bar, the palette and the keys; landings/PLAN-05.md |
| PLAN-06-one-form-for-addresses | staged | `<element>/<type>/<id>` with one parser |

## Sequencing and Surface Notes

- PLAN-06 touches almost every file of the web app and the mock: only a plan of WS-02 runs beside it.
