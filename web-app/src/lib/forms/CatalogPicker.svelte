<script lang="ts">
  import CatalogLabel from '../components/CatalogLabel.svelte';
  import Select, { type SelectOption } from '../components/Select.svelte';
  import { currentLocale, t } from '../i18n';
  import type { CatalogEntry } from '../api/types';
  import {
    catalogTitle,
    declaredCatalog,
    declaredCatalogs,
    entryName,
    loadDeclaredCatalogs,
  } from '../catalogs/catalogs';
  import { parseCatalogRef, useLookup } from './lookup.svelte';
  import type { Lookup } from './services';
  import ResolvedValue from './ResolvedValue.svelte';
  import { useFormServices } from './services';

  /**
   * The pick of an entry of a catalog (AUN-WEB-4, The Pickers). The list holds the retired entries too, because a
   * reference to one still resolves, but the picker offers only the entries that are not retired. A held value that
   * names a retired entry is shown with the name and the mark *retired* and can be kept or replaced; a held value that
   * names no entry is shown as the reference itself with the mark *not found*. The value is `<catalog>:<id>`.
   *
   * A field that names several catalogs (`x-catalog` as an array, PROVISIONAL) lists their entries grouped by catalog
   * and stores the reference with the prefix of the catalog it came from.
   *
   * The options keep the declared order of the catalog and name each entry in the user's language; the groups are named
   * by the catalogs' descriptors. The icon and the colour of the held entry stand before the choice, which names it.
   */
  interface Props {
    /** The label. */
    label: string;
    /** The catalog, or the catalogs of a field that names several. */
    catalog: string | string[];
    /** The held reference, or nothing. */
    value?: string;
    /** The field error. */
    error?: string | null;
    /** The word that says the field is mandatory. */
    mark?: string;
    /** The lines of help. */
    hint?: string | string[];
    /** Called with the new reference, or `undefined` when the choice was emptied. */
    onchange: (next: string | undefined) => void;
    /** A test id. */
    testId?: string;
  }

  let { label, catalog, value, error = null, mark, hint, onchange, testId }: Props = $props();

  const services = useFormServices();
  let catalogs = $derived([catalog].flat());
  let grouped = $derived(catalogs.length > 1);

  /** What the field's catalogs held. */
  interface Read {
    read: { catalog: string; entries: CatalogEntry[] }[];
    failed: boolean;
  }

  /** The entries of every catalog the field names; one that cannot be read leaves the others. */
  const entries = useLookup<Read>(() =>
    Promise.all(catalogs.map((name) => services.catalog(name))).then((answers): Lookup<Read> => {
      const read: Read['read'] = [];
      answers.forEach((answer, index) => {
        if (answer.state === 'found')
          read.push({ catalog: catalogs[index], entries: answer.value });
      });
      return read.length === 0
        ? { state: 'failed' }
        : { state: 'found', value: { read, failed: read.length < answers.length } };
    }),
  );

  // The groups of a field of several catalogs are named by the declared catalogs; until they are read, by the id.
  $effect(() => {
    if (grouped) void loadDeclaredCatalogs();
  });

  /**
   * @param id a catalog the field names
   * @returns the heading of its group, the catalog's name in the user's language
   */
  function groupTitle(id: string): string {
    return catalogTitle(declaredCatalog(id, $declaredCatalogs) ?? id, $currentLocale);
  }

  let held = $derived(typeof value === 'string' && value !== '' ? value : '');
  /** The entry the held reference names, when its catalog was read and holds it: its icon and colour lead the choice. */
  let heldEntry = $derived.by((): CatalogEntry | null => {
    const parts = held === '' ? null : parseCatalogRef(held);
    if (parts === null || entries.current.state !== 'found') return null;
    const part = entries.current.value.read.find(
      (candidate) => candidate.catalog === parts.catalog,
    );
    return part?.entries.find((candidate) => candidate.id === parts.id) ?? null;
  });
  let options = $derived.by((): SelectOption[] => {
    const read = entries.current.state === 'found' ? entries.current.value.read : [];
    const all = read.flatMap((part) =>
      part.entries.map((entry) => ({
        value: `${part.catalog}:${entry.id}`,
        label: entryName(entry.name, $currentLocale, entry.id),
        retired: entry.retired === true,
        group: grouped ? groupTitle(part.catalog) : undefined,
      })),
    );
    const offered = all
      .filter((entry) => !entry.retired)
      .map(({ value: ref, label, group }) => ({ value: ref, label, group }));
    if (held === '' || offered.some((option) => option.value === held)) return offered;
    const known = all.find((entry) => entry.value === held);
    return [{ value: held, label: known?.label ?? held, group: known?.group }, ...offered];
  });
  /**
   * Whether the held entry has a mark to show (retired, or no entry of that name): nothing is shown for a plain one. A
   * reference that is malformed, or that names a catalog the field does not name, names no entry of the field and is
   * marked. One whose catalog is named but could not be read is not: its existence is unknown, the note says so.
   */
  let marked = $derived.by(() => {
    if (held === '') return false;
    const parts = parseCatalogRef(held);
    if (parts === null || !catalogs.includes(parts.catalog)) return true;
    if (entries.current.state !== 'found') return false;
    const part = entries.current.value.read.find(
      (candidate) => candidate.catalog === parts.catalog,
    );
    if (part === undefined) return false;
    const entry = part.entries.find((candidate) => candidate.id === parts.id);
    return entry === undefined || entry.retired === true;
  });
  let unavailable = $derived(
    entries.current.state === 'failed' ||
      (entries.current.state === 'found' && entries.current.value.failed),
  );
</script>

<Select
  {label}
  {options}
  value={held}
  placeholder={$t('form.choose')}
  {error}
  {mark}
  {hint}
  onchange={(next) => onchange(next === '' ? undefined : next)}
  {testId}
>
  {#snippet lead()}
    {#if heldEntry}
      <CatalogLabel
        name={heldEntry.name}
        id={heldEntry.id}
        icon={heldEntry.icon}
        color={heldEntry.color}
        glyphsOnly
        testId={testId ? `${testId}-glyphs` : undefined}
      />
    {/if}
  {/snippet}
  {#snippet after()}
    {#if unavailable}
      <span class="picker__note">{$t('form.picker.unavailable')}</span>
    {/if}
    {#if marked}
      <ResolvedValue kind="catalog" value={held} {catalog} marksOnly />
    {/if}
  {/snippet}
</Select>

<style>
  .picker__note {
    color: var(--color-text-muted);
  }
</style>
