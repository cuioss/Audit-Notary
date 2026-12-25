envelope_version=1
sender_type=plan
sender_id=rb-11-placement-record-and-incident-fields
epic=configurable-content-implementation
kind=landing
created=2026-12-25T18:33:51Z

```landing-facts
schema=landing-facts/1
plan_id=rb-11-placement-record-and-incident-fields
epic=configurable-content-implementation
pr=#252
merge_state=merged
cleanup_owed=false
deliverables_total=4
deliverables_done=4
total_tokens=unknown
harness=claude
model=claude-opus-5-6
effort=not-named
plugin_version=0.1.2304
steps=setup:done,implement:done,build-gate:done,self-review:clear,pr:done,reviews:done,merge:done
unresolved_review_threads=0
review_body_findings_total=2
review_body_findings_handled=2
sonar_open_new_issues=skipped, documentation only
```

## Deliverables

One pull request, #252, merge commit `8a6f1862`, 13 files, all `.adoc`.

1. ADR-0008 is _Accepted_ and states the rule the library built as GDR-STORE-26, read at `1f8415a` of the library's `main`.
2. The accepted risk is named in _Risks_: in a repository the configuration area shares with documents, an unsigned commit is only listed, and its changes are read.
3. The pages that repeat the rule agree with it: `configuration.adoc`, `rest-api.adoc` (`REPOSITORY_FROZEN`), ADR-0007 and `architecture-and-modules.adoc`, and the pages under _Hypotheses_.
4. AUN-IR-1 to AUN-IR-3 name every field by the part of its stage. The provisional mark of this point is gone from both pages and from the register.

"Done when", measured on the merged text:

- `grep -rnw R6` over `doc/` and the READMEs finds nothing.
- The two remaining mentions of the tree outside the path say that it is not what is judged.
- A script resolved the 48 distinct field paths of the three requirements in the mock's schema: none is missing.
- The link check over `doc/` reports 0 broken links of 2752. The AsciiDoc validator still answers `non_compliant` for some changed pages, as it does on `main`: no changed page has more errors or warnings than before. The rest is the house style of the pages (`:toclevels: 3`, no `:sectnums:`, wrapped list items).

## Hypotheses

- "No further page repeats the rule": refuted. It was also in `doc/concepts/deployment.adoc`, `doc/concepts/application-architecture.adoc` and `doc/concepts/data-protection-and-repository-layout.adoc`; the status was in `doc/README.adoc`, and the question of the layout in `doc/concepts/staged-documents.adoc` and `doc/concepts/web-app.adoc`. All are corrected.
- GDR-STORE-26 as the spec describes it: confirmed in the library's `doc/requirements/git-store.adoc`, lines 403 to 460 at `1f8415a`.

## Findings

- Gate 1, `verify -Ppre-commit`: green at `72e314d0` and at the final head `f0715c06`, no file rewritten. Three runs between them failed, each on one Vitest test that passed its 15 s limit on a loaded machine:
  - `8a206c18`: `persons.test.ts`, "takes at most 100 persons at once", 22.3 s, load about 107.
  - `61ab290f`: the same test, 24.0 s, load 135.
  - `f0715c06`: `transfer.test.ts`, "offers it for a threat that is open without a countermeasure", 16.2 s, load 87.
  - The pull request changes no file of `web-app`. In four green runs the first test took 9.2 to 13.2 s; alone it passes.
- Gate 2, a fresh reviewer: 6 findings, no blocker, all fixed in `8a206c18`.
- CodeRabbit reviewed `8a206c18`: 4 threads and 2 findings in the review body, all fixed in `61ab290f`. `review-gate` counted 0 body findings; the 2 above are my own count. Sourcery approved.
- Sonar: `build / sonar-build` was SKIPPED and every changed file ends in `.adoc`, so the exception for documents applies. No Sonar count exists.
- Executor 0.1.2304, lane 0.1.2312: a distance of 8, within the owner's limit of 10.
- No file under `web-app`, `web-e2e` or `web-mock` changed, so no end-to-end run was read after the merge.
- Outside this plan: CI of code changes broke on 2026-12-25 because a new `git-document-repository` 0.1.0-SNAPSHOT dropped `RepositoryRegistry.find(String)`. The session of PLAN-17 reported it and repairs it in #256; I did not check it myself.

## Decisions taken without asking

- The name R6 is dropped; the pages cite GDR-STORE-26.
- `REPOSITORY_FROZEN` is also named for a transition into review, a release and the request of a release.
- `protection-needs` left the path table, because the schema has no such field. `report-language` and the provisional `year` stay in `document.yaml` as values that are no fields of the schema.
- A table of the mandatory fields was added to the incident specification.
- The label `skip-bot-review` was set as the spec asks, and CodeRabbit was triggered by hand, because its review is part of the merge condition. The first trigger met its rate limit.
- `main` was merged once (#253, #254, #255: a skill and the workflow versions).
- I agreed an order of full builds with five other sessions by message.
- No CodeRabbit review covers `61ab290f` (the fixes of its own findings) and the merge `f0715c06`; `resolve` allows that for this reviewer. The gate-2 reviewer did not see them either.

## Questions asked

None to the user.

## Residue

- Who holds the key without restriction that ends a stop is an open point of ADR-0008, as the spec wants.
- `persons.test.ts`, "takes at most 100 persons at once", takes 61 to 88 % of its limit in a green run. The comment beside `testTimeout` in `web-app/vite.config.ts` calls a test above half of the limit one to make cheaper. The session of PLAN-03 reported the same timeout.
- The runbook does not say what a documents-only pull request owes in gate 1 after a commit that changes `.adoc` files only. Here that cost four more full builds, three of them failed.
