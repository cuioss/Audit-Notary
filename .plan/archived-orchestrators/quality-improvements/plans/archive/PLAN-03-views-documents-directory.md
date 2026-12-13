# PLAN-03: Views I — documents, directory, catalogs, categories, configuration, access and start pages

epic: quality-improvements
workstream: WS-02

> Staged plan spec — one shippable unit of work, ready for `/plan-marshall` hand-off.
> Lives at `plans/PLAN-03-views-documents-directory.md` and is queued as one row file, `queue/PLAN-03.json`,
> in the epic ledger. The orchestrator EMITS the command below; it never launches the plan inline.
> This spec is SELF-SUFFICIENT: the emitted command is a one-line pointer and carries no
> brief, so every per-plan carry is authored here and nowhere else.

## Objective

Fix the view-side findings of the web-app UI audit of 2026-11-29 (taken at `81b5694`; `web-app/` unchanged up to
`b540cbe`) in the documents, directory, catalogs, categories, configuration and access views and the start pages
(Welcome, Not found, Due). Use what PLAN-01 built — the `focusAfter` helper, the shell announcer, the target-size
token and Link target prop, the component styling API — and keep focus, announcements, the closed vocabulary, the
primary-act rule and the wording right in every one of these views. Paths below are under `web-app/src/lib/` unless
stated. The full audit rows are in `.plan/orchestrator/quality-improvements/sources/ui-audit-2026-11-29.md`.

## Deliverables

1. **Focus after acts and refusals.** After an act unmounts the focused element or a navigation resets focus, focus
   goes to the next sensible place through `focusAfter`; in-page navigations use `reset: false`.
   - UA-002 `views/documents/RevisionPicker.svelte:91` — changing the revision Select navigates at once, the sheet is
     re-keyed and focus falls to body, nothing is announced. Keep the Select (audit-notary-design § 2 *Before you design* names it a
     choice); after the re-key focus the sheet heading and announce the revision shown.
   - UA-005 `views/WelcomeView.svelte:110` — on `BINDING_CANDIDATES` the form with the focused submit is swapped for
     the candidates (also back via "Change my entry", `:151`, `:193`): focus the candidates heading (tabindex -1) or
     the first field.
   - UA-006 `views/directory/ImportView.svelte:134` — Check, Import and Change documents swap the whole step: a step
     heading with tabindex -1, focused after the step changes.
   - UA-007 `views/catalogs/EntrySheet.svelte:230` — after a retirement the dialog returns focus to Retire, which then
     unmounts: focus the sheet heading or the retired notice.
   - UA-008 `views/directory/PersonsView.svelte:156` — after an erasure the row is dropped by the reread: focus the
     next row act or the search field.
   - UA-010 `views/directory/PersonsView.svelte:451` — "Remove this person" removes its own fieldset: focus the
     previous row or "Add another person".
   - UA-011 `views/categories/ActivationView.svelte:212` — on done Activate is replaced by the link: focus the done
     notice or the heading.
   - UA-012 `views/configuration/ConfigurationHistory.svelte:163` — "Show changes" navigates to `?at=` and focus
     resets: `reset: false`, then focus `#configuration-changes` after a person's act.
   - UA-013 `views/documents/ReleaseFlow.svelte:381` — after a release the focused Release becomes the Open link:
     focus the link or the done title.
   - UA-014 `views/directory/MembershipsEditor.svelte:70` — rows keyed by index: a focused Remove removes another
     membership after a middle removal. A stable client key per row, as `PersonsView` `Row.key`.
   - UA-016 `views/documents/DocumentSheet.svelte:223` — a 422 VALIDATION save says "Correct the marked fields" while
     focus stays on the status act (same in `views/documents/NewDocumentSheet.svelte:162`): focus the first field in
     error (`SchemaForm.focusField`).
   - UA-017 `views/access/LoginView.svelte:46` — an empty login (and a refused welcome form, `views/WelcomeView.svelte:119`)
     leaves focus on the button: focus the first field in error. Focus only — login belongs to Token Sheriff.
   - Skills: plan-marshall:ref-code-quality, pm-dev-frontend:javascript
   - Persona: implementer
2. **Unsaved work and announcements.**
   - UA-029 `views/documents/DocumentSheet.svelte:122` — after a refused draft the status says the text stays only on
     this page, yet reload, close or another document loses it without a question (also inside the 1.2 s draft
     delay): mount `documents/LeaveGuard.svelte` with dirty = edits not confirmed kept.
   - UA-030 `views/documents/NewDocumentSheet.svelte:135` — copies LeaveGuard (state, dialog, keys): mount it instead.
   - UA-040 `views/directory/PersonsView.svelte:317` — the status paragraph is inserted with its text: write to the
     shell announcer (design question 7).
   - Design question 7 (decided 2026-11-29): the views' own status lines move onto the shell announcer of PLAN-01 and
     speak end states only — `views/documents/DocumentSheet.svelte:469`, `views/catalogs/EntrySheet.svelte:342`,
     `views/directory/ImportView.svelte:432`, `views/directory/PersonsView.svelte:318`,
     `views/directory/ProfileView.svelte:267` (a visible confirmation stays visible; only the live region moves).
   - Design question 5 (decided 2026-11-29): the mascot is hidden while an attention notice stands above it —
     `views/DueView.svelte:224` (under `ConfigurationStartNotice`, tone `attention`) and
     `views/access/SignedOutView.svelte:25` (under the `AccessNotices` of `shell/GateFrame.svelte`, tone `attention`).
   - Design question 18 (decided 2026-11-29): `views/categories/CategoryEditorView.svelte:338` folds the type's form
     with the heading variant of `Disclosure` from PLAN-01, so its title is a heading again.
   - UA-041 (view part) `views/documents/DocumentListColumn.svelte:113` — filtering changes the results silently: a
     debounced polite count or no-match sentence.
   - UA-042 `views/catalogs/EntryListColumn.svelte:46` — while filtering the head still says "12 entries" with 2
     shown: "n of m" in the head (as `RiskListColumn`), announced politely.
   - UA-044 `views/documents/DiffRecord.svelte:57` — before and after differ only by `del` / `ins`, which most screen
     readers do not announce: sr-only words Before / After.
   - Skills: plan-marshall:ref-code-quality, pm-dev-frontend:javascript
   - Persona: implementer
3. **Vocabulary, states and wording.**
   - UA-049 `views/catalogs/ServiceNeeds.svelte:74` — two hand-built tables copy GridTable stacking and drift: use
     GridTable.
   - UA-050 `views/directory/ImportView.svelte:235` — own step list without done marks or phone count: use Stepper.
   - UA-057 `views/WelcomeView.svelte:145` — the mascot stays beside VALIDATION field errors: include field errors in
     the condition.
   - UA-058 `views/documents/TransitionBar.svelte:114` — "Save for everyone, then <step>" and the status "Save for
     everyone" (`views/documents/DocumentSheet.svelte:480`) are both primary: demote the status save while `askSave`.
   - UA-060 `views/documents/TransitionBar.svelte:84` — Release is a Link without icon when available and a Button
     with the stamp when disabled: align.
   - UA-062 `views/documents/NewDocumentSheet.svelte:186` — "Back to the current state" leads to the category list:
     its own key (en and de).
   - UA-064 `views/categories/ActivationView.svelte:330` — "Activated as e3a9c52": a hash in prose while history says
     version n; the version number, or the commit as a Chip.
   - UA-066 `views/NotFoundView.svelte:10` — h1 and the EmptyState h2 both say "Address not found": drop the
     EmptyState title.
   - UA-069 `views/documents/DocumentSheet.svelte:375` — "Back to the current state" twice when an earlier state is
     read (`views/documents/RevisionPicker.svelte:97`): keep the notice link.
   - UA-081 (part) `views/catalogs/CatalogsView.svelte:265` — no retry for any load: add retries as RisksView does.
   - UA-093 `views/documents/NewDocumentSheet.svelte:257` — `readonly={busy}` flips the whole form to its read
     rendering during the create and the step-up dialog: keep the edit look while busy.
   - UA-100 `views/documents/ConflictPanel.svelte:73` — h3 right after the sheet h1: h2.
   - Skills: plan-marshall:ref-code-quality, pm-dev-frontend:javascript, pm-dev-frontend:css
   - Persona: implementer
4. **Phone targets, Svelte idiom and styling sweep in these views** (no behaviour change).
   - UA-032 / UA-033 (view part) — the per-view 599 px target rules and `:global(a.link)` overrides move to the
     target-size token and the Link target prop of PLAN-01: `views/documents/RevisionPicker.svelte:123`,
     `views/documents/DocumentListColumn.svelte`, `views/documents/DiffRecord.svelte`,
     `views/categories/ActivationView.svelte`, `views/categories/FileList.svelte`, `views/DueView.svelte`.
   - UA-052 (view part) — remove the `:global(.btn|.chip|.link…)` reach-ins of these views in favour of the props and
     custom properties PLAN-01 added: `views/access/LoginView`, `views/catalogs/EntryListColumn`,
     `views/catalogs/EntrySheet`, `views/categories/ActivationView`, `views/categories/CategoryEditorView`,
     `views/categories/FileList`, `views/configuration/ConfigurationView`, `views/directory/ImportView`,
     `views/directory/MembershipsEditor`, `views/directory/PersonsView`, `views/documents/DocumentListColumn`,
     `views/documents/DocumentSheet`, `views/documents/NewDocumentSheet`, `views/documents/ReleaseFlow`,
     `views/documents/RevisionPicker`, `views/documents/TransitionBar`, `views/DueView`.
   - UA-117 (view part) — state synced from props in effects: `views/documents/DocumentSheet.svelte:152`,
     `views/categories/CategoryEditorView.svelte:122`: writable `$derived`.
   - UA-118 (view part) `views/configuration/ExpiredRepositoryDialog.svelte:66` — an effect that resets on open: a
     handler.
   - UA-119 (view part) — `class:` directives: `views/catalogs/EntryListColumn`, `views/categories/ActivationView`,
     `views/categories/FileList`, `views/directory/ImportView`, `views/documents/DiffRecord`,
     `views/documents/DocumentListColumn`, `views/documents/ReleaseFlow`, `views/DueView`: `class={[...]}`.
   - UA-115 (view part) `views/DueView.svelte:134` — `[...items].sort`: `toSorted`.
   - Skills: plan-marshall:ref-code-quality, pm-dev-frontend:javascript, pm-dev-frontend:css
   - Persona: implementer

Done when:
- Each finding of deliverables 1–3 has a test that fails without its change: a Vitest test beside the view, or a
  `web-e2e` Playwright check of `document.activeElement` after the act where only rendering shows it.
- Deliverable 4 changes no rendered result: the existing tests and the `audit-notary-design` screenshot critique
  (en/de, light/dark, 1440/390) show no difference except the phone targets of UA-032.
- No `:global(.btn|.chip|.link…)` and no `class:` directive is left in the views named in deliverable 4.
- The quality gate and the e2e build pass (canonical commands of `CLAUDE.md`).
- The pull request's open Sonar findings are read at the head: `0`, or every remaining key selected by the operator
  (`unknown` for a failed read, never `0`).
- The Sonar read is a number taken at the head, not a green job: when the composed manifest drops the Sonar step, the
  plan reads it with `sonar_rest search --project cuioss_Audit-Notary --pr {N}` before the merge (PLAN-02 merged with
  one open CRITICAL because the step was dropped).
- The red run of each such test is observed once against the base commit's sources (a named mechanism, never a bare
  `git stash`), or the pull request body says it was argued and not run (PLAN-02 merged with it argued only).

## Standing Constraints

- Every change to the look or the interaction goes through the project skill `/audit-notary-design` (rules,
  checklist, screenshot critique); read `doc/concepts/visual-design.adoc` before changing a view.
- No new dependency (npm or Maven) without the owner's approval.
- Every new or changed text is a catalogue key in both `messages_en.properties` and `messages_de.properties`.
- Login, session and step-up belong to Token Sheriff (`AGENTS.md`, ADR-0004): LoginView changes its focus only.
- Use the kit as PLAN-01 left it; a missing kit capability is reported in the PR body and the inbox message, not built
  inside a view.
- No pull request changes more than 100 files (owner's rule): if the change set nears it, ship deliverable 4 as its
  own stacked PR. The outline states the PR grouping, because finalize ships ONE pull request from the plan's branch:
  every slice shipped by hand carries its own review round answered and resolved, its Sonar read and its checks
  (PLAN-01 merged its first slice, #82, with one unresolved review thread and one open Sonar issue).
- Build and test only through the canonical commands of `CLAUDE.md`.
- Where the project analyses its pull requests with Sonar (`resolve` reports `sonar: configured`): an
  open Sonar finding is fixed in a pushed commit, or DISMISSED ONLY ON THE OPERATOR'S SELECTION — the
  question tool names each finding key, the progress record records the selection as
  `operator-selected: {issue-key}: {reason}`, and the chosen key is transmitted through the plan-less
  transition verb, `plan-marshall:workflow-integration-sonar:sonar_rest transition --issue-key {key}
  --transition {falsepositive|wontfix}`. The lane never records a dismissal of its own, and
  `sonar-gate --dismissed-keys` is refused. A dismissal the run cannot transmit is a blocker, never a
  silent pass. The merge gate reads the open-finding count at the head — `0` confirmed, or every
  remaining finding's key selected by the operator — and an `undecidable` read blocks.

## Claim Labels

- OBSERVED: every file:line cited in the Deliverables was read at `b540cbe` and shows the code the audit describes —
  read at `web-app/src/lib/views/directory/MembershipsEditor.svelte` § `{#each memberships as membership, index (index)}`
- OBSERVED: the view files carrying `:global(.btn|.chip|.link…)`, `class:` directives and 599 px target rules were
  listed by grep at `b540cbe` — read at `web-app/src/lib/views/documents/RevisionPicker.svelte` § `@media (max-width: 599px)`
- HYPOTHESIS: the focus losses of UA-006, UA-007, UA-008, UA-010, UA-011 and UA-012 were reasoned by the audit, not
  rendered — confirm/refute at `web-app/src/lib/views/catalogs/EntrySheet.svelte` § `retire` (verify-at-outline)
- HYPOTHESIS: `SchemaForm` exposes `focusField` for UA-016 — confirm/refute at `web-app/src/lib/forms/SchemaForm.svelte`
  § `focusField` (verify-at-outline)
- HYPOTHESIS: PLAN-01 shipped `focusAfter`, the announcer, the target-size token, the Link target prop and the styling
  API this plan uses — confirm/refute at `web-app/src/lib/components/Link.svelte` § props (verify-at-outline)
- Verify-first clause: before scoping, re-read each cited line at the plan's base commit, which includes PLAN-01 and
  PLAN-02; a finding already fixed there is dropped and named in the PR body.

## Expected Surface

- OBSERVED: `web-app/src/lib/views/documents/`
- OBSERVED: `web-app/src/lib/views/directory/`
- OBSERVED: `web-app/src/lib/views/catalogs/`
- OBSERVED: `web-app/src/lib/views/categories/`
- OBSERVED: `web-app/src/lib/views/configuration/`
- OBSERVED: `web-app/src/lib/views/access/`
- OBSERVED: `web-app/src/lib/views/WelcomeView.svelte`
- OBSERVED: `web-app/src/lib/views/NotFoundView.svelte`
- OBSERVED: `web-app/src/lib/views/DueView.svelte`
- OBSERVED: `web-app/src/main/resources/META-INF/audit-notary/messages/messages_en.properties`
- OBSERVED: `web-app/src/main/resources/META-INF/audit-notary/messages/messages_de.properties`
- HYPOTHESIS: `web-e2e/` — Playwright focus checks; confirm/refute at `web-e2e/pom.xml` § `e2e` profile
  (verify-at-outline)

## Dependencies and Sequencing

- Depends on: PLAN-01, PLAN-02
- Overlaps with: PLAN-04 (both message catalogues only); PLAN-02 at `views/documents/` call sites (sequenced by the
  dependency)
- Adjacent to: `web-app/src/lib/views/isms/DocumentCompareView.svelte` — an ISMS view, owned by PLAN-04.

## Hand-Off Command

```text
/plan-marshall task="implement .plan/orchestrator/quality-improvements/plans/PLAN-03-views-documents-directory.md"
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates
and edits NO file under `.plan/orchestrator/` other than its own
`inbox/{sender}-{seq}` message — the orchestrator owns every other ledger write — and reports
its outcome through its PR and its inbox message. The inbox exception's qualifiers and the
sole sanctioned write mechanism are stated in
`persona-plan-orchestrator/standards/orchestration-model.md` § Ledger Write-Boundary.
