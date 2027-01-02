# WS-08: The steps of the server

epic: configurable-content-implementation

> Charter document for one workstream. Tracked in the `workstreams[]` field of the epic header, `status.json`.

## Charter

The application answers what `web-mock` still scripts, area by area, until `web-mock` is gone. Taken over from `mock-becomes-the-server` on 2027-01-02; its record lies in `.plan/archived-orchestrators/mock-becomes-the-server/`.

## Scope

- In scope: the rest of step 4 and the steps 5 to 13 (`epic.md`, _The Steps of the Server_), and what they need first
- Out of scope: the session layer of Token Sheriff (ADR-0004); the administration views (WS-04) and the views of the tailoring (WS-05), which follow their steps

## Plans

| Plan | Status | Notes |
|------|--------|-------|
| PLAN-23-definitions-of-the-modules | staged | the Maven module `categories`: SAMM, ISMS, incident reports; prepares step 5 |
| PLAN-24-samm-model-and-scores | staged | the model, its check in a configuration, `ScoreCalculator`; prepares step 7 |

## Sequencing and Surface Notes

- PLAN-23 and PLAN-24 wait for nothing, share no file and may run beside each other.
- Not staged: the catalogs wait for the owner's answer on their place, the persons for the catalogs, step 5 for both.
- How an area moves: `doc/specification/testing.adoc`, _How an Area Moves from the Scenarios to the Application_.
