<script lang="ts">
  import { tick } from 'svelte';
  import Button from '../../components/Button.svelte';
  import CheckboxGroup from '../../components/CheckboxGroup.svelte';
  import Chip from '../../components/Chip.svelte';
  import Dialog from '../../components/Dialog.svelte';
  import Link from '../../components/Link.svelte';
  import ReasonBadge from '../../components/ReasonBadge.svelte';
  import Select from '../../components/Select.svelte';
  import StatusLabel from '../../components/StatusLabel.svelte';
  import TextArea from '../../components/TextArea.svelte';
  import TextField from '../../components/TextField.svelte';
  import { uniqueId } from '../../components/uniqueId';
  import type {
    JsonSchema,
    LabelsAnswer,
    OtmMitigation,
    OtmThreat,
    ThreatTreatment,
  } from '../../api/types';
  import { enumOptions, enumValues, labelsOf, valueLabel } from '../../choices/choices';
  import DataTable from '../../forms/DataTable.svelte';
  import { errorKey } from '../../forms/fieldErrors';
  import { jsonEqual } from '../../forms/schema';
  import { formatList } from '../../format';
  import { currentLocale, t } from '../../i18n';
  import {
    categorySlug,
    isTransferable,
    isUntreated,
    MAX_DESCRIPTION,
    MAX_NAME,
    MAX_THREATS,
    mergeEdit,
    nextId,
    percentOf,
    riskOf,
    THREAT_CATEGORY_LABELS,
    THREAT_CATEGORY_POINTER,
    THREAT_STATUS_LABELS,
    threatOrigin,
    threatStatusesOf,
    treatmentOf,
    type RowErrors,
  } from '../../threats/model';
  import { tryNewRiskAddress } from '../../isms/risks';

  /**
   * The threats of a model as a table (UC-TM-2, AUN-TM-4): the threat with its kinds, its likelihood and impact, its
   * status and, where it was carried into the risk register, a link to the risk (read only: the transfer writes it).
   * The status of a threat changes in its row; the rest of a threat is edited in a dialog over a copy, so cancelling
   * changes nothing, and removing one asks first and says that its countermeasures go with it. The save key applies the
   * threat in the editor, and a changed editor asks before it is closed.
   *
   * An open threat that no countermeasure names and that is not transferred is the one that needs the person: it carries
   * the box *Untreated*. The editor holds nothing: it reports the whole lists, as the save carries them.
   *
   * A threat that is accepted, or open with no countermeasure, and not transferred yet offers *Transfer to risk register*
   * (UC-TM-3), which opens the form of a new risk made from it; the act reads the saved threat, so it says why it cannot be
   * taken while the model has changes that are not saved, or without the right to edit the register.
   */
  interface Props {
    /** The threats as they stand. */
    threats: OtmThreat[];
    /** The countermeasures, for the count of each threat and for the ones that go with a removed threat. */
    mitigations: OtmMitigation[];
    /** Whether the table shows the threats and offers no act. */
    readonly?: boolean;
    /** What a refusal says about the rows. */
    errors?: RowErrors;
    /** Called with both whole lists after a threat was added, changed, moved or removed. */
    onchange?: (threats: OtmThreat[], mitigations: OtmMitigation[]) => void;
    /** What the table offers for carrying a threat into the risk register; none draws no act (an earlier state). */
    transfer?: {
      /** The address segment of the model's service, which the origin of the risk names. */
      service: string;
      /** The address segment of the model, which the origin of the risk names. */
      model: string;
      /** Why no threat can be transferred now, `null` when one can. */
      reason: string | null;
    };
    /**
     * The schema of the file of the model: its `enum`s are the statuses and the kinds a threat may have, in their
     * declared order.
     */
    modelSchema: JsonSchema | null;
    /** The served labels of the threat models, or nothing while they are not read: a value is then its plain id. */
    labels: LabelsAnswer | null;
    /** A test id prefix. */
    testId?: string;
  }

  let {
    threats,
    mitigations,
    readonly = false,
    errors = {},
    onchange,
    transfer,
    modelSchema,
    labels,
    testId = 'threats',
  }: Props = $props();

  /** The statuses of a threat, in the order of the schema. */
  let statuses = $derived(threatStatusesOf(modelSchema));
  /** The kinds of a threat (STRIDE), in the order of the schema. */
  let strideKinds = $derived(enumValues(modelSchema, THREAT_CATEGORY_POINTER));
  let statusLabels = $derived(labelsOf(labels, THREAT_STATUS_LABELS));
  let kindLabels = $derived(labelsOf(labels, THREAT_CATEGORY_LABELS));
  let statusOptions = $derived(enumOptions(statuses, statusLabels, $currentLocale));

  let table: DataTable | undefined = $state();
  /** The threat in the editor: its position, or `null` for one to add; `undefined` while the editor is closed. */
  let editing = $state<{ index: number | null } | undefined>();
  /** The id of the threat the editor opened on: the position is only trusted while it still holds that threat. */
  let openedId = $state<string | null>(null);
  /** The fields of that threat as the editor opened on them: the base of the merge with a newer list. */
  let openedFields: ThreatFields | undefined;
  /**
   * Whether the threat the editor opened on was missing from a list since. An id can come back for another threat (the
   * next id is one more than the highest left), so once the threat was gone it stays gone for this editor.
   */
  let openedGone = $state(false);
  let editorOpen = $state(false);
  let dialogNote = $state<string | null>(null);
  let showProblem = $state(false);
  let nameText = $state('');
  let descriptionText = $state('');
  let likelihoodText = $state('50');
  let impactText = $state('50');
  let statusText = $state<ThreatTreatment>('open');
  let kinds = $state<string[]>([]);
  /** The fields of the editor as it opened, so that a change of any of them is known. */
  let openedText = $state<EditorText | undefined>();
  /** Whether the editor holds changes that closing it would lose. */
  let changed = $derived(openedText !== undefined && !jsonEqual(editorText(), openedText));
  /** The editor's dialog, read only by its Cancel act, which asks it to close. */
  let editorDialog: Dialog | undefined;
  /** The id of the editor's apply act, which the save key runs. */
  const applyId = uniqueId('threat-apply');
  /** The id of the threat the prompt asks about: the prompt names it by its id, never by the position it had. */
  let removingId = $state<string | null>(null);
  /** Whether that threat was missing from a list since, as {@link openedGone} for the editor. */
  let removingGone = $state(false);
  let removeOpen = $state(false);
  let removed = $derived(
    removeOpen && removingId !== null && !removingGone
      ? (threats.find((entry) => entry.id === removingId) ?? null)
      : null,
  );
  $effect(() => {
    if (editorOpen && openedId !== null && !threats.some((entry) => entry.id === openedId)) {
      openedGone = true;
    }
    if (removeOpen && removingId !== null && !threats.some((entry) => entry.id === removingId)) {
      removingGone = true;
    }
  });
  /**
   * Whether the list was reordered or shortened since the server's refusal: its row numbers no longer fit. A new refusal
   * is about the list as it stands.
   */
  let rowsStale = $derived.by(() => {
    void errors;
    return false;
  });
  let rows = $derived(rowsStale ? {} : errors);

  let addReason = $derived(
    threats.length >= MAX_THREATS ? $t('form.table.max', { count: MAX_THREATS }) : null,
  );
  let rowErrorList = $derived(
    Object.entries(rows)
      .map(([row, members]) => ({ row: Number(row), members }))
      .filter((entry) => entry.row >= 0 && entry.row < threats.length),
  );
  let listError = $derived(rows[-1]?.list ?? null);

  let nameError = $derived(
    !showProblem
      ? null
      : nameText.trim() === ''
        ? $t('form.error.required')
        : nameText.trim().length > MAX_NAME
          ? $t('form.error.max-length')
          : null,
  );
  let descriptionError = $derived(
    showProblem && descriptionText.length > MAX_DESCRIPTION ? $t('form.error.max-length') : null,
  );
  let likelihoodError = $derived(
    showProblem && percentOf(likelihoodText) === null ? $t('threats.percent.error') : null,
  );
  let impactError = $derived(
    showProblem && percentOf(impactText) === null ? $t('threats.percent.error') : null,
  );

  /** The catalogue key of the words of each field of the dialog, for the conflict that names it. */
  const FIELD_LABELS: Record<keyof ThreatFields, string> = {
    name: 'threats.field.name',
    description: 'threats.field.description',
    categories: 'threats.field.categories',
    likelihood: 'threats.likelihood',
    impact: 'threats.impact',
    status: 'threats.col.status',
  };

  /** The fields the dialog edits, in the form in which a dialog and a newer list are compared. */
  interface ThreatFields {
    name: string;
    description: string;
    categories: string[];
    likelihood: number;
    impact: number;
    status: ThreatTreatment;
  }

  /** The fields of the editor as the person types them. */
  interface EditorText {
    name: string;
    description: string;
    likelihood: string;
    impact: string;
    status: ThreatTreatment;
    kinds: string[];
  }

  /** @returns the fields of the editor as they stand */
  function editorText(): EditorText {
    return {
      name: nameText,
      description: descriptionText,
      likelihood: likelihoodText,
      impact: impactText,
      status: statusText,
      kinds: [...kinds],
    };
  }

  /** @param entry a threat @returns its fields as the dialog edits them */
  function fieldsOf(entry: OtmThreat): ThreatFields {
    return {
      name: entry.name.trim(),
      description: (entry.description ?? '').trim(),
      categories: strideKinds.filter((name) => entry.categories?.includes(name)),
      likelihood: entry.risk.likelihood,
      impact: entry.risk.impact,
      status: treatmentOf(entry.attributes.status, statuses),
    };
  }

  /** @returns the countermeasures that treat a threat */
  function treating(threat: OtmThreat): OtmMitigation[] {
    return mitigations.filter((entry) => entry.attributes.threat === threat.id);
  }

  /** @param treatment a status @returns the tone of its dot */
  function tone(treatment: ThreatTreatment): 'neutral' | 'success' {
    return treatment === 'mitigated' ? 'success' : 'neutral';
  }

  function openEditor(index: number | null) {
    const held = index === null ? undefined : threats[index];
    nameText = held?.name ?? '';
    descriptionText = held?.description ?? '';
    likelihoodText = String(held?.risk.likelihood ?? 50);
    impactText = String(held?.risk.impact ?? 50);
    statusText = treatmentOf(held?.attributes.status, statuses);
    kinds = strideKinds.filter((name) => held?.categories?.includes(name));
    openedText = editorText();
    showProblem = false;
    dialogNote = null;
    openedId = held?.id ?? null;
    openedFields = held ? fieldsOf(held) : undefined;
    openedGone = false;
    editing = { index };
    editorOpen = true;
  }

  function apply() {
    const likelihood = percentOf(likelihoodText);
    const impact = percentOf(impactText);
    if (
      nameText.trim() === '' ||
      nameText.trim().length > MAX_NAME ||
      descriptionText.length > MAX_DESCRIPTION ||
      likelihood === null ||
      impact === null
    ) {
      showProblem = true;
      return;
    }
    // The list may have been replaced by a newer one while the dialog was open (live refresh): the threat is found by
    // its id, never by the position it had.
    const position = openedId === null ? -1 : threats.findIndex((entry) => entry.id === openedId);
    if (openedId !== null && (position < 0 || openedGone)) {
      dialogNote = $t('threats.table.gone');
      return;
    }
    if (openedId === null && threats.length >= MAX_THREATS) {
      dialogNote = $t('form.table.max', { count: MAX_THREATS });
      return;
    }
    const held = position < 0 ? undefined : threats[position];
    const mine: ThreatFields = {
      name: nameText.trim(),
      description: descriptionText.trim(),
      categories: strideKinds.filter((name) => kinds.includes(name)),
      likelihood,
      impact,
      status: statusText,
    };
    // A threat that was changed while the dialog was open keeps what the person did not touch: only the fields they
    // changed are written, and a field both changed to different values is a conflict that is told, never chosen.
    const fields = held && openedFields ? mergeEdit(openedFields, mine, fieldsOf(held)) : null;
    if (fields && fields.conflicts.length > 0) {
      dialogNote = $t('threats.table.conflict', {
        fields: formatList(
          fields.conflicts.map((key) => $t(FIELD_LABELS[key])),
          $currentLocale,
        ),
      });
      return;
    }
    const merged = fields?.merged ?? mine;
    // A field the person left alone stays exactly as the stored threat holds it (white space and kinds the dialog does not
    // offer included): only a field that differs from the stored one is written.
    const stored = held ? fieldsOf(held) : null;
    const untouched = (key: keyof ThreatFields) =>
      stored !== null && jsonEqual(merged[key], stored[key]);
    const next: OtmThreat = {
      ...held,
      id:
        held?.id ??
        nextId(
          'T',
          threats.map((entry) => entry.id),
        ),
      name: untouched('name') && held ? held.name : merged.name,
      risk: {
        ...held?.risk,
        likelihood: merged.likelihood,
        impact: merged.impact,
      },
      attributes: { ...held?.attributes, status: merged.status },
    };
    // A kind the threat holds that the schema does not offer is not the dialog's to drop (AUN-TM-2: what the application does
    // not read is preserved on write): a change of the kinds writes the chosen ones after it.
    if (!untouched('categories')) next.categories = [...unofferedKinds(held), ...merged.categories];
    if (!untouched('description')) {
      if (merged.description === '') delete next.description;
      else next.description = merged.description;
    }
    onchange?.(
      position < 0
        ? [...threats, next]
        : threats.map((entry, index) => (index === position ? next : entry)),
      mitigations,
    );
    editorOpen = false;
  }

  function setStatus(row: number, value: string) {
    if (!statuses.includes(value)) return;
    const held = threats[row];
    if (!held || held.attributes.status === value) return;
    onchange?.(
      threats.map((entry, index) =>
        index === row
          ? { ...entry, attributes: { ...entry.attributes, status: value as ThreatTreatment } }
          : entry,
      ),
      mitigations,
    );
  }

  function move(row: number, direction: -1 | 1) {
    const target = row + direction;
    if (target < 0 || target >= threats.length) return;
    const next = [...threats];
    [next[row], next[target]] = [next[target], next[row]];
    rowsStale = true;
    onchange?.(next, mitigations);
  }

  async function remove() {
    const id = removingId;
    const gone = removingGone;
    removeOpen = false;
    removingId = null;
    if (id === null || gone) return;
    // The threat that was confirmed is the one that goes, wherever a newer list holds it now; one that is gone stays gone.
    const index = threats.findIndex((entry) => entry.id === id);
    if (index < 0) return;
    rowsStale = true;
    // A countermeasure belongs to one threat, so the file never holds one of a threat that is gone.
    onchange?.(
      threats.filter((_, position) => position !== index),
      mitigations.filter((entry) => entry.attributes.threat !== id),
    );
    await tick();
    await table?.focusRow(index);
  }

  /** @returns the kinds a threat holds that the schema does not offer, in its order; none for a new threat */
  function unofferedKinds(held: OtmThreat | undefined): string[] {
    return (held?.categories ?? []).filter((name) => !strideKinds.includes(name));
  }

  /**
   * Takes the kinds the group reports, by their slugs, back to the names of the model. The group holds the kinds of the
   * schema only; a kind the threat holds that the schema does not offer is neither shown nor dropped: `apply` keeps it
   * from the stored threat.
   */
  function chooseKinds(slugs: string[]) {
    kinds = strideKinds.filter((name) => slugs.includes(categorySlug(name)));
  }
</script>

<div class="threats" data-testid={testId}>
  <DataTable
    bind:this={table}
    caption={$t('threats.table.caption')}
    columns={[
      { key: 'threat', label: $t('threats.col.threat') },
      { key: 'risk', label: $t('threats.col.risk') },
      { key: 'status', label: $t('threats.col.status') },
      { key: 'treatment', label: $t('threats.col.treatment') },
    ]}
    rowCount={threats.length}
    {readonly}
    empty={$t('threats.table.empty')}
    flagged={(row) => Object.keys(rows[row] ?? {}).length > 0}
    addDisabledReason={addReason}
    rowName={(row) => threats[row]?.id ?? String(row + 1)}
    addLabel={$t('threats.add.act')}
    note={listError ? $t(errorKey(listError)) : null}
    onadd={() => openEditor(null)}
    onedit={(row) => openEditor(row)}
    onremove={(row) => {
      removingId = threats[row]?.id ?? null;
      removingGone = false;
      removeOpen = true;
    }}
    onmove={move}
    testId="{testId}-table"
  >
    {#snippet cell(row, column)}
      {@const threat = threats[row]}
      {@const treated = treating(threat)}
      {@const risk = riskOf(threat.attributes.transferred)}
      {#if column === 0}
        <span class="cell" data-testid="threat-{threat.id}">
          <Chip value={threat.id} label={$t('threats.id')} />
          <span class="name">{threat.name}</span>
          {#if threat.description}
            <span class="meta">{threat.description}</span>
          {/if}
          {#if threat.categories && threat.categories.length > 0}
            <span class="meta">
              {formatList(
                threat.categories.map((name) => valueLabel(name, kindLabels, $currentLocale)),
                $currentLocale,
              )}
            </span>
          {/if}
        </span>
      {:else if column === 1}
        <span class="cell">
          <span class="measure">
            <span class="meta">{$t('threats.likelihood')}</span>
            <span class="measure__value">{threat.risk.likelihood}</span>
          </span>
          <span class="measure">
            <span class="meta">{$t('threats.impact')}</span>
            <span class="measure__value">{threat.risk.impact}</span>
          </span>
        </span>
      {:else if column === 2}
        <span class="cell">
          {#if readonly}
            <StatusLabel
              tone={tone(treatmentOf(threat.attributes.status, statuses))}
              label={valueLabel(
                treatmentOf(threat.attributes.status, statuses),
                statusLabels,
                $currentLocale,
              )}
              testId="threat-status-{threat.id}"
            />
          {:else}
            <span class="status">
              <Select
                label={$t('threats.col.status.of', { id: threat.id })}
                labelHidden
                options={statusOptions}
                value={treatmentOf(threat.attributes.status, statuses)}
                placeholder={$t('threats.col.status.choose')}
                onchange={(value) => setStatus(row, value)}
                testId="threat-status-{threat.id}"
              />
            </span>
          {/if}
          {#if threat.attributes.transferred}
            <span class="meta" data-testid="threat-transferred-{threat.id}">
              {#if risk && risk.href}
                {$t('threats.transferred')}
                <span class="risk"
                  ><Link href={risk.href} touchTarget="square">{risk.id}</Link></span
                >
              {:else if risk}
                {$t('threats.transferred')} {risk.id}
              {:else}
                {$t('threats.transferred')}
              {/if}
            </span>
          {/if}
        </span>
      {:else}
        <span class="cell">
          {#if treated.length > 0}
            <span>{$t('threats.treated', { count: treated.length })}</span>
          {:else if isUntreated(threat, mitigations)}
            <ReasonBadge label={$t('threats.untreated')} testId="threat-untreated-{threat.id}" />
          {:else}
            <span class="meta">{$t('threats.treated.none')}</span>
          {/if}
          {#if transfer && isTransferable(threat, mitigations, statuses)}
            {@const address = tryNewRiskAddress(
              threatOrigin(transfer.service, transfer.model, threat.id),
            )}
            {#if transfer.reason || !address}
              <!-- The act reads in the longer German words too: it may take a second line and never leaves the cell. -->
              <Button
                wrap
                disabledReason={transfer.reason ?? $t('threats.transfer.unavailable')}
                aria-label={$t('threats.transfer.for', { id: threat.id })}
                data-testid="threat-transfer-{threat.id}"
              >
                {$t('threats.transfer')}
              </Button>
            {:else}
              <Link
                href={address}
                look="secondary"
                wrap
                aria-label={$t('threats.transfer.for', { id: threat.id })}
                data-testid="threat-transfer-{threat.id}"
              >
                {$t('threats.transfer')}
              </Link>
            {/if}
          {/if}
        </span>
      {/if}
    {/snippet}
  </DataTable>

  {#if rowErrorList.length > 0}
    <ul class="errors" data-testid="{testId}-errors">
      {#each rowErrorList as entry (entry.row)}
        <li>
          {$t('threats.error.row', {
            number: entry.row + 1,
            problems: Object.entries(entry.members)
              .map(([member, code]) => $t(errorKey(code), { member }))
              .join(' '),
          })}
        </li>
      {/each}
    </ul>
  {/if}
</div>

<Dialog
  bind:this={editorDialog}
  bind:open={editorOpen}
  title={editing?.index === null ? $t('threats.add.act') : $t('threats.edit.title')}
  closeLabel={$t('common.close')}
  saveAct={() => document.getElementById(applyId)}
  {changed}
>
  <div class="editor">
    <TextField
      label={$t('threats.field.name')}
      mark={$t('form.required')}
      bind:value={nameText}
      error={nameError}
      testId="{testId}-field-name"
    />
    <TextArea
      label={$t('threats.field.description')}
      hint={$t('form.hint.no-personal-notes')}
      bind:value={descriptionText}
      error={descriptionError}
      testId="{testId}-field-description"
    />
    <CheckboxGroup
      legend={$t('threats.field.categories')}
      options={strideKinds.map((name) => ({
        value: categorySlug(name),
        label: valueLabel(name, kindLabels, $currentLocale),
      }))}
      values={kinds.filter((name) => strideKinds.includes(name)).map((name) => categorySlug(name))}
      onchange={chooseKinds}
      testId="{testId}-category"
    />
    <div class="pair">
      <TextField
        label={$t('threats.likelihood')}
        mark={$t('form.required')}
        type="number"
        step="1"
        hint={$t('threats.percent.hint')}
        bind:value={likelihoodText}
        error={likelihoodError}
        testId="{testId}-field-likelihood"
      />
      <TextField
        label={$t('threats.impact')}
        mark={$t('form.required')}
        type="number"
        step="1"
        hint={$t('threats.percent.hint')}
        bind:value={impactText}
        error={impactError}
        testId="{testId}-field-impact"
      />
    </div>
    <Select
      label={$t('threats.col.status')}
      options={statusOptions}
      value={statusText}
      placeholder={$t('threats.col.status.choose')}
      onchange={(value) => {
        if (statuses.includes(value)) {
          statusText = value as ThreatTreatment;
        }
      }}
      testId="{testId}-field-status"
    />
    {#if dialogNote}
      <p class="note" role="alert" data-testid="{testId}-dialog-note">{dialogNote}</p>
    {/if}
    <div class="acts">
      <Button onclick={() => editorDialog?.requestClose()} data-testid="{testId}-cancel">
        {$t('common.cancel')}
      </Button>
      <Button id={applyId} variant="primary" onclick={apply} data-testid="{testId}-apply">
        {editing?.index === null ? $t('form.table.editor.add-act') : $t('form.table.editor.apply')}
      </Button>
    </div>
  </div>
</Dialog>

<Dialog
  bind:open={removeOpen}
  title={$t('threats.remove.title')}
  closeLabel={$t('common.close')}
  onclose={() => (removingId = null)}
>
  {#if removed}
    {@const going = treating(removed).length}
    <p>{$t('threats.remove.body', { id: removed.id, name: removed.name })}</p>
    {#if going > 0}
      <p data-testid="{testId}-remove-treatments">
        {$t('threats.remove.treatments', { count: going })}
      </p>
    {/if}
  {:else if removingGone}
    <p role="alert" data-testid="{testId}-remove-gone">{$t('threats.remove.gone')}</p>
  {/if}
  <div class="acts">
    <Button onclick={() => (removeOpen = false)} data-testid="{testId}-remove-cancel">
      {$t('common.cancel')}
    </Button>
    {#if removed}
      <Button variant="danger" onclick={() => void remove()} data-testid="{testId}-remove-confirm">
        {$t('form.table.remove')}
      </Button>
    {/if}
  </div>
</Dialog>

<style>
  .threats {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }

  /* A cell of several lines is one item of the stacked row, so its lines stay in the column of the value. */
  .cell {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: var(--space-1);
  }

  /*
   * A line of a cell is never wider than the cell. On the narrowest phone the value of a stacked row has about 110 px,
   * less than a long word of a long language (Eintrittswahrscheinlichkeit) and less than the status control at the
   * width of its longest choice: the word breaks at its syllables, at worst anywhere, and the control gives way.
   */
  .name,
  .meta,
  .measure,
  .status {
    max-inline-size: 100%;
  }

  .name {
    font-family: var(--font-serif);
    font-weight: var(--weight-semibold);
  }

  .meta {
    font-size: var(--text-sm);
    color: var(--color-text-muted);
    hyphens: auto;
  }

  /* The holder of the status control is a block, so the control inside it fills it and shrinks with it. */
  .status {
    display: block;
  }

  /* A figure stands under its name, so a long name in either language never leaves the figure trailing behind it. */
  .measure {
    display: flex;
    flex-direction: column;
  }

  .measure__value {
    font-family: var(--font-serif);
    font-weight: var(--weight-semibold);
    font-feature-settings: 'lnum' 1;
  }

  /* The id of the risk is never broken in the middle; a short id is as wide as the target too (`touchTarget="square"`). */
  .risk {
    white-space: nowrap;
  }

  .errors {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
    list-style: none;
    color: var(--color-danger);
    font-size: var(--text-sm);
  }

  .note {
    color: var(--color-danger);
    font-size: var(--text-sm);
  }

  .editor {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
  }

  .pair {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr));
    gap: var(--space-4);
  }

  .acts {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-3);
    margin-block-start: var(--space-4);
  }
</style>
