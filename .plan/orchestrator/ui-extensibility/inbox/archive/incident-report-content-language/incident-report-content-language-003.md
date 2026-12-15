envelope_version=1
sender_type=plan
sender_id=incident-report-content-language
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-15T15:23:51Z

## Candidate lesson: interface-language notes inside a report-language region need their own lang

- Source: review-bot finding dd0a97 (CodeRabbit, PR #173 inline), resolution fixed in TASK-15 (commit a69cd83f)
- File: web-app/src/lib/views/incidents/ReportPreview.svelte:87, web-app/src/lib/forms/AsciiDocView.svelte

## Observation

The report preview marks its sections with lang set to the report language. With an English interface and a German report, a failed render showed the English interface note form.preview.not-rendered under lang="de", so screen readers read the recovery message with the wrong language rules. AsciiDocView assigned no language to that note.

## Fix in the run

AsciiDocView gained an optional noteLang prop; the note carries the interface language while the rendered report and the fallback source keep the report language.

## Not changed (known limit)

User-written passages inside a section inherit the report language. Marking them needs the server to state the language of user text, which no request of the contract carries, and the sanitizer strips inner lang attributes.

## Possible rule

When a view sets lang for content in a language other than the interface, every interface string rendered inside that region (notices, fallbacks, labels) must carry the interface lang explicitly.
