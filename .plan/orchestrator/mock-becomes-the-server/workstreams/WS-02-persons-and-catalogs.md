# WS-02: Persons, catalogs and the first login

epic: mock-becomes-the-server

> Charter document for one workstream. Tracked in the `workstreams[]` field of the epic header, `status.json`.

## Charter

The application answers the sixteen rows of the directory and the catalogs from real Git repositories, through the library `git-directory`, and the first login works. It is the first area that writes, so it also brings the writer, the signature and the seed in real repositories, which every later step uses.

## Scope

- In scope: step 4 of the epic's table; AUN-DIR-1 to AUN-DIR-9, AUN-DP-3
- Out of scope: documents (step 5), the configuration area (step 12), the session layer of Token Sheriff (ADR-0004)

## Plans

| Plan | Status | Notes |
|------|--------|-------|
| PLAN-08-pseudonyms-of-the-library | staged | the scripted answers and the tests use the library's form of a pseudonym |
| PLAN-09-repositories-open-for-writing | staged | `git-directory` enters the build; writer, signature, anchor, seed in real repositories |
| the catalogs | not staged | read, write, retire, import; waits for PLAN-09 and for the owner's answer on the path |
| the persons | not staged | own entry, first login, prefill, erasure, tags; after the catalogs, because a membership is checked against them |

## Sequencing and Surface Notes

- PLAN-08 and PLAN-09 run beside each other: one changes the mock and the web tests, the other the application, the test server and the integration stack.
- **The path of the catalogs is open.** `Catalogs.attach` of the library refuses an alias with a path (`directory.repository: an alias with a path`), while the specification places the organisation catalogs at a path, by default beside the configuration area and the documents.
- The catalog declarations are specified as resources of the Maven module `categories`, which step 5 brings. The plan of the catalogs decides whether it creates that module.
- The first-login gate is a handler of its own; `RequestGate` and `SessionStore` get no new capability (ADR-0004).
