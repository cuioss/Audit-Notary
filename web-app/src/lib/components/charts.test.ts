import { fireEvent, render, screen } from '@testing-library/svelte';
import { tick } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { rulesOf, styleOf } from '../test/styles';
import Dumbbell, { type DumbbellRow } from './Dumbbell.svelte';
import MaturitySeal, { type SealFunction } from './MaturitySeal.svelte';
import ScoreMeter from './ScoreMeter.svelte';
import SeriesChart, { type Series } from './SeriesChart.svelte';
import TrendLine from './TrendLine.svelte';

/**
 * The two charts of the lens Reports: several lines on one scale, and the dumbbell of two moments (AUN-WEB-2: the chart
 * names its series, carries every value as text and never depends on a colour alone).
 */

/**
 * jsdom measures nothing: a resize observer that remembers what it observes lets a test hand the charts a width, as the
 * browser does when `bind:clientWidth` reads it.
 */
const observed: { callback: ResizeObserverCallback; target: Element }[] = [];
globalThis.ResizeObserver = class {
  private readonly callback: ResizeObserverCallback;

  constructor(callback: ResizeObserverCallback) {
    this.callback = callback;
  }

  observe(target: Element): void {
    observed.push({ callback: this.callback, target });
  }

  unobserve(): void {}

  disconnect(): void {}
} as unknown as typeof ResizeObserver;

/** Gives every measured element the width and tells the observers. */
async function measureAt(width: number): Promise<void> {
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(width);
  for (const { callback, target } of observed) {
    callback([{ target } as unknown as ResizeObserverEntry], {} as ResizeObserver);
  }
  await tick();
}

const viewBoxWidth = (svg: Element | null) => Number(svg?.getAttribute('viewBox')?.split(' ')[2]);
const line = (id: string, slot: number, values: [number, number][]): Series => ({
  id,
  label: `Series ${id}`,
  slot,
  points: values.map(([x, value]) => ({ x, value, text: String(value) })),
});

describe('SeriesChart', () => {
  const series = [
    line('a', 1, [
      [0, 1],
      [1, 2],
    ]),
    line('b', 2, [
      [0, 1.1],
      [1, 1.2],
    ]),
  ];
  const ticks = [
    { x: 0, label: 'First' },
    { x: 1, label: 'Second' },
  ];

  it('names the chart and lists every series in a legend', () => {
    render(SeriesChart, {
      series,
      ticks,
      domain: [0, 1],
      max: 3,
      label: 'Scores of two series',
      legendLabel: 'Series',
      testId: 'chart',
    });
    expect(screen.getByRole('img', { name: 'Scores of two series' })).toBeInTheDocument();
    const legend = screen.getByRole('list', { name: 'Series' });
    expect(legend).toHaveTextContent('Series a');
    expect(legend).toHaveTextContent('Series b');
  });

  it('draws a line for a series of several points and writes its last value', () => {
    const { container } = render(SeriesChart, {
      series,
      ticks,
      domain: [0, 1],
      max: 3,
      label: 'Chart',
      legendLabel: 'Series',
    });
    expect(container.querySelectorAll('.chart__line')).toHaveLength(2);
    const values = [...container.querySelectorAll('.chart__value')].map((node) => node.textContent);
    expect(values).toEqual(['2', '1.2']);
  });

  it('keeps the end labels of two lines that finish together apart', () => {
    const { container } = render(SeriesChart, {
      series: [line('a', 1, [[0, 1.5]]), line('b', 2, [[0, 1.5]])],
      ticks: [{ x: 0, label: 'Only' }],
      domain: [0, 0],
      max: 3,
      label: 'Chart',
      legendLabel: 'Series',
    });
    const ys = [...container.querySelectorAll('.chart__value')].map((node) =>
      Number(node.getAttribute('y')),
    );
    expect(ys).toHaveLength(2);
    expect(Math.abs(ys[0] - ys[1])).toBeGreaterThanOrEqual(13);
    // A single point has no line, only its marker.
    expect(container.querySelectorAll('.chart__line')).toHaveLength(0);
  });

  it('ties a label that was moved off its line end to it, and no other', () => {
    const { container } = render(SeriesChart, {
      series: [line('a', 1, [[0, 1.5]]), line('b', 2, [[0, 1.5]]), line('c', 3, [[0, 0.2]])],
      ticks: [{ x: 0, label: 'Only' }],
      domain: [0, 0],
      max: 3,
      label: 'Chart',
      legendLabel: 'Series',
    });
    // The first label stays where its line ends; the second is moved down and carries a leader.
    expect(container.querySelector('[data-series="a"] .chart__leader')).toBeNull();
    expect(container.querySelector('[data-series="b"] .chart__leader')).not.toBeNull();
    expect(container.querySelector('[data-series="c"] .chart__leader')).toBeNull();
  });

  it('keeps the labels of lines that end at the bottom inside the figure', () => {
    const { container } = render(SeriesChart, {
      series: [1, 2, 3, 4, 5].map((slot) => line(`s${slot}`, slot, [[0, 0]])),
      ticks: [{ x: 0, label: 'Only' }],
      domain: [0, 0],
      max: 3,
      label: 'Chart',
      legendLabel: 'Series',
    });
    const ys = [...container.querySelectorAll('.chart__value')].map((node) =>
      Number(node.getAttribute('y')),
    );
    // The lowest label stands above the axis labels: the height of the figure less its bottom edge, plus 6.
    const height = Number(
      container.querySelector('svg.chart__figure')?.getAttribute('viewBox')?.split(' ')[3],
    );
    expect(Math.max(...ys)).toBeLessThanOrEqual(height - 34 + 6);
    expect(new Set(ys).size).toBe(5);
  });

  it('gives four or five lines a taller figure than three, so their labels move less', () => {
    const heightOf = (count: number) => {
      const { container } = render(SeriesChart, {
        series: Array.from({ length: count }, (_, index) => line(`s${index}`, index + 1, [[0, 1]])),
        ticks: [{ x: 0, label: 'Only' }],
        domain: [0, 0],
        max: 3,
        label: 'Chart',
        legendLabel: 'Series',
      });
      return Number(
        container.querySelector('svg.chart__figure')?.getAttribute('viewBox')?.split(' ')[3],
      );
    };
    expect(heightOf(5)).toBeGreaterThan(heightOf(3));
    expect(heightOf(4)).toBe(heightOf(5));
  });

  it('draws a leader from the end of its line to a label that stands clear of it', () => {
    const { container } = render(SeriesChart, {
      series: [line('a', 1, [[0, 1.5]]), line('b', 2, [[0, 1.5]])],
      ticks: [{ x: 0, label: 'Only' }],
      domain: [0, 0],
      max: 3,
      label: 'Chart',
      legendLabel: 'Series',
    });
    const leader =
      container.querySelector('[data-series="b"] .chart__leader')?.getAttribute('d') ?? '';
    // "M<x> <y> L<x> <y>"
    const [fromX, , toX] = leader.replace(/[ML]/g, ' ').trim().split(/\s+/).map(Number);
    const labelX = Number(
      container.querySelector('[data-series="b"] .chart__value')?.getAttribute('x'),
    );
    // The leader runs sideways as well as down, and ends short of the text; every label of the chart stands at the same distance.
    expect(toX - fromX).toBeGreaterThanOrEqual(8);
    expect(toX).toBeLessThan(labelX);
    expect(container.querySelector('[data-series="a"] .chart__value')?.getAttribute('x')).toBe(
      String(labelX),
    );
  });

  it('gives each of the five slots its own shape beside the colour', () => {
    const { container } = render(SeriesChart, {
      series: [1, 2, 3, 4, 5].map((slot) => line(`s${slot}`, slot, [[0, slot - 0.5]])),
      ticks: [{ x: 0, label: 'Only' }],
      domain: [0, 0],
      max: 3,
      label: 'Chart',
      legendLabel: 'Series',
    });
    const marks = container.querySelectorAll('svg.chart__figure g[data-series] .chart__mark > *');
    const shapes = [...marks].map((node) => node.tagName.toLowerCase());
    expect(shapes).toEqual(['circle', 'rect', 'path', 'path', 'path']);
    expect(marks[4]).toHaveClass('mark-cross');
    expect(container.querySelector('.series--5')).not.toBeNull();
  });

  it('draws nothing for a series without a point and no value label', () => {
    const { container } = render(SeriesChart, {
      series: [line('empty', 1, [])],
      ticks: [],
      domain: [0, 1],
      max: 3,
      label: 'Chart',
      legendLabel: 'Series',
    });
    expect(container.querySelectorAll('.chart__value')).toHaveLength(0);
  });

  describe('point tooltips (WCAG 2.1 SC 1.4.13)', () => {
    afterEach(() => {
      vi.useRealTimers();
    });

    const renderChart = () =>
      render(SeriesChart, {
        series,
        ticks,
        domain: [0, 1],
        max: 3,
        label: 'Chart',
        legendLabel: 'Series',
        testId: 'chart',
      });

    it('names the series, the place on the axis and the value of a point under the pointer', async () => {
      const { container } = renderChart();
      const tip = screen.getByTestId('chart-tip');
      expect(tip).toHaveRole('tooltip');
      expect(tip).not.toBeVisible();
      // One place to point at per point, over every line.
      expect(container.querySelectorAll('.chart__hit')).toHaveLength(4);

      await fireEvent.mouseEnter(container.querySelector('[data-point="0-0"]')!);
      expect(tip).toBeVisible();
      expect(tip).toHaveTextContent('Series a, First: 1');
      await fireEvent.mouseEnter(container.querySelector('[data-point="1-1"]')!);
      expect(tip).toHaveTextContent('Series b, Second: 1.2');
    });

    it('names every series that has a point where the pointer is, and keeps one line for a point nobody shares', async () => {
      // Series a and c have the same score at the first place: their points are drawn on top of each other.
      const coincident = [
        line('a', 1, [
          [0, 1],
          [1, 2],
        ]),
        line('b', 2, [
          [0, 1.1],
          [1, 1.2],
        ]),
        line('c', 3, [
          [0, 1],
          [1, 0.5],
        ]),
      ];
      const { container } = render(SeriesChart, {
        series: coincident,
        ticks,
        domain: [0, 1],
        max: 3,
        label: 'Chart',
        legendLabel: 'Series',
        testId: 'chart',
      });
      const tip = screen.getByTestId('chart-tip');
      // One place to point at for the two points at one position, and one for each of the other four.
      expect(container.querySelectorAll('.chart__hit')).toHaveLength(5);
      const shared = container.querySelector('[data-point="0-0"]')!;
      await fireEvent.mouseEnter(shared);
      expect(tip).toBeVisible();
      // One line for each series, in series order, each as the single-point tooltip words it.
      expect(tip.textContent).toBe('Series a, First: 1\nSeries c, First: 1');
      // A point nobody shares its position with keeps the single line.
      await fireEvent.mouseEnter(container.querySelector('[data-point="2-1"]')!);
      expect(tip.textContent).toBe('Series c, Second: 0.5');
      await fireEvent.mouseEnter(container.querySelector('[data-point="1-0"]')!);
      expect(tip.textContent).toBe('Series b, First: 1.1');
    });

    it('does not take points of different positions for one place, however close the series are', () => {
      const { container } = render(SeriesChart, {
        series: [line('a', 1, [[0, 1]]), line('b', 2, [[0, 1.05]])],
        ticks: [{ x: 0, label: 'First' }],
        domain: [0, 0],
        max: 3,
        label: 'Chart',
        legendLabel: 'Series',
        testId: 'chart',
      });
      expect(container.querySelectorAll('.chart__hit')).toHaveLength(2);
    });

    it('is for the pointer only: hidden from assistive technology, which reads the table', () => {
      renderChart();
      expect(screen.getByTestId('chart-tip')).toHaveAttribute('aria-hidden', 'true');
      expect(screen.getByRole('img', { name: 'Chart' })).not.toHaveAttribute('aria-describedby');
    });

    it('stays while the pointer crosses onto it and closes once the pointer has left both', async () => {
      vi.useFakeTimers();
      const { container } = renderChart();
      const tip = screen.getByTestId('chart-tip');
      const point = container.querySelector('[data-point="0-1"]')!;
      await fireEvent.mouseEnter(point);
      await fireEvent.mouseLeave(point);
      expect(tip).toBeVisible();
      await fireEvent.pointerEnter(tip);
      await vi.advanceTimersByTimeAsync(1000);
      expect(tip).toBeVisible();
      await fireEvent.pointerLeave(tip);
      expect(tip).not.toBeVisible();

      await fireEvent.mouseEnter(point);
      await fireEvent.mouseLeave(point);
      await vi.advanceTimersByTimeAsync(1000);
      expect(tip).not.toBeVisible();
    });

    it('is dismissed by Escape until the pointer comes to a point again', async () => {
      const { container } = renderChart();
      const tip = screen.getByTestId('chart-tip');
      const point = container.querySelector('[data-point="0-0"]')!;
      await fireEvent.mouseEnter(point);
      await fireEvent.keyDown(window, { key: 'Escape' });
      expect(tip).not.toBeVisible();
      await fireEvent.mouseEnter(container.querySelector('[data-point="1-0"]')!);
      expect(tip).toBeVisible();
      expect(tip).toHaveTextContent('Series b, First: 1.1');
    });
  });

  it('uses a 0 to 1 scale for a top that is not positive', () => {
    const { container } = render(SeriesChart, {
      series,
      ticks,
      domain: [0, 1],
      max: 0,
      label: 'Chart',
      legendLabel: 'Series',
    });
    expect(container.querySelectorAll('.chart__grid')).toHaveLength(2);
  });
});

describe('ScoreMeter explains its figure (WCAG 2.1 SC 1.4.13)', () => {
  it('shows the basis of the figure in the kit tooltip under the pointer, which repeats its name', async () => {
    // `target` is also an option of `render`: the props go under `props`.
    render(ScoreMeter, {
      props: { value: 1.5, target: 2, text: '1.5', label: '1.5 of 3, target 2' },
    });
    const meter = screen.getByRole('img', { name: '1.5 of 3, target 2' });
    const tip = screen.getByRole('tooltip', { hidden: true });
    expect(tip).toHaveTextContent('1.5 of 3, target 2');
    // The tooltip says what the name says: no description, hidden from assistive technology.
    expect(tip).toHaveAttribute('aria-hidden', 'true');
    expect(meter).not.toHaveAttribute('aria-describedby');
    expect(tip).not.toBeVisible();

    await fireEvent.pointerEnter(meter.parentElement!);
    expect(tip).toBeVisible();
    await fireEvent.keyDown(window, { key: 'Escape' });
    expect(tip).not.toBeVisible();
    await fireEvent.pointerLeave(meter.parentElement!);
    await fireEvent.pointerEnter(meter.parentElement!);
    expect(tip).toBeVisible();
  });
});

describe('Dumbbell', () => {
  const rows: DumbbellRow[] = [
    {
      id: 'overall',
      label: 'Overall score',
      from: 1,
      to: 1.5,
      values: '1 to 1.5',
      change: '+0.5',
    },
    {
      id: 'sm',
      label: 'Strategy and Metrics',
      from: 2,
      to: 1,
      values: '2 to 1',
      change: '-1',
      slot: 2,
      level: 1,
    },
  ];

  it('says every row in words: its name, its two scores and the change', () => {
    render(Dumbbell, {
      rows,
      max: 3,
      fromLabel: 'Earlier',
      toLabel: 'Later',
      label: 'Scores',
      testId: 'bell',
    });
    const list = screen.getByRole('list', { name: 'Scores' });
    expect(list).toHaveTextContent('Overall score');
    expect(list).toHaveTextContent('1 to 1.5');
    expect(list).toHaveTextContent('+0.5');
    expect(screen.getByTestId('dumbbell-sm')).toHaveTextContent('-1');
  });

  it('places the dots on the scale and the bar between them, whichever comes first', () => {
    render(Dumbbell, { rows, max: 3, fromLabel: 'Earlier', toLabel: 'Later', label: 'Scores' });
    const track = screen
      .getByTestId('dumbbell-sm')
      .querySelector('.dumbbell__track') as HTMLElement;
    expect(track.style.getPropertyValue('--from')).toBe('66.66666666666666');
    expect(track.style.getPropertyValue('--to')).toBe('33.33333333333333');
    expect(track.style.getPropertyValue('--lo')).toBe('33.33333333333333');
    expect(track.style.getPropertyValue('--hi')).toBe('66.66666666666666');
    expect(screen.getByTestId('dumbbell-sm')).toHaveClass('series--2', 'dumbbell__row--1');
    expect(screen.getByTestId('dumbbell-overall')).toHaveClass('series--0');
  });

  it('keeps a score off the scale at its edge', () => {
    render(Dumbbell, {
      rows: [{ id: 'x', label: 'X', from: -1, to: 9, values: '', change: '' }],
      max: 3,
      fromLabel: 'Earlier',
      toLabel: 'Later',
      label: 'Scores',
    });
    const track = screen.getByTestId('dumbbell-x').querySelector('.dumbbell__track') as HTMLElement;
    expect(track.style.getPropertyValue('--from')).toBe('0');
    expect(track.style.getPropertyValue('--to')).toBe('100');
  });

  it('names the ring and the dot in a legend, which a list inside another may leave out', () => {
    const { rerender } = render(Dumbbell, {
      rows,
      max: 3,
      fromLabel: 'Earlier',
      toLabel: 'Later',
      label: 'Scores',
    });
    expect(screen.getByText('Earlier')).toBeInTheDocument();
    expect(screen.getByText('Later')).toBeInTheDocument();
    rerender({
      rows,
      max: 3,
      fromLabel: 'Earlier',
      toLabel: 'Later',
      label: 'Scores',
      legend: false,
    });
  });

  it('draws a scale from 0 to the top', () => {
    const { container } = render(Dumbbell, {
      rows,
      max: 3,
      fromLabel: 'Earlier',
      toLabel: 'Later',
      label: 'Scores',
    });
    expect(
      [...container.querySelectorAll('.dumbbell__tick')].map((node) => node.textContent),
    ).toEqual(['0', '1', '2', '3']);
  });

  it('lets the smaller size of a stream win: the rule of level 2 stands after the shared one (UA-086)', () => {
    const rules = rulesOf(styleOf('components/Dumbbell.svelte'));
    const shared = rules.findIndex(
      (rule) =>
        rule.selector === '.dumbbell__row--1 .dumbbell__name, .dumbbell__row--2 .dumbbell__name',
    );
    const stream = rules.findIndex((rule) => rule.selector === '.dumbbell__row--2 .dumbbell__name');
    expect(shared).toBeGreaterThanOrEqual(0);
    expect(rules[stream].declarations['font-size']).toBe('var(--text-sm)');
    expect(stream).toBeGreaterThan(shared);
  });
});

describe('the charts at the width they have on the page (UA-088, UA-091)', () => {
  it('draws a series chart narrower than 240 px at its width, never scaled as a whole', async () => {
    const { container } = render(SeriesChart, {
      series: [
        line('a', 1, [
          [0, 1],
          [1, 2],
        ]),
      ],
      ticks: [
        { x: 0, label: 'First' },
        { x: 1, label: 'Second' },
      ],
      domain: [0, 1],
      max: 3,
      label: 'Chart',
      legendLabel: 'Series',
    });
    const svg = container.querySelector('svg.chart__figure');
    expect(viewBoxWidth(svg)).toBe(560);
    await measureAt(200);
    expect(viewBoxWidth(svg)).toBe(200);
  });

  it('draws a trend line narrower than 240 px at its width and thins its axis titles', async () => {
    const points = Array.from({ length: 6 }, (_, index) => ({
      label: `Assessment ${index + 1}`,
      value: index / 2,
      text: String(index / 2),
    }));
    const { container } = render(TrendLine, { points, max: 3, label: 'Trend' });
    const svg = container.querySelector('svg.trend__chart');
    await measureAt(200);
    expect(viewBoxWidth(svg)).toBe(200);
    const titles = [...container.querySelectorAll('.trend__axis')].map((node) => node.textContent);
    // Six titles of 74 px do not stand side by side in 200 px: the first stays, the others give way.
    expect(titles.length).toBeGreaterThanOrEqual(1);
    expect(titles.length).toBeLessThan(points.length);
    expect(titles[0]).toBe('Assessment 1');
    // Every point keeps its value as a direct label.
    expect(container.querySelectorAll('.trend__value')).toHaveLength(points.length);
  });

  it('keeps every axis title of a trend line that has the room', async () => {
    const points = [
      { label: 'Q1', value: 1, text: '1' },
      { label: 'Q2', value: 2, text: '2' },
    ];
    const { container } = render(TrendLine, { points, max: 3, label: 'Trend' });
    await measureAt(640);
    expect(
      [...container.querySelectorAll('.trend__axis')].map((node) =>
        node.getAttribute('text-anchor'),
      ),
    ).toEqual(['start', 'end']);
  });

  it('thins the first and the last axis title where they are drawn, at the edges, not at their points', async () => {
    const points = [
      { label: 'Assessment 2025', value: 1, text: '1' },
      { label: 'Assessment 2026', value: 2, text: '2' },
    ];
    const titles = (container: HTMLElement) =>
      [...container.querySelectorAll('.trend__axis')].map((node) => [
        node.textContent,
        node.getAttribute('x'),
      ]);
    // At 200 px the two titles of 93 px stand at 0 to 93 and at 107 to 200: 14 px apart, room enough for both.
    const wide = render(TrendLine, { points, max: 3, label: 'Fits' });
    await measureAt(200);
    expect(titles(wide.container)).toEqual([
      ['Assessment 2025', '0'],
      ['Assessment 2026', '200'],
    ]);
    wide.unmount();
    // At 190 px they would stand 4 px apart: the last gives way.
    const narrow = render(TrendLine, { points, max: 3, label: 'Overlaps' });
    await measureAt(190);
    expect(titles(narrow.container)).toEqual([['Assessment 2025', '0']]);
  });
});

describe('MaturitySeal on a phone (UA-087)', () => {
  const functions: SealFunction[] = [
    {
      id: 'governance',
      name: 'Governance',
      scoreText: '1',
      tip: 'The lobes of Governance are drawn in this colour.',
      practices: [
        {
          id: 'sm',
          shortName: 'SM',
          name: 'Strategy and Metrics',
          streams: [1, 1],
          score: 1,
          target: null,
          href: null,
          label: 'Strategy and Metrics: 1 of 3',
          tip: 'Strategy and Metrics, business function Governance.',
        },
      ],
    },
  ];
  const props = {
    functions,
    overallText: '1',
    overallLabel: 'Overall',
    scaleLabel: 'of 3',
    hubTip: 'Overall score 1 of 3.',
    label: 'Seal',
    legendLabel: 'Functions',
    format: (value: number) => String(value),
  };

  it('counter-scales its practice labels, so they keep their size where the rosette is drawn small', async () => {
    const { container } = render(MaturitySeal, props);
    const svg = container.querySelector('svg.seal__figure') as SVGElement;
    expect(svg.style.getPropertyValue('--label-size')).toBe('11.00');
    // Drawn at half its view box, the labels are set twice as large in its units.
    await measureAt(viewBoxWidth(svg) / 2);
    expect(svg.style.getPropertyValue('--label-size')).toBe('22.00');
  });

  it('never sets them smaller than their size where the rosette has room', async () => {
    const { container } = render(MaturitySeal, props);
    await measureAt(600);
    const svg = container.querySelector('svg.seal__figure') as SVGElement;
    expect(svg.style.getPropertyValue('--label-size')).toBe('11.00');
  });
});

describe('MaturitySeal explains itself (WCAG 2.1 SC 1.4.13)', () => {
  const tipOf = (id: string) => screen.getByTestId(`seal-tip-${id}`);
  const functions: SealFunction[] = [
    {
      id: 'governance',
      name: 'Governance',
      scoreText: '1.5',
      tip: 'The lobes of Governance are drawn in this colour.',
      practices: [
        {
          id: 'sm',
          shortName: 'SM',
          name: 'Strategy and Metrics',
          streams: [2, 1],
          score: 1.5,
          target: 2,
          href: '/samm/scope/payments/assessment/2026-q4/practice/sm',
          label: 'Strategy and Metrics: 1.5 of 3, target 2',
          tip: 'Strategy and Metrics, business function Governance.\nTarget 2.',
        },
        {
          id: 'pc',
          shortName: 'PC',
          name: 'Policy and Compliance',
          streams: [0, 0],
          score: 0,
          target: null,
          href: null,
          label: 'Policy and Compliance: 0 of 3',
          tip: 'Policy and Compliance, business function Governance.\nNo target set.',
        },
      ],
    },
  ];
  const props = {
    functions,
    overallText: '0.75',
    overallLabel: 'Overall',
    scaleLabel: 'of 3',
    hubTip: 'Overall score 0.75 of 3.',
    label: 'Seal',
    legendLabel: 'Functions',
    format: (value: number) => String(value),
  };

  afterEach(() => {
    vi.useRealTimers();
  });

  it('describes every practice by its tooltip and keeps the name "abbreviation, label"', () => {
    const { container } = render(MaturitySeal, props);
    const sm = container.querySelector('a[data-practice="sm"]')!;
    expect(sm).toHaveAccessibleName('SM, Strategy and Metrics: 1.5 of 3, target 2');
    expect(sm).toHaveAttribute('aria-describedby', tipOf('sm').id);
    expect(tipOf('sm')).toHaveRole('tooltip');
    expect(tipOf('sm')).toHaveTextContent('Strategy and Metrics, business function Governance.');
    const pc = screen.getByRole('img', { name: 'PC, Policy and Compliance: 0 of 3' });
    expect(pc).toHaveAttribute('aria-describedby', tipOf('pc').id);
    expect(tipOf('sm')).not.toBeVisible();
    expect(tipOf('pc')).not.toBeVisible();
  });

  it('opens a practice tooltip under the pointer and closes it after the pointer leaves', async () => {
    vi.useFakeTimers();
    const { container } = render(MaturitySeal, props);
    const pc = container.querySelector('g[data-practice="pc"]')!;
    await fireEvent.mouseEnter(pc);
    expect(tipOf('pc')).toBeVisible();
    await fireEvent.mouseLeave(pc);
    // The pointer may cross to the tooltip: it stays a moment, and stays while the pointer is on it.
    expect(tipOf('pc')).toBeVisible();
    await fireEvent.pointerEnter(tipOf('pc'));
    await vi.advanceTimersByTimeAsync(1000);
    expect(tipOf('pc')).toBeVisible();
    await fireEvent.pointerLeave(tipOf('pc'));
    expect(tipOf('pc')).not.toBeVisible();
  });

  it('opens the tooltip of a linked practice on focus and closes it on blur', async () => {
    const { container } = render(MaturitySeal, props);
    const sm = container.querySelector<HTMLAnchorElement>('a[data-practice="sm"]')!;
    await fireEvent.focus(sm);
    expect(tipOf('sm')).toBeVisible();
    expect(tipOf('pc')).not.toBeVisible();
    await fireEvent.blur(sm);
    expect(tipOf('sm')).not.toBeVisible();
  });

  it('dismisses the shown tooltip on Escape until a new interest comes to it', async () => {
    const { container } = render(MaturitySeal, props);
    const sm = container.querySelector<HTMLAnchorElement>('a[data-practice="sm"]')!;
    await fireEvent.focus(sm);
    await fireEvent.keyDown(window, { key: 'Escape' });
    expect(tipOf('sm')).not.toBeVisible();
    await fireEvent.blur(sm);
    await fireEvent.focus(sm);
    expect(tipOf('sm')).toBeVisible();
  });

  it('keeps a dismissal per practice: dismissing another does not bring the focused one back', async () => {
    vi.useFakeTimers();
    const { container } = render(MaturitySeal, props);
    const sm = container.querySelector<HTMLAnchorElement>('a[data-practice="sm"]')!;
    const pc = container.querySelector('g[data-practice="pc"]')!;
    await fireEvent.focus(sm);
    await fireEvent.keyDown(window, { key: 'Escape' });
    expect(tipOf('sm')).not.toBeVisible();
    // The pointer comes to another practice and dismisses its tooltip as well ...
    await fireEvent.mouseEnter(pc);
    expect(tipOf('pc')).toBeVisible();
    await fireEvent.keyDown(window, { key: 'Escape' });
    expect(tipOf('pc')).not.toBeVisible();
    // ... and when the pointer has left and the grace is over, the focused practice stays dismissed.
    await fireEvent.mouseLeave(pc);
    await vi.advanceTimersByTimeAsync(1000);
    expect(tipOf('sm')).not.toBeVisible();
    expect(tipOf('pc')).not.toBeVisible();
    // Renewed interest in the focused practice shows it again.
    await fireEvent.blur(sm);
    await fireEvent.focus(sm);
    expect(tipOf('sm')).toBeVisible();
  });

  it('explains the hub and the colour of a business function to the pointer', async () => {
    const { container } = render(MaturitySeal, props);
    const hub = tipOf('hub');
    expect(hub).toHaveTextContent('Overall score 0.75 of 3.');
    // The figure's name says the overall score already: the hub's tooltip is no description.
    expect(hub).toHaveAttribute('aria-hidden', 'true');
    await fireEvent.mouseEnter(container.querySelector('.seal__hub')!);
    expect(hub).toBeVisible();

    const legend = screen.getByTestId('seal-legend-tip-governance');
    expect(legend).toHaveTextContent('The lobes of Governance are drawn in this colour.');
    expect(legend).not.toBeVisible();
    await fireEvent.pointerEnter(legend.parentElement!);
    expect(legend).toBeVisible();
  });
});

describe('Dumbbell and the language of a model name', () => {
  const row = (id: string, lang?: string): DumbbellRow => ({
    id,
    label: id === 'gov' ? 'Steuerung' : 'Governance',
    from: 1,
    to: 1.5,
    values: '1.00 to 1.50',
    change: '+0.50',
    lang,
  });

  it('sets the language of a row on its name only, and none on a row without one', () => {
    render(Dumbbell, {
      rows: [row('gov', 'de'), row('plain')],
      max: 3,
      fromLabel: '2025 Q4',
      toLabel: '2026 Q4',
      label: 'Change',
      testId: 'dumbbell',
    });
    const marked = screen.getByTestId('dumbbell-gov');
    expect(marked.querySelector('.dumbbell__name')).toHaveAttribute('lang', 'de');
    expect(marked.querySelectorAll('[lang]')).toHaveLength(1);
    expect(marked).not.toHaveAttribute('lang');
    expect(screen.getByTestId('dumbbell-plain').querySelector('[lang]')).toBeNull();
    expect(screen.getByTestId('dumbbell').querySelector('.dumbbell__legend [lang]')).toBeNull();
  });
});
