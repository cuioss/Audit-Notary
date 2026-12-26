<script lang="ts">
  import FailedReads from '../components/FailedReads.svelte';
  import type { ReadFailures } from '../reads/failures.svelte';

  /**
   * For the tests of `FailedReads`: the notice above a page as the lenses draw it, with the heading of the content, a
   * refusal of the scope and a control the person may go to meanwhile.
   */
  interface Props {
    /** The failed reads of the page. */
    reads: ReadFailures<'scope' | 'model'>;
  }

  let { reads }: Props = $props();

  let contentEl: HTMLElement | undefined = $state();
  let refusalEl: HTMLElement | undefined = $state();
</script>

<FailedReads {reads} focusTo={() => contentEl} refusals={{ scope: () => refusalEl }} />
<h1 bind:this={contentEl} tabindex="-1" data-testid="content">{'content'}</h1>
<div bind:this={refusalEl} tabindex="-1" data-testid="refusal"></div>
<a href="/elsewhere" data-testid="elsewhere">{'elsewhere'}</a>
