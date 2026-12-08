envelope_version=1
sender_type=plan
sender_id=rb-22-docs-and-config-fold
epic=quality-improvements
kind=landing
created=2026-12-08T15:31:57Z

```landing-facts
schema=landing-facts/1
plan_id=rb-22-docs-and-config-fold
epic=quality-improvements
pr=#124
merge_state=merged
cleanup_owed=false
deliverables_total=4
deliverables_done=4
total_tokens=unknown
harness=claude
model=unknown
effort=unknown
plugin_version=0.1.2248
executor_version=0.1.2248
steps=setup:done,implement:done,build-gate:done,self-review:budget-exhausted,pr:done,reviews:done,merge:done
unresolved_review_threads=0
review_body_findings_total=0
review_body_findings_handled=0
sonar_open_new_issues=n/a
step.sonar-roundtrip.open_issue_rules=n/a
```

guard: present

PR #124 `feat(web-app): the configuration page folds its eight settings sections; documentation corrected`, merged through the merge queue as `9f5eabe53b9fa695f2a6bd2c22e97a72d6d541c5` (merge-group run 48093124364 success). Merge head: `b6b243d4ea5f1cdcb052344da92a39dcdba79f84`. Branch `feature/configuration-fold-and-docs`, the spec's own name (the lane's derived name would have been `feature/22-docs-and-config-fold`).

`self-review:budget-exhausted` is the nearest of the two allowed values and not a claim that a budget ran out: the self-review was one round, and two findings were left open on purpose (F8, F9, both nits; see Findings). The lane's rule is that a review with an open finding is not `clear`.

## 1. Deliverables

The test evidence of every deliverable, with its `order`, is the PR body's **Test evidence** section; check it there once the branch is gone. Every test was written with the change and none was run against unfixed code, so every `order` is `none` and no failing run is cited.

- **D1 (five statements, agreement read): met.** Order `none` (documentation). Commit `f736e6c`. `asciidoc validate` shows only the existing list-formatting warnings, `verify-links` 0 broken on both changed pages. The review later qualified statements (b) and (c) further (default job of a manual run fails the run; the artifact is uploaded when the checkout of the job succeeds): `a6f972f`, `b6b243d`.
- **D2 (opt-in fold of `SchemaForm`): met.** Order `none`. Commits `692715e`, `fdf079f`, `c7f12e7`. Outline unchanged: `SchemaForm.test.ts` "keeps each section a section named by its heading, at the same level and in the same order". Error sections open themselves: "opens a section that shows an error by itself, and not the others", "does not reopen one the person folded again for the same error", "opens a folded section again when a later verdict adds or changes an error while another one stays", `configuration.test.ts` "a refusal opens its section and a re-fold sticks". State survives a save: "opens on the toggle, and keeps its state through a change of the value, also in another section", `configuration.test.ts` "keeps it as the person left it through a save". Read-only: "folds the read form the same way". Other forms unchanged: "draws no disclosure by default" and the whole web-app unit suite (3,518 tests, green after the review fixes). Design skill and screenshot critique: done at 1440 px en/de light/dark and 390 px de dark (1024 px and the other 390 px combinations measured, not viewed). Heights (document height, folded / all open): 1440 en 4,278 / 7,251; 1440 de 4,521 / 7,494; 1024 en 7,329 / 10,501; 1024 de 7,749 / 10,921; 390 en 10,662 / 14,283; 390 de 10,895 / 14,568 (the 390 px values measured in an iframe, the window cannot be resized from here).
- **D3 (tests and sweeps reach the folded sections): met.** Order `none`. Commits `80d4375`, `fdf079f`, `a6f972f`. One helper in `web-e2e/tests/helpers/configuration.js` (`openSection`, `openAllSections`; the helpers find the folded sections in the rendered form, `FOLDED_SECTIONS` is only the expectation of two specs and the first test asserts the count). Sweep checks that cover the configuration page: **120 before, 128 after** (+4 accessibility sweep: axe, keyboard, reduced motion, phone; +4 theme sweep: light/dark in en and de). Declared and run locally: `configuration.spec.js` and `forced-colors.spec.js` (desktop), `mobile.spec.js` filtered to configuration (phone), the configuration rows of both sweeps; after the review fixes `configuration.spec.js` (desktop), the "every section open" sweep rows and the phone configuration tests again, all green. Not run locally: the other desktop and phone specs and the full sweeps (CI; the sweeps run after the merge on `main`).
- **D4 (documentation): met.** Order `none`. Commits `69f2b78`, `fdf079f`, `a6f972f`, `b6b243d`. Open point 168 answered in `doc/concepts/visual-design.adoc`, the sentence at the heading-variant paragraph, `doc/concepts/web-app.adoc`, `doc/specification/rest-api.adoc`, `web-app/README.adoc`, `web-e2e/README.adoc`.

Per-head runs: the quality gate (`verify -Ppre-commit`, 1,167 tests, no file rewritten) was green at `69f2b78`, `fdf079f`, `c7f12e7`, `a6f972f` and `b6b243d`; `module-tests` green at `69f2b78` and `fdf079f`; web-app unit suite 3,516 green at `692715e`, 3,518 green at `c7f12e7` (the last web-app source change); web-app `lint` and `check` and e2e lint green at `c7f12e7` / `a6f972f`. CI green on `b6b243d`.

## 2. Personas and skills

- Setup, build gates, PR and review handling: `persona-plan-marshall-agent` (the lane base).
- D1, D4: `persona-documenter`; skills `pm-documents:ref-asciidoc`, `pm-documents:ref-documentation`, `pm-documents:ref-narrative-styles` (named by `AGENTS.md`).
- D2: `persona-implementer`; skills `pm-dev-frontend:javascript`, `plan-marshall:ref-code-quality`; added for surface drift: the project skill `audit-notary-design` and `svelte-core-bestpractices`, reason: the change is to the look and the interaction of the web app (CLAUDE.md requires the design skill) and to `.svelte` files.
- D3: `persona-module-tester`; same domain skills as D2.
- Self-review: `persona-code-reviewer` (sub-agent, one round).

## 3. Hypotheses

- Schema has the eight depth-0 objects (`/step-up`, `/save`, `/drafts`, `/fetch`, `/anchor`, `/mcp`, `/web`, `/directory`; `web-mock/.../data/admin-configuration-schema.json`), titles equal the spec's in en and de, the three tables are arrays: confirmed.
- Fields are keyed by pointer, so the instance and its open state stay through a save (`SchemaField.svelte:154`, `SchemaForm.svelte:259`): confirmed, and by `configuration.test.ts` "keeps it as the person left it through a save".
- Fields of a folded section stay in the document and act in jsdom: confirmed (existing tests passed unchanged). In a browser a role query and a fill do not reach a folded field: confirmed by the first desktop run (six failures of `configuration.spec.js`).
- A Tab walk starts at the last pointer click, so a keyboard pass after opening a section by click skips what stands before it: confirmed by the first run of the keyboard sweep row (fixed by opening with a click event that moves no focus).
- Other pages repeat the stale D1 statements: confirmed at `doc/specification/rest-api.adoc:7924`, `doc/concepts/visual-design.adoc:661`, `doc/concepts/web-app.adoc:476,487`; `web-e2e/README.adoc`, `AGENTS.md`, `README.md` and the release skill agreed already.
- D4: the files with point 168 / "7,300 px" statements are `doc/concepts/web-app.adoc:480,488`, `doc/concepts/visual-design.adoc:650`, `doc/specification/rest-api.adoc:7904,7926`: confirmed.

## 4. Findings

Self-review (one round, `persona-code-reviewer`; no blocker, no major):
- F1 minor, a folded section did not reopen for a new server verdict while the earlier error stayed shown: first left open, then fixed in `c7f12e7` after Sourcery raised the same point (twice). The form context now has `problemsWithin` in place of `hasMissingWithin`: the section opens for a problem it did not show a moment before.
- F2 (figures cite no run), F5 (dangling "it"), F6 (README): fixed in `fdf079f`.
- F3 (indent of 1.5 rem): judged in the D2 screenshot critique. F4 (forced-colors has no page-wide pass on any page): a focus test for the toggle and a field was added and reported. F7 (dated PLAN-13 critique text): left, a historic record. F10 (`hasMissingWithin` also opens a section): named in the PR body.
- **F8 (the toggle locator is repeated in three assertions of the specs) and F9 (redundant `toggled` state in `Disclosure`): open, nits, not changed.**

Sourcery (seven threads, optional reviewer): fixed in `c7f12e7`: new or changed errors reopen a folded section (two threads), the `Disclosure` bound-state test (it now renders a holder's getter and setter and asserts what the holder is told), uncited claims about axe, Playwright and page search in comments and the e2e README (dropped; the comments state what the suite saw) (two threads). Declined with a reason: the colour assertion in the forced-colors test (`expectFocusOutline` is the file's own helper for the transparent-outline convention), and `headingLevel` 1 (the heading variant of `Disclosure` takes 2 to 6; documented on the `foldSections` prop).

CodeRabbit (required): fdf079f review, four findings: SchemaForm new errors (`c7f12e7`), hardcoded folded-section list in the e2e helper (`a6f972f`), manual default runs and the artifact guarantee in `doc/development/README.adoc` (`a6f972f`; the artifact wording again in `b6b243d` after a follow-up thread). `b6b243d` review, one finding: "a successful checkout does not guarantee an artifact": declined with a reason (the skill keeps its own missing-artifact fallback, line 70 of the same file); the head stayed `b6b243d`. All threads replied to and resolved. CI: green on every head; no failing check.

## 5. Reviewers

| Reviewer | Result | Head | History |
|---|---|---|---|
| coderabbit (required, quota-limited, `review_complete_after_handling`) | reviewed the merge head | `b6b243d` (`coveredCommitId` read from its summary comment, `kind=reviewed`) | triggered at `fdf079f` (12:55), reviewed `fdf079f` (13:12); trigger at `c7f12e7` refused on quota (the one included review an hour); re-triggered 14:02 after the push, reviewed `a6f972f` (14:10); trigger at `b6b243d` 14:20 refused on quota with no ETA; waited about 50 minutes (wait-for-comments), re-triggered 15:12 (one hour after its last review), "Review triggered", reviewed `b6b243d` (15:17) |
| sourcery (optional) | reviewed | `fdf079f` | triggered once; its re-review of the later pushes raised nothing new (check green) |

**Standing review authorization was not used.** `AGENTS.md` and the spec demand that CodeRabbit reviewed the exact head that is merged ("an earlier reviewed head is no exemption"), which is stricter than the lane's exemption for a `review_complete_after_handling` reviewer. `review-gate` `merge_allowed: true` was read at `a6f972f` already and was not taken as that proof; the merge waited for the review of `b6b243d`. The 90-minute quota policy of the lane applies to a PR with no qualifying review and was not applied: the wait was the reviewer's own one-hour window.

## 6. Operator questions

None asked. No free-text operator messages were received after the invocation.

## 7. Rule check

- `spec_source ledger_worktree`, no `spec_differ`. `executor-skew`: `match` (executor 0.1.2248, lane 0.1.2248), read at setup and again at landing. `guard: present`. The guard log `.plan/temp/guard.log` does not exist in the main checkout (the run's own tree, the worktree, is removed), so no guard refusal count is stated from it.
- Constraints kept: no `gh`/`glab`, no direct test or lint binaries, builds only through the resolved build commands, no `git stash`/`restore`/`rebase`/force push, files staged by name, nothing under `.plan/orchestrator/` or the spec edited, `.github/project.yml` and `release.current-version` untouched, no dependency added, no workflow changed, no `skip-bot-review`, no auto-merge enabled by hand (the merge went through the merge queue only), commit trailer `Co-Authored-By: plan-marshall <noreply@cuioss.de>`, no "Generated with" footer in the PR body, temp files only under `.plan/temp/`.
- Not kept: one command slip: an empty `python3` heredoc was run once in a Bash call (no script content, no effect) after the instruction not to use `python3 -c`/heredocs; no file or state was touched. A re-dispatch: none. A killed sub-agent: none. The worktree was removed with `git worktree remove` without force after a clean `status --porcelain`.

## 8. Build server

Preflight at setup: `ready`. Every build whose `[BUILD-SERVER] resolved build` line was read resolved to `mechanism=daemon_longpoll`, `resolved=routed` (npm and Maven), `in_process_fallback`: none, `degraded`: none, `killed` jobs: none. A few long builds returned `job_status: running|queued` and were re-attached with `build_server wait`; several waited in the queue behind other projects (queued up to about 8 minutes), which is not a fallback. The exact total of builds was not tallied (the progress file records 8 npm builds at the setup step; about 25 more followed through the gates, review fixes and e2e subsets). No `runtime_stamp_reason` was returned; `model` and `effort` resolved to `unknown` in `resolve`, so they are written as `unknown`.

## 9. Residue

- F8 and F9 of the self-review (nits), as above.
- The 1024 px and the other 390 px combinations of the screenshot critique were measured, not viewed; the three open tables dominate the folded height at 1024 and 390 px (handed on; no "expand all" act was asked for).
- The full default e2e target and the sweeps were not run locally; the sweeps run on `main` after this merge (`.github/workflows/e2e-sweeps.yml`): a finding there is for `/e2e-sweep-findings`.
- GitHub reports 4 Dependabot vulnerabilities on the default branch (1 critical, 2 high, 1 low), seen in the push output; not part of this plan and not touched.
