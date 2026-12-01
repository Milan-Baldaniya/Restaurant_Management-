import * as React from 'react';

export type M3ChartType = 'bar' | 'stacked-bar' | 'line' | 'area' | 'donut' | 'sparkline';

export interface M3ChartSeries {
  label: string;
  /** One value per category (donut reads values[0] per series). */
  values: number[];
  /** A scheme role name ('primary', 'tertiary', …) or any CSS color. Default: the role ladder by index. */
  color?: string;
}

/** OWNED EXTENSION (ruling #308) — token-strict SVG charts for dashboards. role="img" + aria-label;
 *  pair every chart with the same data as text/table nearby (M3DataTable or a caption). */
export interface M3ChartProps {
  type?: M3ChartType;
  series?: M3ChartSeries[];
  /** X-axis labels (bar/line/area). */
  categories?: string[];
  /** Internal viewBox height. Default 240; sparkline 48. */
  height?: number;
  title?: string;
  ariaLabel?: string;
  showLegend?: boolean;
  showGrid?: boolean;
  valueFormat?: (n: number) => string;
  style?: React.CSSProperties;
}
export declare function M3Chart(props: M3ChartProps): JSX.Element;
export declare const CHART_TYPES: M3ChartType[];
export declare const CHART_MEASURED: Record<string, any>;
export default M3Chart;
