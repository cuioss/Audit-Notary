# PLAN-13: The user's name in the top bar leads to the user's own information

epic: ui-extensibility
workstream: WS-07

> Staged plan spec — one shippable unit of work, ready for `/plan-marshall` hand-off.
> Lives at `plans/PLAN-13-user-name-links-profile.md` and is queued as one row file, `queue/PLAN-13.json`.
> The orchestrator EMITS the command below; it never launches the plan inline.
> This spec is SELF-SUFFICIENT: the emitted command is a one-line pointer and carries no brief.

## Objective

The owner (2026-12-08): "User name on top-right: instead of a plain text it should provide a link to the user
information."

Today (`9a4ceb5`) `web-app/src/lib/shell/TopBar.svelte:75-88` draws the signed-in user as a `span` with the avatar, the
name (hidden from assistive technology), a visually hidden "Signed in as {name}" (`data-testid="user-name"`) and a native
`title`; beside it the sign-out button. The user's own information is the own directory entry at `/settings/profile`
(`canonical-addresses.json:103`, `views/directory/ProfileView.svelte`, routed in `views/AppRouter.svelte:86`). Below
1280 px the name's text is hidden (`TopBar.svelte:182-208`).

After this plan the avatar and name are one link to `/settings/profile`, named "Your profile, signed in as {name}" (the
plan words it in both languages), marked current while the profile is open, and reachable the same way on the phone.

## Deliverables

1. **The link.** `TopBar.svelte`: the user block becomes a kit `Link` (or the kit's link-styled element) to
   `/settings/profile`, with the avatar and the visible name inside it, an accessible name that keeps the visible name
   in it (WCAG 2.1 SC 2.5.3), `aria-current="page"` on the profile, the native `title` replaced by the kit's tooltip if
   PLAN-11 has landed (otherwise removed — the name says it). Sign-out stays a separate button. Below 1280 px the
   avatar alone is the link, with the same accessible name; on the phone the plan checks where the user reaches the
   profile today (the bottom bar's *More*, the Settings lens) and keeps one obvious way.
   - Skills: pm-dev-frontend:javascript, pm-dev-frontend:css
   - Persona: implementer
2. **What the profile shows.** The plan checks that `/settings/profile` serves as "the user information" for every kind
   of user the scenarios hold (an administrator, a reader, a local user, a user on first login without an entry, a user
   whose entry is unbound): where it shows nothing useful, it says so and offers the right next step (the first-login
   view, for example). It adds NO session or rights view: the session belongs to Token Sheriff (`AGENTS.md`,
   ADR-0004), and a request for one goes to the owner.
   - Skills: pm-dev-frontend:javascript
   - Persona: implementer
3. **Tests and documentation.** `shell/shell.test.ts` (the link's address, name and current state), the access tests
   that read `user-name` (`views/access/access.test.ts`, `web-e2e/tests/access.spec.js`, `web-e2e/tests/login.spec.js`)
   updated to the new element; one end-to-end check that the name opens the profile at desktop and phone width;
   `doc/concepts/visual-design.adoc` (the top bar), `doc/specification/web-app.adoc` (the shell's top bar, if it states
   the user block).
   - Skills: pm-dev-frontend:javascript, pm-dev-frontend:jest-testing, pm-documents:ref-documentation
   - Persona: module-tester

## Standing Constraints

- **Design skill first** (`/audit-notary-design` with its lenses) before the `.svelte` edit; the screenshot critique
  runs for the top bar at 1440/1024/390 px, light and dark, en and de, and with the profile open.
- Every visible or accessible text is a catalogue key in both languages; German written, not translated.
- Login, session and logout are Token Sheriff's (ADR-0004): this plan changes no behaviour of sign-out or the session.
- No dependency. At most 100 files (the plan changes about 10). Builds through the registered build server.
- **Review and merge (AGENTS.md, Git Workflow, step 6):** the review bots stay on; the plan hands the pull request to
  the merge queue only when the checks are green, no thread is open and `coderabbit` has reviewed THE HEAD THAT IS
  MERGED, read at the provider; otherwise it stops and reports.
- Sonar: an open finding is fixed in a pushed commit, or DISMISSED ONLY ON THE OPERATOR'S SELECTION (the question tool
  names each key; the progress record records `operator-selected: {issue-key}: {reason}`; transmitted through
  `plan-marshall:workflow-integration-sonar:sonar_rest transition --issue-key {key} --transition {falsepositive|wontfix}`);
  the gate reads the open-finding count at the head, `unknown` for a failed read and never `0`.

## Done when

- The shell test of the link fails at `9a4ceb5` (the name is no link) and passes at the head; the end-to-end check
  passes at desktop and phone width.
- The access and login tests hold at the head with the new element.
- `npm run lint`, `npm run check`, `npx vitest run --coverage` (thresholds) pass; the declared end-to-end subset passes;
  the sweeps are left to CI after the merge, and the pull request says so.
- The Sonar open-finding read at the head is `0` or every key is operator-selected; a failed read is `unknown`.

## Claim Labels

- OBSERVED: `TopBar.svelte:75-88` draws the user as a `span` with `title`, `Avatar`, an `aria-hidden` name and a hidden
  `user-name` text; `:182-208` hides parts below 1280 px — read at `9a4ceb5`.
- OBSERVED: `/settings/profile` is the route `settings.profile` (`canonical-addresses.json:103`) drawn by `ProfileView`
  (`AppRouter.svelte:86-87`).
- OBSERVED: `user-name` is read in `shell.test.ts`, `views/access/access.test.ts`, `web-e2e/tests/access.spec.js` and
  `web-e2e/tests/login.spec.js`.
- Verify-first clause: the plan re-reads the top bar at its base; PLAN-11 or PLAN-12 may have changed it.

## Expected Surface

- OBSERVED: `web-app/src/lib/shell/TopBar.svelte`
- OBSERVED: `web-app/src/lib/shell/shell.test.ts`
- OBSERVED: `web-app/src/lib/views/access/access.test.ts`
- OBSERVED: `web-app/src/lib/views/directory/ProfileView.svelte`
- OBSERVED: `web-app/src/lib/views/directory/profile.test.ts`
- OBSERVED: `web-app/src/main/resources/META-INF/audit-notary/messages/messages_en.properties` [append]
- OBSERVED: `web-app/src/main/resources/META-INF/audit-notary/messages/messages_de.properties` [append]
- OBSERVED: `web-e2e/tests/access.spec.js`
- OBSERVED: `web-e2e/tests/login.spec.js`
- OBSERVED: `doc/concepts/visual-design.adoc` [append]
- OBSERVED: `doc/specification/web-app.adoc` [append]

## Dependencies and Sequencing

- Depends on: none
- Overlaps with: PLAN-11 (`TopBar.svelte`, docs), PLAN-12 (the top bar), PLAN-07 (`ProfileView.svelte`,
  `profile.test.ts`) — the gate pairs by surface.
- Adjacent to: Token Sheriff's session view (not built here).

## Hand-Off Command

```text
/plan-marshall task="implement .plan/orchestrator/ui-extensibility/plans/PLAN-13-user-name-links-profile.md"
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates and edits NO file under
`.plan/orchestrator/` other than its own `inbox/{sender}-{seq}` message — the orchestrator owns every other ledger
write — and reports its outcome through its PR and its inbox message. The inbox exception's qualifiers and the sole
sanctioned write mechanism are stated in `persona-plan-orchestrator/standards/orchestration-model.md` § Ledger
Write-Boundary.
