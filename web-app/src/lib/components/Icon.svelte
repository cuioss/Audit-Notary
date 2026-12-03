<script lang="ts">
  import { uiIconUrl } from '../icons/uiIcons';

  /**
   * One icon of the set, painted through its alpha mask in the current text colour.
   *
   * Decorative wherever a visible label carries the meaning; `label` names it where it stands alone. The
   * size and the mask are set through the CSSOM (`style:`), which `style-src 'self'` permits (AUN-WEB-8).
   */
  interface Props {
    /** The icon name from `uiIcons`. */
    name: string | null | undefined;
    /** The delivered size: 16, 20 or 24. */
    size?: 16 | 20 | 24;
    /** An accessible name, for an icon without a visible label. */
    label?: string;
  }

  let { name, size = 20, label }: Props = $props();

  let url = $derived(uiIconUrl(name));
</script>

{#if url}
  <span
    class="ui-icon"
    style:--ui-icon-url={`url("${url}")`}
    style:--ui-icon-size={`${size}px`}
    role={label ? 'img' : undefined}
    aria-label={label || undefined}
    aria-hidden={label ? undefined : 'true'}
    data-icon={name ?? ''}
  ></span>
{/if}

<style>
  .ui-icon {
    display: inline-block;
    inline-size: var(--ui-icon-size);
    block-size: var(--ui-icon-size);
    flex: 0 0 auto;
    background-color: currentcolor;
    mask-image: var(--ui-icon-url);
    mask-repeat: no-repeat;
    mask-position: center;
    mask-size: contain;
    vertical-align: -0.125em;
  }

  /*
   * Forced colours replace the background with the canvas colour, which would paint the mask invisible: the icon keeps
   * its own colour and takes the colour of the text. Where `preserve-parent-color` is known (Chrome and Edge 106+), the
   * icon takes the forced colour of what holds it, so an icon in a link is painted in the link's colour; elsewhere it
   * falls back to the colour of plain text.
   */
  @media (forced-colors: active) {
    .ui-icon {
      forced-color-adjust: none;
      background-color: CanvasText;
    }

    @supports (forced-color-adjust: preserve-parent-color) {
      .ui-icon {
        forced-color-adjust: preserve-parent-color;
        background-color: currentcolor;
      }
    }
  }
</style>
