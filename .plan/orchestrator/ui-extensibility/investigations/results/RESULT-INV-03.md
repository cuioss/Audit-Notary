# RESULT INV-03: The permissions of a content element

Investigation of the epic `ui-extensibility`, 2026-12-21. Bound by `INV-00-ground-rules.md`. Read-only: no product
file, no `doc/` page, no branch was changed.

## 1. Question as understood

The operator asks: "Each component must only be displayed (read) if a user has permission (one claim for the
corresponding component-access, colon-separated, modelled at the descriptor) and needs a scope for writing, like
`isms_write`."

A *component* is a content element: a module or a document category (ADR-0009). The question is what a right is, how
it is named, where its name comes from, who grants it, and where it is checked. How a workflow transition names the
right it needs belongs to INV-02. What the descriptor is and where a view binds belongs to INV-01. I assume the display
descriptor of ADR-0009 as it stands: `display` in `category.yaml`, on each entry of `kinds.yaml`, and in
`modules/<id>.yaml`.

**The readings weighed.**

| # | Reading | Verdict |
|---|---|---|
| R1 | The descriptor declares one read *claim* (`<prefix>:<element>`) and one write *OAuth scope* (`isms_write`), and the token carries both | Partly adopted. The per-element read permission and its colon form are adopted. The write permission as an OAuth scope of the user's session is rejected (§3, F-X1 to F-X3) |
| R2 | "Claim" and "scope" are two names for two per-user permissions from one source: the user's groups (or local roles), mapped by `rights` | **Adopted for the user.** This is ADR-0008's model, made concrete and named |
| R3 | The write permission is an OAuth scope of the access token, not a group | Adopted **only for the agent** (the MCP client), where a scope caps the client below the user. That design is already specified (AUN-MCP-4) |
| R4 | "Claim" means the `groups` claim | Adopted as the *transport*: the groups claim (or the local roles) carries the user's groups. Whether a group may also *be* a permission identifier is owner decision C |
| R5 | Colon against underscore is a deliberate difference | Rejected. The underscore form can collide (§5.2). One grammar, colon only |

**The reading in one sentence.** Each content element has three rights: read, edit (the operator's "write") and
approve (release). Each right has a fixed, derived name `audit-notary:<element>:<action>`. A user holds a right through
their groups, by the `rights` map of `audit-notary.yaml`. Without read on an element, the user does not learn that the
element exists. An agent is also capped by the coarse scopes of its token.

## 2. Evidence base

- **Commits:** Audit Notary `5d94cb17` (`git rev-parse --short HEAD` in `/Users/oliver/git/Audit-Notary`), Token
  Sheriff `0545cffd`, git-document-repository `9639744`.
- **Documents, by section:**
  - ADR-0008 (*Rights per Content Element*, Consequences, Alternatives, Implementation Order) and ADR-0009.
  - Concepts: `choices-and-catalogs` (*Display Descriptor*), `configurable-content` (*Category Entry*, *Display
    Descriptor*, *Rail*, *Rights*, *Rights in the Views*), `authentication-and-identity`, `mcp-server`,
    `local-mcp-gateway`.
  - Specification: AUN-AUTH-2, -4, -6; AUN-CONF-1, -4, -5; `rest-api.adoc` (outcomes, session, due, events, rail,
    references, *Session Without Rights*); AUN-MCP-4; AUN-DP-2.
  - Token Sheriff: VALIDATION-2.2 and -14.2, the MP-JWT page, the Keycloak FAQ. The library: GDR-FORMS-7 and -8.
  - Plans PLAN-06, -07, -08, -21 and -22, and the epic's decisions (x) and (y) (grep).
- **Code:**
  - Server: `RightsMapper`, `Action`, `RightSettings`, `ConfigurationLoader`, `LoginService`,
    `TokenSheriffConfigSourceFactory`, `SessionResource`, `RequestGate`, `DueResource`, `EventsResource`.
  - Web app: `access.ts`, `types.ts`, `categories.ts`, `nav.ts`, `AppShell.svelte`, `AccessNotices.svelte`.
  - Mock: `Requirement.java`, `MockEngine.java`.
- **External sources,** fetched 2026-12-21 and cited in §3.3.
- **Counts, by `grep`:**
  - 26 non-test web-app files read rights by repository (`actionsOn|session.rights|canEditSamm|right.repository`).
  - 13 mock scenarios carry `rights`.
  - 2,239 `"requires"` members in the fixtures (987 in `workshop.json`), each naming a repository.
  - 13 repository aliases in use.

## 3. Findings

### 3.1 BUILT

- **B1 Per repository.**
  - `RightsMapper.java:54-73` maps groups to alias to `Set<Action>`.
  - `RightSettings.java:21` is `(repository, actions)`.
  - `Action.java:20-32` is `READ`, `EDIT` ("Drafts, saves and transitions that are no release"), `APPROVE` ("Releases,
    with step-up") and `ADMINISTER_CATALOGS`.
  - `ConfigurationLoader.java:301-326` validates them.
- **B2 No server request checks a right.**
  - The only consumer is `SessionResource.java:50`, which lists the rights.
  - `RequestGate.java:31-41` checks the session and CSRF only.
  - `DueResource.java:23-28` answers empty, and `EventsResource` does not filter.
  - No document, list, search or report request exists.
- **B3 It fails closed.** `LoginService.java:232-278` reads the configured groups claim (`OidcSettings.java:24`) from the
  ID token. A missing or malformed claim yields no group, so the user has no right.
- **B4 The application is the browser session's OAuth client and requests no permission scope**
  (`TokenSheriffConfigSourceFactory.java:108`: `openid,profile,email`).
- **B5 The web app works per repository.**
  - `types.ts:15-18` is `Right {repository, actions}`.
  - `categories.ts:91-93` has `actionsOn`.
  - The rail is the constant `LENSES` (`routes.ts:11`, `nav.ts:50`). Only *Documents* depends on the session
    (`AppShell.svelte:42-50`).
  - `AccessNotices.svelte:17` shows the no-rights notice.
- **B6 The mock works per repository.**
  - `Requirement {repository, action}`.
  - `403` when a requirement is not held (`MockEngine.java:340-353`).
  - `404` for an unknown id of a held repository (`:357-367`).
  - `403` for a session without rights (`:285-287`).
- **B7 `GET /api/v1/rail` is built nowhere.**

### 3.2 SPECIFIED (not built)

- **S1 ADR-0008.**
  - `rights` maps a group to `[{element, actions}]`; a repository grants no right.
  - "Every reading path filters by content element": search, Due, Reports, MCP, listings, diff, events.
  - A reference into an unreadable element is not found.
  - "Nothing of this record is built yet"; its plans 1 (mock) and 2 (server) build it.
- **S2 AUN-CONF-1** (`configuration.adoc:131-137`, validation `:381-383`): per element with `read`, `edit`, `approve`,
  `administer-catalogs` (on `catalogs`) and `administer-categories` (on `configuration`).
- **S3 AUN-AUTH-2** (`authentication.adoc:111-166`), still per repository.
  - "No other source (directory role, token scope alone) grants a right" (`:153-155`).
  - `administer-configuration` comes only from the service level.
  - Local roles are groups (`:328`, `:340`).
- **S4 Configurable Content, *Rights*** (`:836-852`): an entry "is shown only to a user who may read that content
  element".
  - The rail, bar, palette and go-to keys are filtered.
  - "The fixed lenses are shown to every user who is logged in, and each shows only what the user may read."
  - Views grant no right (`:974-976`).
- **S5 REST.**
  - `NOT_FOUND` includes "or the user may not read it" (PROVISIONAL, `rest-api.adoc:74-76`).
  - References into an unreadable element resolve `found: false` (`:500-510`).
  - The rail omits unreadable elements (`:170-190`).
  - The session is still `{repository, actions}` (`:127-139`).
  - The schema rows answer `403` (`:473-486`).
  - *Session Without Rights* answers `403` (`:7006-7016`).
- **S6 MCP** (AUN-MCP-4, `mcp-server.adoc:114-147`).
  - The scopes `audit-notary:read`, `:write` and `:request-release`.
  - "The effective permission must be the intersection of the token's scopes and the user's rights."
  - A missing right is the tool error `FORBIDDEN`; local users have no scopes (`:255`).
  - No tool completes a release.
- **S7 Release.** AUN-AUTH-4 has step-up per transition. In the library (GDR-FORMS-7), a `finalize` transition ("every
  approval is one") requires identity verification by default, and an `intermediate-save` never does.
- **S8 Applying** (`configuration.adoc:714-719`): rights are re-mapped per open session, and events are checked before
  delivery.
- **S9 Element ids** follow `[a-z0-9][a-z0-9._-]{0,127}` plus reserved ids (`configurable-content.adoc:650-662`): no
  colon.
- **S10 Token Sheriff.**
  - It authorizes by scope and by roles or groups (VALIDATION-2.2).
  - Required scopes are static annotations, checked against RFC 6749 at build time (VALIDATION-14.2).
  - Its Keycloak FAQ warns of the full group path `/test-group`.
  - Groups by claim or by SCIM is open (identity concept).

### 3.3 External facts (verified 2026-12-21)

- **X1 Scope grammar (RFC 6749 §3.3).** `scope-token = 1*( %x21 / %x23-5B / %x5D-7E )`; the strings are
  "case-sensitive ... defined by the authorization server"
  (https://www.rfc-editor.org/rfc/rfc6749.html#section-3.3, repeated in Appendix A.4). Colon, underscore, dot and hyphen
  are allowed; space, `"` and `\` are not.
- **X2 A scope belongs to the client, not the user.**
  - RFC 9068 §2.2.3: scope strings "MUST have meaning for the resources indicated in the "aud" claim".
  - RFC 9068 §2.2.3.1, outside delegation: "SHOULD use the "groups", "roles", and "entitlements" attributes"
    (https://www.rfc-editor.org/rfc/rfc9068.html).
  - Entra: `scp` holds what "the client application has requested (and received) consent" for, and "The application
    isn't able to access anything the signed in user couldn't access"
    (https://learn.microsoft.com/en-us/entra/identity-platform/access-token-claims-reference;
    https://learn.microsoft.com/en-us/entra/identity-platform/permissions-consent-overview).
- **X3 Keycloak can tie a scope to the user only by configuration.**
  - The guide: "the client scope applies only if the user is permitted to use it ... when a client scope has role scope
    mappings defined, the user must be a member of at least one of the roles". Optional scopes apply "only when
    requested by the scope parameter" (Keycloak Server Admin Guide 26.8, *Client scopes permissions*, *Optional Client
    Scopes*).
  - Client-scope names accept exactly the RFC 6749 set (`ClientScopeResource.java`, source).
  - The preview *parameterized scopes* (formerly dynamic scopes, off by default) reads a colon as
    `scopeName:parameterValue`, with the longest prefix winning.
- **X4 Group names.**
  - Keycloak refuses only blank names and control characters (`GroupsResource.java`, source).
  - The Group Membership mapper's "Full group path" defaults to `true` (`GroupMembershipMapper.java`, source).
  - Entra emits group GUIDs by default and display names only for groups assigned to the app. It recommends app roles
    (`roles`) for new applications. Beyond 200 groups in a JWT it emits an overage pointer instead of `groups`
    (claims reference above; https://learn.microsoft.com/en-us/entra/identity/hybrid/connect/how-to-connect-fed-group-claims).
- **X5 Other providers.**
  - Dex has no custom scopes: the list is "exhaustive", and any other scope gets `invalid_scope`
    (https://dexidp.io/docs/configuration/custom-scopes-claims-clients/; `server/authflow/request.go`, source).
  - Auth0's examples use `read:messages`, but Auth0 mandates no form
    (https://auth0.com/docs/get-started/apis/scopes/api-scopes).
- **X6 MCP.** Clients "MUST implement Resource Indicators", and servers "MUST validate that access tokens were issued
  specifically for them". The 2025-11-25 examples use `files:read`
  (https://modelcontextprotocol.io/specification/2025-06-18/basic/authorization;
  https://modelcontextprotocol.io/specification/2025-11-25/basic/authorization).

### 3.4 What follows for question 1 (semantics)

- **F-X1 A write scope cannot say "this user may write ISMS" in the browser session.**
  - The application is the client (B4), so it would request the same scope for every user.
  - The scope would reflect the user only where every installation ties a client scope to roles (Keycloak, X3).
  - It is impossible with Dex (X5) and not what Entra's `scp` means (X2).
  - AUN-AUTH-2 already excludes "token scope alone" (S3).
- **F-X2 A scope is right for the agent.** The gateway's token is issued to a client acting for the user, bound to the
  server's audience (X6). The scope caps the client, and the user's rights cap the rest: the specified intersection
  (S6).
- **F-X3 The agent that can never release needs no scope.** No tool completes a release (S6), which is a stronger cap
  than any scope.
- **Conclusion.** A permission of the user is a property of the user, carried by groups or roles and granted through
  `rights`. A scope is a property of a token and only caps a client other than the application itself.

## 4. Options

**O1 Leave as is: build ADR-0008 as specified.**
- What it is: rights per element in `rights`, the actions `read`, `edit` and `approve`, and the coarse agent scopes.
- Change: none beyond ADR-0008's plans.
- Cost:
  - The operator's *named* permission per component is not met.
  - An identity-provider administrator has no fixed name for a group or an app role.
  - The tests and the documentation keep pairs `{element, actions}` with no name.
- Forecloses nothing.

**O2 One derived name per right, and `rights` grants it (recommended).**
- What it is: O1, plus each right `(element, action)` gets the fixed name `audit-notary:<element>:<action>`, derived
  from the element id and never stored.
- The name is the vocabulary of the session wire, the mock's `requires`, the administration view, the guidance for
  identity-provider administrators, and the one check function.
- `rights` stays the one grant path (decision (y)). A group or app role named after a right is mapped one to one.
- Cost: a naming function on the server and in the web app, and one wire shape. ADR-0008 changes that shape anyway.
- Forecloses nothing: a direct grant (C) or per-element agent scopes (§6) can reuse the names.

**O3 The literal reading.** The descriptor declares a read claim and a write scope, the token carries them, and
`rights` goes.
- Change: an `access` block per element; rights are read from the token; `rights` leaves AUN-CONF-1; the browser login
  requests a write scope per element.
- Cost:
  - It reverses decision (y) and ADR-0008.
  - Rights leave the signed, versioned configuration, which is the auditor's record of who could change the ISMS.
  - It fails with Dex (no custom scopes) and with Entra's GUID groups.
  - Keycloak needs a client scope and role mapping per element, maintained outside the application.
  - A new document category stays unusable until the identity provider changes.
  - It conflicts with S3, and with local users unless their roles imitate scopes.

## 5. Recommendation: O2

### 5.1 What a right is

A right is the pair `(element, action)` with `action ∈ {read, edit, approve}`. These are the actions of `Action.java`
and AUN-CONF-1, unchanged.

- **read**: the element exists for the user. It appears in the rail, bottom bar, palette, go-to keys, search, Due,
  Reports and events, and its documents and lists are answered. Every other action requires it.
- **edit**: the operator's "write". It covers drafts, saves and every transition that is no release (`Action.EDIT`
  today).
- **approve**: release, a `finalize` transition (GDR-FORMS-7), with step-up per AUN-AUTH-4. It stays separate (owner
  decision A). The current cases: the approver role of the local-users example (`authentication.adoc:328`
  `isms-editors,isms-approvers`), `release.json`, and the `approve` checks in the four `*ReleaseView.svelte`.
- **Not tied to an element, unchanged:** `administer-catalogs` on `catalogs`, `administer-categories` on
  `configuration`, and `administer-configuration` from the service level.

### 5.2 The grammar

| Item | Form | Example | Characters, case | Max length |
|---|---|---|---|---|
| Read right | `audit-notary:<element>:read` | `audit-notary:isms:read` | `[a-z0-9._:-]`, lower case, exact match | 146 |
| Write right | `audit-notary:<element>:edit` | `audit-notary:isms:edit` | as above | 146 |
| Release right | `audit-notary:<element>:approve` | `audit-notary:supplier-assessment:approve` | as above | 149 |
| `<element>` | module or document-category id | `isms`, `supplier-assessment` | `[a-z0-9][a-z0-9._-]{0,127}` (S9) | 128 |
| Agent scope (unchanged) | `audit-notary:<operation>` | `audit-notary:write` | AUN-MCP-4 | — |

- **Colon as the separator.** It is the one character an element id cannot hold (S9), so a name splits without
  ambiguity and no two elements' names collide.
- **Why not underscore.** With `<element>_write`, element `foo`'s write right equals the read form of a legal category
  `foo_write`.
- **Why not dot.** The dot is allowed in ids.
- **Segment count.** Three segments name a right and two name an agent scope, so the two cannot be confused.
- **Prefix.** `audit-notary` follows `AGENTS.md` and the existing agent scopes (S6).
- **Valid everywhere it is needed.** Every character is in the RFC 6749 set (X1), and the name is a valid Keycloak group,
  client-scope or role name (X3, X4). It can therefore serve unescaped as a group name, an app-role value or a later
  scope.
- **Case.** Lower case, matched exactly: scopes are case-sensitive (X1), and `LoginService` compares group values as
  written.
- **Keycloak caveat.**
  - With the default full group path, a value arrives as `/audit-notary:isms:read`. The administrator either switches
    the path off, as Token Sheriff's FAQ advises, or writes the slash in `rights`.
  - If an installation turns on Keycloak's preview *parameterized scopes*, a colon client scope is read as
    `name:parameter` (X3). That matters only for the deferred per-element agent scopes (§6).
- **The operator's two example forms do not differ in kind.** The underscore was an accident of the example.

### 5.3 Where it is declared

The name is **derived** (owner decision B), and its only input is the element id: `id` in `category.yaml`, `module` in
`modules/<id>.yaml`.

- The id is already validated, unique and fixed once chosen (ADR-0009 *Risks*). A derived name is therefore no new
  attacker-influenced text and cannot be wrong or collide.
- A declared name would need grammar, uniqueness and reserved-prefix rules, for no current case: every other group name
  is served by `rights`.
- Nothing goes into `display`, which is shared with catalog entries and `enum` values (choices-and-catalogs).
- Nothing goes into `kinds.yaml`: rights are per element (§6).

"Modelled at the descriptor" is read as: the descriptor is the name's *source*, not its store. The element's
administration view shows the three names and the groups `rights` maps to each.

If B = declare, the name goes into a block `access` *beside* `display`, written complete with the derived defaults when
the element is created or switched on, as a module file already is:

```yaml
# categories/supplier-assessment/category.yaml  (only if decision B = declare)
id: supplier-assessment
display: { ... }            # unchanged, ADR-0009
access:                     # defaults written complete; validated: grammar, unique, prefix audit-notary:
  read:    audit-notary:supplier-assessment:read
  edit:    audit-notary:supplier-assessment:edit
  approve: audit-notary:supplier-assessment:approve
```

### 5.4 How it relates to `rights` (question 4)

`rights` keeps its specified shape and stays the one grant path. Decisions (y) and (x) and ADR-0008 hold: the rights
stay in the signed configuration area, and the path-scoped signer is untouched.

```yaml
# audit-notary.yaml → rights (shape unchanged, ADR-0008)
rights:
  isms-team:                       # an existing group of the provider
    - {element: isms, actions: [read, edit]}
    - {element: threat-models, actions: [read]}
  "audit-notary:isms:approve":     # a group or app role named after the right, mapped one to one
    - {element: isms, actions: [read, approve]}
```

The session answers names in place of `rights: [{repository, actions}]`, which ADR-0008 must replace anyway:

```json
{ "permissions": ["audit-notary:isms:read", "audit-notary:isms:edit", "audit-notary:threat-models:read"],
  "administration": ["administer-catalogs"] }
```

### 5.5 The check: one function and its truth table

```java
/** The one decision; the server alone decides, the web app only hides. */
Decision decide(Set<String> permissions,            // names the user's groups grant via rights
                @Nullable Set<String> tokenScopes,  // the agent's scopes; null for the web session and local users
                String element, Operation op,       // READ, SAVE (draft, save, transition no release), RELEASE, REQUEST_RELEASE
                boolean stepUpRequired, boolean stepUpMet);
// Decision: PERMITTED | NOT_FOUND | FORBIDDEN | STEP_UP_REQUIRED | INSUFFICIENT_SCOPE
```

| # | Caller | `:read` | `:edit` | `:approve` | Operation | Step-up required / met | Result |
|---|---|---|---|---|---|---|---|
| 1 | any | no | any | any | any | any | `NOT_FOUND` (404; the element is not revealed) |
| 2 | any | yes | any | any | READ | — | `PERMITTED` |
| 3 | web | yes | no | any | SAVE | — | `FORBIDDEN` (403) |
| 4 | web | yes | yes | any | SAVE | no / — | `PERMITTED` |
| 5 | web | yes | yes | any | SAVE | yes / no | `STEP_UP_REQUIRED` (only if a workflow declares `verify-identity` on a non-finalize transition) |
| 6 | web | yes | any | no | RELEASE | — | `FORBIDDEN` |
| 7 | web | yes | any | yes | RELEASE | yes / no | `STEP_UP_REQUIRED` |
| 8 | web | yes | any | yes | RELEASE | yes / yes, or step-up off | `PERMITTED` |
| 9 | agent | yes | any | any | any | — | scope first (`audit-notary:read` READ, `:write` SAVE, `:request-release` REQUEST_RELEASE); missing → `INSUFFICIENT_SCOPE` (403 + challenge); then rows 1–5 |
| 10 | agent | yes | any | any | RELEASE | — | impossible: no tool exists (S6) |
| 11 | agent | yes | yes | any | REQUEST_RELEASE | — | `PERMITTED` (assumption: requesting needs `edit`; INV-02 may refine) |
| 12 | no claim, or malformed | — | — | — | any | — | no groups → no permissions → *A Session Without Rights* (B3, S5): fail closed |

Further rules:

- A name for an unknown or switched-off element grants nothing.
- The validation refuses a `rights` entry with `edit` or `approve` and without `read` (decision F).
- A session with no permission at all keeps today's `403` (S5), which reveals nothing.

### 5.6 Enforcement checklist (question 6)

**Server.** Only the session listing is built (B2); every other place is specified and still to build.

- [ ] `security/RightsMapper.java`: per element, names, `decide`.
- [ ] `config/RightSettings.java` and `ConfigurationLoader.java:301-326`: `element`, and rule F.
- [ ] `web/SessionResource.java:50`: `permissions` and `administration`.
- [ ] Document, draft, release and list requests (rest-api *Document Lifecycle*): rows 1–8.
- [ ] Category schema rows (`rest-api.adoc:473-486`): `404` in place of `403` (E).
- [ ] `references/resolve` (`:500-510`) and the reference check of a save (AUN-DP-2): an unreadable target is not found.
- [ ] Search and index (AUN-GEN-2, -3), `web/DueResource.java`, Reports (AUN-WEB-3): filter by element.
- [ ] `web/EventStream.java` / `EventsResource.java`: check each event before delivery (S8).
- [ ] `GET /api/v1/rail` (not built): omits unreadable elements.
- [ ] MCP tools (AUN-MCP-4): scope, then `decide`. An unreadable element is the tool error `NOT_FOUND`, not
  `FORBIDDEN`, so ids cannot be probed.

**Web app.** It hides only.

- [ ] `api/types.ts:15-18` gets `permissions`; `documents/categories.ts:91` `actionsOn` becomes `may(session, element,
  action)`; also `samm/rights.ts` and the 26 files of §2.
- [ ] `shell/nav.ts:50`, `NavRail.svelte` (with the go-to keys), `BottomBar.svelte`, `CommandPalette.svelte`: from the
  rail request.
- [ ] `routes.ts` and `views/AppRouter.svelte`: an unreadable element's address shows `NotFoundView`, as an unknown one
  does.
- [ ] `views/WelcomeView.svelte`: readable elements only.
- [ ] `shell/AccessNotices.svelte` and `access/access.ts:31`: meaning unchanged.
- [ ] `catalogs/catalogs.ts:147` and `configuration/model.ts:29`: read `administration`.

**Mock and tests.**

- [ ] `Requirement.java` and `Right.java` move to elements; the 13 scenarios' `rights` become names;
  `MockEngine.java:357-367` answers `404` into an unreadable element.
- [ ] A new scenario `element-reader`, with read on `isms` only.
  - e2e: the rail, palette and go-to keys show ISMS and the fixed lenses only; a threat-model deep link shows
    not-found; the ISMS sheet has no save control.
  - The mock answers `404` to the threat-model request and `403` to the ISMS save.
- [ ] A JUnit truth-table test of `decide`, one case per row.

### 5.7 Fixed lenses (question 5)

The fixed lenses survive as specified (S4). *Due*, *Catalogs*, *Reports* and *Settings* are shown to every logged-in
user, and each filters with row 1.

`administer-categories` and `administer-configuration` grant no read of any element's documents. That matches the
three-entry design the operator confirmed on 2026-12-15 (epic line 1069).

### 5.8 Operations (question 7)

- **Seeing and setting access.**
  - The element's administration view shows its three names and the groups that hold them.
  - The `rights` editor (AUN-CONF-5) sets them, each change a signed commit.
  - With the identity provider: map existing groups, or name groups or app roles after the rights. Entra needs app
    roles (`groups-claim: roles`) or GUIDs in `rights` (X4).
  - With local users, roles are group names, so nothing differs.
- **Token size** grows with the user's groups, not with the number of elements. The guidance is coarse groups mapped in
  `rights`, which keeps Entra's 200-group overage away (X4). Web sessions hold groups server-side (ADR-0001), so only a
  bearer token at `/mcp` carries them over the wire.
- **Migration.**
  - One AUN-CONF-4 migration step rewrites each `{repository, actions}` into `{element, actions}` for every element the
    placement map puts in that repository.
  - An element spread over repositories with different rights (`isms`: `isms-core`, `isms-register`,
    `isms-incidents-<year>`) gets the intersection, reported in the configuration view (G).
  - The mock goes first (ADR-0008 plan 1), the server second (plan 2).
- **The first minute after a new category is switched on.** Nobody may read it, including the category administrator,
  and the rail shows it to no one. The overview of content and the element's view mark it "no group may read this
  element".
  - Switching on is the configuration administrator's act (`configurable-content.adoc:846-851`), and the same person,
    in the same save, edits `rights`.
  - No automatic grant: it would be a write outside `categories/` and a surprise.

## 6. Deliberately not doing

| Not doing | Trigger that would change it |
|---|---|
| Write as an OAuth scope of the browser session (`isms_write` at login) | A provider in use that grants scopes per user, *and* an owner decision to take rights out of the configuration (reverses (y)) |
| Per-element agent scopes (`audit-notary:isms:edit` at `/mcp`) | An agent must be capped *below* its user on some elements. Cost: dynamic `scopes_supported`, one provider client scope per element, impossible with Dex, the clash with Keycloak's parameterized scopes (X3, X5) |
| A direct grant from a group value equal to a name, without a `rights` line | Owner decision C = yes. Cost: a second grant path outside the signed configuration, and trust in every source of group names |
| Rights per document type (`kinds.yaml`) | A document type whose readers must differ from its category's (none today) |
| Declared names in the descriptor | Owner decision B = declare |
| Rights from directory roles; groups by SCIM | Already excluded, or open (S3; identity concept, open question 3) |
| An automatic read grant for the administrator who activates a category | Operators report new categories left unreadable |

## 7. Impact on the plans

| Plan or area | Effect | What changes |
|---|---|---|
| PLAN-06 (running) | none | Catalog choices; touches no right |
| PLAN-21 (running) | later plan | Deliverable 2 adds an optional `owner` to `category.yaml` and the module files in `configuration.adoc`. An owner answers for an element and a right permits acting on it, so there is no conflict. The AUN-CONF-1 and AUN-AUTH-2 rewrite starts after PLAN-21 lands (same file) |
| PLAN-07 (staged) | later plan | Edits `no-rights.json`, `local.json`, `release.json` and `degraded.json`, which the scenario migration rewrites too: run the mock plan after PLAN-07 |
| PLAN-08 (staged) | later plan | Tag filters and search must filter by element once rights per element exist; no spec change now |
| PLAN-22 (staged) | none | The rewritten pages follow its rule like every page |
| ADR-0008 *Rights per Content Element* | amend (living ADR) | The derived names, rule F, 404 for an unreadable element |
| AUN-AUTH-2, AUN-CONF-1 | amend | Per element (already ordered by ADR-0008 plan 2), the names, rule F |
| `rest-api.adoc` | amend | Session shape; schema rows answer `404`; `NOT_FOUND` for unreadable is no longer PROVISIONAL |
| `mcp-server.adoc` AUN-MCP-4 | amend | "On the target element"; an unreadable element is `NOT_FOUND` |
| `configurable-content.adoc` *Rights*, *Administration Views* | amend | The names and the "no group may read" mark |

## 8. Proposed follow-up plans

1. **PLAN-R1 Rights per content element: specification and names.** Documentation, about 8 files. First, after
   PLAN-21 lands. Deliverables:
   - ADR-0008 *Rights per Content Element*;
   - AUN-AUTH-2 and AUN-CONF-1;
   - `rest-api.adoc` (session, schema rows, outcomes);
   - AUN-MCP-4;
   - Configurable Content *Rights* and *Administration Views*;
   - identity-provider guidance in `authentication-and-identity.adoc` (Keycloak full path, Entra app roles).
2. **PLAN-R2 Rights per element in the mock** (ADR-0008 plan 1, the rights half). About 25 files. After R1 and
   PLAN-07. Deliverables:
   - `Requirement` and `Right`, the 13 scenarios, the 404 rule;
   - the scenario `element-reader`;
   - the scenario tests.
3. **PLAN-R3 Rights per element in the web app.** About 35 files. After R2; the rail half waits for the rail request of
   the Configurable Content plans. Deliverables:
   - `types.ts`, `may()` and the 26 files;
   - the route guard and the welcome page;
   - the e2e test.
4. **PLAN-R4 Rights per element in the server.** About 12 files. After the repository handling of ADR-0008 plan 2.
   Deliverables:
   - `RightsMapper`, `RightSettings`, `ConfigurationLoader`, `SessionResource`;
   - `decide` and its JUnit truth table;
   - the migration step;
   - the `EventStream` filter.

## 9. Owner decisions needed

- **A.** Does release stay a right of its own (`approve`), apart from the write right? *yes* / *no*. Default **yes**: it
  is specified, used by the release views, and keeps editors and approvers apart.
- **B.** Is the name derived from the element id, or declared in the descriptor? *derive* / *declare*. Default
  **derive**: it can neither be wrong nor collide, and no case needs another name.
- **C.** May a group or app role named exactly like a right grant it without a `rights` line? *yes* / *no*. Default
  **no**: one grant path, in the signed configuration (decision (y)), where a one-to-one line does the same.
- **D.** Per-element agent scopes: *now* / *later*? Default **later**: the coarse scopes plus the user's rights already
  cap the agent.
- **E.** Does an unreadable element answer `404`, like an unknown one, everywhere (the schema rows, specified `403`
  today, and the MCP tool error included)? *yes* / *no*. Default **yes**.
- **F.** Does the validation refuse a `rights` entry with `edit` or `approve` but no `read`? *yes* / *no*. Default
  **yes**.
- **G.** When repository rights are migrated, does an element spread over several repositories get the intersection or
  the union of their rights? *intersection* / *union*. Default **intersection**: fail closed, and the result is
  reported.

## 10. Notes for the other two investigations

Assumed, because neither result was available: INV-01 keeps the display descriptor of ADR-0009, and INV-02 keeps the
library's transition types (GDR-FORMS-7).

- **For INV-01.**
  - Access does not go into `display`. With B = derive, nothing about access is stored at the descriptor.
  - With B = declare, it is a sibling block `access` in `category.yaml` and `modules/<id>.yaml`, never in `kinds.yaml`
    or on a catalog entry.
  - A view binding grants no right. The rail request already omits unreadable elements, so a contributed view needs no
    check beyond the route guard's not-found.
- **For INV-02.**
  - A transition names no right. Its library type decides: `finalize` needs `approve`, plus step-up by default; every
    other transition and `intermediate-save` needs `edit`.
  - An explicit right per transition, if needed, must be `read`, `edit` or `approve` of the same element. A new action
    changes this vocabulary and `Action.java`.
  - Step-up stays the workflow's `verify-identity`, not a right.
- **For both.** The names are `audit-notary:<element>:<action>`, lower case, with colons. They never collide, because an
  element id holds no colon.
