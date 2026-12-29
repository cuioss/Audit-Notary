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
| PLAN-01-test-server | shipped, #289 | the module, the login, the clock, the ratchet, the measured reset, `closedByClient` |
| PLAN-04-placement-map-read-and-validated | shipped, #286 | ADR-0008, part 2: the map |
| PLAN-02-placement-and-rights-on-the-server | shipped, #297 | ADR-0008, part 2: the rights and the session |
| PLAN-05-checks-on-main-cover-the-server | shipped, #307 | the path lists of the release guard and the skills; `/land-spec` reads the native integration tests |
| PLAN-06-ratchet-and-placement-defects | shipped, #312 | the eleven minor defects of the test server and of the placement validation |
| PLAN-07-release-asks-for-the-integration-tests | shipped, #318 | the native integration tests become a condition of a release |
| PLAN-03-rail-from-the-server | staged | the first area that moves, and the recorded answers |

## Sequencing and Surface Notes

- PLAN-04, PLAN-01, PLAN-02, PLAN-05, PLAN-06 and PLAN-07 have landed; PLAN-03 is next and waits for the end of PLAN-06 of `configurable-content-implementation`.
