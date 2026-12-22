<script lang="ts">
  import Link from '../components/Link.svelte';
  import SafeNodes from './SafeNodes.svelte';
  import {
    VOID_ELEMENTS,
    headingLevel,
    shiftHeading,
    tableColumnCount,
    type SafeNode,
  } from './sanitize';

  /**
   * Draws the nodes of a sanitised preview with elements of its own: no string is inserted as markup, so no view needs
   * `{@html}` (AUN-WEB-4, AsciiDoc Preview). The nodes are those of `sanitizeHtml`: only the allow-list got through.
   * With `headingOffset`, every heading is drawn that many levels lower (`shiftHeading`), so the outline of the page
   * stays whole; `data-level` keeps the level of the source, which sets the heading's size. A table tells its style the
   * number of its columns (`--columns`), by which the rendering sizes its cells.
   */
  interface Props {
    /** The nodes. */
    nodes: SafeNode[];
    /** How many levels the headings are moved down, from 0. */
    headingOffset?: number;
  }

  let { nodes, headingOffset = 0 }: Props = $props();
</script>

{#each nodes as node, index (index)}
  {#if node.type === 'text'}
    {node.text}
  {:else if node.tag === 'a'}
    <Link href={node.attrs.href} rel={node.attrs.rel}
      ><SafeNodes nodes={node.children} {headingOffset} /></Link
    >
  {:else if VOID_ELEMENTS.has(node.tag)}
    <svelte:element this={node.tag} />
  {:else if headingLevel(node.tag) !== null}
    <svelte:element
      this={shiftHeading(node.tag, headingOffset)}
      data-level={headingLevel(node.tag)}
    >
      <SafeNodes nodes={node.children} {headingOffset} />
    </svelte:element>
  {:else if node.tag === 'table'}
    <table style:--columns={tableColumnCount(node)}>
      <SafeNodes nodes={node.children} {headingOffset} />
    </table>
  {:else}
    <svelte:element this={node.tag} {...node.attrs}>
      <SafeNodes nodes={node.children} {headingOffset} />
    </svelte:element>
  {/if}
{/each}
