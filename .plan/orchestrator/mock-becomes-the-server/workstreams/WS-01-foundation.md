# WS-01: The foundation

epic: mock-becomes-the-server

> Charter document for one workstream. Tracked in the `workstreams[]` field of the epic header, `status.json`.

## Charter

The suite runs against the application with a test login and a seed, and what the application does not answer yet is handed to the scripted answers. The placement map and the rail are the first things that move.

## Scope

- In scope: steps 1 to 3 of the epic's table
- Out of scope: every area with documents (steps 4 to 12), which get workstreams of their own when they are cut

## Plans

| Plan | Status | Notes |
|------|--------|-------|
| PLAN-01-test-server | staged | the module, the login, the clock, the ratchet, the measured reset, `closedByClient` |
| PLAN-02-placement-and-rights-on-the-server | staged | ADR-0008, part 2 |
| PLAN-03-rail-from-the-server | staged | the first area that moves, and the recorded answers |

## Sequencing and Surface Notes

- One after the other: each builds on the one before.
