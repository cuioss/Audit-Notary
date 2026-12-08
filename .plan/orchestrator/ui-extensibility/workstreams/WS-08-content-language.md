# WS-08: Content in the user's language

epic: ui-extensibility

> Charter document for one workstream. Lives at `workstreams/WS-08-content-language.md` and is tracked in the
> `workstreams[]` field of the epic header, `status.json`.

## Charter

The app shows its reference content in the language of the interface: the OWASP SAMM model in English and German (an
own German translation, owner's decision of 2026-12-08, since OWASP publishes none), and every other piece of reference
data that mixes the languages today. Verified in the running app through the browser MCP; no integration test (owner).
Closed when PLAN-14 has landed.

## Scope

- In scope: the SAMM model texts per language and the request that serves them; a sweep of every lens in German and in
  English for reference texts in the other language, fixed in the data.
- Out of scope: texts a user wrote (they stay as written); the incident report (English by decision); catalog entry
  names per language (WS-02, PLAN-05).

## Plans

| Plan | Status | Notes |
|------|--------|-------|
| PLAN-14-samm-model-in-german | staged | German SAMM model (own translation, CC BY-SA 4.0), served per language; sweep of mixed texts |

## Sequencing and Surface Notes

- Independent; touches the SAMM model fixtures, the SAMM model request and the SAMM views' reading of it.
