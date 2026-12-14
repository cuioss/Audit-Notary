<script lang="ts" module>
  /** One point of a series: where it stands on the horizontal axis, its value and the value as text. */
  export interface SeriesPoint {
    x: number;
    value: number;
    /** The value, formatted. */
    text: string;
  }

  /** One line of the chart. */
  export interface Series {
    id: string;
    /** The name in the legend. */
    label: string;
    /** The colour slot, 1 to 5 (`--color-series-1` … `-5`); the slot also decides the shape of the marker. */
    slot: number;
    /** The points, in axis order. */
    points: SeriesPoint[];
    /**
     * The language of the name when it differs from the interface (a text of the SAMM model, `bindingLang`); set on the
     * name in the legend only, so the tooltip, a sentence of the interface, keeps the language of the interface.
     */
    lang?: string;
  }
</script>

<script lang="ts">
  import { t } from '../i18n';
  import { placeLabels, thinTicks, type AxisTick } from '../reports/chart';
  import Tooltip from './Tooltip.svelte';

  /**
   * Several measures over time or over assessments as lines on one fixed scale: the scopes of the trend report, the five
   * business functions of one scope. A series is a slot of the validated series colours and, beside the colour, a shape
   * of its own, so that no line depends on a colour alone. The end of every line carries its value as a direct label, the
   * legend names every series, and the page states every figure again as a table (dataviz method: thin lines, markers of
   * at least 8 px, recessive grid, at most five series). The chart is drawn at the width it has, so its text keeps its
   * size on a phone.
   *
   * A point under the pointer names its series, its place on the axis and its value in the kit `Tooltip`, so a point
   * inside a line reads without the table; where several series have a point at the same position, the tooltip names
   * each of them, one line per series in series order. The tooltip is for the pointer only: on touch and for assistive
   * technology the table under the chart states the same figures, so the tooltip is hidden from assistive technology.
   */
  interface Props {
    /** The series, one to five. */
    series: Series[];
    /** The labels of the horizontal axis; the chart keeps the ones that fit. */
    ticks: AxisTick[];
    /** The first and the last position of the horizontal axis. */
    domain: [number, number];
    /** The top of the vertical scale. */
    max: number;
    /** The accessible name of the chart. */
    label: string;
    /** The accessible name of the legend. */
    legendLabel: string;
    /** A test id. */
    testId?: string;
  }

  let { series, ticks, domain, max, label, legendLabel, testId }: Props = $props();

  /** Four or five lines need more height, so their end labels stand close to the ends of their lines. */
  let H = $derived(series.length >= 4 ? 300 : 220);
  const PAD = { top: 16, right: 58, bottom: 34, left: 28 };
  /**
   * The width the figure has on the page: the chart is drawn at that width however narrow it is, never scaled as a whole,
   * so its text keeps its size; the width of the drawing only stands in until the figure is measured.
   */
  let measured = $state(0);
  let W = $derived(measured > 0 ? Math.min(measured, 760) : 560);
  let top = $derived(max > 0 ? max : 1);

  let x = $derived((value: number) => {
    const span = domain[1] - domain[0];
    const room = W - PAD.left - PAD.right;
    return PAD.left + (span === 0 ? room / 2 : ((value - domain[0]) / span) * room);
  });
  let y = $derived((value: number) => PAD.top + (1 - value / top) * (H - PAD.top - PAD.bottom));

  let yTicks = $derived(Array.from({ length: Math.floor(top) + 1 }, (_, index) => index));
  let shown = $derived(thinTicks(ticks, x, W));

  const anchorOf = (position: number, text: string) => {
    const half = (text.length * 6.2) / 2;
    return position - half < 0 ? 'start' : position + half > W ? 'end' : 'middle';
  };
  /** The label of an end stands at the edge of the figure, so it never leaves it. */
  const axisX = (position: number, text: string) => {
    const anchor = anchorOf(position, text);
    return anchor === 'start' ? 0 : anchor === 'end' ? W : position;
  };

  /** The end of every line, where its value is written; the labels keep clear of each other. */
  let ends = $derived.by(() => {
    const last = series.map((line) => line.points.at(-1) ?? null);
    const wanted = last.flatMap((point) => (point ? [{ x: x(point.x), y: y(point.value) }] : []));
    const placed = placeLabels(wanted, 13, 44, H - PAD.bottom + 6);
    let next = 0;
    return last.map((point) => {
      if (!point) return null;
      const at = placed[next++];
      const end = y(point.value);
      // A label that was moved off the end of its line is tied to it by a leader.
      return { x: x(point.x), y: at, end, moved: Math.abs(at - end) > 1.5, text: point.text };
    });
  });
  /** The labels stand further from their ends where a leader needs room to run, all at the same distance. */
  let reach = $derived(ends.some((end) => end?.moved) ? 22 : 12);

  const path = (line: Series) =>
    line.points
      .map((point, index) => `${index === 0 ? 'M' : 'L'}${x(point.x)} ${y(point.value)}`)
      .join(' ');

  // The point whose tooltip shows: the one under the pointer, the one whose tooltip the pointer is on, or for a short
  // grace the one the pointer just left on its way to the tooltip. Escape dismisses it until the pointer comes to a point.
  const GRACE_MS = 300;
  let pointedAt = $state<string | null>(null);
  let tipOver = $state(false);
  let lingering = $state<string | null>(null);
  let dismissed = $state(false);
  let lingerTimer: ReturnType<typeof setTimeout> | undefined;
  // The grace keeps the point the pointer left while the pointer is on its tooltip.
  let active: string | null = $derived(pointedAt ?? lingering);
  let tipShown = $derived(active !== null && !dismissed);

  /** A place the pointer finds points by: the points that are drawn at one position, in series order. */
  interface Place {
    /** The key of the place: series index and point index of its first point, as `0-2`. */
    key: string;
    cx: number;
    cy: number;
    members: { line: Series; point: SeriesPoint }[];
  }

  /**
   * The places of the chart. Points of different series that are drawn at the same position (two business functions with
   * the same score at one assessment) share a place, so the pointer finds all of them there and not only the one drawn
   * last. The position is the drawn one, never a guess from the order of the series.
   */
  let places = $derived.by(() => {
    const found: Place[] = [];
    series.forEach((line, index) => {
      line.points.forEach((point, at) => {
        const cx = x(point.x);
        const cy = y(point.value);
        const place = found.find(
          (other) => Math.abs(other.cx - cx) < 0.01 && Math.abs(other.cy - cy) < 0.01,
        );
        if (place) place.members.push({ line, point });
        else found.push({ key: `${index}-${at}`, cx, cy, members: [{ line, point }] });
      });
    });
    return found;
  });

  /** The text of the place a key names: one line for each series that has a point there, in series order. */
  let tipText = $derived.by(() => {
    const place = places.find((other) => other.key === active);
    if (!place) return '';
    return place.members
      .map(({ line, point }) =>
        $t('chart.point.tip', {
          series: line.label,
          position: ticks.find((tick) => tick.x === point.x)?.label ?? '',
          value: point.text,
        }),
      )
      .join('\n');
  });

  // The figure, from which the point a tooltip explains is read when the tooltip is placed (a plain `let`: UA-120).
  let figure: SVGSVGElement | undefined;
  const anchor = () =>
    active === null ? null : (figure?.querySelector(`[data-point="${active}"]`) ?? null);

  /** @param key the point the pointer came to */
  function enter(key: string): void {
    clearTimeout(lingerTimer);
    lingering = null;
    dismissed = false;
    pointedAt = key;
  }

  /** @param key the point the pointer left */
  function leave(key: string): void {
    if (pointedAt === key) pointedAt = null;
    lingering = key;
    clearTimeout(lingerTimer);
    lingerTimer = setTimeout(() => {
      if (lingering === key && !tipOver) lingering = null;
    }, GRACE_MS);
  }

  /** @param inside whether the pointer is on the tooltip */
  function overTip(inside: boolean): void {
    tipOver = inside;
    if (inside) clearTimeout(lingerTimer);
    else if (pointedAt === null) lingering = null;
  }

  $effect(() => () => clearTimeout(lingerTimer));
</script>

{#snippet mark(slot: number, cx: number, cy: number)}
  {#if slot === 1}
    <circle {cx} {cy} r="5" />
  {:else if slot === 2}
    <rect x={cx - 4.5} y={cy - 4.5} width="9" height="9" />
  {:else if slot === 3}
    <path d="M{cx} {cy - 6} L{cx + 6} {cy} L{cx} {cy + 6} L{cx - 6} {cy} Z" />
  {:else if slot === 4}
    <path d="M{cx} {cy - 6} L{cx + 6} {cy + 5} L{cx - 6} {cy + 5} Z" />
  {:else}
    <path class="mark-cross" d="M{cx - 5} {cy} L{cx + 5} {cy} M{cx} {cy - 5} L{cx} {cy + 5}" />
  {/if}
{/snippet}

<figure class="chart" bind:clientWidth={measured} data-testid={testId}>
  <ul class="chart__legend" aria-label={legendLabel}>
    {#each series as line (line.id)}
      <li class="chart__key series--{line.slot}">
        <svg class="chart__swatch" viewBox="0 0 16 16" aria-hidden="true">
          <g class="chart__mark">{@render mark(line.slot, 8, 8)}</g>
        </svg>
        <span lang={line.lang}>{line.label}</span>
      </li>
    {/each}
  </ul>
  <svg
    bind:this={figure}
    class="chart__figure"
    viewBox="0 0 {W} {H}"
    role="img"
    aria-label={label}
  >
    {#each yTicks as tick (tick)}
      <line class="chart__grid" x1={PAD.left} x2={W - PAD.right} y1={y(tick)} y2={y(tick)} />
      <text
        class="chart__tick"
        x={PAD.left - 10}
        y={y(tick)}
        text-anchor="end"
        dominant-baseline="central">{tick}</text
      >
    {/each}
    {#each shown as tick (tick.x)}
      <text
        class="chart__tick"
        x={axisX(x(tick.x), tick.label)}
        y={H - 10}
        text-anchor={anchorOf(x(tick.x), tick.label)}>{tick.label}</text
      >
    {/each}
    {#each series as line, index (line.id)}
      <g class="series--{line.slot}" data-series={line.id}>
        {#if line.points.length > 1}
          <path class="chart__line" d={path(line)} />
        {/if}
        <g class="chart__mark">
          {#each line.points as point, at (at)}
            {@render mark(line.slot, x(point.x), y(point.value))}
          {/each}
        </g>
        {#if ends[index]?.moved}
          <path
            class="chart__leader"
            d="M{(ends[index]?.x ?? 0) + 8} {ends[index]?.end} L{(ends[index]?.x ?? 0) +
              reach -
              3} {ends[index]?.y}"
          />
        {/if}
        {#if ends[index]}
          <text
            class="chart__value"
            x={(ends[index]?.x ?? 0) + reach}
            y={ends[index]?.y}
            dominant-baseline="central">{ends[index]?.text}</text
          >
        {/if}
      </g>
    {/each}
    <!-- The places the pointer finds a point by, over the marks; for the pointer only, as the table states every value. -->
    <g class="chart__hits">
      {#each places as place (place.key)}
        <circle
          class={['chart__hit', active === place.key && 'chart__hit--active']}
          role="presentation"
          data-point={place.key}
          cx={place.cx}
          cy={place.cy}
          r="10"
          onmouseenter={() => enter(place.key)}
          onmouseleave={() => leave(place.key)}
        />
      {/each}
    </g>
  </svg>
  <Tooltip
    text={tipText}
    repeatsName
    {anchor}
    open={tipShown}
    onhover={overTip}
    ondismiss={() => (dismissed = true)}
    testId={testId ? `${testId}-tip` : 'chart-tip'}
  />
</figure>

<style>
  .chart {
    margin: 0;
  }

  .series--1 {
    --series: var(--color-series-1);
  }

  .series--2 {
    --series: var(--color-series-2);
  }

  .series--3 {
    --series: var(--color-series-3);
  }

  .series--4 {
    --series: var(--color-series-4);
  }

  .series--5 {
    --series: var(--color-series-5);
  }

  .chart__legend {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2) var(--space-5);
    margin-block-end: var(--space-3);
    padding: 0;
    list-style: none;
    font-size: var(--text-sm);
    color: var(--color-text-secondary);
  }

  .chart__key {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
  }

  .chart__swatch {
    inline-size: 1rem;
    block-size: 1rem;
    flex: none;
  }

  .chart__figure {
    inline-size: 100%;
    max-inline-size: 48rem;
    block-size: auto;
    overflow: visible;
  }

  .chart__grid {
    stroke: var(--color-chart-grid);
    stroke-width: 1;
  }

  .chart__tick {
    fill: var(--color-text-muted);
    font-size: var(--text-2xs);
    font-feature-settings: 'tnum' 1;
  }

  .chart__line {
    fill: none;
    stroke: var(--series);
    stroke-width: 2;
    stroke-linejoin: round;
  }

  .chart__mark {
    fill: var(--series);
    stroke: var(--color-bg-surface);
    stroke-width: 1.5;
  }

  .chart__mark :global(.mark-cross) {
    fill: none;
    stroke: var(--series);
    stroke-width: 3;
  }

  .chart__leader {
    fill: none;
    stroke: var(--series);
    stroke-width: 1.5;
  }

  .chart__hit {
    fill: transparent;
    stroke: none;
  }

  /* The point whose tooltip shows is ringed, so the eye finds which point the tooltip names. */
  .chart__hit--active {
    stroke: var(--color-text-primary);
    stroke-width: 1.5;
  }

  .chart__value {
    fill: var(--color-text-primary);
    font-family: var(--font-serif);
    font-size: var(--text-base);
    font-weight: var(--weight-semibold);
    paint-order: stroke;
    stroke: var(--color-bg-surface);
    stroke-width: 3px;
    stroke-linejoin: round;
  }

  @media (forced-colors: active) {
    .chart__line {
      stroke: CanvasText;
    }

    /* The lines lose their colours: each slot keeps its own dash beside its marker. */
    .series--2 .chart__line {
      stroke-dasharray: 8 4;
    }

    .series--3 .chart__line {
      stroke-dasharray: 2 4;
    }

    .series--4 .chart__line {
      stroke-dasharray: 10 4 2 4;
    }

    .series--5 .chart__line {
      stroke-dasharray: 1 7;
    }

    .chart__value {
      fill: CanvasText;
      stroke: Canvas;
    }

    .chart__grid {
      stroke: GrayText;
    }

    .chart__leader {
      stroke: CanvasText;
    }

    .chart__mark {
      fill: CanvasText;
      stroke: Canvas;
    }

    .chart__mark :global(.mark-cross) {
      stroke: CanvasText;
    }

    .chart__hit--active {
      stroke: Highlight;
    }
  }
</style>
