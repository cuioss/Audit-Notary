<script lang="ts">
  import type { ReadTagCatalogs } from '../catalogs/tagCatalogs.svelte';
  import { focusAfter, type FocusTarget } from '../focus';
  import { t } from '../i18n';
  import { announceOwned } from '../shell/announcer.svelte';
  import Button from './Button.svelte';
  import Notice from './Notice.svelte';

  /**
   * What a list says while its tag catalogs cannot be read (AUN-WEB-12): one quiet notice where its tag filter stands,
   * with the act *Try again*. The list keeps its rows, whose tags stand as their references meanwhile. Nothing is drawn
   * while the catalogs are read or once they are.
   *
   * The notice stays while the retry runs, so the act keeps the focus. A retry that fails again changes nothing on the
   * screen, so the failure is announced again here; the first one is said by the notice. A retry that succeeds removes
   * the notice and its act: the focus goes to the place the list names (`focusTo`), its filters, which now offer the tags,
   * or its head where it has none, unless the person moved it elsewhere meanwhile (doc/concepts/visual-design.adoc, Focus).
   */
  interface Props {
    /** The read of the tag catalogs of the list (`readTagCatalogs`). */
    reader: ReadTagCatalogs;
    /**
     * Where the focus goes once a retry has read the tags, in order of preference: the control of the filters of the list
     * (`Disclosure`, `control`), then its head (`ColumnHead`, `heading`).
     */
    focusTo: FocusTarget[];
    /** A test id; the act carries `<testId>-retry`. */
    testId?: string;
  }

  let { reader, focusTo, testId = 'tags-unread' }: Props = $props();

  /** Takes back what a failed retry announced and is not yet said; no state, nothing is drawn from it. */
  let takeBack: (() => void) | undefined;

  // The notice that goes takes the sentences of its retry with it: one that still waits for the pause of the announcer
  // is not said on the page that took the place of the list. A sentence that is written already stays.
  $effect(() => () => takeBack?.());

  /**
   * @param act the act of the notice, the button that was taken
   */
  async function retry(act: HTMLElement) {
    const outcome = await reader.retry();
    if (outcome === 'failed') {
      // The notice is said again only while it stands: a list can take it away while its reader lives on.
      if (act.isConnected) {
        // A retry that failed within the same pause holds its sentences as well: its part goes before this one is kept.
        takeBack?.();
        takeBack = announceOwned([$t('tags.unread.title'), $t('tags.unread.body')]);
      }
      return;
    }
    // The list is gone meanwhile: nothing is said of it and no focus is moved on the page that took its place.
    if (outcome === 'gone') return;
    // The act is gone with the notice: the focus it held fell to the page, which counts as still on the act.
    const active = globalThis.document.activeElement;
    const onAct = !active || active === globalThis.document.body || active === act;
    if (onAct) void focusAfter(focusTo);
  }
</script>

{#if reader.failed}
  <div data-testid={testId}>
    <Notice tone="info" title={$t('tags.unread.title')} body={$t('tags.unread.body')} live>
      {#snippet actions()}
        <Button
          busy={reader.retrying}
          onclick={(event) => void retry(event.currentTarget as HTMLElement)}
          data-testid="{testId}-retry"
        >
          {$t('common.retry')}
        </Button>
      {/snippet}
    </Notice>
  </div>
{/if}
