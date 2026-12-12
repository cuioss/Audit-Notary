<script lang="ts">
  import Tooltip from '../components/Tooltip.svelte';

  /**
   * A test harness: an externally anchored tooltip that stays open with the same text while its anchor getter returns
   * another element, driven by reactive state as the chart's getter is by its active point, so a unit test checks that
   * the tooltip is placed against the new element.
   */
  interface Props {
    /** The text of the tooltip (test data, not a user-facing text of the catalogue). */
    text: string;
    /** The elements the getter chooses from. */
    anchors: Element[];
  }

  let { text, anchors }: Props = $props();

  let current = $state(0);

  /** @param index the index of the element the getter returns from now on */
  export function moveTo(index: number): void {
    current = index;
  }
</script>

<Tooltip {text} open anchor={() => anchors[current]} />
