'use client';

import * as React from 'react';
import { useLocale } from '@/i18n';
import { labelStep, scale } from '@/lib/platform/qr-scans';

export interface Bar {
  key: string;
  /** What is said when the bar is chosen ("Sun 21 Dec") and read in the table for screen readers. */
  label: string;
  /** The short word under the bar ("21", "9"). */
  short: string;
  value: number;
  /** A second figure in the readout, for example the visitors of that day. */
  note?: string;
}

const AXIS_WIDTH = 34;
const BOTTOM = 22;
const TOP = 8;

/**
 * The width of an element, kept up to date as it is resized (the chart is drawn in real pixels so its text is never scaled down). A callback ref, not a ref object: the
 * element may only appear later (the live panel draws its chart empty first and fills it when the answer arrives), and the measuring must start then.
 */
function useWidth<T extends HTMLElement>() {
  const [node, setNode] = React.useState<T | null>(null);
  const [width, setWidth] = React.useState(0);
  React.useLayoutEffect(() => {
    if (!node) return;
    setWidth(node.clientWidth);
    const observer = new ResizeObserver(() => setWidth(node.clientWidth));
    observer.observe(node);
    return () => observer.disconnect();
  }, [node]);
  return { ref: setNode, width };
}

/**
 * A bar chart of whole counts, drawn as SVG from the M3 tokens (no library, no colour literal). One bar is chosen at a time (the newest to begin with): a tap or click on
 * the chart, or the arrow keys when it is focused, moves the choice, and the readout under it says it in words, so nothing depends on hovering. Screen readers get the same
 * figures as a table. `compact` is the small version for the live pulse: no axis, no gridlines.
 */
export function BarChart({
  bars,
  title,
  unit,
  unitOne,
  height = 200,
  compact = false,
  testId,
  emptyText,
}: {
  bars: readonly Bar[];
  /** Names the chart for assistive technology and heads the hidden table. */
  title: string;
  /** What the figures count, "scans", and the word for exactly one ("scan"). */
  unit: string;
  unitOne?: string;
  height?: number;
  compact?: boolean;
  testId?: string;
  emptyText: string;
}) {
  const { number } = useLocale();
  const { ref, width } = useWidth<HTMLDivElement>();
  const [chosen, setChosen] = React.useState(bars.length - 1);
  const readoutId = React.useId();

  // A new set of bars (another range) starts on its newest again.
  const identity = `${bars.length}:${bars[0]?.key ?? ''}:${bars[bars.length - 1]?.key ?? ''}`;
  React.useEffect(() => setChosen(bars.length - 1), [identity, bars.length]);

  const peak = bars.reduce((m, b) => Math.max(m, b.value), 0);
  const { max, ticks } = scale(peak);
  const left = compact ? 0 : AXIS_WIDTH;
  const bottom = compact ? 4 : BOTTOM;
  const plotW = Math.max(0, width - left);
  const plotH = Math.max(0, height - TOP - bottom);
  const slot = bars.length > 0 ? plotW / bars.length : 0;
  const gap = slot > 8 ? 2 : slot > 4 ? 1 : 0;
  const step = labelStep(bars.length, plotW, 40);
  const current = bars[Math.min(Math.max(chosen, 0), bars.length - 1)];

  const choose = (index: number) => setChosen(Math.min(Math.max(index, 0), bars.length - 1));
  const fromPointer = (event: React.PointerEvent<SVGSVGElement>) => {
    if (slot <= 0) return;
    const x = event.clientX - event.currentTarget.getBoundingClientRect().left - left;
    choose(Math.floor(x / slot));
  };
  const onKeyDown = (event: React.KeyboardEvent) => {
    const keys: Record<string, number> = { ArrowRight: chosen + 1, ArrowLeft: chosen - 1, Home: 0, End: bars.length - 1, ArrowUp: chosen + 1, ArrowDown: chosen - 1 };
    if (!(event.key in keys)) return;
    event.preventDefault();
    choose(keys[event.key]);
  };

  if (bars.length === 0 || peak === 0) {
    return (
      <p className="m-0 flex min-h-24 items-center text-m3-body-medium text-on-surface-variant" data-testid={testId ? `${testId}-empty` : undefined}>
        {emptyText}
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-2" data-testid={testId}>
      <div
        ref={ref}
        tabIndex={0}
        role="group"
        aria-label={title}
        aria-describedby={readoutId}
        onKeyDown={onKeyDown}
        className="w-full touch-pan-y rounded-m3-sm outline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
        style={{ height }}
      >
        {width > 0 ? (
          <svg width={width} height={height} aria-hidden="true" onPointerDown={fromPointer} onPointerMove={(e) => e.pointerType === 'mouse' && e.buttons === 0 ? fromPointer(e) : undefined}>
            {compact
              ? null
              : ticks.map((tick) => {
                  const y = TOP + plotH - (tick / max) * plotH;
                  return (
                    <g key={tick}>
                      <line x1={left} x2={width} y1={y} y2={y} className="stroke-outline-variant" strokeWidth={1} />
                      <text x={left - 6} y={y + 4} textAnchor="end" className="fill-on-surface-variant" fontSize={11}>
                        {number(tick)}
                      </text>
                    </g>
                  );
                })}
            {bars.map((bar, i) => {
              const h = bar.value > 0 ? Math.max(2, (bar.value / max) * plotH) : 0;
              const x = left + i * slot + gap / 2;
              const isChosen = i === chosen;
              return (
                <g key={bar.key}>
                  {/* The whole slot answers a tap, so a thin bar (or a bar of zero) is as easy to choose as a wide one. */}
                  <rect x={left + i * slot} y={TOP} width={slot} height={plotH + 1} className="fill-transparent" />
                  <rect x={x} y={TOP + plotH - h} width={Math.max(1, slot - gap)} height={h} rx={slot > 8 ? 2 : 0} className="fill-primary" opacity={isChosen ? 1 : 0.5} />
                  {!compact && i % step === 0 ? (
                    <text x={left + i * slot + slot / 2} y={height - 6} textAnchor="middle" className={isChosen ? 'fill-on-surface' : 'fill-on-surface-variant'} fontSize={11}>
                      {bar.short}
                    </text>
                  ) : null}
                </g>
              );
            })}
          </svg>
        ) : null}
      </div>

      <p id={readoutId} aria-live="polite" className="m-0 text-m3-label-large text-on-surface" data-testid={testId ? `${testId}-readout` : undefined}>
        {current ? (
          <>
            <span>{current.label}</span>
            <span className="text-on-surface-variant"> · </span>
            <span className="tabular-nums">{number(current.value)}</span> <span className="text-on-surface-variant">{current.value === 1 ? (unitOne ?? unit) : unit}</span>
            {current.note ? <span className="text-on-surface-variant"> · {current.note}</span> : null}
          </>
        ) : null}
      </p>

      <table className="sr-only">
        <caption>{title}</caption>
        <tbody>
          {bars.map((bar) => (
            <tr key={bar.key}>
              <th scope="row">{bar.label}</th>
              <td>{number(bar.value)}</td>
              {bar.note ? <td>{bar.note}</td> : null}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
