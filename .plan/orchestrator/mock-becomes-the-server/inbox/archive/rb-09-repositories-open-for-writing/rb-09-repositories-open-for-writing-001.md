envelope_version=1
sender_type=plan
sender_id=rb-09-repositories-open-for-writing
epic=mock-becomes-the-server
kind=landing
created=2027-01-02T02:13:47Z
revision=1
amended=2027-01-02T02:14:05Z

```landing-facts
schema=landing-facts/1
plan_id=rb-09-repositories-open-for-writing
epic=mock-becomes-the-server
pr=#342
merge_state=merged
cleanup_owed=false
deliverables_total=5
deliverables_done=5
total_tokens=unknown
harness=claude
model=claude-opus-5-6
effort=not-named
plugin_version=0.1.2369
steps=setup:done,implement:done,build-gate:done,self-review:clear,pr:done,reviews:done,merge:done
unresolved_review_threads=0
review_body_findings_total=2
review_body_findings_handled=2
sonar_open_new_issues=0
```

# PLAN-09: the application opens its repositories for writing

## Deliverables

One pull request, #342 (merge commit 609c11e545cb665b3329452f772ca20ab83ea1e9).

- **D1 Dependencies**: `git-directory`, which brings `git-forms`, `workflow-core`, `snakeyaml-engine` and `dev.harrel:json-schema`. The root POM manages the version of `workflow-core`.
- **D2 Settings**: signing key, allowed signers, anchor key and its signers as service-level settings; `anchoring` and the save limits in the configuration. Defaults: 3 attempts (1 to 20), drafts `P30D`.
- **D3 Writer**: one writer per entry of the placement map over one clone per repository.
- **D4 Real repositories**: the test server makes keys and bare repositories at each start; a switch of the scenario puts them back; the integration tests run on signed remotes.
- **D5 Pages**: 11 pages; no page has more findings of the validator than on `main`, 0 broken links.

Done when:

1. Start refused without a signing key and with an unreadable one: `LibraryKeyRulesTest`, `ServiceLevelTest`.
2. Signed commit in the remote, accepted by the allowed signers: `RepositoryServiceTest.savesSigned`.
3. Remote taken away, `degraded`, recovery: `RepositoryServiceTest.recovers`.
4. Native image: `verify -Pintegration-tests` passed at 1794e1b9 (739 unit tests, 34 integration tests); the image starts with the dependencies and both configured repositories are open.
5. Reset: `TestRepositoriesTest`; median 168.8 ms of 21 resets (min 119.8, max 254.9; 11 repositories, 2 changed, 200 documents of 3 revisions), limit 300 ms, PLAN-01 had 192.7 ms. Measured at 94677c3d; the later fixes add one look at the recorded states per changed repository.
6. Both targets of `e2e-sweeps.yml` at the merge commit: run 53230257786 at 609c11e5: default `passed` (1106 of 1106, 0 flaky), sweeps `passed` (1318 of 1318, 0 flaky).
7. Sonar: 0 open at 1794e1b9, quality gate OK. Three findings of the first analysis were fixed (S1130, S2119, S1845), none dismissed.

`integration-tests / test` at the merge commit: `success` (run 53230257900, 609c11e5; `integration-tests / config` also `success`).

The tests of 1 to 3 were written after the code and not seen to fail first. The test of a failed reset was seen to fail without each of its two fixes.

## Hypotheses

- **H1 confirmed**: the placement map becomes entries of the library's registry (GDR-STORE-30); two writers over one clone saved signed commits.
- **H2 refuted** for the Git library: the image needs three things.
  - `--initialize-at-run-time=de.cuioss.git.document`: `RepositoryReader.java:1395` (git-core) keeps a JGit `ObjectId` in a static field, and `Ulid.java:74` (git-store) a `SecureRandom`.
  - The providers `FileSigningKeySource` and `GitPersonDirectory` with their `META-INF/services` files registered: `StoreProviders.java:315` (git-store) uses `ServiceLoader`. Without them the start is refused.

## Findings

- OpenRewrite does not find the parent POM of the Git libraries (a warning on every branch), so the version of `workflow-core` stayed an unresolved property and `-Ppre-commit` failed. The managed version in the root POM must follow that parent.
- Two reviews by fresh agents: 10 and 9 findings, no blocker. CodeRabbit: 4 threads and 2 findings in the body, which `review-gate` counted as 2 as well. Sourcery refused the size (3,173 lines, limit 2,500).
- CI's Java 25 and 27 builds passed at every head.

## Decisions taken without asking

- Defaults 3 and `P30D` are the values of the mock.
- `rfc3161` is refused as not built yet.
- `--validate-config` offline checks that the keys are named, their form and that they differ; it reads no key file.
- Aliases in the registry: `<element>--<type>`, `catalogs--1`; a repository no entry places is opened as `repository--<alias>` at its root.
- No schedule for anchoring or for the expiry of drafts is registered.
- `NoGitCredential`: the transport has no credential, as before. The credential of AUN-AUTH-5 is not built. The architecture test excepts this one class.
- The test server writes references with JGit directly; AUN-GEN-4 and its test cover the application only.
- A changed `remote` of an alias is refused by the library while the clone of the earlier one exists; `main` opened the old clone.
- One test server per data directory, by a file lock.
- Commits no reviewer bot saw as a whole: 95cc5733 (CodeRabbit read its changes in the threads) and 1794e1b9 (test only).
- Executor 0.1.2369, lane 0.1.2371: within the tolerated distance.

## Questions asked

- Whether `de.cuioss:workflow-core` may enter the build: approved by the user. A release of Audit Notary needs a release of it.

## Residue

- Library requests: a public check that the allowed signers list a key (`AllowedSigners.lists` is package-private), a published list of the references a clone keeps alone (`refs/applying/`, `refs/anchoring/`), and the native-image registrations in the library's own JARs.
- Without a seam in the application no test reaches a writer that opens while the service closes, nor the 10 s wait of the close.
- Runbook, each with its cost:
  - It does not say that the worktree must stay untouched while a build of it is queued: one native build failed after 1.5 minutes because of an edit made in that time, and the next one had to wait in the queue again.
  - A plan that adds a library to the application should run the native image before the tests and pages are finished: two native runs (3 and 8 minutes, each with its wait for the machine alone) found one gap each before the first green one.
  - A plan that adds a dependency should run `-Ppre-commit` early: the failure of OpenRewrite showed only at gate 1.
  - Opening the pull request while another one was still in its gates used the wait: Sonar and CodeRabbit were done before the final local gates.
