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
   * there is one, else to what the page now shows, unless the person moved it elsewhere meanwhile. When the answer takes
   * the whole page away (an unknown object), it goes to the heading of the page that says so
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
    read: FailedRead<L>;
    load: L;
    sentence: string;
    reason: string;
  }

  /** @returns a failed read in the words of the page */
  function lineOf(read: FailedRead<L>): Line {
    return {
      read,
      load: read.load,
      sentence: $t(read.text, read.values()),
      reason: $t(read.reason),
    };
  }

  let lines = $derived(reads.list.map(lineOf));
  /** The reason all of them share: it is said once; `null` when they failed for different ones, or none failed. */
  let shared = $derived(
    lines.every((line) => line.reason === lines[0].reason) ? (lines[0]?.reason ?? null) : null,
  );

  /** What was said of each failed read, and the act that takes it back while it waits; no state, nothing is drawn from it. */
  const said = new Map<L, { text: string; takeBack: () => void }>();

  /**
   * The failures the person asked to repeat and which have not ended since; no state, nothing is drawn from them. A read
   * that a newer one overtook reports nothing, so the newer one answers the person.
   */
  const asked = new Map<L, FailedRead<L>>();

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

  // A failure that is new, or whose words changed, is said, and so is one the person asked to repeat that failed again; one
  // that went takes back what still waits to be said.
  $effect(() => {
    for (const [load, { takeBack }] of said) {
      if (lines.some((line) => line.load === load)) continue;
      takeBack();
      said.delete(load);
      asked.delete(load);
    }
    for (const line of lines) {
      const before = asked.get(line.load);
      const again = before !== undefined && before !== line.read;
      if (again) asked.delete(line.load);
      if (again || said.get(line.load)?.text !== textOf(line)) say(line);
    }
  });

  /** The notice; no state, it is read as the notice goes. */
  let box: HTMLElement | undefined;
  const holdBox: Attachment<HTMLElement> = (element) => {
    box = element;
    return () => (box = undefined);
  };

  /**
   * @returns whether the act has the focus. A browser that gives a clicked button no focus leaves it on the page while what
   * the person asked for is read, which counts as on the act; so does an act that is gone from the page already.
   */
  function onAct(): boolean {
    const active = globalThis.document.activeElement;
    const onPage = !active || active === globalThis.document.body;
    return (box?.contains(active) ?? false) || (onPage && asked.size > 0);
  }

  // The last failure goes and takes the act with it: read before the page is drawn, while the act still has the focus.
  $effect.pre(() => {
    if (lines.length > 0 || !box) return;
    const refused = reads.takeRefused().flatMap((load) => refusals[load] ?? []);
    if (onAct()) void focusAfter([...refused, focusTo].flat());
  });

  /** @returns the heading of the page that replaced this one, ready to take the focus */
  function headingOfPage(): HTMLElement | null {
    const heading = globalThis.document.querySelector<HTMLElement>('main h1, h1');
    if (heading) heading.tabIndex = -1;
    return heading;
  }

  // The page goes: nothing that waits is said any more, and an answer to the act that took the page away leaves the focus
  // on the page that stands there now.
  $effect(() => () => {
    for (const { takeBack } of said.values()) takeBack();
    if (asked.size > 0 && onAct()) void focusAfter(headingOfPage);
  });

  function retry() {
    for (const read of reads.list) asked.set(read.load, read);
    void reads.retry();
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
        <Button onclick={retry} data-testid="reads-retry">{$t('common.retry')}</Button>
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
  /*
   * A holder that sets the room around its notices itself, as the shell does, takes the room of this one away:
   *
   *   --failed-reads-padding: 0;
   */
  .failed-reads {
    padding: var(--failed-reads-padding, var(--space-4) var(--space-6) 0);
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
