envelope_version=1
sender_type=plan
sender_id=rb-06-one-form-for-addresses
epic=configurable-content-implementation
kind=landing
created=2026-12-30T18:29:18Z

```landing-facts
schema=landing-facts/1
plan_id=rb-06-one-form-for-addresses
epic=configurable-content-implementation
pr=#329
merge_state=merged
cleanup_owed=false
deliverables_total=6
deliverables_done=6
total_tokens=unknown
harness=claude
model=claude-fable-5-2
effort=not-named
plugin_version=0.1.2351
steps=setup:done,implement:done,build-gate:done,self-review:clear,pr:done,reviews:done,merge:done
unresolved_review_threads=0
review_body_findings_total=1
review_body_findings_handled=1
sonar_open_new_issues=skipped, documentation only
```

The facts above are those of #329, the pull request that completed the plan: documents only, so CI skipped
`build / sonar-build`. Every pull request with code read 0 open findings and quality gate OK at its head.

## Deliverables

All six are met. The plan landed in 16 pull requests, cut by element as the spec's _Size_ names and further where a
part passed 100 files:

| PR | Merge commit | Content |
|---|---|---|
| #296 | 273c71f6 | The rule, the generic parser, the form-only return check in three readers over one `canonical-addresses.json`, the shared table of cases |
| #299 | 346ad20e | The document categories: `/<category>/<type>/<id>`; the fix of the return address in the native integration tests |
| #300 | f167d57a | Pages, part 1: the form and the addresses of the document categories |
| #301 | 91d81ae0 | SAMM: `/samm/scope/<scope>/assessment/<assessment>` |
| #302 | 332e35dd | Incident reports: `/incident-reports/year/<year>/incident/<id>` |
| #304 | 255c21d9 | The lens of the incident reports at `/incident-reports` |
| #306 | 50529e2c | The tests take their addresses from helpers |
| #308 | 951e752f | Threat models: `/threat-models/service/<service>/model/<model>` |
| #311 | 6fc56634 | The documents of the ISMS: `/isms/<type>/<id>` |
| #313 | e7ba1d75 | The risks: `/isms/risk/<number>` |
| #320 | f5c8cd1f | Links to documents, ISMS: `isms/risk/R-042`, `isms/<type>/<id>` |
| #321 | eb742820 | Links to threat models and threats |
| #322 | 5c7ba699 | Tests on named SAMM ids; the not-found view of an unknown scope |
| #324 | 508a76a8 | The assessments of Payments get ULIDs |
| #325 | 40a816f2 | The scope Payments gets its ULID |
| #327 | 49d1ddb5 | A link to a practice is the address of its sheet; no link has the colon form; `isGdrLink` refuses one |
| #329 | 86f40a9b | The pages: `rest-api.adoc`, `web-app.adoc` (both), ADR-0008, the categories' pages, the use cases, the READMEs |

Outside the plan, by the user's decision: #323 (f29bdc15), one line that repaired `main` after a new SNAPSHOT of
`git-document-repository` gave `RepositoryOperations.CloneInput` a fifth component. #298 was closed unmerged.

"Done when", read on `main` at 86f40a9b:

- `canonical-addresses.json` names no type of a module (the grammars are in `web-app/src/lib/modules/grammars.json`);
  the three readers pass `web-app/src/test/return-cases.json` (web app `returnCases.test.ts`, application
  `ReturnCasesTest` 117, mock `CanonicalAddressesTest`).
- No fixture, test or page names an address of the old form except the editor under `/categories`: the hits that
  stay are tests that an old address is not found or refused, API paths, JSON pointers and fixture file names.
- No colon-form link: the hits that stay are tests of the refusal. `isGdrLink` is the typed link alone
  (`validate.test.ts`), and `ServedReferencesTest` fails for a colon-form link in any served answer.
- Reload restores the view: `navigation.spec.js` over the addresses of the end-to-end tests.
- The return check refuses every address outside the form, the old forms among them (rows of the shared table).
- The default end-to-end target passed after each part locally, with the load failures named below, and in CI at
  every merge commit that ran it to its end.
- Sonar: 0 open at the head of every pull request with code.

## Hypotheses

- The grammar of an incident's address with its year: confirmed against the specification of the incident reports,
  `/incident-reports/year/<year>/incident/<id>`.

## Findings

- CI at the last merge commit with web code, 49d1ddb5 (#327): `integration-tests / test` success (run 52788285879);
  `e2e-sweeps.yml` run 52788285148: sweeps passed 1318/1318, default passed 1106/1106, flaky 0.
- CI at 86f40a9b (#329, documents only): `integration-tests / test` skipped (run 52806810883), as for every change of
  documents; `e2e-sweeps.yml` run 52806810478: sweeps passed
  1318/1318, default passed 1106/1106, flaky 0. Both targets are `passed` at the last merge commit.
- Earlier merge commits: e7ba1d75, f5c8cd1f, eb742820, 5c7ba699, f29bdc15, 508a76a8, 40a816f2 each sweeps 1318/1318
  and default 1106/1106 passed and the integration tests success. The integration tests failed at 273c71f6 and were
  fixed by the following pull request (#299); the sweeps runs at 346ad20e and 50529e2c were cancelled by the merges
  that followed, so their results are missing.
- Local end-to-end runs under load failed in single tests that pass alone: #321, #322 at 837b606f
  (`threat-model-wizard.spec.js:262`, `rail.spec.js:292`, `navigation.spec.js:406`), #324 (`documents.spec.js:169`).
- Sourcery skipped its reviews (quota). CodeRabbit's limit of one review per hour delayed several pull requests.
- Executor and lane were both 0.1.2351.

## Decisions taken without asking

- The cuts: the SAMM ids in three pull requests (tests on named ids, assessments, scope); links in three (ISMS,
  threat models, SAMM); pages in two.
- `maxLength` of an address is 512; the ids inside an `origin` hold at most 64 characters, so the longest encoded
  origin (248) fits the query limit of 256. A practice sheet with a longer id has an address and no origin.
- Only the mock's scope Payments and its assessments got ULIDs; `shop`, `identity`, `organisation` and `mobile` keep
  readable ids, and the pages say so.
- `rest-api.adoc` now says that the server assigns a ULID as the address segment and document id of a new SAMM scope
  and assessment, where it derived a segment from the title: the owner's choice 2 and AUN-SAMM-1.
- ADR-0008, _Pages Left to Later Plans_: the row of the reference forms is removed, not kept, because deliverable 6
  rewrote those forms and no page holds one; _Implementation Order_ names the link to a person as open.
- The help text of the test note's field `related` names the form `element/type/id`, in both languages.
- The native integration tests were not run again for #320, #324, #325 and after the merge of `main` into #322; CI
  ran them at each merge commit.
- Findings on stale pages in the reviews of #320, #321 and #324 were deferred to #329 and are fixed there.
- Declined review findings: derive the three tables of test ids from one source (#322, the reviewer withdrew it);
  generate the README's list of module ids from the grammar (#329, a README is prose that nothing builds).
- Commits no reviewer saw: 878cee63, 71bdbdac, 1ec97644, d4773ce3, 668e71d6, 0e88f5f5, 18c70668, e4d97a9b (seen in a
  thread only), and of #329 8e1ffdd3 and 75c6cf28.

## Questions asked

- The return check: form only, or also that the element exists. Answer: form only.
- The broken `main` (compile error from the new SNAPSHOT). Answer: fix it in a pull request of its own (#323).

## Residue

- `/incident-reports/year/{year}/new` differs from the house form `…/incident/new` of the other modules.
- `/isms/documents?kind=policy` style queries and the compare view's diff request keep the wire word `kind`.
- The server does not validate type ids of an address; `/index.html` passes the form check.
- The wire member `entry` of a risk is lower case (`r-004`) while the address is `/isms/risk/R-004`.
- A threat model's segment `{model}` is still derived from the project name; the pages say so.
- Scenarios other than `workshop` answer an unknown SAMM scope with `MOCK_NO_ROUTE`, not 404.
- `from` and `to` were widened for the ISMS compare as well as for SAMM.
- `ServedReferencesTest` exempts the entity kinds `component`, `resource`, `api` and `data` by name, and its
  detector misses an alias with an upper-case letter, `_` or `.` and a doubly encoded colon.
- The shared return cases have no row for an empty segment, a trailing slash, `..` or `%252F` inside an origin; the
  patterns refuse them, tested in `RiskDraftTest` and `scenarioFetch.test.ts` only.
- Comments: `web-app/src/lib/catalogs/reference.ts:55` says `<alias>/<kind>/<id>`; `RiskDraft.java:27` cites the
  section as _ISMS Origin_, whose title is _Risks from a Gap or a Threat_ (anchor `_isms_origin`).
- `rest-api.adoc`: an example of a SAMM assessment carries a member `slug` the page does not describe.
- `documents.spec.js:169` is flaky under load (a preview request counted as a write).
- `doc/development/screenshot-critique.adoc` keeps old addresses in its dated capture records, as the rule on
  history allows.
- The server's reading of a link to a document and the link to a person are not built (ADR-0008).
