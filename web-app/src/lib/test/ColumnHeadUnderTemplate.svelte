<script lang="ts">
  import ColumnHead, { provideObjectHref } from '../components/ColumnHead.svelte';

  /**
   * A test harness: a column head below a template that names the page's object, as `TriagePage` does, so a unit test
   * reads which heading level the head takes.
   */
  interface Props {
    /** The address of the level that is the page's object. */
    objectHref: string;
    /** The title of the column head. */
    title: string;
    /** The address of the column head's level. */
    href: string;
  }

  let { objectHref, title, href }: Props = $props();

  provideObjectHref(() => objectHref);
</script>

<ColumnHead kind="samm" kindLabel={title} {title} {href} />
