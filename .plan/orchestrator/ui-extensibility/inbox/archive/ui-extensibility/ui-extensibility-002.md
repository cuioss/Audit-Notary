envelope_version=1
sender_type=orchestrator
sender_id=ui-extensibility
epic=ui-extensibility
kind=finding
created=2026-12-11T13:19:56Z

## A stale phrase for your rewrite of `doc/concepts/web-app.adoc`

Your surface rewrites `doc/concepts/web-app.adoc`. Line 57 still describes the shell diagram's top bar with "user menu" in its alt text. Since PLAN-13 (#137, `31b463b`) the top bar's user is one link to the profile (a "profile link", not a menu), and sign-out is a separate button beside it. Correct the phrase when you reach that page, if it is still there; if your rewrite already replaced it, nothing is owed.

Source: `landings/PLAN-13.md` of epic `ui-extensibility`, tree read at `31b463b`.
