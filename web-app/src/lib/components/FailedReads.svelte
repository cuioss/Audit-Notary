<script lang="ts" generics="L extends string">
  import type { Attachment } from 'svelte/attachments';
  import { focusAfter, type FocusTarget } from '../focus';
  import { t } from '../i18n';
  import type { FailedRead, ReadFailures } from '../reads/failures.svelte';
  import { announceOwned } from '../shell/announcer.svelte';
  import Button from './Button.svelte';
  import Notice from './Notice.svelte';

  /**
   * What a lens says while reads of it failed (AUN-WEB-3): one notice above its columns with a sentence for every read
   * that failed, which names what could not be read, the reason, and one act *Try again* that repeats the reads that
   * failed. Nothing is drawn while none failed.
   *
   * Each failure is said as it appears, on its own: the notice is no live notice, because its title changes with the number
   * of failures. The notice stays while the retry runs, so the act keeps the focus. A read that fails again with the same
   * words changes nothing on the screen, so it is said again here; one that succeeds takes its own sentence away.
   *
   * When the last failure goes, the act goes with it: the focus it held goes to the refusal that answered the retry, where
   * there is one, else to what the page now shows, unless the person moved it elsewhere meanwhile
   * (doc/concepts/visual-design.adoc, Focus).
   */
  interface Props {
    /** The failed reads of the lens. */
    reads: ReadFailures<L>;
    /** Where the focus goes when the notice goes, in order of preference: the object of the page (`TriagePage`, `objectPlace`). */
    focusTo: FocusTarget | FocusTarget[];
    /** Where it goes instead when a refusal answered a read, by the name of the read. */
    refusals?: Partial<Record<L, FocusTarget | FocusTarget[]>>;
  }

  let { reads, focusTo, refusals = {} }: Props = $props();

  interface Line {
    load: L;
    sentence: string;
    reason: string;
  }

  /** @returns a failed read in the words of the page */
  function lineOf(read: FailedRead<L>): Line {
    return { load: read.load, sentence: $t(read.text, read.values()), reason: $t(read.reason) };
  }

  let lines = $derived(reads.list.map(lineOf));
  /** The reason all of them share: it is said once; `null` when they failed for different ones, or none failed. */
  let shared = $derived(
    lines.every((line) => line.reason === lines[0].reason) ? (lines[0]?.reason ?? null) : null,
  );

  /** What was said of each failed read, and the act that takes it back while it waits; no state, nothing is drawn from it. */
  const said = new Map<L, { text: string; takeBack: () => void }>();

  /** @returns the words of a line, by which a failure that changed is told from one that did not */
  function textOf(line: Line): string {
    return `${line.sentence} ${line.reason}`;
  }

  function say(line: Line) {
    said.get(line.load)?.takeBack();
    said.set(line.load, {
      text: textOf(line),
      takeBack: announceOwned([line.sentence, line.reason], { assertive: true }),
    });
  }

  // A failure that is new, or whose words changed, is said; one that went takes back what still waits to be said.
  $effect(() => {
    for (const [load, { takeBack }] of said) {
      if (lines.some((line) => line.load === load)) continue;
      takeBack();
      said.delete(load);
    }
    for (const line of lines) {
      if (said.get(line.load)?.text !== textOf(line)) say(line);
    }
  });

  let gone = false;
  $effect(() => () => {
    gone = true;
    for (const { takeBack } of said.values()) takeBack();
  });

  /** The notice; no state, it is read as the notice goes. */
  let box: HTMLElement | undefined;
  const holdBox: Attachment<HTMLElement> = (element) => {
    box = element;
    return () => (box = undefined);
  };
  /** The number of the retries under way; no state, nothing is drawn from it. */
  let retries = 0;

  // The last failure goes and takes the act with it: read before the page is drawn, while the act still has the focus. A
  // browser that gives a clicked button no focus leaves it on the page during a retry, which counts as on the act.
  $effect.pre(() => {
    if (lines.length > 0 || !box) return;
    const active = globalThis.document.activeElement;
    const onPage = !active || active === globalThis.document.body;
    const onAct = box.contains(active) || (onPage && retries > 0);
    const refused = reads.takeRefused().flatMap((load) => refusals[load] ?? []);
    if (onAct) void focusAfter([...refused, focusTo].flat());
  });

  async function retry() {
    const before = new Map(said);
    retries += 1;
    try {
      if (!(await reads.retry()) || gone) return;
    } finally {
      retries -= 1;
    }
    for (const line of lines) {
      const last = before.get(line.load);
      if (last && last === said.get(line.load)) say(line);
    }
  }
</script>

{#if lines.length > 0}
  <div class="failed-reads" data-testid="reads-failed" {@attach holdBox}>
    <Notice
      tone="danger"
      title={lines.length === 1 ? lines[0].sentence : $t('read.failed.several')}
      body={shared ?? undefined}
      details={lines.length === 1 ? undefined : several}
    >
      {#snippet actions()}
        <Button onclick={() => void retry()} data-testid="reads-retry">{$t('common.retry')}</Button>
      {/snippet}
    </Notice>
  </div>
{/if}

{#snippet several()}
  <ul class="failed-reads__list">
    {#each lines as line (line.load)}
      <li data-testid="read-failed-{line.load}">
        {line.sentence}
        {#if shared === null}{line.reason}{/if}
      </li>
    {/each}
  </ul>
{/snippet}

<style>
  .failed-reads {
    padding: var(--space-4) var(--space-6) 0;
  }

  .failed-reads__list {
    margin-block: var(--space-1);
    padding-inline-start: var(--space-5);
    list-style: disc;
  }

  .failed-reads__list > li {
    overflow-wrap: anywhere;
  }
</style>
