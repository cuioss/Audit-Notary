# INV-03: Model the permissions of a component: one read claim, one write scope, declared at the descriptor

Read `INV-00-ground-rules.md` in this directory first; it binds this task.

Result file: `/Users/oliver/git/Audit-Notary/.plan/temp/ui-extensibility-research/RESULT-INV-03.md`

## The requirement, in the operator's words

"Each component must only be displayed (read) if a user has permission (one claim for the corresponding
component-access, colon-separated, modelled at the descriptor) and needs a scope for writing, like `isms_write`.
Model this carefully."

You must first state how you read this, because it can be read in more than one way. The reading to test first:

- every component (a module or a document category) has a DESCRIPTOR (the display descriptor, ADR-0009 and
  `doc/concepts/choices-and-catalogs.adoc`, "The Display Descriptor");
- the descriptor declares ONE READ permission as a claim value in a colon-separated form (for example
  `<prefix>:<component>`), and ONE WRITE permission as a scope (for example `isms_write`);
- a user without the read claim does not see the component at all (no rail entry, no bottom bar, no palette entry, no
  go-to key, no search hit, no link target, no event, no API answer); a user with it but without the write scope reads
  but cannot save or transition.

Other readings you must weigh and reject or adopt openly: claim and scope both coming from one source; the write scope
being an OAuth scope of the access token against a group of the identity provider; "claim" meaning the groups claim;
the colon and the underscore grammar being deliberate or an accident of the example.

## What exists today (find and verify)

- ADR-0008, "Rights per Content Element": rights are granted per content element in `rights` of `audit-notary.yaml`,
  mapping a GROUP to actions, enforced by the application, with every reading path filtered by element (owner decision
  (y) of 2026-12-09). Specification: `doc/specification/authentication.adoc` (AUN-AUTH-2 Rights, AUN-AUTH-4 Step-Up,
  AUN-AUTH-6 Local Users) and `doc/specification/configuration.adoc`.
- Code: `audit-notary/src/main/java/de/cuioss/notary/audit/security/RightsMapper.java` maps groups to rights PER
  REPOSITORY today, `config/Action.java`, `config/RightSettings.java`, `web/RequestGate.java`; the web app
  `web-app/src/lib/access/access.ts` and `views/access`; the mock and its fixtures. State exactly what is built and
  what is only specified.
- The identity side: `doc/concepts/authentication-and-identity.adoc` ("The Claims and What Becomes of Them"),
  `doc/concepts/local-mcp-gateway.adoc` and `doc/concepts/mcp-server.adoc` (an AI agent acts with the user's token and
  "can never release"), local users with roles (AUN-AUTH-6), and what Token Sheriff delivers to the application: read
  `/Users/oliver/git/TokenSheriff/doc` (validation of audience and scopes; which claims reach the application; groups
  by claim or by SCIM).
- The release transition: `Action.java` documents "drafts, saves and transitions that are no release", so release is
  already a separate action with step-up.

## Questions the result must answer

1. **Semantics.** What is a claim and what is a scope here, and is that the right split? A scope is a property of the
   TOKEN the client requested and the identity provider granted; a group claim is a property of the USER. Which of them
   can express "this user may write ISMS" without letting a client or an AI agent exceed the user's own rights?
   Consider the browser session, the local MCP gateway's tokens, and the agent that must never release.
2. **Grammar.** The exact form of the read claim value and of the write scope: the namespace prefix, the separator
   (colon against underscore against dot), allowed characters, case, maximum length. Check it against the OAuth scope
   grammar (RFC 6749, section 3.3, scope-token) and against what Keycloak and the other identity providers the
   documentation names do with a colon in a scope or a group name (verify; cite). Decide whether the two forms must
   differ, as in the example, and why.
3. **Where it is declared.** At the descriptor: for a module (code and structure; the descriptor is written as a
   default into its file when it is switched on, ADR-0009), for a document category (configuration: `category.yaml`),
   and for a document type (`kinds.yaml`)? Is the claim declared per element or derived by convention from the
   element id? Weigh: a category's id is chosen by the organisation, so a derived claim is attacker-influenced text
   and must be validated; a declared claim can be wrong or collide. Say whether the claim lives in the descriptor
   of INV-01 or in its own small block beside it.
4. **Relation to `rights` of `audit-notary.yaml`.** The owner decided that the administrator maps groups to rights per
   element. The new idea puts the permission identifiers at the descriptor. Reconcile them without two sources of
   truth. Candidate shape to evaluate: the descriptor names the permission identifiers (the vocabulary), and `rights`
   (or the identity provider directly) decides which group or claim carries them. Another candidate: the descriptor
   alone, and `rights` goes. Another: leave `rights` as it is and add nothing. State what each does to the owner's
   decisions (y) and (x) and to ADR-0008.
5. **Write, release and the fixed lenses.** Is `isms_write` one scope for save and transition, with release a third
   permission, or are release and administration separate scopes (compare `Action`, `administer-categories`)? How are
   the fixed lenses (Due, Catalogs, Reports, Settings, the directory pages) treated: "shown to every user who is
   logged in", each filtering what the user may read; does that survive?
6. **Enforcement.** List every reading and writing path that must check the claim or scope, on the server (REST
   requests, search, the Due view, reports, links across elements per AUN-DP-2, the event stream, the MCP tools) and in
   the web app (rail, bottom bar, palette, go-to keys, route guard, the welcome page, the `AccessNotices`). The web
   app only HIDES; the server decides. Decide how an element a user may not read answers (403 against 404, so that its
   existence does not leak) and what a missing or malformed claim does (fail closed). State the test the mock and the
   scenario tests need.
7. **Operations.** How an administrator sees and sets who has which access, for the identity-provider case and for the
   local-users case (roles in the users file); token size with many components; migration from the current
   `rights` and from the repository-based rights; and what happens in the first minute after a new document category is
   switched on (nobody has its claim yet).

## Product wanted

The recommendation must contain: the grammar in one table, a descriptor sketch (module and document category), the
check as one function signature with its truth table (read claim present or not, write scope present or not, step-up
needed or not, result), the enforcement list of question 6 as a checklist with the file for each place, and the
migration path from `rights`.

## Boundaries with the other investigations

INV-01 decides what the descriptor is and where a view binds; assume the display descriptor of ADR-0009 and state it.
INV-02 decides how a transition names its right; you decide what a right is.
