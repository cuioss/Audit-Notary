<script lang="ts">
  import { onDestroy, untrack } from 'svelte';
  import Button from '../../components/Button.svelte';
  import Notice from '../../components/Notice.svelte';
  import { apiClient } from '../../api/client';
  import { isApiError } from '../../api/errors';
  import type { DefinitionProblem, JsonObject } from '../../api/types';
  import { placeText, problemText } from '../../categories/problems';
  import { hasMessage, t } from '../../i18n';
  import RenderedHtml from '../../forms/RenderedHtml.svelte';
  import { sanitizeHtml, type SafeNode } from '../../forms/sanitize';

  /**
   * The output a document type's template makes of the sample data of the form (UC-KND-3): rendered and sanitised by the
   * server, drawn with the elements of the app (AUN-WEB-8; rest-api.adoc, The Preview of the Output). It is the output of the
   * draft that was kept, so the draft is kept first. Once asked for, the output follows what is typed: after every keep and
   * every change of the sample. An output that cannot be had costs the output only; the editor goes on. Nothing is stored.
   */
  interface Props {
    /** The category id. */
    category: string;
    /** The document type whose template is rendered. */
    kind: string;
    /** The sample data of the form. */
    sample: JsonObject;
    /** Keeps the draft first; resolves with whether it is kept. */
    keep: () => Promise<boolean>;
    /** The identity of the kept draft: a new one is a new output. */
    keptAt: string | null;
    /** The pause before the output follows a change, in milliseconds. */
    delay?: number;
  }

  let { category, kind, sample, keep, keptAt, delay = 400 }: Props = $props();

  type Outcome =
    'idle' | 'working' | 'shown' | 'none' | 'invalid' | 'unavailable' | 'too-large' | 'failed';

  let outcome = $state<Outcome>('idle');
  let nodes = $state<SafeNode[]>([]);
  let problems = $state<DefinitionProblem[]>([]);
  /** Whether the person asked for the output: from then on it follows the draft. */
  let asked = $state(false);
  let latest = 0;
  let timer: ReturnType<typeof setTimeout> | null = null;

  const language = (code: string) =>
    hasMessage(`definition.language.${code}`) ? $t(`definition.language.${code}`) : code;

  async function show() {
    const ticket = ++latest;
    asked = true;
    outcome = 'working';
    if (!(await keep())) {
      if (ticket === latest) outcome = 'failed';
      return;
    }
    try {
      const answer = await apiClient.previewDefinition(
        category,
        kind,
        JSON.parse(JSON.stringify(sample)) as JsonObject,
      );
      if (ticket !== latest) return;
      if (answer.html === null) {
        outcome = 'none';
        nodes = [];
      } else {
        nodes = sanitizeHtml(answer.html);
        outcome = 'shown';
      }
    } catch (error) {
      if (ticket !== latest) return;
      nodes = [];
      if (isApiError(error) && error.outcome === 'TEMPLATE_INVALID') {
        problems = Array.isArray(error.details.problems)
          ? (error.details.problems as DefinitionProblem[])
          : [];
        outcome = 'invalid';
      } else if (isApiError(error) && error.outcome === 'RENDER_UNAVAILABLE') {
        outcome = 'unavailable';
      } else if (isApiError(error) && error.outcome === 'TOO_LARGE') {
        outcome = 'too-large';
      } else {
        outcome = 'failed';
      }
    }
  }

  // Once asked for, the output follows the draft and the sample.
  $effect(() => {
    void keptAt;
    void JSON.stringify(sample);
    void kind;
    if (!untrack(() => asked)) return;
    if (timer !== null) clearTimeout(timer);
    timer = setTimeout(() => {
      timer = null;
      void show();
    }, delay);
  });

  onDestroy(() => {
    latest += 1;
    if (timer !== null) clearTimeout(timer);
  });
</script>

<div class="output" data-testid="output-preview" data-outcome={outcome}>
  {#if outcome === 'idle'}
    <p class="output__lede">{$t('definition.output.lede')}</p>
  {/if}
  <div>
    <Button onclick={() => void show()} busy={outcome === 'working'} data-testid="output-show">
      {asked ? $t('definition.output.again') : $t('definition.output.show')}
    </Button>
  </div>
  {#if outcome === 'shown'}
    <div class="output__sheet">
      <RenderedHtml {nodes} testId="output-html" />
    </div>
  {:else if outcome === 'none'}
    <p class="output__note" data-testid="output-none">{$t('definition.output.none')}</p>
  {:else if outcome === 'invalid'}
    <div class="output__invalid" data-testid="output-invalid">
      <Notice tone="attention" title={$t('definition.output.invalid')} live />
      <ul class="output__problems">
        {#each problems as problem, index (index)}
          <li>
            {#if problem.line !== null}
              <span class="output__place">{placeText(problem, $t)}</span>
            {/if}
            {problemText(problem, $t, hasMessage, language)}
          </li>
        {/each}
      </ul>
    </div>
  {:else if outcome === 'unavailable'}
    <div data-testid="output-unavailable">
      <Notice tone="info" title={$t('definition.output.unavailable')} live />
    </div>
  {:else if outcome === 'too-large'}
    <div data-testid="output-too-large">
      <Notice tone="attention" title={$t('definition.output.too-large')} live />
    </div>
  {:else if outcome === 'failed'}
    <div data-testid="output-failed">
      <Notice tone="danger" title={$t('definition.output.failed')} live />
    </div>
  {/if}
</div>

<style>
  .output {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
  }

  .output__lede,
  .output__note {
    max-inline-size: var(--measure);
    color: var(--color-text-secondary);
  }

  /* The document the template makes is set off from the page by a hairline, and its own headings stay below the section's. */
  .output__sheet {
    padding-block-start: var(--space-4);
    border-block-start: 1px solid var(--color-border);
  }

  .output__sheet :global(h2) {
    font-size: var(--text-lg);
  }

  .output__sheet :global(h3) {
    font-size: var(--text-md);
  }

  .output__invalid {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }

  .output__problems {
    padding-inline-start: var(--space-6);
    list-style: disc;
    font-size: var(--text-sm);
  }

  .output__place {
    margin-inline-end: var(--space-2);
    font-weight: var(--weight-medium);
  }
</style>
