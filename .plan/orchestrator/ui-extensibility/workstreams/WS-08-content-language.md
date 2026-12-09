# WS-08: User language and content language

epic: ui-extensibility

> Charter document for one workstream. Lives at `workstreams/WS-08-content-language.md` and is tracked in the
> `workstreams[]` field of the epic header, `status.json`.

## Charter

The app separates the user language (the interface's, per user) from the installation's content language (decision
(l), 2026-12-09): binding texts, first of all the OWASP SAMM model, are shown in the content language whatever the user
language; the interface around them follows the user. The SAMM model exists in English and German (an own German
translation, owner's decision of 2026-12-08, since OWASP publishes none), and every other piece of reference data that
mixes the languages today is fixed. Verified in the running app through the browser MCP; no integration test (owner).
Closed when PLAN-14 has landed.

## Scope

- In scope: the SAMM model texts per language and the request that serves them; a sweep of every lens in German and in
  English for reference texts in the other language, fixed in the data.
- Out of scope: texts a user wrote (they stay as written); the incident report (English by decision); catalog entry
  names per language (WS-02, PLAN-05).

## Plans

| Plan | Status | Notes |
|------|--------|-------|
| PLAN-14-samm-model-in-german | staged | German SAMM model (own translation, CC BY-SA 4.0), the content-language setting, the model shown in it; sweep of mixed texts |

## Sequencing and Surface Notes

- After PLAN-15 (the terms and the test for a binding text); touches the SAMM model fixtures, the SAMM model request,
  the SAMM views' reading of it, `audit-notary.yaml`'s specification and the configuration page.
