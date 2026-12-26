envelope_version=1
sender_type=plan
sender_id=rb-03-incidents-follow-the-contract
epic=configurable-content-implementation
kind=landing
created=2026-12-26T01:24:49Z

```landing-facts
schema=landing-facts/1
plan_id=rb-03-incidents-follow-the-contract
epic=configurable-content-implementation
pr=#247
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
review_body_findings_total=11
review_body_findings_handled=11
sonar_open_new_issues=0
```

# PLAN-03: incidents follow the contract

## Deliverables

PR #247, merged as 78c4f04b (final head c877e520). One pull request, 55 files.

1. The mock: every incident of a year list carries `repository`; states for a year without an entry in force, an unlimited retention, a create for the year before and a year in two repositories; drift tests (`IncidentsTest.shouldNameTheRepositoryOfEveryIncident` was seen failing against the data before the change).
2. The web app: `repositoryOf(year)` is gone. Read, save and transition use the repository the read names; *New incident* follows the repository of the entry in force today and the right `edit` on it, in this year and the year before. `git grep -n "isms-incidents-" -- web-app/src ':!*.test.ts'` finds nothing.
3. The years column: three wordings (date, unlimited, no repository) in both languages.
4. Tests: unit tests, and the end-to-end test *an incident of the year before is written in the repository of today and found in the list of its year*.

## Hypotheses

- Confirmed: the read of one incident carries `repository` (every `incident-*.json` read of the mock).

## Findings

- The create request sent no `year`, although the register row of `POST /api/v1/documents/{repository}` has it. Added.
- `e2e-sweeps.yml` on main at the merge commit: run 51871867072 at 78c4f04b. `default`: passed, 1086 of 1086, 0 flaky. `sweeps`: passed, 1304 of 1304, 0 flaky.
- Default target at the final head c877e520, before the merge: CI run 51866594459, passed, 1086 of 1086, 0 flaky.
- Two failures of the default target had a real cause and are fixed. A raw catalog reference, shown while a recipient's name is read, made a phone page 39 px too wide (`ResolvedValue`, older than this change; `mobile.spec.js` had failed twice). `navigation.spec.js` measured a sheet status that was not drawn yet.
- Other local end-to-end failures did not come back on repeat or on CI: `configuration.spec.js:1514`, `navigation.spec.js:100` and `:201`, `threat-model-wizard.spec.js:1446`, `access.spec.js:287`, `incidents.spec.js:503`. The local machine had a load of 60 to 110 on 10 cores in the runs of the last five.
- Reviews: CodeRabbit reviewed 585fa8ed, 26a5805b, c5093618 and 0175fcfe. My count of findings in its review bodies is 11, `review-gate` counted 0. Fixed: 5. Declined with a reason: 6 (architecture rollback, the late step-up of a form that was left, repeated stage descriptors, the listed variants of `incidents-years*.json`, the read right of the mixed year in the mock, the login redirect of an older request). The answer to one fixed finding was posted only after the merge: it had no thread.
- The declined late step-up came back in a later review and was right, and is one of the five fixed there: a creation form that was left could still send the browser to the identity provider. Fixed in `NewIncidentSheet` and `NewDocumentSheet`, both tests seen failing first.
- Sonar: 0 open at every measured head after 58b952ce, whose two findings (S6582, S5961) were fixed.

## Decisions taken without asking

- The access state `repository` beside `right` and `year` for a form that is not offered.
- Events are matched by the repositories the lists name; while a list is unread, for `kind: incident`, and while a year with incidents has no repository, an event counts as concerning the page.
- Executor 0.1.2304 against lane 0.1.2312 at the setup: distance 8, within the allowed 10.
- No commit trailer: the instructions of the session do not allow attribution lines.
- The pull request was opened while the first end-to-end build was still queued.
- a6296d58 was pushed before its gate was green (the first try ended on a Vitest time limit); the gate passed at that head afterwards.
- The default target at the final head was run on CI and not on this machine, whose load made the local result unreliable.
- Commits no reviewer saw: those after 0175fcfe, which are merges of `main` only (fe01265e, eeb4a15d, 7739dc1a, c877e520). Sourcery reviewed nothing: its monthly quota is used up.

## Questions asked

- Whether to skip the last local gate while the machine was busy (2026-12-25, 22:01, asked again later). No answer; the gate was run.

## Residue

- A save in a second repository of a year is not followed while no loaded list names that repository. `document-saved` and `document-transitioned` would need `kind`.
- A form left open over the turn of the year keeps the repository it was opened with.
- For the Token Sheriff work (ADR-0004): a late step-up in the other users of `StepUpHandler`, and the login redirect of an older request's `401` while another form holds text.
- Tests that pass 15 s under load: `persons.test.ts` (*at most 100 persons*) and `configuration.test.ts` (*asks last, keeps the edit across the detour*).
- Runbook: `main` moved outside the ledger again and again while the gates ran (#246 and #249, #253 to #255, #256, #257, #261, #262, #264), each time with a new round of gates. The newest file in `build-results` can belong to another worktree: read the log the job names.
