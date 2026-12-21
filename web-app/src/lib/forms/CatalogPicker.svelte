<script lang="ts">
  import Combobox, {
    type ComboboxDescriptor,
    type ComboboxHeld,
    type ComboboxOption,
  } from '../components/Combobox.svelte';
  import { currentLocale, t } from '../i18n';
  import type { CatalogEntry } from '../api/types';
  import {
    catalogTitle,
    declaredCatalog,
    declaredCatalogs,
    entryName,
    loadDeclaredCatalogs,
    localText,
  } from '../catalogs/catalogs';
  import { announce } from '../shell/announcer.svelte';
  import { parseCatalogRef, useLookup } from './lookup.svelte';
  import type { Lookup } from './services';
  import ResolvedValue from './ResolvedValue.svelte';
  import { useFormServices } from './services';

  /**
   * The pick of an entry of a catalog (AUN-WEB-4, The Pickers): a combobox in the single mode that finds an entry by part
   * of its name. The list holds the retired entries too, because a reference to one still resolves, but the picker offers
   * only the entries that are not retired. A held value that names a retired entry is shown with the name and the mark
   * *retired* and can be kept or replaced; a held value that names no entry is shown as the reference itself with the
   * mark *not found*. The value is `<catalog>:<id>`.
   *
   * A field that names several catalogs (`x-catalog` as an array, PROVISIONAL) lists their entries grouped by catalog
   * and stores the reference with the prefix of the catalog it came from.
   *
   * The options keep the declared order of the catalog and show each entry with its display descriptor: the name in the
   * user's language, the icon and the colour before it and the description as its second line. The groups are named by
   * the catalogs' descriptors. The icon and the colour of the held entry stand on its chip, which names it.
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
    /** A test id, on the input; the glyphs of the held entry carry it with the suffix `-glyphs`. */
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

  /**
   * @param text a name or a typed text
   * @returns it as names are matched: trimmed, lower case, inner blanks as one, diacritics removed (decomposed, NFD,
   * without the combining marks), so `Zahlungsverkehr` is found by `zahlungs` and `Müller` by `muller`
   */
  function folded(text: string): string {
    return text
      .normalize('NFD')
      .replace(/\p{M}+/gu, '')
      .trim()
      .replace(/\s+/g, ' ')
      .toLowerCase();
  }

  /**
   * @param entry an entry of the catalog
   * @returns its descriptor as the combobox draws it, the description in the user's language
   */
  function descriptorOf(entry: CatalogEntry): ComboboxDescriptor {
    return {
      icon: entry.icon ?? null,
      color: entry.color ?? null,
      description: localText(entry.description, $currentLocale),
    };
  }

  let text = $state('');
  let typed = $derived(folded(text));
  let held = $derived(typeof value === 'string' && value !== '' ? value : '');

  /** Every entry of the read catalogs, as an option, the retired ones marked. */
  let all = $derived.by(() => {
    const read = entries.current.state === 'found' ? entries.current.value.read : [];
    return read.flatMap((part) =>
      part.entries.map((entry) => ({
        entry,
        option: {
          value: `${part.catalog}:${entry.id}`,
          label: entryName(entry.name, $currentLocale, entry.id),
          group: grouped ? groupTitle(part.catalog) : undefined,
          descriptor: descriptorOf(entry),
        } satisfies ComboboxOption,
      })),
    );
  });

  /** The entries offered: not retired, and their name contains the typed text. */
  let options = $derived(
    all
      .filter(({ entry, option }) => entry.retired !== true && folded(option.label).includes(typed))
      .map(({ option }) => option),
  );

  /** The entry the held reference names, when its catalog was read and holds it. */
  let heldEntry = $derived(all.find(({ option }) => option.value === held) ?? null);

  /**
   * How the held reference is shown: by the entry's name with its icon and colour, else by the reference itself. The
   * mark (retired, not found) stands below the field.
   */
  let heldEntries = $derived.by((): ComboboxHeld[] => {
    if (held === '') return [];
    if (heldEntry === null) return [{ value: held, label: held }];
    const { icon, color } = heldEntry.option.descriptor;
    return [
      {
        value: held,
        label: heldEntry.option.label,
        descriptor: icon || color ? { icon, color } : undefined,
      },
    ];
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
  /**
   * Whether the read entries hold none whose name contains the typed text. Said only of a complete read: when a catalog
   * of the field could not be read, the entries read may not be all there are, and the note of the unavailable catalog
   * stands in its place.
   */
  let nobody = $derived(
    typed !== '' && entries.current.state === 'found' && !unavailable && options.length === 0,
  );

  // That no entry matches is said politely once it becomes so, not again while the person types on.
  $effect(() => {
    if (nobody) announce($t('form.catalog.none'));
  });
</script>

<Combobox
  {label}
  {options}
  value={held}
  held={heldEntries}
  bind:text
  {error}
  {mark}
  {hint}
  onchange={(next) => onchange(next === '' ? undefined : next)}
  {testId}
>
  {#snippet after()}
    {#if unavailable}
      <span class="picker__note">{$t('form.picker.unavailable')}</span>
    {:else if nobody}
      <span class="picker__note">{$t('form.catalog.none')}</span>
    {/if}
    {#if marked}
      <ResolvedValue kind="catalog" value={held} {catalog} marksOnly />
    {/if}
  {/snippet}
</Combobox>

<style>
  .picker__note {
    color: var(--color-text-muted);
  }
</style>
