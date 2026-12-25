# INV-03 Permissions: the short version

This is the reading version of `RESULT-INV-03.md`. The full version holds the evidence and the citations.

## The answer

1. Every component (module or document category) has **three rights: read, edit, approve**. Edit is your "write".
   Approve is the release, which needs step-up.
2. Each right has a **fixed name**, `audit-notary:<element>:<action>`, for example `audit-notary:isms:edit`.
3. The name is **derived from the element id**. Nothing new is stored in the descriptor.
4. **Who holds a right** is decided by `rights` in `audit-notary.yaml`, as today (decision (y)). An identity-provider
   group may carry the right's name, and is then mapped one to one.
5. **Write is not an OAuth scope** for a human in the browser. A scope only limits an AI agent, as the MCP spec
   already says.
6. **No read means the element does not exist** for that user: it gets no rail entry, no search hit and no event, and
   every request answers 404.

## Your sentence, taken apart

```
"one claim for the component-access, colon-separated, modelled at the descriptor"
   -> adopted: one READ right per component, colon form, name taken from the descriptor's id

"needs a scope for writing, like isms_write"
   -> human in the browser: NO, it becomes the EDIT right, held through groups like READ
   -> AI agent via MCP:      YES, a scope caps the agent (already specified, coarse)

colon vs underscore
   -> one form, colon only (the underscore form can collide, see below)
```

## Why write cannot be a scope for a human

```
 Browser session                         MCP agent
 ---------------                         ---------
 user ──login──> Audit Notary            user ──login──> local MCP gateway (a client)
                 (the app IS the                          │ token with scope
                  OAuth client)                           ▼   audit-notary:write
                 │                                       Audit Notary
                 │ app asks for the same scopes           │
                 │ for EVERY user                         │ effective = scope ∩ user's rights
                 ▼                                        ▼
   scope says "the app asked",          scope says "this agent may at most write"
   not "this user may write ISMS"       -> exactly what a scope is for
```

- A scope belongs to a token and its client, not to a person. RFC 9068 points to `groups` and `roles` for the user.
- **Dex** has no custom scopes at all. **Entra** `scp` means the app's consent. **Keycloak** ties a scope to a user
  only if each installation configures it for each element.
- The spec already says "no token scope alone grants a right" (AUN-AUTH-2).

## The name

```
   audit-notary : supplier-assessment : approve
   └── prefix ─┘   └── element id ───┘   └ action ┘
     fixed          [a-z0-9][a-z0-9._-]   read | edit | approve
                    max 128, never ':'
```

- **Why the colon.** An element id can never contain a colon, so a name splits unambiguously and two elements can
  never produce the same name.
- **Why not the underscore.** It collides:

```
  element "foo",       write right:  foo_write
  element "foo_write", read right:   foo_write      <- same string, different meaning
```

- **Where the name is valid:** as an OAuth scope (RFC 6749), and as a Keycloak group or client scope. Lower case,
  matched exactly.
- **Agent scopes don't clash:** they have two parts (`audit-notary:write`), a right has three.

## How a user gets a right

```
 Identity provider        audit-notary.yaml → rights           session            check
 ─────────────────        ──────────────────────────           ───────            ─────
 groups claim             isms-team:                           permissions:
 [isms-team,       ─────>   - {element: isms,                   audit-notary:isms:read
  audit-notary:isms:          actions: [read, edit]}    ─────>  audit-notary:isms:edit    ──> decide()
  approve]                "audit-notary:isms:approve":          audit-notary:isms:approve
                            - {element: isms,
 local users: roles           actions: [read, approve]}
 in the users file
 (same path)              signed, versioned config = the audit trail of who could change the ISMS
```

- `rights` stays **the only place that grants**. That keeps every access change a signed commit.
- **Missing or broken groups claim:** no groups, so no rights, so the session is a "session without rights". It fails
  closed.

## The check

```
 request ──> agent? ──yes──> has scope for op? ──no──> 403 insufficient_scope
               │no                 │yes
               ▼                   ▼
            has :read on element? ──no──> 404 NOT FOUND  (existence not revealed)
               │yes
               ▼
            op = READ ───────────────────────────────> OK
            op = SAVE      needs :edit    ──missing──> 403 FORBIDDEN
            op = RELEASE   needs :approve ──missing──> 403 FORBIDDEN
               │held
               ▼
            step-up required and not met? ──yes──> STEP_UP_REQUIRED
               │no
               ▼
               OK
```

- An agent can never release: no tool for it exists. It can only request a release.
- The **server** decides. The **web app** only hides: rail, bottom bar, palette, go-to keys, the welcome page, and the
  route guard (which shows not-found).

## What exists today

| | Built | Specified, not built |
|---|---|---|
| Rights | per **repository** (`RightsMapper`) | per **element** (ADR-0008) |
| Server checks | none; only the session lists the rights | every reading path filters |
| Rail | a fixed constant, not filtered | omits unreadable elements |
| Mock | 403 or 404 per repository | per element |
| Agent scopes | — | `audit-notary:read`, `:write`, `:request-release` |

The model above is mostly **ADR-0008, made concrete and given names**. The real work is building it.

## What happens to a new category

```
 config admin switches category on ──> nobody has :read ──> invisible to everyone
                                                            (category admin included)
              same person, same save ──> adds a rights line ──> visible to that group
```

The overview marks it "no group may read this element". No automatic grant.

## Plans

```
  PLAN-21 lands (running, same file)
        │
        ▼
  R1  spec + names        docs, ~8 files
        │
        ▼                 (after PLAN-07, same scenario files)
  R2  mock                ~25 files, new scenario "element-reader"
        │
        ▼
  R3  web app             ~35 files, may(session, element, action)
        │
  ADR-0008 plan 2 (repository handling)
        │
        ▼
  R4  server              ~12 files, decide() + truth-table test + migration
```

The running plans PLAN-06 and PLAN-21 are not disturbed.

## Your decisions

| | Question | Recommended |
|---|---|---|
| A | Release stays its own right (`approve`), apart from edit? | **yes** |
| B | Name derived from the id, or declared in the descriptor? | **derive** |
| C | May an IdP group named like a right grant it without a `rights` line? | **no** |
| D | Per-element scopes for agents now? | **later** |
| E | Unreadable element answers 404 everywhere, like an unknown one? | **yes** |
| F | Refuse a `rights` entry with edit or approve but no read? | **yes** |
| G | Migrating repository rights: intersection or union? | **intersection** |

## Not doing (and what would change that)

- **Write scope at the browser login:** only if rights should leave the configuration (that reverses (y)).
- **Per-element agent scopes:** only if an agent must be capped below its user.
- **Rights per document type:** only once a document type needs other readers than its category.
- **Granting directly from IdP groups:** only if you answer yes to C.
