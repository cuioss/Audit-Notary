<script lang="ts">
  import Link from '../components/Link.svelte';
  import SafeNodes from './SafeNodes.svelte';
  import {
    VOID_ELEMENTS,
    headingLevel,
    holdsShortWord,
    shiftHeading,
    type SafeNode,
  } from './sanitize';
  import { shortWordsThatFit } from './tableFit';

  /**
   * Draws the nodes of a sanitised preview with elements of its own: no string is inserted as markup, so no view needs
   * `{@html}` (AUN-WEB-4, AsciiDoc Preview). The nodes are those of `sanitizeHtml`: only the allow-list got through.
   * With `headingOffset`, every heading is drawn that many levels lower (`shiftHeading`), so the outline of the page
   * stays whole; `data-level` keeps the level of the source, which sets the heading's size. A cell of a table that holds
   * one short word says so (`data-word`), and the rendering does not break the word while the table fits its frame
   * (`tableFit.ts`), the one element the preview adds around a table.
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
    <div {@attach shortWordsThatFit(node)}>
      <table>
        <SafeNodes nodes={node.children} {headingOffset} />
      </table>
    </div>
  {:else if node.tag === 'th' || node.tag === 'td'}
    <svelte:element
      this={node.tag}
      {...node.attrs}
      data-word={holdsShortWord(node) ? '' : undefined}
    >
      <SafeNodes nodes={node.children} {headingOffset} />
    </svelte:element>
  {:else}
    <svelte:element this={node.tag} {...node.attrs}>
      <SafeNodes nodes={node.children} {headingOffset} />
    </svelte:element>
  {/if}
{/each}
