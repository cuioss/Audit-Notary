<script lang="ts">
  /**
   * An identifier a person compares or copies: a pseudonym, a release tag, a blob id. Monospace, quiet.
   *
   * What a caller may change is a prop or a custom property, never a reach into the chip's classes. A container sets two
   * custom properties on itself, which every chip inside it takes (also inside a container query of its own):
   * `--chip-white-space` (`normal` by default; `nowrap` keeps an identifier on one line) and `--chip-overflow-wrap`
   * (`normal` by default; `anywhere` lets it break once its container is narrow). `breakable` wins over the second.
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
   * The parts between the slashes, each with the slash that ends it. A part is set without wrapping, since a line may
   * otherwise end after a hyphen in it (`p-4c1a9e`); a line may end after a slash (`<wbr>`, between the parts), which
   * adds no character to a copy.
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
   * The custom properties a container sets for the chips inside it (see the doc comment), for example:
   *   --chip-white-space: nowrap;
   *   --chip-overflow-wrap: anywhere;
   * `chip--breakable` wins over the second.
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

  /* `overflow-wrap: normal` still lets a line end after a hyphen; a part is never wrapped at all. */
  .chip__part {
    white-space: nowrap;
  }

  .chip--breakable {
    overflow-wrap: anywhere;
  }

  /* The breakable variant may break anywhere, inside a part too. */
  .chip--breakable .chip__part {
    white-space: normal;
  }
</style>
