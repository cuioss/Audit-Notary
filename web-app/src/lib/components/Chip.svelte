<script lang="ts">
  /**
   * An identifier a person compares or copies: a pseudonym, a release tag, a blob id. Monospace, quiet.
   *
   * What a caller may change is a prop or a custom property, never a reach into the chip's classes. A container sets two
   * custom properties on itself, which every chip inside it and every part of its identifier take (also inside a
   * container query of its own):
   * - `--chip-white-space`: not set, a line may end between the parts of an identifier but never inside a part; `nowrap`
   *   keeps the whole identifier on one line; `normal` lets a line end inside a part as well.
   * - `--chip-overflow-wrap` (`normal` by default): `anywhere` lets an identifier break at any character once its
   *   container is narrow. It acts only where a line may end, so a container that wants it sets `--chip-white-space:
   *   normal` with it.
   *
   * `breakable` wins over both: it breaks anywhere, inside a part too.
   */
  interface Props {
    /** The identifier. */
    value: string;
    /** What the identifier is, said to assistive technology before it (a code element takes no own name). */
    label?: string;
    /**
     * Whether a long identifier may break at any character to fit a narrow column (a blob id in a cell of a stacked row).
     * By default an identifier is never broken in the middle: it moves to a line of its own instead, and an identifier of
     * several parts (a release tag `policies/<id>/v3`) may wrap after a slash between its parts, never inside a part.
     */
    breakable?: boolean;
    /** A test id. */
    testId?: string;
  }

  let { value, label, breakable = false, testId }: Props = $props();

  /*
   * The parts between the slashes, each with the slash that ends it. By default a part is set without wrapping, since a
   * line may otherwise end after a hyphen in it (`p-4c1a9e`); a line may end after a slash (`<wbr>`, between the parts),
   * which adds no character to a copy.
   */
  let parts = $derived(
    value.split('/').map((part, index, all) => (index < all.length - 1 ? `${part}/` : part)),
  );
</script>

<code class={['chip', breakable && 'chip--breakable']} data-testid={testId}
  >{#if label}<span class="sr-only">{label}:&nbsp;</span
    >{/if}{#each parts as part, index (index)}{#if index > 0}<wbr />{/if}<span class="chip__part"
      >{part}</span
    >{/each}</code
>

<style>
  /*
   * The custom properties a container sets for the chips inside it and the parts of their identifiers (see the doc
   * comment), for example:
   *   --chip-white-space: normal;
   *   --chip-overflow-wrap: anywhere;
   * `chip--breakable` wins over both.
   */
  .chip {
    display: inline-block;
    max-inline-size: 100%;
    padding: 0 var(--space-2);
    border-radius: var(--radius-sm);
    background-color: var(--color-bg-subtle);
    border: 1px solid var(--color-border);
    color: var(--color-text-secondary);
    font-size: var(--text-xs);
    line-height: 1.5rem;
    white-space: var(--chip-white-space, normal);
    overflow-wrap: var(--chip-overflow-wrap, normal);
    vertical-align: middle;
  }

  /*
   * `overflow-wrap: normal` still lets a line end after a hyphen; a part is not wrapped at all unless its container lets it
   * (`--chip-white-space: normal`). The chip's own `white-space` cannot pass that on: the part sets its own.
   */
  .chip__part {
    white-space: var(--chip-white-space, nowrap);
  }

  .chip--breakable {
    overflow-wrap: anywhere;
  }

  /* The breakable variant may break anywhere, inside a part too. */
  .chip--breakable .chip__part {
    white-space: normal;
  }
</style>
