<script lang="ts">
  import Button from '../../components/Button.svelte';
  import ReasonBadge from '../../components/ReasonBadge.svelte';
  import StatusLabel from '../../components/StatusLabel.svelte';
  import type { ProblemLine } from '../../categories/problems';
  import { t } from '../../i18n';

  /**
   * The problems of the check at one file: the box that means "needs you" for what blocks an activation, a dot for what
   * does not, the words of the problem and its line. A problem at a line can be shown in the file, which puts the cursor there.
   */
  interface Props {
    /** The problems of the file, in the order of the file. */
    problems: ProblemLine[];
    /** Called with the index of the problem to show in the file. */
    onshow: (index: number) => void;
    /** The accessible name of the list. */
    label: string;
  }

  let { problems, onshow, label }: Props = $props();
</script>

{#if problems.length > 0}
  <ul class="problems" aria-label={label} data-testid="file-problems">
    {#each problems as problem, index (problem.key)}
      <li class="problem" data-severity={problem.severity} data-testid="problem-{index}">
        <span class="problem__mark">
          {#if problem.severity === 'error'}
            <ReasonBadge label={$t('definition.problem.error')} />
          {:else}
            <StatusLabel tone="attention" label={$t('definition.problem.warning')} />
          {/if}
        </span>
        <span class="problem__text">
          {#if problem.place}<span class="problem__place">{problem.place}</span>{/if}
          {problem.text}
        </span>
        {#if problem.line !== null}
          <Button variant="ghost" onclick={() => onshow(index)} data-testid="problem-show-{index}">
            {$t('definition.problem.show')}
          </Button>
        {/if}
      </li>
    {/each}
  </ul>
{/if}

<style>
  .problems {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    list-style: none;
  }

  .problem {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    gap: var(--space-2) var(--space-3);
    align-items: start;
    padding-block: var(--space-2);
    border-block-end: 1px solid var(--color-border);
    font-size: var(--text-sm);
    line-height: var(--line-height-sm);
  }

  .problem__place {
    margin-inline-end: var(--space-2);
    font-weight: var(--weight-medium);
  }

  @media (max-width: 767px) {
    .problem {
      grid-template-columns: minmax(0, 1fr);
    }
  }
</style>
