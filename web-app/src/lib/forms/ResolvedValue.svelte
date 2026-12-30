<script lang="ts">
  import CatalogLabel from '../components/CatalogLabel.svelte';
  import Chip from '../components/Chip.svelte';
  import Link from '../components/Link.svelte';
  import ReasonBadge from '../components/ReasonBadge.svelte';
  import StatusLabel from '../components/StatusLabel.svelte';
  import type { CatalogEntry, Membership } from '../api/types';
  import { entryName } from '../catalogs/catalogs';
  import { currentLocale, t } from '../i18n';
  import { parseCatalogReference } from '../catalogs/reference';
  import { useLookup, type LookupState } from './lookup.svelte';
  import { personName, useFormServices } from './services';

  /**
   * What a held reference stands for, said in the words of the domain (AUN-WEB-4, The Pickers): the name of a catalog
   * entry, a person, or the title of a document, each with its marks: *retired*, *not yet bound*, *former* with the
   * team and the role the entry held (never a name), *unknown person*, *not found*. It is the reading of the three
   * pickers; in the editing the picker shows the name itself and this shows only the marks. A catalog entry reads as its
   * label (`CatalogLabel`): the name in the user's language, its icon and colour, the description as the tooltip.
   */
  interface Props {
    /** What the reference points at. */
    kind: 'catalog' | 'person' | 'docref';
    /** The held value: `catalogs/<catalog>/<id>`, a pseudonym or `<element>/<type>/<id>`. */
    value: string;
    /** The catalog of a catalog reference, or the catalogs a field that names several takes. */
    catalog?: string | string[];
    /** Whether only the marks are shown, because the name stands in the control beside. */
    marksOnly?: boolean;
  }

  let { kind, value, catalog = '', marksOnly = false }: Props = $props();

  const services = useFormServices();

  /** The catalogs the reference may name, and the one it names: that catalog is the one to read. */
  let allowed = $derived([catalog].flat().filter((name) => name !== ''));
  let parts = $derived(kind === 'catalog' ? parseCatalogReference(value) : null);
  let named = $derived(parts !== null && allowed.includes(parts.catalog) ? parts.catalog : null);

  const entries = useLookup(() =>
    kind === 'catalog' && (named ?? allowed[0]) !== undefined
      ? services.catalog(named ?? allowed[0])
      : null,
  );
  const person = useLookup(() => (kind === 'person' ? services.person(value) : null));
  const reference = useLookup(() => (kind === 'docref' ? services.reference(value) : null));
  const teams = useLookup(() =>
    kind === 'person' && person.current.state === 'found' && person.current.value.state === 'former'
      ? services.catalog('team')
      : null,
  );
  const roles = useLookup(() =>
    kind === 'person' && person.current.state === 'found' && person.current.value.state === 'former'
      ? services.catalog('role')
      : null,
  );

  let entry = $derived.by(() => {
    if (kind !== 'catalog' || entries.current.state !== 'found') return null;
    // A reference into another catalog (`catalogs/team/ledger` in the service catalog) names no entry of the field's.
    if (parts === null || named === null) return null;
    return entries.current.value.find((candidate) => candidate.id === parts.id) ?? null;
  });

  /**
   * @param ref a catalog reference
   * @param source the catalog's reading
   * @returns the name of the entry, or the id when the catalog is not (yet) known
   */
  function nameOf(ref: string, source: LookupState<CatalogEntry[]>): string {
    const parts = parseCatalogReference(ref);
    if (!parts) return ref;
    if (source.state === 'found') {
      const found = source.value.find((candidate) => candidate.id === parts.id);
      return found ? entryName(found.name, $currentLocale, parts.id) : parts.id;
    }
    return parts.id;
  }

  /**
   * @param membership a membership of a former member
   * @returns the words for the team and the role the entry held
   */
  function membershipText(membership: Membership): string {
    return $t('form.person.membership', {
      team: nameOf(membership.team, teams.current),
      role: nameOf(membership.role, roles.current),
    });
  }

  /** @returns whether the address is one of this app (the server names canonical addresses) */
  function isLocalAddress(address: string | null): address is string {
    return address !== null && address.startsWith('/') && !address.startsWith('//');
  }
</script>

<span class="resolved" data-testid="resolved-{kind}">
  {#if kind === 'catalog'}
    {#if entries.current.state === 'found'}
      {#if entry}
        {#if marksOnly}
          {#if entry.retired}<StatusLabel tone="neutral" label={$t('form.mark.retired')} />{/if}
        {:else}
          <CatalogLabel
            name={entry.name}
            id={entry.id}
            description={entry.description}
            icon={entry.icon}
            color={entry.color}
            retired={entry.retired === true}
            testId="resolved-catalog-label"
          />
        {/if}
      {:else}
        {#if !marksOnly}<Chip {value} />{/if}
        <ReasonBadge label={$t('form.mark.not-found')} />
      {/if}
    {:else if !marksOnly}
      <Chip {value} />
    {/if}
  {:else if kind === 'person'}
    {#if person.current.state === 'found'}
      {@const found = person.current.value}
      {#if found.state === 'former'}
        <StatusLabel tone="neutral" label={$t('form.mark.former')} />
        <span class="resolved__detail">{found.memberships.map(membershipText).join('; ')}</span>
      {:else}
        {#if !marksOnly}<span class="resolved__name">{personName(found)}</span>{/if}
        {#if found.state === 'unbound'}
          <StatusLabel tone="neutral" label={$t('form.mark.unbound')} />
        {/if}
      {/if}
    {:else if person.current.state === 'missing'}
      <ReasonBadge label={$t('form.mark.unknown-person')} />
      <Chip {value} />
    {:else if !marksOnly}
      <Chip {value} />
    {/if}
  {:else if reference.current.state === 'found'}
    {@const found = reference.current.value}
    {#if found.found}
      {#if isLocalAddress(found.address)}
        <Link href={found.address} touchTarget>{found.title ?? value}</Link>
      {:else}
        <span class="resolved__name">{found.title ?? value}</span>
      {/if}
      {#if found.retired}<StatusLabel tone="attention" label={$t('form.mark.retired')} />{/if}
    {:else}
      <Chip {value} />
      <ReasonBadge label={$t('form.mark.not-found')} />
    {/if}
  {:else if reference.current.state === 'missing'}
    <Chip {value} />
    <ReasonBadge label={$t('form.mark.not-found')} />
  {:else}
    <Chip {value} />
  {/if}
</span>

<style>
  .resolved {
    display: inline-flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-1) var(--space-3);
    max-inline-size: 100%;
  }

  /*
   * A reference stands for its name while the name is read, and where there is none. In a narrow column it is longer than
   * the line, so it may break anywhere there (the custom properties of `Chip`).
   */
  @container (max-width: 40rem) {
    .resolved {
      --chip-white-space: normal;
      --chip-overflow-wrap: anywhere;
    }
  }

  .resolved__detail {
    font-size: var(--text-sm);
    color: var(--color-text-secondary);
  }
</style>
