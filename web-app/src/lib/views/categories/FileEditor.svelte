<script lang="ts">
  import TextArea from '../../components/TextArea.svelte';
  import { lineRange } from '../../categories/problems';
  import type { ProblemLine } from '../../categories/problems';
  import ProblemList from './ProblemList.svelte';

  /**
   * The text of one file of a category (UC-KND-3): the file as text, with the problems of the check under it, each at its line.
   * A file of a delivered category, or one a person may not change, is read. The text is the file's own, typed as it stands in
   * the layout; the editor knows no format.
   */
  interface Props {
    /** What the file is for, in words: the label of the text. */
    title: string;
    /** The text. */
    value: string;
    /** Whether the text is only read. */
    readonly?: boolean;
    /** The problems of the file, in the order of the file. */
    problems: ProblemLine[];
    /** The accessible name of the list of problems. */
    problemsLabel: string;
    /** Called with the text after every change. */
    onedit: (text: string) => void;
  }

  let { title, value, readonly = false, problems, problemsLabel, onedit }: Props = $props();

  let area: TextArea | undefined = $state();

  /** Puts the cursor where a problem is. */
  function show(index: number) {
    const problem = problems[index];
    if (!problem || problem.line === null) return;
    const range = lineRange(value, problem.line, problem.column);
    if (range) area?.select(range.at, range.end);
  }
</script>

<div class="file" data-testid="file-editor">
  <TextArea
    bind:this={area}
    label={title}
    {value}
    {readonly}
    code
    rows={18}
    oninput={onedit}
    testId="file-text"
  />
  <ProblemList {problems} label={problemsLabel} onshow={show} />
</div>

<style>
  .file {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }
</style>
