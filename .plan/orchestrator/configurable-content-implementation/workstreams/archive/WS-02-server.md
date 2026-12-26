# WS-02: The server

epic: configurable-content-implementation

> Charter document for one workstream. Tracked in the `workstreams[]` field of the epic header, `status.json`.

## Charter

What the server needs of the content elements and can have before the repository handling and the session layer of Token Sheriff are there: its logging rule and the configuration format.

## Scope

- In scope: `audit-notary`, `integration-tests`
- Out of scope: the configuration area, the placement map and the rights per content element (WS-06, later parts); login and session (Token Sheriff, ADR-0004)

## Plans

| Plan | Status | Notes |
|------|--------|-------|
| PLAN-02-no-query-string-in-a-log | shipped (#238) | the handler for an unhandled exception and its test |
| PLAN-04-server-reads-the-configuration-format | shipped (#246) | categories, rail, content language and module files, validated; no query string in a metric |
| PLAN-17-module-files-leave-no-gap | shipped (#256) | the minors of PLAN-04's landing in the code |
| PLAN-18-validation-refuses-what-the-library-refuses | shipped (#263) | what the library refuses since its #236, and the slow test of the persons view |

## Sequencing and Surface Notes

- Independent of the web app: a plan of this workstream can run beside one of WS-03 or WS-04, except where `configurable-content.adoc` is shared.
