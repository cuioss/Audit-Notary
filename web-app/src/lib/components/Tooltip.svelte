<script lang="ts" module>
  /** The side of its trigger a tooltip stands on. */
  export type TooltipSide = 'above' | 'below' | 'beside';

  /** A box in viewport coordinates, as `getBoundingClientRect` measures it. */
  export interface TooltipRect {
    top: number;
    left: number;
    width: number;
    height: number;
  }

  /** The room a tooltip keeps from the edge of the window, in CSS pixels. */
  export const TOOLTIP_EDGE = 8;

  /**
   * Places a tooltip beside its trigger, inside the window: on the preferred side when it fits there, on the other side
   * when only that one has room, and else on the side with more room; across, centred on the trigger and pushed back
   * inside the window at either edge. A tooltip that is to stand `beside` its trigger (an entry of a list, whose
   * neighbours it would cover) stands after it, centred on its height, where the width of the window has room for it, and
   * else above or below.
   *
   * @param anchor the trigger's box
   * @param tip the tooltip's size
   * @param viewport the window's size
   * @param preferred the side to take when it fits
   * @returns the tooltip's top-left corner in viewport coordinates and the side it stands on
   */
  export function placeTooltip(
    anchor: TooltipRect,
    tip: { width: number; height: number },
    viewport: { width: number; height: number },
    preferred: TooltipSide = 'above',
  ): { top: number; left: number; side: TooltipSide } {
    const lowest = viewport.height - TOOLTIP_EDGE - tip.height;
    const after = anchor.left + anchor.width;
    if (preferred === 'beside' && after + tip.width <= viewport.width - TOOLTIP_EDGE) {
      const middle = anchor.top + anchor.height / 2 - tip.height / 2;
      return { top: Math.max(TOOLTIP_EDGE, Math.min(middle, lowest)), left: after, side: 'beside' };
    }

    const roomAbove = anchor.top - TOOLTIP_EDGE;
    const roomBelow = viewport.height - (anchor.top + anchor.height) - TOOLTIP_EDGE;
    const fits = (side: TooltipSide) => (side === 'above' ? roomAbove : roomBelow) >= tip.height;
    const first: TooltipSide = preferred === 'below' ? 'below' : 'above';
    const other: TooltipSide = first === 'above' ? 'below' : 'above';
    let side: TooltipSide;
    if (fits(first)) side = first;
    else if (fits(other)) side = other;
    else side = roomAbove >= roomBelow ? 'above' : 'below';

    let top = side === 'above' ? anchor.top - tip.height : anchor.top + anchor.height;
    top = Math.max(TOOLTIP_EDGE, Math.min(top, lowest));

    const centred = anchor.left + anchor.width / 2 - tip.width / 2;
    const left = Math.max(
      TOOLTIP_EDGE,
      Math.min(centred, viewport.width - TOOLTIP_EDGE - tip.width),
    );
    return { top, left, side };
  }
</script>

<script lang="ts">
  import { tick, type Snippet } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { uniqueId } from './uniqueId';

  /**
   * The kit's tooltip: a short text that explains its trigger, shown while the pointer rests on the trigger or the
   * keyboard focus stands on it.
   *
   * Focus shows it only when it is keyboard focus: the focused element matches `:focus-visible` (Selectors Level 4,
   * https://www.w3.org/TR/selectors-4/#the-focus-visible-pseudo), the heuristic by which the browser draws a focus ring
   * for the keyboard and not for a click. A dialog opened by a key whose first keyboard focus lands on an act shows the
   * tooltip of that act (the shortcut help puts it on its close act); a dialog whose first focus lands on a field, such
   * as the search of the command palette, shows none. Inside the dialog Escape is the dialog's: its first press closes
   * the dialog (or asks to discard its changes) and the tooltip with it, unless a control inside consumes that press
   * first, as an open `Combobox` list does by closing and leaving the dialog open. A dialog opened by a click or a tap
   * shows no tooltip on its first act: a focus that a script sets after a pointer is no keyboard focus.
   *
   * It meets WCAG 2.1 SC 1.4.13 Content on Hover or Focus (https://www.w3.org/TR/WCAG21/#content-on-hover-or-focus):
   * Escape dismisses it without moving the pointer or the focus; the pointer can move onto the tooltip without it
   * closing (a transparent bridge joins it to its trigger); it stays until pointer and focus have both left or the
   * person dismisses it. It is the WAI-ARIA `tooltip` role (https://www.w3.org/TR/wai-aria-1.2/#tooltip), and the
   * trigger references it through `aria-describedby` (https://www.w3.org/TR/wai-aria-1.2/#aria-describedby): the
   * text describes the trigger and is never its accessible name. A text that only repeats the trigger's name
   * (`repeatsName`: an icon-only button, a collapsed rail entry) is no description, as it would be read twice: the
   * trigger gets no reference and the tooltip is hidden from assistive technology.
   *
   * Two forms: it wraps its trigger (`children`, which receives the id to set as `aria-describedby`), or, without
   * `children`, it explains an element it does not hold (`anchor` with a controlled `open`, for a trigger inside an SVG,
   * where no HTML element can stand); then the caller wires the reference with `id`, follows the pointer and the focus, and hears of the pointer
   * on the tooltip (`onhover`) and of Escape (`ondismiss`).
   *
   * It is placed by measuring the trigger and itself, above the trigger when it fits, else below it, or beside it where
   * the caller asks for that (`side`), and kept inside the window down to 390 px; no positioning library. It has no motion of its own, and under forced colours
   * its border stays in the system's text colour.
   */
  interface Props {
    /** The text; a line break starts a new line. An empty text shows nothing. */
    text: string;
    /** Whether the text only repeats the trigger's accessible name. */
    repeatsName?: boolean;
    /** The id of the tooltip, for the trigger's `aria-describedby`. */
    id?: string;
    /** The wrapped trigger; it receives the id to set as `aria-describedby`, or `undefined` for a repeated name. */
    children?: Snippet<[string | undefined]>;
    /**
     * Whether a wrapped tooltip also shows while the keyboard focus stands on the nearest focusable element that holds
     * the trigger (the row link around a figure that cannot take the focus itself). Off by default; a trigger with no
     * such element is unchanged.
     */
    followFocus?: boolean;
    /**
     * Lets the wrapped trigger fill the width of its room, as an act that fills its column (`Button fill`) or an entry of
     * a list (a rail entry) does without a tooltip. Off by default: the wrapper is as wide as its trigger.
     */
    fill?: boolean;
    /** The side it stands on where it fits: `beside` for an entry of a list, whose neighbours it would cover. */
    side?: TooltipSide;
    /**
     * The element a tooltip without `children` explains, or a getter of it, for an element bound after the tooltip is
     * drawn; such a tooltip shows as `open` says.
     */
    anchor?: Element | null | (() => Element | null | undefined);
    /** Whether the tooltip of an `anchor` shows. */
    open?: boolean;
    /** Hears whether the pointer is on the tooltip of an `anchor`, so the caller keeps it open there. */
    onhover?: (inside: boolean) => void;
    /** Hears that Escape dismissed the tooltip of an `anchor`. */
    ondismiss?: () => void;
    /** A test id. */
    testId?: string;
  }

  let {
    text,
    repeatsName = false,
    id = uniqueId('tooltip'),
    children,
    followFocus = false,
    fill = false,
    side = 'above',
    anchor = null,
    open = false,
    onhover,
    ondismiss,
    testId,
  }: Props = $props();

  let tip: HTMLSpanElement | undefined;

  // The edge room as a length, for the height limit in the style: the placement keeps the same room.
  const EDGE = `${TOOLTIP_EDGE}px`;

  // The wrapped form follows pointer and focus itself; a dismissal holds until both have left.
  let pointerIn = $state(false);
  let focusIn = $state(false);
  // The focus on the element that holds the trigger (`followFocus`), which is not the trigger's own focus.
  let holderIn = $state(false);
  let dismissed = $state(false);

  // Without a wrapped trigger the tooltip explains an anchor, and the caller says when it shows.
  let external = $derived(children === undefined);
  let shown = $derived(
    text !== '' && (external ? open : (pointerIn || focusIn || holderIn) && !dismissed),
  );

  // A focusable element that can hold the trigger: a link, a control, or an element made focusable.
  const FOCUSABLE = [
    'a[href]',
    'button',
    'input',
    'select',
    'textarea',
    'summary',
    '[tabindex]:not([tabindex="-1"])',
  ].join(', ');

  /** Whether the holder shows a focus ring, as it does for the keyboard and not for a click (no selector: yes). */
  function focusedByKeyboard(holder: Element): boolean {
    try {
      return holder.matches(':focus-visible');
    } catch {
      return true;
    }
  }

  /**
   * Follows the keyboard focus of the element that holds the trigger (`followFocus`), for as long as the wrapper stands.
   *
   * @param wrapper the element that wraps the trigger
   * @returns the clean-up, which also closes a tooltip that this focus opened
   */
  const holdFocus: Attachment<HTMLSpanElement> = (wrapper) => {
    if (!followFocus) return;
    // The wrapper's parent and up: the wrapper itself holds the trigger and is no focus target.
    const holder = wrapper.parentElement?.closest(FOCUSABLE);
    if (!holder) return;
    // `focus` and `blur` do not bubble: only the holder itself counts, not a focusable inside it.
    const onfocus = () => {
      holderIn = focusedByKeyboard(holder);
    };
    const onblur = () => {
      holderIn = false;
      settle();
    };
    holder.addEventListener('focus', onfocus);
    holder.addEventListener('blur', onblur);
    // A holder that already has the keyboard focus when this is attached (a row kept across a refresh) fires no `focus`
    // event again, so its state is read once here; a holder with no focus, or focused by a click, stays out.
    holderIn = holder.ownerDocument.activeElement === holder && focusedByKeyboard(holder);
    return () => {
      holder.removeEventListener('focus', onfocus);
      holder.removeEventListener('blur', onblur);
      holderIn = false;
    };
  };

  let placement: { top: number; left: number; side: TooltipSide } | null = $state(null);

  /** @returns the element the tooltip of an `anchor` explains: the element itself, or what its getter returns now */
  function anchorElement(): Element | null {
    return (typeof anchor === 'function' ? anchor() : anchor) ?? null;
  }

  /** The number of the latest placing; an older one that waits for the page to be drawn is dropped. */
  let latestPlace = 0;

  /**
   * Places the tooltip; it stays invisible until placed. Its bridge is another one on each side and part of its size, so
   * one that is to stand beside its trigger is measured with that side's bridge, and once more where it falls back.
   */
  async function place(): Promise<void> {
    const turn = ++latestPlace;
    if (side !== 'beside') {
      measure(side);
      return;
    }
    placement = null;
    await tick();
    if (turn !== latestPlace || !shown) return;
    const taken = measure(side);
    if (taken === null || taken === side) return;
    await tick();
    if (turn === latestPlace && shown) measure(taken);
  }

  /**
   * Measures trigger and tooltip and sets the place.
   *
   * @param preferred the side to take when it fits
   * @returns the side taken, or `null` when there is nothing to place
   */
  function measure(preferred: TooltipSide): TooltipSide | null {
    if (!tip) return null;
    // The wrapped trigger is the first element of the wrapper, which holds the tooltip as well.
    const target = external ? anchorElement() : (tip.parentElement?.firstElementChild ?? null);
    if (!target) return null;
    const box = tip.getBoundingClientRect();
    placement = placeTooltip(
      target.getBoundingClientRect(),
      { width: box.width, height: box.height },
      {
        width: document.documentElement.clientWidth || window.innerWidth,
        height: window.innerHeight,
      },
      preferred,
    );
    return placement.side;
  }

  $effect(() => {
    if (!shown) {
      placement = null;
      return;
    }
    // Resolve the anchor here, while the effect runs, so that a tooltip that moves to another trigger is placed again:
    // a getter that reads reactive state (the active point of a chart) is tracked only inside the effect, and `place`
    // below runs after `tick()` outside it. `place` asks the getter once more, as it also runs on resize and scroll.
    if (external) anchorElement();
    void text;
    tick().then(place);
  });

  function settle(): void {
    if (!pointerIn && !focusIn && !holderIn) dismissed = false;
  }

  /**
   * Escape dismisses a shown tooltip. It is heard in the capture phase on the window, before anything else sees the key.
   * Outside a dialog it is cancelled there, so nothing else acts on the Escape that only meant the tooltip; with no
   * tooltip shown it does nothing and the key goes its way.
   *
   * Inside an open dialog (every `dialog` of the app is the kit's modal `Dialog`) the key is the dialog's: the tooltip is
   * dismissed and the key goes on uncancelled, so one Escape closes the dialog, or asks to discard its changes, as the
   * WAI-ARIA dialog pattern has it (https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/, "Keyboard Interaction":
   * "Escape: Closes the dialog"); the tooltip leaves with it. Cancelling the keydown would keep the browser from taking
   * Escape as a close request (HTML, 6.10.1 Close requests,
   * https://html.spec.whatwg.org/multipage/interaction.html#close-requests).
   */
  function onkeydowncapture(event: KeyboardEvent): void {
    if (event.key !== 'Escape' || !shown) return;
    if (!tip?.closest('dialog[open]')) {
      event.preventDefault();
      event.stopPropagation();
    }
    if (external) ondismiss?.();
    else dismissed = true;
  }

  function reposition(): void {
    if (shown) void place();
  }
</script>

<svelte:window {onkeydowncapture} onresize={reposition} onscrollcapture={reposition} />

{#snippet bubble()}
  <span
    bind:this={tip}
    {id}
    class={[
      'tooltip',
      placement === null && 'tooltip--measuring',
      `tooltip--${placement?.side ?? side}`,
    ]}
    role="tooltip"
    aria-hidden={repeatsName ? 'true' : undefined}
    hidden={!shown}
    data-testid={testId}
    style:--tooltip-edge={EDGE}
    style:--tooltip-top={placement ? `${placement.top}px` : undefined}
    style:--tooltip-left={placement ? `${placement.left}px` : undefined}
    onpointerenter={() => {
      if (external) onhover?.(true);
    }}
    onpointerleave={() => {
      if (external) onhover?.(false);
    }}
  >
    <span class="tooltip__box">{text}</span>
  </span>
{/snippet}

{#if external}
  {@render bubble()}
{:else}
  <span
    class={['tooltip-trigger', fill && 'tooltip-trigger--fill']}
    role="presentation"
    {@attach holdFocus}
    onpointerenter={() => {
      pointerIn = true;
    }}
    onpointerleave={() => {
      pointerIn = false;
      settle();
    }}
    onfocusin={(event) => {
      // Only keyboard focus shows the tooltip, as for the holder of `followFocus`.
      focusIn = event.target instanceof Element && focusedByKeyboard(event.target);
    }}
    onfocusout={(event) => {
      if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
      focusIn = false;
      settle();
    }}
  >
    {@render children?.(repeatsName ? undefined : id)}
    {@render bubble()}
  </span>
{/if}

<style>
  .tooltip-trigger {
    display: inline-flex;
    max-inline-size: 100%;
  }

  /* A trigger that fills its room (`fill`): the wrapper takes the width and hands it to the trigger. */
  .tooltip-trigger.tooltip-trigger--fill {
    display: flex;
    inline-size: 100%;
  }

  .tooltip-trigger--fill > :global(:first-child) {
    flex: 1 1 auto;
    min-inline-size: 0;
  }

  .tooltip {
    display: flex;
    flex-direction: column;
    position: fixed;
    inset-block-start: var(--tooltip-top, 0);
    inset-inline-start: var(--tooltip-left, 0);
    z-index: var(--layer-menu);
    /* The transparent bridge on the trigger's side: the pointer crosses it onto the tooltip without leaving it. */
    padding-block: var(--space-1);
    max-inline-size: min(20rem, calc(100vw - 2 * var(--space-2)));
    /*
     * The height is limited to the window less the edge room kept on both sides, before the tooltip is measured, so the
     * measured height is the limited one and the placement can keep the whole tooltip inside the window; the text
     * beyond the limit scrolls inside the box (short or zoomed windows).
     */
    max-block-size: calc(100dvh - 2 * var(--tooltip-edge, 8px));
    inline-size: max-content;
  }

  .tooltip[hidden] {
    display: none;
  }

  /* Measured with the bridge of the side it is to stand on, so it is as large as it will be placed. */
  .tooltip--measuring {
    visibility: hidden;
  }

  .tooltip--above {
    padding-block-start: 0;
  }

  .tooltip--below {
    padding-block-end: 0;
  }

  .tooltip--beside {
    padding-block: 0;
    padding-inline-start: var(--space-2);
  }

  .tooltip__box {
    display: block;
    min-block-size: 0;
    /* `overflow-y` first: the fallback for a browser without `overflow-block` (see its compatibility table at
       https://developer.mozilla.org/en-US/docs/Web/CSS/overflow-block); where both are known the later one wins. */
    overflow-y: auto;
    overflow-block: auto;
    overscroll-behavior: contain;
    padding: var(--space-2) var(--space-3);
    border: 1px solid var(--color-border-strong);
    border-radius: var(--radius-sm);
    background-color: var(--color-bg-raised);
    box-shadow: var(--shadow-2);
    color: var(--color-text-primary);
    font-family: var(--font-sans);
    font-size: var(--text-sm);
    font-weight: var(--weight-regular);
    line-height: var(--line-height-sm);
    text-align: start;
    white-space: pre-line;
    overflow-wrap: anywhere;
  }

  @media (forced-colors: active) {
    .tooltip__box {
      border-color: CanvasText;
    }
  }
</style>
