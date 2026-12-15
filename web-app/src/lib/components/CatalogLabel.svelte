<script lang="ts">
  import type { LocalText } from '../api/types';
  import { colourToken, entryName, iconName, localText } from '../catalogs/catalogs';
  import { formatList } from '../format';
  import { currentLocale, t } from '../i18n';
  import Icon from './Icon.svelte';
  import StatusLabel from './StatusLabel.svelte';
  import Tooltip from './Tooltip.svelte';

  /**
   * The label of a catalog or of one of its entries, drawn from its display descriptor (doc/concepts/choices-and-catalogs.adoc):
   * the name in the user's language, the icon of the application's set before it and the colour as a swatch beside it.
   * The colour never stands alone and never colours the text: the name carries the meaning, the swatch only repeats it.
   * The description explains the name as a tooltip, which also shows while the keyboard focus stands on the row link
   * that holds the label; where the page already shows the description as text the caller turns it off. A retired entry
   * keeps its name and says *retired* with a dot.
   *
   * A colour outside the closed set is drawn grey and an icon the set does not have is left out; the Catalogs lens, where
   * the descriptor is kept, says so beside the name (`marks`), every other place shows only what it can draw.
   */
  interface Props {
    /** The name: a plain text or a text per language. */
    name: string | LocalText | null | undefined;
    /** The id, the name of what has none. */
    id?: string;
    /** The description per language, shown as the tooltip. */
    description?: LocalText | null;
    /** The icon of the descriptor, a name of the set written with `-` (`state-lock`). */
    icon?: string | null;
    /** The colour of the descriptor, a name of the closed set or its `#rrggbb` code. */
    color?: string | null;
    /** Whether the entry is retired. */
    retired?: boolean;
    /** Whether the description shows as a tooltip; off where the page shows it as text. */
    tooltip?: boolean;
    /** Whether a colour or an icon the application does not show is said beside the name (the Catalogs lens). */
    marks?: boolean;
    /** Sets the name in the weight of a row's title. */
    strong?: boolean;
    /**
     * Draws only the icon and the swatch, where the name already stands beside them (the held entry of a picker): no
     * name, no tooltip, no mark, and hidden from assistive technology, which reads the name where it stands.
     */
    glyphsOnly?: boolean;
    /** A test id. */
    testId?: string;
  }

  let {
    name,
    id = '',
    description = null,
    icon = null,
    color = null,
    retired = false,
    tooltip = true,
    marks = false,
    strong = false,
    glyphsOnly = false,
    testId,
  }: Props = $props();

  let text = $derived(entryName(name, $currentLocale, id));
  let about = $derived(tooltip ? localText(description, $currentLocale) : null);
  let token = $derived(colourToken(color));
  /** A colour is given but outside the set: it is drawn grey. */
  let unknownColour = $derived(!!color && token === null);
  let swatch = $derived(color ? `var(${token ?? '--color-neutral'})` : null);
  let glyph = $derived(iconName(icon));
  let unknownIcon = $derived(!!icon && glyph === null);
  let notes = $derived(
    marks
      ? [
          unknownColour ? $t('catalogs.mark.colour-unknown') : null,
          unknownIcon ? $t('catalogs.mark.icon-unknown') : null,
        ].filter((note): note is string => note !== null)
      : [],
  );
</script>

{#snippet label(describedBy: string | undefined)}
  <span class={['label__name', strong && 'label__name--strong']} aria-describedby={describedBy}>
    {#if glyph}<Icon name={glyph} size={16} />{/if}
    <span class="label__text">{text}</span>
    {#if swatch}
      <span class="label__swatch" style:--label-swatch={swatch} aria-hidden="true"></span>
    {/if}
  </span>
{/snippet}

{#if glyphsOnly}
  {#if glyph || swatch}
    <span class="label__name" aria-hidden="true" data-testid={testId}>
      {#if glyph}<Icon name={glyph} size={16} />{/if}
      {#if swatch}<span class="label__swatch" style:--label-swatch={swatch}></span>{/if}
    </span>
  {/if}
{:else}
  <span class="label" data-testid={testId}>
    {#if about}
      <Tooltip text={about} followFocus testId={testId ? `${testId}-about` : undefined}>
        {#snippet children(describedBy)}
          {@render label(describedBy)}
        {/snippet}
      </Tooltip>
    {:else}
      {@render label(undefined)}
    {/if}
    {#if notes.length > 0}
      <span class="label__note" data-testid={testId ? `${testId}-marks` : undefined}
        >{formatList(notes, $currentLocale)}</span
      >
    {/if}
    {#if retired}
      <StatusLabel tone="neutral" label={$t('form.mark.retired')} />
    {/if}
  </span>
{/if}

<style>
  .label {
    display: inline-flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-1) var(--space-3);
    min-inline-size: 0;
  }

  .label__name {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    min-inline-size: 0;
  }

  .label__name--strong {
    font-weight: var(--weight-medium);
  }

  .label__text {
    overflow-wrap: anywhere;
  }

  .label__swatch {
    inline-size: 10px;
    block-size: 10px;
    flex: 0 0 auto;
    border-radius: var(--radius-full);
    background-color: var(--label-swatch);
  }

  .label__note {
    font-size: var(--text-xs);
    line-height: var(--line-height-xs);
    color: var(--color-text-muted);
  }

  /* Forced colours paint the background away: the swatch keeps its place as an outlined circle. */
  @media (forced-colors: active) {
    .label__swatch {
      border: 1px solid CanvasText;
    }
  }
</style>
