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
| PLAN-08-pseudonyms-of-the-library | shipped (#340) | the scripted answers and the tests use the library's form of a pseudonym |
| PLAN-09-repositories-open-for-writing | shipped (#342) | `git-directory` enters the build; writer, signature, anchor, seed in real repositories |
| the catalogs | transferred to `configurable-content-implementation` | read, write, retire, import; waits for the owner's answer on the path |
| the persons | transferred to `configurable-content-implementation` | own entry, first login, prefill, erasure, tags; after the catalogs, because a membership is checked against them |

## Sequencing and Surface Notes

- **The path is open.** `Catalogs.attach` and `GitPersonDirectory.attach` of the library refuse an alias with a path, and an alias at the root shares its repository with no other. The specification places the catalogs at a path, by default beside the configuration area and the documents; the persons have a repository of their own by default, and share `directory` with the catalogs in the test server.
- The plan of the persons corrects `RegistryEntries.path`, which gives them the path `persons` (`landings/PLAN-09.md`, L3-1), and decides how the person directory gets the clock of the application: the library takes one only by a package-private way.
- The catalog declarations are specified as resources of the Maven module `categories`, which step 5 brings. The plan of the catalogs decides whether it creates that module.
- The first-login gate is a handler of its own; `RequestGate` and `SessionStore` get no new capability (ADR-0004).
