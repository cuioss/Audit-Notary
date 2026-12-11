# Landing Analysis: PLAN-13 — The user's name in the top bar leads to the user's own information

- **Plan:** PLAN-13 (`user-name-links-profile`, lane id `plan-13-user-name-links-profile`), workstream WS-07
- **PR:** #137, merged through the merge queue as `31b463b` (first parent `1951221`); 18 files, +362/-70
- **Source:** inbox `plan-13-user-name-links-profile-016.md` (landing), with fifteen candidate lessons `-001` to `-015`
- **Drain-completeness:** `complete: false` — `missing_keys`: `review_body_findings_total`, `review_body_findings_handled`
  (both `unknown`: no finalize step records them). Recorded in the Open Defect that already tracks the producer gap.
- **Analysed:** 2026-12-11, by the orchestrator, with one read-only leaf for the three-layer read (`execution-context-level-3`,
  resolved on `orchestrator.analyze`; reason: reading merged code is the depth the dispatch rule exists for)

## Deliverable Fidelity vs Spec

| Deliverable (spec) | Verdict | Evidence |
|--------------------|---------|----------|
| 1. The link | shipped-modified | `TopBar.svelte:82-96`: the kit `Link` (quiet, square target) to `PROFILE_ADDRESS`, `aria-label` (`:87`, `shell.user.profile`, both languages), `aria-current` while the profile is open (`:88`), the native `title` removed (PLAN-11 has not landed, the spec's fallback), sign-out a separate button (`:97`). **Deviations:** the narrowing width is 1024 px, not the spec's 1280 px (the spec was wrong, L1-1); `aria-current` is the only "current" mark, nothing draws it for a sighted user (L2-3). |
| 2. What the profile shows | shipped-modified | `ProfileView.svelte:100-122, 231-250`: the entry, the invitation to `/welcome` for a user without an entry (`profile-missing-act`), and for a failed read the reason with "Try again". Covered for administrator, reader, first-login, local and no-rights (`profile.test.ts:60-75, 182-197, 230-272`). **Not shown:** an unbound entry has no branch and no test (L2-2). The `local` and `no-rights` mock users reach only "Try again" (the mock answers no `GET /api/v1/directory/me`, L2-4). No session or rights view was added. |
| 3. Tests and documentation | shipped-as-specified | `shell.test.ts:184-240`, `access.test.ts`, `access.spec.js`, `login.spec.js` follow the new element; `navigation.spec.js:253-278` opens the profile at 1440 and 390 px; `visual-design.adoc` +7. `doc/specification/web-app.adoc` does not mention the top bar or the account, so leaving it unchanged is right. |
| *added, not in the spec* | added-unplanned | `Avatar.svelte` (initials drawn as generated content, the axe fix), `AppShell.svelte` and `+layout.svelte` (`profileOpen`), `Combobox.test.ts`, `components.test.ts`, `display.test.ts` (rewritten to read `data-initials`), `navigation.spec.js`, `test-impl-mapping.adoc` (+6, a validator row). All traceable (L2-1). |

Done-when: the shell test fails at `9a4ceb5` and passes at the head — **not shown by reading** (the old name was a `span`, so it can fail; no run); the e2e check at desktop and phone width exists (checked); access and login tests follow the element, and no `user-name` test id or `shell.user.signed-in-as` key is read anywhere at `31b463b` (checked); lint, check and coverage — **not run** here; the Sonar read is `0` or operator-selected — landing says `0`, **my re-read is `undecidable`** (a merged PR reports no head revision; the analysed revision is `d4abc4d`, the head the landing names).

**Standing constraint not met: the screenshot critique** (top bar at 1440/1024/390 px, light and dark, en and de, profile open) was not done before the merge; the PR says so, and three dispatches of the plan reported it as owed (lesson `2026-12-11-09-005`). A deviation from the spec, not a hidden one.

## Three-Layer Analysis

The landing was read on three layers by one read-only leaf, and the orchestrator re-read every point recorded as
`checked` at its `file:line` (`TopBar.svelte:82-100, 199-210` and the baseline `9a4ceb5:182-196`; `Avatar.svelte:5-34, 48-54`;
`ProfileView.svelte:74-122, 228-252`; `Notice.svelte:55-57`; `shell.test.ts:184-240`; `navigation.spec.js:253-278`;
`+layout.svelte:84-88`; the messages; the mapping row; the tree searches for `user-name` and `signed-in-as`). All held. The
reading is **by reading, no build, no test run, no write**.

- **Dispatch:** one read-only leaf per landing — reason: the change touches a shared component (`Avatar`), the shell and a view with an async focus path, which is the depth the dispatch rule exists for
- **Verdict:** layer 1 findings (2, minor); layer 2 findings (4: three minor, one info); layer 3 findings (5: three minor, two info); no blocker, no major.

### Layer 1 — Specified

| Finding | Claim | Verdict | Polarity | Evidence (file:line) |
|---------|-------|---------|----------|----------------------|
| L1-1 | The spec says the name is hidden below 1280 px and cites `TopBar.svelte:182-208`. At `9a4ceb5` the name is hidden below 1024 px (`@media (max-width: 1023px)`, base `:188-191`); 1279 px hides only the inner breadcrumb steps (`:182-186`). The commit message and the code are right (`TopBar.svelte:205-207`, `shell.test.ts:231-238`, `visual-design.adoc`); the spec's figure is a premise error a literal implementer could have followed. | checked | refutes | `9a4ceb5:TopBar.svelte:182-196`, `31b463b:TopBar.svelte:199-207` |
| L1-2 | "On the phone the plan checks where the user reaches the profile today and keeps one obvious way": the bottom bar's More reaches it through the Settings lens (`SettingsView.svelte:73`, key `settings.profile.open`), and the old `display: none` of the user block at 767 px was removed, so the top-bar link is a second way. No recorded choice in the diff; whether two ways is "one obvious way" is a design call. | checked | none | `TopBar.svelte:215` (the 767 px block, no user rule), `shell.test.ts:234-239` |

No Claim Labels entry of PLAN-13's spec was contradicted in a way that needs a verdict (the spec is archived with this landing). One verdict *was* persisted on another spec: PLAN-11's claim 0 ("`title` attributes are used in `NavRail.svelte:33` and `TopBar.svelte:78`") is `contradicted`, `rescoped: yes`, with its text corrected in the same act (PLAN-11 deliverable 3 now names the avatar-only account link as a place for a tooltip).

**Layer 1 verdict:** findings — 2

### Layer 2 — Implemented

| Deliverable | Code trace | Test that can fail | Unexplained file / unborne claim | Verdict |
|-------------|------------|--------------------|---------------------------------|---------|
| 1 The link | `TopBar.svelte:82-96`, `Avatar.svelte:52-54`, `AppShell.svelte:34,88`, `+layout.svelte:86` | `shell.test.ts:184-240` (role, href, name, no title, no `aria-current`, current state, the CSS rule set), `navigation.spec.js:253-278` | the spec's surface omitted `Avatar`, `AppShell`, `+layout` and three test files (L2-1) | checked |
| 2 The profile | `ProfileView.svelte:100-122, 231-250` | `profile.test.ts:189-272` | unbound entry: no branch, no test (L2-2); `local` / `no-rights` get only "Try again" (L2-4) | checked / not_shown_by_reading |
| 3 Tests and docs | the tests above, `visual-design.adoc` +7 | e2e at 1440 and 390 px | `doc/concepts/web-app.adoc:57` still says "user menu" in a diagram's alt text (info) | checked |

- **L2-1** (info) — files no declared surface explains: `Avatar.svelte`, `AppShell.svelte`, `+layout.svelte`, `Combobox.test.ts`, `components.test.ts`, `display.test.ts`, `navigation.spec.js`, `test-impl-mapping.adoc`; each has a traceable cause (the axe fix, `profileOpen`, the e2e check, a validator row). `Avatar` is a shared component changed for one consumer.
- **L2-2** (minor) — an unbound entry renders as a normal entry; deliverable 2 names it as a kind of user. Not shown by reading.
- **L2-3** (minor) — the spec says "marked current": `aria-current="page"` is the only mark, neither `TopBar` nor `Link` styles `[aria-current]`, so a sighted user sees no current state. The removed native `title` also leaves the avatar-only link (below 1024 px) without any name to a mouse user; no kit tooltip exists (PLAN-11).
- **L2-4** (minor) — `local` and `no-rights`: the mock answers no `GET /api/v1/directory/me` (404 → `error.unexpected`, `errors.ts:137-138`), so the page shows "Something went wrong. Try again." and nothing else; if the real server also answers 404 for a local account, the user is in a retry loop. `rest-api.adoc` does not say what a local account gets. Deliverable 2's "say so and offer the right next step" is met only as "read it again". The mock route is the owner's decision (Watch).
- **L2-5** (minor) — nothing at unit level tests the one new expression `profileOpen={route === 'settings.profile'}` (`+layout.svelte:86`) or the `AppShell` pass-through (`shell.test.ts:205-209` passes it straight to `TopBar`); only the e2e covers the chain. The mapping row's text ("a unit test of the shell covers what the root layout hands to it") is not borne out by the diff.

**Layer 2 verdict:** findings — 5 (four minor, one info)

### Layer 3 — Correct

| Defect | File:line | Triggering input | Effect | Severity |
|--------|-----------|------------------|--------|----------|
| L3-1 | `Avatar.svelte:52-53`, `TopBar.svelte:87` | the viewport below 1024 px | the only visible label is the avatar's initials ("AE"), drawn by `::before` from `data-initials`; the accessible name does not contain them. The axe rule and the jsdom check (`shell.test.ts:196-202`, which reads `textContent`) are satisfied because generated content is not text, not because the rendering changed. A speech-input user saying "click AE" is not served; whether initials count as a text label under 2.5.3 is a judgement. The comment at `Avatar.svelte:8-10` ("adds no visible text") is wrong for rendered text | minor |
| L3-2 | `ProfileView.svelte:233`, `Notice.svelte:55-57` | "Try again" fails again with the same error key | `Notice` announces in an `$effect` over title and body; the notice stays mounted with an unchanged title, so the effect does not re-run and a screen-reader user hears no end state (`profile.test.ts:238-243` checks only focus) — not run with assistive technology | minor |
| L3-3 | `Avatar.svelte:52`; consumers `Combobox.svelte:481`, `AssessmentSheet.svelte:432`, `NewAssessmentSheet.svelte:328` | any avatar | the initials are no longer text: not selectable, not copyable, not found by text; three tests were rewritten to read `data-initials`; only the CSS declaration is tested, whether the generated text renders needs a run | info |
| L3-4 | `ProfileView.svelte:101-110` | a retry that settles after the page was left | the state writes after the `await` are not guarded by `destroyed`, so a destroyed instance writes its own dead state; harmless, it moves no focus and touches no breadcrumb | info |
| L3-5 | `messages_en.properties:36`, `profile.title=Your entry` | the link and its destination | one destination has two names: the link says "profile", the page, the settings section and the missing-entry texts say "entry" (de: "Ihr Profil" against "Ihr Eintrag") | minor |

Settled points (checked, confirming; no defect): **(a)** at 1024 px and wider the link's `aria-label` contains the visible name text (`TopBar.svelte:87,93`); the avatar is `aria-hidden` (`Avatar.svelte:30`), so nothing is read twice. **(c)** the retry path: entry found clears `readFailure` and focuses `profile-name`; no entry shows the invitation and focuses `profile-missing-act`; a failed read stays on the busy retry button; an unmount sets `destroyed` (`:78`) and both the `again && !destroyed` guard (`:115`) and the getters (`:87-88`) return nothing once it is set; a repeat click is ignored by `busy={reading}` (`:235`). **(e)** no session or rights view, sign-out unchanged and outside the link (`shell.test.ts:211-216`); no change to `SessionStore`, `LoginService`, `RequestGate`, `Cookies` or `AuthResource`. **(h)** `shell.user.profile` exists in both messages files (en `:36`, de `:35`, idiomatic German); every key the new states use exists in both; no removed key is referenced.

**Layer 3 not shown by reading:** L3-3's rendering, L3-2 with assistive technology, forced colours, the unbound entry, and the sweeps.

**Layer 3 verdict:** findings — 5 (three minor, two info); none blocker, none major

### Conformance to the Project's Own Rules

| Rule source | Rule | Verdict | Evidence |
|-------------|------|---------|----------|
| AGENTS.md | never add a dependency | conforms | no `pom.xml` or `package.json` in the diff |
| AGENTS.md | every visible or accessible text a catalogue key in both languages | conforms | `shell.user.profile` en `:36`, de `:35`; the new states use existing keys |
| AGENTS.md, ADR-0004 | login, session and logout are Token Sheriff's | conforms | `TopBar.svelte:97-99` unchanged; no session view |
| AGENTS.md | a comment relying on an external standard cites its source | deviates | `Avatar.svelte:8-10` and `TopBar.svelte:15-17` cite "WCAG 2.1 SC 2.5.3" by name, no URL (`visual-design.adoc` carries the W3C link) |
| design skill | accessibility checklist: accessible name contains the visible label | deviates | holds at 1024 px and wider, not for the initials below it (L3-1); forced colours not shown |
| design skill | screenshot critique before the merge for a change to the look | deviates | not done; the PR names it |
| design skill | end-state announcements only | deviates | a failed retry with an unchanged message is not announced again (L3-2) |
| `test-impl-mapping.adoc` | a row justifies a pair the architecture data places in different modules | deviates | the new row's stated reason is not borne out by a unit test of the layout expression (L2-5) |
| CodeRabbit path rule | no hand-listed set mirrored from another source in tests | conforms | `profile.test.ts:216-223` derives the reads from the workshop scenario |

## Minors kept here (no deliverable)

Under the `default` profile (**Handling leftovers**) minors and infos stay in the landing record: L1-1, L1-2, L2-1 to L2-5
and L3-1 to L3-5. None is a layer-3 defect above minor. Three are carried as Watches because a later plan or the owner
meets them: the mock route for `local` and `no-rights` (owner decision), the account link's hover text (PLAN-11), and the
sweeps on `main`. L3-1 and L2-3 are the two the operator may want a plan for; nothing is staged without the operator's word.

## Metrics and Anomalies

- Tokens: 21,271,902 in total (**a mixed population**: main-context and sub-agent spend, not a dispatched total); billing-weighted 89,340,638. By phase: 6-finalize 12.4M (58%), 5-execute 4.1M, 3-outline 3.2M, 4-plan 1.0M. The retrospective's 2.3M for 6-finalize (lesson `2026-12-11-09-004`) is another population.
- Duration: 24h48m wall, of which 12h27m idle (5-execute 10h4m idle); 2h15m worked (n = 5 of 6 phases). 8 tasks; 13 files at metrics time (18 in the merged diff).
- Anomalies: 5-execute was re-entered (a review-fix loop-back, TASK-8); `execute_commits_unrecorded` refused the 5-execute transition three times (lesson `2026-12-11-07-003`); the axe `label-content-name-mismatch` surfaced only in the e2e run, which stopped at its failure limit with 234 specs not run (lesson `2026-12-11-09-001`); the change ledger held two stale rows from the rebase; the automatic-review wait was backgrounded after about 180 s and cost 228,065 tokens for nothing.

## Routing and Merge Behavior

- Review: the landing says CodeRabbit reviewed the **merged head** `d4abc4d` after its hourly rate window was waited out and the review re-triggered, and that the plan's `automatic-review` leaf recommended accepting an earlier reviewed head, which the orchestrator of that run declined because the repository requires the merged head. That is the rule PLAN-04's merge had to be excepted from, and here it held. I did not read the bot's review (third-party text); the claim that `d4abc4d` was reviewed is the lane's, not corroborated here. Re-read at 2026-12-11T09:01Z with `runbook_lane review-gate --pr-number 137`: 0 unresolved threads, 0 review-body findings, handled 0 (not re-verified, the progress file is not read here); the landing's `unresolved_review_threads=0` agrees, its two other counts are `unknown` (no contradiction, nothing was measured). One CodeRabbit nitpick (query the retry controls by role) was rejected with a reason because a fix would have needed a new head the exhausted hourly quota could not review.
- CI/merge: merged through the merge queue (squash message from the queue's default); `merge_group` run 48745558268 completed with success. No run on `main` after the merge observed from here.
- Sonar: landing `0`; my re-read `undecidable` (`head_revision_unavailable` on a merged PR; analysed revision `d4abc4d`, equal to the head the landing names).

## Reconciliation Actions

- [x] row `status` → `shipped` — `orchestrator queue --transition PLAN-13 --status shipped`
- [x] row `pr` stamped — `137`
- [x] row `landing` stamped — `landings/PLAN-13.md`
- [x] row `plan_marshall_plan_id` stamped — `plan-13-user-name-links-profile`
- [x] epic.md narrative reconciled: decision entry, Watches (PLAN-11 hover text, mock route for `local`/`no-rights`, sweeps extended), the Open Defect for landing facts extended, the review-bot Watch updated
- [x] fifteen candidate lessons dispositioned: six promoted (`2026-12-11-09-001` to `-006`), seven folded into existing lessons, two discarded
- [x] PLAN-11's spec re-grounded and its claim 0 persisted `contradicted`, `rescoped: yes`
- [x] resume anchor updated; `queue-view.md` regenerated and committed with the row change
- [ ] message `-016` archived, then `archive-plan --plan-id PLAN-13` (last act)

## Follow-Ups

Routing applied under the `default` plan profile (`standards/plan-profiles/default.md`, **Handling leftovers**): no layer-3 defect above minor; no follow-up becomes a spec without the operator's word.

- PLAN-11 (tooltips): the account link below 1024 px has no hover text since the `title` went — **folded into the spec's survey as a re-grounding note** (no surface change: `TopBar.svelte` was already declared) and a **Watch**.
- The mock route `GET /api/v1/directory/me` for `local` and `no-rights` — **Watch**, an owner decision (lesson `2026-12-11-09-006`); a small plan only on the operator's word.
- L3-1, L2-3 (the avatar-only link's name and its missing "current" mark for sighted users) — **recorded in this landing**; a candidate for a small fix plan on the operator's word.
- The screenshot critique for the top bar — **recorded** as a deviation; the sweeps on `main` after #137 join the existing sweep Watch.
- Lessons for the plan-marshall side — filed, routed by the `lessons` verb.
