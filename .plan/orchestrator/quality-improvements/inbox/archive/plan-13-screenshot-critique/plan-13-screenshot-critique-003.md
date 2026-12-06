envelope_version=1
sender_type=plan
sender_id=plan-13-screenshot-critique
epic=quality-improvements
kind=finding
created=2026-12-06T21:12:18Z

# Configuration page: height and no foldable sections (for the owner's choice)

- Screens: settings.configuration, settings.configuration of a commit (profile config-admin)
- Widths: 1440, 1024, 390; themes: light and dark; languages: en and de
- File: `web-app/src/lib/views/configuration/ConfigurationView.svelte` (the view as a whole; no single line)
- Captures: `.plan/temp/screenshot-critique/shots/settings.configuration-1440-light-en.png`,
  `shots/settings.configuration-390-light-de.png`

Seen: the page is one form with about 15 sections (Settings with Repositories, Access and Categories; Confirming
identity again; Saving; Drafts; Updates from the Git server; Proof of the history; Timestamp service; Access for agents;
Web app; Directory; Import of the service catalog; Defaults for imported services; Protection needs; Categories at a
glance; History of the configuration), all open; no section can be folded. Page heights in px:

| Width | en | de |
|---|---|---|
| 1440 | 7227 | 7570 |
| 1024 | 10597 | 11017 |
| 390 | 13443 | 13702 |

The status card with "Save for everyone" stays in reach (sticky in the margin at 1440, at the top at 390). This is a
finding for the owner's choice (fold the sections, split into pages, or keep), not a fix.
Also seen on the same capture: under "Defaults for imported services", Owner role shows "The list could not be
loaded." in the mock; its cause was not examined.
