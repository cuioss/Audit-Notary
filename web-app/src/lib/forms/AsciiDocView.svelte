<script lang="ts">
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
   * that it is not rendered, so that what is read is never lost.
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
     * The language of the notes the view shows itself, which are the interface's and not the source's. Set it where the
     * view stands in a part of another language (`lang`), so that a note is read in its own; unset, the note carries no
     * `lang` of its own. The preformatted source never carries one: it keeps the language of the part around it.
     */
    noteLang?: string;
    /** A test id. */
    testId?: string;
  }

  let { source, delay = 0, fallback = false, headingOffset = 0, noteLang, testId }: Props = $props();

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
      return;
    }
    if (exceedsRenderLimit(text)) {
      nodes = [];
      outcome = 'too-large';
      return;
    }
    outcome = 'rendering';
    const timer = setTimeout(() => {
      void services.render(text).then((answer) => {
        // A later source has been asked since: its answer is the one that counts.
        if (ticket !== latest) return;
        if (answer.state === 'html') {
          nodes = sanitizeHtml(answer.html);
          outcome = 'shown';
        } else {
          nodes = [];
          outcome = answer.state;
        }
      });
    }, delay);
    return () => clearTimeout(timer);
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
    <p class="asciidoc__note" lang={noteLang}>
      {#if fallback}
        {$t('form.preview.not-rendered')}
      {:else}
        {outcome === 'too-large' ? $t('form.preview.too-large') : $t('form.preview.unavailable')}
      {/if}
    </p>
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
