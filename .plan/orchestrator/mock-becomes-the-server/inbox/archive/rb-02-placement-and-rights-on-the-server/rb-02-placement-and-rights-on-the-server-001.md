envelope_version=1
sender_type=plan
sender_id=rb-02-placement-and-rights-on-the-server
epic=mock-becomes-the-server
kind=landing
created=2026-12-29T02:53:46Z

```landing-facts
schema=landing-facts/1
plan_id=rb-02-placement-and-rights-on-the-server
epic=mock-becomes-the-server
pr=#297
merge_state=merged
cleanup_owed=false
deliverables_total=4
deliverables_done=4
total_tokens=unknown
harness=claude
model=claude-fable-5-2
effort=not-named
plugin_version=0.1.2351
steps=setup:done,implement:done,build-gate:done,self-review:clear,pr:done,reviews:done,merge:done
unresolved_review_threads=0
review_body_findings_total=4
review_body_findings_handled=4
sonar_open_new_issues=0
```

## Deliverables

One pull request: #297, merged as `177ffe22` (head `30499adf`, 32 files).

1. **The rights.** An entry of `rights` is `{element, actions}` for a content element, `configuration` or `catalogs`. `administer-categories` joined `Action` and is taken by `configuration` only; `administer-configuration` stays out. `RightsMapper` answers by element. `service/ContentAccess.mayRead(groups, element)` is the one method that says whether a user may read an element.
2. **The session.** `GET /api/v1/session` answers `rights: [{element, actions}]`. The test server answers the list for the user of the current scenario: the rights per element as the application maps that user's groups, and behind them the scenario's rights per repository.
3. **The seed.** `test-server/config/audit-notary.yaml` places every element in the repository its scripted answers name and grants per element. The integration stack has the repositories `persons` and `content` only.
4. **The tests and the pages.** `ContentAccessTest.sharedRepository` (two elements in one repository, one readable, the other refused); `configuration.adoc`, `authentication.adoc`, `data-protection.adoc`, `directory.adoc`, `rest-api.adoc`, ADR-0008 and three module READMEs state what is built.

Done when, at the head `30499adf`:

- No entry of `rights` names a repository: the key `repository` is refused as `UNKNOWN_PROPERTY` (`ConfigurationLoaderTest`, ten new refusal rows; the invalid fixture of the native image).
- The shared repository: `ContentAccessTest.sharedRepository`.
- Integration tests with `persons` and `content` only: 30 tests, none failed, native, run alone.
- Both end-to-end targets against the test server: default 1102 passed, sweeps 1310 passed.
- Sonar: `read_open_issues` confirmed 0 at the head, quality gate `OK`, coverage of new code 97.4 %.

## Hypotheses

- **The web app can ignore the rights per element until its areas move: confirmed.** Its readers compare `right.repository` (`web-app/src/lib/documents/categories.ts:34`, `samm/rights.ts:16`, `catalogs/catalogs.ts:148`, `configuration/model.ts:29`, `categories/model.ts:22`), so they pass over rows per element; `access/access.ts:32` reads only whether the list is empty.
- **Every scenario user has groups the seed can grant: confirmed with a limit.** One group has different scripted rights in different scenarios, so the grant per element is one mapping per group.

## Findings

- `e2e-sweeps.yml` at the merge commit `177ffe22`, run 52430264775: sweeps `passed` (1310 total, 1310 passed, 0 failed, 0 flaky, 0 skipped); default `passed` (1102 total, 1102 passed, 0 failed, 0 flaky, 0 skipped).
- #296 (PLAN-06) left `ReturnAddressIT` red on `main`: it changed the return check of the login, and the merge queue does not gate on the native integration tests. This branch took the one-file test fix `cc6e0f95` of PLAN-06's pull request #298, which is now a no-op against `main`.
- AsciiDoc validation: every changed page has the same number of errors and warnings as on `main`; the validator still answers `non_compliant` for them, as it does on `main`. Link check: 0 broken links.
- CodeRabbit's review found a real defect in the first version: with scenario rows appended to the application's list, a session kept across a switch to `no-rights` still answered the first user's rights. Fixed in `bb6d3da5`, with `TestServerTest.Login.rightsAfterSwitch`, seen to fail before the fix.
- `review-gate` counted the 4 review-body findings as 4, the same as my count. Sourcery did not review: its monthly quota was used up.

## Decisions taken without asking

- The union of the rights over the groups is `RightSettings.granted` in `config`, because `service` may not depend on `security` (`ArchitectureTest`); `RightsMapper` and `ContentAccess` both use it.
- The test server builds the session's whole `rights` list for the scenario's user in `ScriptedAnswers.session`, using the application's `RightsMapper`; the `+` suffix of `answers.txt` from the first version is removed.
- The seed has a repository with the alias `configuration`; the code reserves the alias `catalogs` only, and the claim of `rest-api.adoc` that no repository may take it was qualified.
- The seed places the incident reports with a rollover (2025, then 2026 from 2026-01-01) and `isms/risk` in `isms-register`, as the scripted answers name them.
- The concept page `data-protection-and-repository-layout.adoc`, outside the expected surface, was corrected with the others.
- The cherry-pick of `cc6e0f95` into this pull request, instead of waiting for #298.
- No commit carries a trailer: the session's instructions forbid attribution lines.
- Commits no reviewer saw as a whole: `bb6d3da5` (the review fixes; CodeRabbit verified each fix in its thread, from the source), the merge `de19cf2f` and `30499adf`. CodeRabbit's full review is of `92f72e72`.

## Questions asked

None.

## Residue

- The web app's type `Right` (`web-app/src/lib/api/types.ts`) still declares `repository` as required, and each lens reads the rights per repository until the plan that moves its area. CodeRabbit asked for the change here; answered with the spec's deliverable 2.
- The concepts `authentication-and-identity.adoc` (_Rights_) and `mcp-server.adoc` still describe rights per repository.
- One grant per group in the seed cannot follow scenarios that script other rights for one group.
- The reader of `rights` does not consult unresolved placeholders; a null group in `RightSettings.granted` throws (fails closed).
- Runbook: the build server came up during the run, so a build expected in process was routed and answered `queued`; a filter on the call nearly dropped its `job_id`. The learned bound ended the first `verify -Ppre-commit` as `timeout` with no failed test. The merge of another plan's pull request brought a red integration test that no pull-request check and no merge-queue check shows.
