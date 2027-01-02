# Landing: PLAN-22, who ends a stop, and what a frozen repository refuses

epic: configurable-content-implementation
plan: PLAN-22
lane: runbook (`22-wording-of-the-frozen-repository`)
pull request: #338 (`44a8af38`, five files, documents only)
analyzed at: `44a8af38`

## Verdict

Three of three deliverables are shipped as the spec words them, and no file is changed that no deliverable explains. Two majors stand in the text, both for part 4 of ADR-0008, which is not built: one comes from an error of the spec, one from a page the spec did not name. Nothing that runs is affected.

## Deliverable Fidelity

| Deliverable | Verdict | Evidence |
|-------------|---------|----------|
| 1. Who ends a stop | shipped | ADR-0008:358-364, the open point is gone (`:588-601`); `configuration.adoc:928-933`; `doc/concepts/deployment.adoc:128-131`; AUN-AUTH-5 unchanged |
| 2. The seven corrections | shipped as worded; the one on reads is wrong in the spec (L3-1) | ADR-0008:310, `:334-339`, `:382-384`, `:622-626`; `configuration.adoc:801-804`, `:913-916`; ADR-0007:343-346; `rest-api.adoc:8546-8558`; `deployment.adoc:123-127` |
| 3. The two further reasons | shipped | ADR-0008:318-321, `:366-380`, `:697-702`; `configuration.adoc:907-910`, `:935-949` |

## Three-Layer Analysis

Layers 1 and 3 carry findings. Read by one read-only `execution-context-level-3` leaf, because every landing is read by its own leaf. The orchestrator re-read L3-1 to L3-6 at their lines, and L3-1 in the library at `85bbeecb`.

| Finding | Severity | File:line |
|---------|----------|-----------|
| L3-1: the pages say that a version tag on the offending commit is still read. For the library a tag is a version only on its version commit on `main`, and while `main` is held one above the held tip is foreign for every reader but the anchoring (GDR-STORE-6; `git-store/doc/design.adoc:1065-1067`). Who builds the sentence could resolve the tag past the library and serve what the stop keeps out. The spec's correction 1 is the cause: it followed the sentence "A tag pushed at an offending commit is read" of `identity-and-signing.adoc` | major | ADR-0008:334-336, `configuration.adoc:914` |
| L3-2: AUN-AUTH-3 allows no signature but the application's and a configuration administrator's under the configuration's path. The operator's repair is a third one; a check built to the requirement would refuse it. ADR-0006 and the row of `allowed-signers` name the same two | major | `authentication.adoc:181-186`, ADR-0006:152-153, `configuration.adoc:733-737` |
| L3-3: the row `REPOSITORY_FROZEN` lacks the stop on a tree, and its one way to end a stop is wrong for it | minor | `rest-api.adoc:81-85` |
| L3-4: nothing says whether a read by the id of the offending commit (`?at=`, `revision` of the MCP server) is refused while the repository is stopped | minor | `rest-api.adoc:2086`, `mcp-server.adoc:176` |
| L3-5: "Such a branch takes no save" follows a sentence on the held branch and means the one that cannot be checked | minor | ADR-0008:376, `configuration.adoc:943` |
| L3-6: three concepts cite the points from 1 on as provisional, and point 1 is decided now | info | `category-incident-reports.adoc:257`, `staged-documents.adoc:292`, `web-app.adoc:361` |
| L3-7: "an unsigned commit is only listed" stands without the exceptions for 16 MiB and for a tree | info | ADR-0008:579, `configuration.adoc:1061` |
| L3-8: a held working or collection branch has no outcome and no rule | info | ADR-0008:331, `configuration.adoc:903` |
| L3-9: the further key and the credential serve every repository, not "the repository" | info | ADR-0008:363-364 |

The lane reported L3-3, L3-6 and L3-7 itself, and further: the `ERROR` record of a stop is stated for a commit outside the path only; "The lists of values are decided" stands in a list headed _Decided provisionally_ (`rest-api.adoc:8674`); `authentication-and-identity.adoc:189` says "a credential per repository" against AUN-AUTH-5.

## Metrics and Anomalies

- Tokens: `unknown`; the lane measures none. It is the one missing key of the completeness check.

## Routing and Merge Behavior

- Review: re-read with `review-gate` on 2027-01-01: 0 unresolved threads, 1 body finding, as the landing says. Its fix is `51cdad7d`, read in the commit; the gate lists it as undisposed because the lane's disposition is not stored at the provider.
- CI: Maven Build succeeded at the merge commit. The native integration tests and the sweeps did not run and are not owed: documents only.
- Sonar: skipped, documents only.

## Reconciliation Actions

- [x] row `status` → `shipped`; `pr`, `landing` and `plan_marshall_plan_id` stamped
- [x] epic.md reconciled: the order, two open defects, the decision
- [x] the message archived, then the pair of PLAN-22 and the charter WS-06
- [x] resume anchor updated and `queue-view.md` regenerated

## Follow-Ups

- L3-1 and L3-2 are open defects of `epic.md`, and the owner decided on 2027-01-01 that the plan of ADR-0008 part 4 corrects them first, with the minors and the lane's residue.
- L3-4 is decided by the owner on 2027-01-01: the read is refused with `404 NOT_FOUND`; the plan of ADR-0008 part 4 carries it.
