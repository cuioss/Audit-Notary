<script lang="ts">
  import { initials } from '../format';

  /**
   * A person's initials in a disc, beside their name or standing for it with its accessible name. Never a photo: the
   * app keeps no photo of anyone (doc/concepts/data-protection-and-repository-layout.adoc).
   *
   * The initials are drawn as generated content (`::before`, from `data-initials`), not as text of the element: an
   * avatar inside a link beside the name (the account link of the top bar) then adds no visible text that the link's
   * name lacks (WCAG 2.1 SC 2.5.3).
   */
  interface Props {
    /** The person's name. */
    name: string;
    /** Whether the name is said by the avatar alone (no visible name beside it). */
    labelled?: boolean;
    /** The size. */
    size?: 'sm' | 'md';
    /** The initials the directory keeps for the person, shown instead of the letters taken from the name. */
    initials?: string;
  }

  let { name, labelled = false, size = 'md', initials: given }: Props = $props();
</script>

<span
  class="avatar avatar--{size}"
  role={labelled ? 'img' : undefined}
  aria-label={labelled ? name : undefined}
  aria-hidden={labelled ? undefined : 'true'}
  title={labelled ? name : undefined}
  data-initials={given || initials(name)}
></span>

<style>
  .avatar {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: 0 0 auto;
    inline-size: 28px;
    block-size: 28px;
    border-radius: var(--radius-full);
    background-color: var(--color-bg-surface);
    border: 1px solid var(--color-border-strong);
    color: var(--color-text-secondary);
    font-size: var(--text-2xs);
    font-weight: var(--weight-semibold);
    letter-spacing: 0.02em;
  }

  .avatar::before {
    content: attr(data-initials);
  }

  .avatar--sm {
    inline-size: 22px;
    block-size: 22px;
    font-size: var(--text-3xs);
  }
</style>
