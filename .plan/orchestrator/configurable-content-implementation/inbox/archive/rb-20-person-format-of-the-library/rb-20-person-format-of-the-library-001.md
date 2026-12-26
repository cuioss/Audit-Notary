envelope_version=1
sender_type=plan
sender_id=rb-20-person-format-of-the-library
epic=configurable-content-implementation
kind=landing
created=2026-12-26T19:50:03Z

```landing-facts
schema=landing-facts/1
plan_id=rb-20-person-format-of-the-library
epic=configurable-content-implementation
pr=#272
merge_state=merged
cleanup_owed=false
deliverables_total=3
deliverables_done=3
total_tokens=unknown
harness=claude
model=claude-opus-5-6
effort=not-named
plugin_version=0.1.2304
steps=setup:done,implement:done,build-gate:done,self-review:clear,pr:done,reviews:done,merge:done
unresolved_review_threads=0
review_body_findings_total=0
review_body_findings_handled=0
sonar_open_new_issues=0
```

# PLAN-20 landed: the schemas mark a person field with the library's format

One pull request, #272, 25 files, merge commit `12da3afdd9482124bd03bfa99fd850717bf5e1cd`. No split.

## Deliverables

1. Schemas and form kit: done. 31 person fields in 14 data files carry `"format": "gdr-person"`, 19 of them in a schema held as text. `referenceKind` of `schema.ts` chooses the person by the format, after the catalog and before AsciiDoc; a list is read on its items.
2. Tests: done. `SchemaKeywordsTest` refuses `x-person` (any value, and a keyword that starts with it) and `gdr-person` on anything but a string or a list of strings. Its reachability check now counts person fields too.
3. Pages: done, with the code `PSEUDONYM_UNKNOWN` in place of `REFERENCE_NOT_FOUND` (Hypotheses). The seven pages cite GDR-FORMS-13. The create row of the register names the refusal as well.

Every "Done when" is met:

- `git grep x-person` outside `.plan` at the merge commit: `SchemaKeywordsTest` and one refusal assertion in `schema.test.ts`.
- `SchemaKeywordsTest` with the new rule failed on the schemas of `e93bfaa6` for exactly the 14 data files. The difference to `d6ca37b8` is the ledger only (#270). It passes at the head.
- No file of `web-e2e` changed. The default end-to-end target passed locally at `6e4c242c` in the second run (1086 tests); the first is under Findings.
- `e2e-sweeps.yml` at the merge commit: both `passed` (Findings).
- Sonar at the head: 0 open, read confirmed; quality gate OK, coverage of new code 100 %.

## Hypotheses

- "The register names no code for a refused person of a document field, and `REFERENCE_NOT_FOUND` fits": REFUTED. At `e93bfaa6` the register names `PSEUDONYM_UNKNOWN`: `rest-api.adoc:1670` and `:2088` (`/owner` of `test-note`), `:822` and `:2980` (assessors), `:7528` (the codes of a field error); also `web-app.adoc:475`, `validate.ts:51`, the mock's state `note-invalid` (`workshop.json:6105`) and the text `form.error.pseudonym-unknown`. `REFERENCE_NOT_FOUND` would have contradicted these and changed a text the user reads. The ledger's own check had the claim as unverifiable; the text of deliverable 3 still names the other code.

## Findings

- `e2e-sweeps.yml`, run 51995153680, push, commit `12da3afd`: sweeps `passed`, 1304 total, 1304 passed, 0 failed, 0 flaky, 0 skipped; default `passed`, 1086 total, 1086 passed, 0 failed, 0 flaky, 0 skipped.
- A race in signing out, not caused by this change. The first local end-to-end run had 1085 of 1086 passed; `login.spec.js:41` ended on `/` instead of `/signed-out`. From the code and the call log: `ApiClient.logout()` ends the session at the server, a read still in flight gets a `401`, and `refusal()` (`client.ts:1483`) navigates to the login, which signs the user in again. Seen at a load of about 40 on 10 cores. The change touches neither file.
- `verify -Ppre-commit` at `6e4c242c`: green, no file rewritten (`web-app` 4419 passed and 3 skipped, `web-mock` 1538, `audit-notary` 381).
- AsciiDoc: no changed page has more errors or warnings than on `main`; the validator still reports 2 errors each on `architecture-and-modules`, `data-protection`, `rest-api` and `web-app`, and 4 on `09-categories`, as on `main`. 0 broken links.

## Decisions taken without asking

- `PSEUDONYM_UNKNOWN` instead of the code the spec names (above).
- The type of a person field must stand beside its format in `SchemaKeywordsTest`. This is stricter than the library, which reads the format wherever it applies (`$ref`, `allOf`); the class comment says so. No served schema has the other form.
- AUN-DP-5 states one detail more than the spec, from the library's design: in a list a held value may move, and a further occurrence is newly entered.
- The pull request was opened beside the local gate, not after it; every gate was met at the same head before the merge.
- Executor 0.1.2304 with lane 0.1.2312, within the owner's limit of 2026-12-22.
- No commit trailer: the session allows no attribution lines.
- Commits no required reviewer saw: none. CodeRabbit reviewed `6e4c242c`, the merged head, without a finding, after a rate limit of 12 minutes. Sourcery (optional) did not review: its monthly allowance is used up until 2027-01-01.

## Questions asked

None.

## Residue

- The signing-out race needs an owner. Logout belongs to Token Sheriff (ADR-0004), so nothing was changed.
- The library accepts `gdr-person` on the array itself, and the form then shows text fields, because it reads the items only (stated in `web-app.adoc`). No schema does it.
- The runbook: a module test with `-am` stops at the red Vitest run of `web-app`, before the module's own red tests run, when both are written first. It cost one queued build. Prove the red run of `web-app` with `npx vitest` alone and pass `-Dskip.npm.test=true` for the module's.
