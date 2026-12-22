<script lang="ts">
  import { untrack } from 'svelte';
  import { t } from '../i18n';
  import { sanitizeHtml, type SafeNode } from './sanitize';
  import RenderedHtml from './RenderedHtml.svelte';
  import { exceedsRenderLimit, useFormServices } from './services';

  /**
   * The server's rendering of an AsciiDoc source (AUN-WEB-4, AsciiDoc Preview). It asks no sooner than `delay` ms after
   * the last change and drops the answer of a request that a later one has overtaken. The answer is cut down to the
   * allow-list and drawn with elements of the app; nothing is inserted as markup.
   *
   * A source that is too large or an unavailable renderer costs the preview only: the view says that no preview is
   * shown. Where the text is read and not edited (`fallback`), the source is shown as preformatted text with the note
   * that it is not rendered, so that what is read is never lost. A caller that draws several views of one text (the
   * sections of a report) says that note once itself: it takes the note out of each view (`quiet`) and learns from
   * `onoutcome` which of them stand as source.
   */
  interface Props {
    /** The AsciiDoc source. */
    source: string;
    /** The pause after the last change before the server is asked, in milliseconds. */
    delay?: number;
    /** Whether the source stands in for a preview that cannot be had. */
    fallback?: boolean;
    /** How many levels the rendered headings are moved down, for a preview inside a section (`SafeNodes`). */
    headingOffset?: number;
    /**
     * Whether the view leaves out the note that the source is not rendered, because its caller says it once for several
     * views. Only the note of a `fallback` view is left out; the source itself stays.
     */
    quiet?: boolean;
    /**
     * Called whenever what the view shows changes its kind: with `true` when it shows its source in place of a rendering
     * that cannot be had (too large, or no renderer), with `false` when it shows a rendering or nothing. While a new
     * rendering is asked the view shows no source, so that is said with `false` as well, before the answer.
     */
    onoutcome?: (unrendered: boolean) => void;
    /** A test id. */
    testId?: string;
  }

  let {
    source,
    delay = 0,
    fallback = false,
    headingOffset = 0,
    quiet = false,
    onoutcome,
    testId,
  }: Props = $props();

  const services = useFormServices();

  let nodes: SafeNode[] = $state([]);
  let outcome: 'idle' | 'rendering' | 'shown' | 'too-large' | 'unavailable' = $state('idle');
  let latest = 0;

  $effect(() => {
    const text = source;
    const ticket = (latest += 1);
    if (text.trim() === '') {
      nodes = [];
      outcome = 'idle';
      untrack(() => onoutcome?.(false));
      return;
    }
    if (exceedsRenderLimit(text)) {
      nodes = [];
      outcome = 'too-large';
      untrack(() => onoutcome?.(true));
      return;
    }
    outcome = 'rendering';
    // The source of an earlier refusal is gone from the view now: a caller's note about it must not outlast it.
    untrack(() => onoutcome?.(false));
    const timer = setTimeout(() => {
      void services.render(text).then((answer) => {
        // A later source has been asked since, or the view is gone: this answer no longer counts.
        if (ticket !== latest) return;
        if (answer.state === 'html') {
          nodes = sanitizeHtml(answer.html);
          outcome = 'shown';
        } else {
          nodes = [];
          outcome = answer.state;
        }
        onoutcome?.(answer.state !== 'html');
      });
    }, delay);
    return () => {
      clearTimeout(timer);
      // The request may be on its way already: its answer must not reach a caller whose view was removed.
      latest += 1;
    };
  });
</script>

<!--
  While a new rendering is asked, the last one stays where it stands, so the preview does not flicker to nothing with
  every pause in the typing; `aria-busy` tells assistive technology that it is being replaced.
-->
<div
  class="asciidoc"
  data-testid={testId}
  data-outcome={outcome}
  aria-busy={outcome === 'rendering' ? 'true' : undefined}
>
  {#if outcome === 'shown' || (outcome === 'rendering' && nodes.length > 0)}
    <RenderedHtml {nodes} {headingOffset} />
  {:else if outcome === 'too-large' || outcome === 'unavailable'}
    {#if !(fallback && quiet)}
      <p class="asciidoc__note">
        {#if fallback}
          {$t('form.preview.not-rendered')}
        {:else}
          {outcome === 'too-large' ? $t('form.preview.too-large') : $t('form.preview.unavailable')}
        {/if}
      </p>
    {/if}
    {#if fallback}
      <pre class="asciidoc__source">{source}</pre>
    {/if}
  {/if}
</div>

<style>
  .asciidoc__note {
    font-size: var(--text-sm);
    color: var(--color-text-muted);
  }

  .asciidoc__source {
    margin: var(--space-2) 0 0;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    font-family: var(--font-mono);
    font-size: var(--text-sm);
  }
</style>
