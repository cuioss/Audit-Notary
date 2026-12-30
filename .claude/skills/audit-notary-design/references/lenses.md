# The lenses of the web app: their pieces and their rules

Read the paragraph of every lens you change, and of a lens whose pieces you reuse.

`web-app/src/lib/views/catalogs/` is the Catalogs lens (`CatalogsView`, `EntryListColumn`, `EntrySheet`,
`ServiceNeeds`): an entry is a sheet over `SchemaForm` with the category `catalog` and the catalog as the kind, and has
no draft (the last save wins); a retirement is a destructive act behind a confirmation, in the margin. The mark of an
entry is `KindMark` kind `entry`. A field that names several catalogs (`gdr-catalogs` with more than one) is a `CatalogPicker`
whose `Select` groups the options by catalog (`SelectOption.group`). The chain of the levels names the catalog and the
entry of the address from the first draw (`addressed`), also before the declared list is read: a level that only an
answer adds is a new object to `TriagePage`, which moves the focus to its heading although nobody acted.

`web-app/src/lib/views/directory/` holds the pages of the directory (`PersonsView`, `ImportView`, `ProfileView`,
`MembershipsEditor`) and `web-app/src/lib/directory/` what they know (limits, words, errors by pointer). A page of
facts read row by row is a `GridTable` (the first cell a row head, every further cell with `data-label`, so a narrow
column stands as a block of labelled lines); files come from a `FilePicker`, an act that opens the system's dialog
and never a raw `<input type="file">`. A confirmation that is due is the shell's `ConfirmationNotice` (an information
notice with a link, never a gate). The pages are `WizardPage` (import, profile) and `DashboardPage` (persons); the
erasure of a person and every other destructive act asks first in a `Dialog` that names the person by name and says
that it cannot be undone.

`web-app/src/lib/views/samm/` also holds the forms of the SAMM completion: `NewScopeSheet` and `NewAssessmentSheet` (a new
object is a sheet whose first save creates it; nothing is stored before, and `LeaveGuard` from `lib/documents/` asks
before the page is left), `TargetsEditor` (the practices by business function as a `GridTable` of a `Select` and a date
field with `labelHidden` labels, one component for the form of a new scope and for the roadmap in the scope sheet) and
`EvidenceEditor` (a `DataTable` with a dialog over a copy, removal asked first). The roadmap of a scope has no draft:
the document controller takes `drafts: false`, and the status says "Not saved for everyone yet". A released assessment is
frozen; the way on is the primary link *Start a new assessment* to `/samm/scope/{scope}/assessment/new`, never a button
that writes.

`web-app/src/lib/views/reports/` holds the lens Reports (`ReportsView`, `SammTrendView`, `SammCompareView`,
`ThreatEvaluationView`, `RiskRegisterView`) on `ReportPage` (a `DashboardPage` with the breadcrumb; no page draws a
second way back) and `ThreatEvaluationTable`, which the lens Threat models draws as well; what they know is in
`web-app/src/lib/reports/` (addresses, statuses, the arithmetic of the charts). A report only reads: its controls choose
what is read, and every chart carries its figures as direct labels and as a table under it. `SeriesChart` (several lines,
one slot of the series colours and one marker shape each, a legend, the end value of every line as a label) and
`Dumbbell` (the same measure at two moments: ring, filled dot, bar, the scores and the change in words) are the two
charts; a sixth series is a table row, never a sixth colour.

`web-app/src/lib/views/threats/` holds the lens Threat models (`ThreatModelsView`: evaluation › service › model on
`TriagePage`; `EvaluationColumn`, which is `ThreatEvaluationTable` with `offerNew`, and `ServiceColumn`; `NewModelSheet`, the
address `/threat-models/service/{service}/model/new`: `RecipeChoice` without a recipe, `RecipeWizardSheet` with one;
`ThreatModelReleaseView`, the release on `ReleaseFlow`) and what it knows is in `web-app/src/lib/threats/` (addresses, ids, untreated, the review date, errors by row,
the diff by threat; `recipe.ts` and `wizard.svelte.ts` for the wizard). The sheet (`ThreatModelSheet`) has two parts and so two document controllers, one for the data of the
document (owner, review date) and one for the file of the model; "Save for everyone" saves both, and a list of the file
(`/threats`, `/mitigations`) is changed and sent as a whole, a conflict decided per list (`ConflictPanel describe`).
`ThreatTable` and `CountermeasureEditor` are `DataTable` editors with a dialog over a copy (`DataTable` takes `addLabel` and
`rowName` where a page holds more than one table); a threat that was transferred is shown as a link and never changed
here (the editor has no control for it), yet its reference is carried back unchanged in the whole `/threats` list that a save
sends, so that an edit of another field does not drop the link; the diagram is an `<img>` of a checked `data:image/svg+xml;base64,` URL with a text alternative, never markup.
The recipe wizard is a sheet in the last column of the lens, not a page of its own: `Stepper` (a component of the closed
vocabulary: the steps as a numbered list, the reached ones as acts that go back, the current one `aria-current="step"`, a
count and the current step only on a phone) over the steps and one last page, *Review and create*; a step is its heading
(it takes the focus, the change is announced politely), the recipe's guidance (`AsciiDocView`, set off by a hairline, never
a box) and the form of what it fills (`SchemaForm` cut to the member and `untitled`, so that the title of its only section or the caption of its only table is not
drawn under the step's own heading, `ThreatTable`, `CountermeasureEditor`). The primary
act is *Next step*, on the last page *Create threat model*; *Back* writes nothing; the draft is kept when the person goes
on and the status says *Saved for you at …*; leaving with changes that are kept nowhere asks (`LeaveGuard`); the create goes
through `StepUpHandler`. A text of a recipe is its own data in the language of the interface, never a catalogue key.

`web-app/src/lib/views/incidents/` holds the lens Incidents (`IncidentsView`: years › year › incident on `TriagePage`;
`YearsColumn`, `YearColumn`; `IncidentSheet`, the sheet) and what it knows is in `web-app/src/lib/incidents/` (addresses, the tabs
and the clock rows worded, the notices as rows, the kind of a part's form `incident.<part>`, `stageActs.svelte.ts` for completing and
reopening a stage, `history.ts`, `report.ts`). The sheet has one document controller for the title (part `data`) and one for
each stage, all through the sheet's one `StepUpHandler`, and "Save for everyone" saves every part that changed; a completed stage
is read-only (`frozen` for its controller), the title never is. Two components belong to it: `StageTabs` (the stages as an
ARIA tab list: status in words, a stage that does not apply greyed with its condition, the marker of a stage signed off before an
earlier one was reopened, a box for a conflict) and `DeadlineClock` (sober: the rule, its basis, the state in words, the due time,
how long is left or overdue; a deadline that needs the person, missed and never sent, is the only box; no mascot, no gold, no
gauge, no motion). A stage panel is the guidance, who signed it off, the form of its part (`SchemaForm` over `partSchema`, the kind
`incident.<part>`, never the `completion`), what only this stage has (the title and the derived protection needs of the triage,
`NotificationsTable` over the notices), and `StageActBar`: *Complete stage* / *Reopen stage* act on the saved part, ask to save first,
say why they are disabled, and list the missing fields and the stages to complete first on a refusal. The report is `ReportPreview`:
read on demand, rendered by level-2 section, with the note that it is a preview and a line that names the report's language
(the content language the server answers as `language`); every section carries that language as its `lang`, and the note that
sections cannot be rendered is the interface's: it is said once above the sections, outside their `lang` (`quiet` and
`onoutcome` of `AsciiDocView`).
`TransitionBar` takes `reasonFor` for the reasons only a lens knows (the incident is not submitted while a stage is open).
The release of an incident is `IncidentReleaseView` on `ReleaseFlow` (the diff by stage from `incidents/release.ts`, the
deadlines that are still a duty as a `DeadlineClock` in the flow's `since` section, the clock stopped after the release; the
open deadlines never block it; `explain` tells `STAGES_OPEN` with a link to the tab of every stage; `mascot={false}`, because an incident's
deadlines weigh on the page, and `shortLabels`, so that the long values of a form's fields get the room). `NewIncidentSheet` is the
form of `/incident-reports/year/{year}/new` (title and awareness as two `SchemaForm`s, the create through the step-up
handler, `LeaveGuard`).

`web-app/src/lib/views/isms/` holds the documents of the lens ISMS (`IsmsView`: types › documents › document on `TriagePage`;
`TypesColumn`, `DocumentsColumn`; `IsmsDocumentReleaseView`; `DocumentCompareView`, the comparison of two releases on
`DashboardPage`) and what it knows is in `web-app/src/lib/isms/model.ts` (the category, the addresses, the releases and their pairs,
the review date). The category `isms` is not a generic one, so the lens hands `ISMS_DOCUMENTS` and its own addresses to the generic
pieces: `DocumentSheet` takes `addressFor`, `releaseAddress`, `moreFacts` (the review date) and `aside` (the link to the
comparison), `NewDocumentSheet` takes `newAddress` and `backAddress`, and `DocumentReleaseView` takes a `lens`. The record of changes
is `DiffRecord` (`documents/`), which the release page and the comparison share; a lens that shows changes uses it, never a list of
its own. The review date is a fact in words, never a coloured mark.
The risk register is `RisksView` (start › register › risk on `TriagePage`; `RiskListColumn`, `IsmsRiskReleaseView`,
`RiskCompareView`) with `lib/isms/risks.ts`, `lists.svelte.ts` (the documents and the register of the first column, read the same
way by both views), `review.ts` (the review date as a fact) and `pending.ts`. A risk is the generic sheet with `ISMS_RISKS`; the
comparison of two releases is `DocumentCompareView` with a `lens` (`CompareLens`) and the margin's `CompareBlock`, and the release
is `DocumentReleaseView` with its `lens` (`words` for the nouns, `explain` for the refusal that only a risk knows). A row of the
register has one dot, the rating, and says the state in words; a new risk is `NewDocumentSheet` with `initial` (what the server
prepared, the rating never), `origin`, `note` and `aside`, whose create goes through `StepUpHandler`; a form that has not been
changed from the suggestion asks nothing when it is left. The gaps of a scope are `GapsSection` in the scope sheet and the
transfer of a threat is the `transfer` of `ThreatTable`; each is a link to the form of a new risk (navigation is a link), and a
disabled one says why (`Button disabledReason`).

`web-app/src/lib/views/categories/` holds the definitions of the categories (UC-KND-2 to UC-KND-4) and what they know is in
`web-app/src/lib/categories/` (addresses and rights, the words of a file, the check's problems, the diff of the files, the editor
as `editor.svelte.ts`). `DefinitionsSection` is the section *Definitions* of the first column of the lens Documents (`/categories`, which the settings link to: the
rail has an entry for each switched-on document category the person may read, and none for the lens) and
`NewCategoryDialog` the one dialog that starts a category (blank or a copy); `CategoryEditorView` is `/categories/{category}/edit`
(a `Sheet`: the document types as a `GridTable`, the files as `FileList` links over a `FileEditor`, which is a `TextArea` set as `code`
with its `ProblemList`, then the form of the typed fields, folded in a `Disclosure`, which is `SchemaForm` with the property `messages` so that it reads the
typed texts, and the output as `OutputPreview`); `ActivationView` is `/categories/{category}/activate` (a `WizardPage` with a `Sheet`: the
diff of the files as `DiffRecord`, the `CompatibilityReport`, the act *Activate* through the step-up handler, the confirmation of the
documents that would fail as a dialog the server's answer opens). A file is named by what it is for (*Fields of Note*), never by its
format or its path; the page of the review shares the pieces of the release and not `ReleaseFlow`, which is bound to the release, its seal
and its words.

`web-app/src/lib/views/configuration/` holds the configuration editor (`ConfigurationView`: `/settings/configuration` on `DashboardPage` with
one `Sheet`; `HeadNotice`, `RepositoryStates`, `CategoryOverview`, `ConfigurationHistory`) and the entry of an expired repository on the
start page (`ExpiredRepositoryDialog`, `ConfigurationStartNotice`); what they know is in `web-app/src/lib/configuration/` (the state of the
editor `editor.svelte.ts`, `diff.ts` for the record of a change read row by row, `period.ts`, `pending.ts`, `expired.ts`). The form is
`SchemaForm` over the schema the server sends with the read, category `configuration`, kind `audit-notary`, with `messages` that add the
names of the categories and document types; a right is its words (*Read*, *Approve and release*), a period is read as words wherever it is
not typed (the cells of a list too, `isPeriodField`; how it is written is said once for the form, each field has a short example), no hash is
shown, and a violation is listed once with its place in words and marked where it stands; each line of the list, and each section named by an
overtaken save, is an act that shows the field and takes the focus (`SchemaForm.focusField`, which leads a field of a row to the first act of
that row). `FormContext.detailAt` puts the values a text needs into the text; the prop `wide` gives the tables of a form of lists the whole
width of the form, so that their rows read as rows on a desk. The page names itself in the path of the top bar (`breadcrumb`), whose first
step, the settings, is the way back. An array of scalars inside a row is a table of one column in the row editor (a dialog over a dialog, one
level deep). The act is *Save for everyone*, offered when something changed or the head is not in force; the identity is asked last
(`asks: false`) and the typed edit is kept in `sessionStorage` for the return. An entry of the Due list without a page (an expired
repository) is text with a button, `KindMark` kind `settings`; the deletion it opens is the danger act with the way out first, and says
what leaves the application and what stays with the operator.
