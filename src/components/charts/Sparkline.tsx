import { areaPath, linePath, seriesToPoints } from "@/lib/charts";

interface SparklineProps {
  values: readonly number[];
  /** Rendered size in CSS pixels. The SVG is never stretched, so the end dot stays round. */
  width?: number;
  height?: number;
  /** Adds a light wash under the line. */
  area?: boolean;
  className?: string;
}

/**
 * A trend line with an end dot. Decorative: the value and change it illustrates are
 * always printed next to it, so it is hidden from assistive technology.
 * Colour comes from CSS `color` on the element or an ancestor.
 */
export function Sparkline({ values, width = 64, height = 20, area = false, className }: SparklineProps) {
  const dot = 2.25;
  const points = seriesToPoints(values, width - dot * 2, height, dot + 1).map(
    ([x, y]) => [x + dot, y] as const,
  );
  if (points.length < 2) return null;
  const [endX, endY] = points[points.length - 1];

  return (
    <svg
      className={className}
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      aria-hidden="true"
      focusable="false"
    >
      {area ? <path d={areaPath(points, height)} fill="currentColor" opacity="0.12" /> : null}
      <path
        d={linePath(points)}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <circle cx={endX} cy={endY} r={dot} fill="currentColor" />
    </svg>
  );
}
