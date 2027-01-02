envelope_version=1
sender_type=plan
sender_id=rb-10-leftovers-of-the-first-steps
epic=mock-becomes-the-server
kind=landing
created=2027-01-02T14:37:41Z

```landing-facts
schema=landing-facts/1
plan_id=rb-10-leftovers-of-the-first-steps
epic=mock-becomes-the-server
pr=#344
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
review_body_findings_total=3
review_body_findings_handled=3
sonar_open_new_issues=0
```

## Deliverables

One pull request, #344, merge commit `4c7bf8c7`, 69 files. Executor 0.1.2369, lane 0.1.2371 (tolerated distance).

1. **Git credential.** `audit-notary.git.credential-ref` is the credential of every fetch and push. `GitCredential` takes the place of `NoGitCredential` and is the one class that names JGit. A fetch and a push are proven against an HTTPS remote that asks for the credential (`GitCredentialTransportTest`), without a new dependency.
2. **Test server.** `/mock/clock` moves the clock, and a switch of the scenario puts it back. A scripted status stays on the open streams until the scenario changes. `start.sh … | head -1` returns with exit 0, leaves no lock, and the server stays up.
3. **End-to-end waits.** Every first wait after a full load in `threat-models.spec.js` takes `FULL_LOAD_TIMEOUT`.
4. **Skills and workflow.** As the spec says. Step 0 of `/release` was run by hand in a throwaway clone, against the real runs of GitHub:
   - version bump 0.1.0 to 0.1.1: `OK`, exit 0, both versions named;
   - change of `java-version`: `STOP`, `.github/project.yml`, exit 1.
   - 16 further variants in zsh and bash. All stop except the same bump written with CRLF, which Git stores as the plain bump. A bump while a Release run is under way stops too; that run was simulated.
5. **Pages.** As the spec says, with one correction (ADR-0008, see Hypotheses).

## Hypotheses

- **The timer overwrites the scripted status: confirmed.** The test failed before the fix with `event:status` behind the scripted one.
- **`start.sh` hangs with a closed output: refuted in this form.** It did not hang. It ended with 141 (SIGPIPE), left a stale lock and killed the server. Fixed.
- **A remote that asks for a credential can be built with what the build has: confirmed.** `HttpsRemote`, from the HTTPS server of the JDK and the server side of JGit.
- **A premise of deliverable 5 is false.** The spec says that the library enforces rights per repository. The README of `git-forms` says that it "never decides a right", and `data-protection.adoc` of the library gives the enforcement to the application. ADR-0008, _Context_, now says that the application enforces the rights and filters by content element. The same claim is gone from _Every reading path filters by content element_.

## Findings

- **The credential could reach the log.** The HTTP client of the JDK writes the `Authorization` header at debug level. The logger now stays at `INFO`. `GitCredentialLogTest` failed before, with the header in the record. `doc/concepts/deployment.adoc` names `javax.net.debug` as a duty of the operator.
- **End-to-end run at the merge commit:** run 53306271988 at `4c7bf8c7`. `sweeps`: `passed`, 1318 of 1318. `default`: `passed`, 1106 of 1106. 0 flaky in both.
- **Native integration tests at the merge commit:** run 53306272328 at `4c7bf8c7`, job `integration-tests / test`: `success`.
- **On the branch at the final head `3a92879a`:** `e2e-sweeps.yml` by manual dispatch, run 53298155451, `default` 1106 and `sweeps` 1318 passed, none flaky. Quality gate green, native integration tests 34 of 34.
- **Sonar:** one finding (S2160) at the first head, fixed. 0 open at the final head.
- **Pages:** 0 broken links in the 15 changed AsciiDoc pages. The validator has no finding that `main` did not have, and still reports the old ones in 14 of the pages.
- **Release workflow:** `.github/project.yml` was not touched, and no Release run started.

## Decisions taken without asking

- `AGENTS.md`, `doc/development/releasing.adoc` and `doc/development/README.adoc` name the exception of the version bump as well, because they stated the old rule.
- Step 0 is stricter than the spec asks. `current-version` has to rise, `next-version` has to lie above it, and no Release run may be under way. The last point closes a gap the exception itself had opened.
- The credential file is refused when it holds a control or a format character, such as a byte order mark.
- `EngineEffects` of `web-mock` has a new method, `scenarioChosen`.
- The end-to-end gate was a manual dispatch on the branch, as deliverable 4 permits.
- Of the final head, `3a92879a` had no full review. CodeRabbit's last full review is of `d5180210`; it verified `3a92879a` in the thread of its finding.
- Review findings not followed, each answered: a session for the control route of the clock, JGit behind the library, a rollback of a failed switch, two that were no defects (the fixture of the invalid configuration, an empty body sent to the clock), a scan of more than 20 Release runs, and the nitpick under Residue. Sourcery's remark on one credential for every remote is the owner's choice 2 of the spec.
- The review gate counts 2 findings in review bodies. My count is 3, with that remark of Sourcery.

## Questions asked

None.

## Residue

- Step 0 does not check the form of a `next-version` the bump leaves unchanged. Step 1a refuses it before anything is released.
- A state of a scenario that is entered by a link and has another route for the status sends no event for it. That is as before.
- The system property `sun.net.http.captureRules` also makes the JDK write raw HTTP traffic, by a review agent's reading of the JDK sources. The deployment page does not name it.
- Points for the runbook:
  - A block of a skill runs in zsh on this machine. `LINES` is a reserved variable there, and a test in bash alone did not show that the block broke.
  - `build_server cancel` refuses a job of a worktree when it is called from the main checkout. I edited the worktree before I read that answer, so the result of that build was discarded and the build made again.
  - A change of a skill file alone, made for a review finding, cost a full round of the gates, because the exception for documents holds only for a pull request of documents.
