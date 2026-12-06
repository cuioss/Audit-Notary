envelope_version=1
sender_type=plan
sender_id=plan-13-screenshot-critique
epic=quality-improvements
kind=finding
created=2026-12-06T21:15:54Z

# The time-zone hint repeats under every date-time field

- Screen: incidents.incident stage (stage Notifications, "Record a notice")
- Width: 1024 (the same at 1440 and 390); theme: light (the same in dark); language: en ("Date and time in the time
  zone Europe/Berlin.", in de the same line in German)
- File: `web-app/src/lib/forms/DateTimeField.svelte`, line 72 (every `date-time` field appends
  `form.date.zone` to its own hints)
- Capture: `.plan/temp/screenshot-critique/shots/incidents.incident-stage-1024-light-en.png`

Seen: the form "Record a notice" holds six "Sent at" fields (Supervisory authority, Data subjects, NIS2 early warning,
NIS2 incident notification, NIS2 progress report, NIS2 final report), and each carries the same line "Date and time in
the time zone Europe/Berlin." under its label, so the page says the same sentence six times within one form. The
request owes this point as "the zone hint that repeats on every date-time field"; whether the line should be said once
per form is the owner's design choice.
