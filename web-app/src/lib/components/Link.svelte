<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAnchorAttributes } from 'svelte/elements';

  /**
   * Navigation: a link of the closed vocabulary. Navigation is a link, an act is a button.
   *
   * Same-origin addresses stay inside the app (SvelteKit's client-side navigation).
   *
   * What a caller may change is a prop or a custom property, never a reach into the link's classes. A component that
   * renders the link sets its props. A container whose caller-given links are its acts (the acts of a `Notice` or an
   * `EmptyState`) sets two custom properties on itself, which every link inside it that is not shown as a button
   * takes: `--link-display` (`inline` by default; `inline-flex` for a link with a height of its own) and
   * `--link-min-block-size` (`auto` by default; the height of the target). A container of quiet links sets
   * `--link-quiet-hover-color` for their ink under the pointer (their own ink by default; the steps of the breadcrumb).
   */
  interface Props extends Omit<HTMLAnchorAttributes, 'children'> {
    /** The address. */
    href: string;
    /** Shown as a quiet link without underline, for rows and navigation items. */
    quiet?: boolean;
    /**
     * Shown as a button, for navigation that is the act of its screen ("Review and release" opens the release):
     * still a link, because it opens an address. `row` is a result in a list of results (the documents found by the
     * command palette): the whole width of the list, its lines stacked, a quiet background under the pointer.
     */
    look?: 'primary' | 'secondary' | 'row';
    /**
     * Gives the link a target of its own. `true`: a target of its own height (`--target-min`, 44 px under the phone
     * trigger), for a link that stands on its own in a table, a record or a notice rather than inside a sentence.
     * `always`: a target of 44 px at every width, its icon and words a small gap apart (the way up of a page).
     * `flush`: a target of 44 px under the phone trigger that keeps the height of its line (padding with a negative
     * margin), for a title that is a link. `square`: the target of `true`, and at least as wide as it is high with its
     * text centred, for a short id that stands alone in a cell. Not named `target`, which stays the anchor's own
     * attribute (`target="_blank"`).
     */
    touchTarget?: boolean | 'always' | 'flush' | 'square';
    /**
     * Fills the width of the column, like a `Button` with `fill` beside it. Only for `look` `primary` or `secondary`.
     */
    fill?: boolean;
    /**
     * Lets a long label take further lines inside its room instead of leaving it, like a `Button` with `wrap`: the words
     * read from the start, or centred together with `fill`. Only for `look` `primary` or `secondary`.
     */
    wrap?: boolean;
    /**
     * Sets a link that is the title of an entry in the ink of the text with a faint underline, and in the ink of links
     * under the pointer.
     */
    titleInk?: boolean;
    /** Underlines a quiet link under the pointer, where it stands among words that are not links. */
    hoverUnderline?: boolean;
    /** Cuts a long text at the end of the room with an ellipsis instead of wrapping it (a step of a breadcrumb). */
    truncate?: boolean;
    /** The content. */
    children: Snippet;
  }

  let {
    href,
    quiet = false,
    look,
    touchTarget = false,
    hoverUnderline = false,
    truncate = false,
    fill = false,
    wrap = false,
    titleInk = false,
    children,
    ...rest
  }: Props = $props();

  /** Whether the link is shown as a button, the only look that `fill` and `wrap` apply to. */
  let asButton = $derived(look === 'primary' || look === 'secondary');
</script>

<a
  {...rest}
  {href}
  class={[
    'link',
    look === 'row' && 'link--row',
    look && look !== 'row' && ['link--button', `link--${look}`],
    quiet && 'link--quiet',
    (touchTarget === true || touchTarget === 'square') && 'link--target',
    touchTarget === 'square' && 'link--target-square',
    touchTarget === 'always' && 'link--target-always',
    touchTarget === 'flush' && 'link--target-flush',
    hoverUnderline && 'link--hover-underline',
    truncate && 'link--truncate',
    asButton && fill && 'link--fill',
    asButton && wrap && 'link--wrap',
    titleInk && 'link--title-ink',
  ]}>{@render children()}</a
>

<style>
  /*
   * The custom properties a container sets for the links inside it (see the props), for example:
   *   --link-display: inline-flex;
   *   --link-min-block-size: 44px;
   *   --link-quiet-hover-color: var(--color-text-primary);
   * Every class below wins over them.
   */
  :where(.link:not(.link--button)) {
    display: var(--link-display, inline);
    align-items: center;
    min-block-size: var(--link-min-block-size, auto);
  }

  .link--quiet {
    color: inherit;
    text-decoration: none;
  }

  .link--quiet:hover {
    color: var(--link-quiet-hover-color, inherit);
  }

  .link--hover-underline:hover {
    text-decoration: underline;
  }

  .link--truncate {
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .link--target {
    display: inline-flex;
    align-items: center;
    min-block-size: max(var(--target-min), var(--link-min-block-size, 0px));
  }

  .link--target-always {
    display: inline-flex;
    align-items: center;
    gap: var(--space-1);
    min-block-size: 44px;
  }

  /*
   * A title that is a link grows to the target (`--target-min`, 44 px under the phone trigger) by padding; the negative
   * margin keeps its line as high as before. Where the line is already as high as the target, nothing is added.
   */
  .link--target-flush {
    display: inline-block;
    padding-block: max(0px, calc((var(--target-min) - 1lh) / 2));
    margin-block: min(0px, calc((1lh - var(--target-min)) / 2));
  }

  .link--row {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    justify-content: center;
    gap: 2px;
    inline-size: 100%;
    min-block-size: max(40px, var(--control-height));
    padding: var(--space-2);
    border-radius: var(--radius-sm);
    text-align: start;
  }

  .link--row:hover {
    background-color: var(--color-bg-subtle);
  }

  .link--button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--space-2);
    min-height: var(--control-height);
    padding: var(--space-2) var(--space-4);
    font-size: var(--text-sm);
    font-weight: var(--weight-medium);
    line-height: 1.25;
    text-decoration: none;
    border: 1px solid transparent;
    border-radius: var(--control-radius);
    white-space: nowrap;
  }

  .link--primary,
  .link--primary:hover {
    background-color: var(--color-brand);
    color: var(--color-on-brand);
  }

  .link--primary:hover {
    background-color: var(--color-brand-hover);
  }

  .link--secondary,
  .link--secondary:hover {
    background-color: var(--color-bg-surface);
    color: var(--color-text-primary);
    border-color: var(--color-border-strong);
  }

  .link--secondary:hover {
    background-color: var(--color-bg-subtle);
  }

  /* A link shown as a button that fills its column (`fill`) or wraps inside its room (`wrap`), like a `Button`. */
  .link--button.link--fill {
    inline-size: 100%;
  }

  .link--button.link--wrap {
    max-inline-size: 100%;
    white-space: normal;
    text-align: start;
  }

  .link--button.link--wrap.link--fill {
    text-align: center;
  }

  /* A short id alone in a cell: a target as wide as it is high, its text centred (`touchTarget="square"`). */
  .link--target.link--target-square {
    justify-content: center;
    min-inline-size: var(--target-min);
  }

  /* The title of an entry (`titleInk`): the ink of the text, a faint underline; the ink of links under the pointer. */
  .link--title-ink {
    color: var(--color-text-primary);
    text-decoration-color: var(--color-border-strong);
  }

  .link--title-ink:hover {
    color: var(--color-brand);
    text-decoration-color: currentcolor;
  }
</style>
