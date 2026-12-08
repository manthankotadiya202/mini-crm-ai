"use client";

import { useState } from "react";
import { formatCents } from "@/lib/money";
import type { MonthTotal } from "@/lib/dashboard/metrics";
import { CHART, compactDollars, niceTicks } from "./chart-tokens";

const WIDTH = 720;
const HEIGHT = 260;
const PAD = { top: 24, right: 12, bottom: 28, left: 52 };
const BAR_MAX = 24;

/** Column path with a 4px rounded top and a square base on the baseline. */
function columnPath(x: number, y: number, width: number, height: number) {
  const r = Math.min(4, width / 2, height);
  return `M${x},${y + height} V${y + r} Q${x},${y} ${x + r},${y} H${x + width - r} Q${x + width},${y} ${x + width},${y + r} V${y + height} Z`;
}

export function MonthlyGivingChart({ months }: { months: MonthTotal[] }) {
  const [active, setActive] = useState<number | null>(null);
  const ticks = niceTicks(Math.max(...months.map((m) => m.totalCents)));
  const maxTick = ticks.at(-1) ?? 1;
  const plotWidth = WIDTH - PAD.left - PAD.right;
  const plotHeight = HEIGHT - PAD.top - PAD.bottom;
  const band = plotWidth / months.length;
  const barWidth = Math.min(BAR_MAX, band * 0.6);
  const y = (cents: number) => PAD.top + plotHeight - (cents / maxTick) * plotHeight;
  const latest = months.length - 1;
  const activeMonth = active === null ? null : months[active];

  return (
    <div className="relative overflow-x-auto">
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="h-auto w-full min-w-[520px]"
        role="group"
        aria-label="Donations received per month for the last 12 months. Use the table below for exact values."
      >
        {ticks.map((tick) => (
          <g key={tick}>
            <line
              x1={PAD.left}
              x2={WIDTH - PAD.right}
              y1={y(tick)}
              y2={y(tick)}
              stroke={CHART.grid}
              strokeWidth={1}
            />
            <text
              x={PAD.left - 8}
              y={y(tick)}
              dy="0.35em"
              textAnchor="end"
              fontSize={13}
              fill={CHART.axisText}
            >
              {compactDollars(tick)}
            </text>
          </g>
        ))}

        {months.map((month, index) => {
          const cx = PAD.left + band * index + band / 2;
          const top = y(month.totalCents);
          const height = PAD.top + plotHeight - top;
          const isActive = active === index;
          return (
            <g
              key={month.month}
              tabIndex={0}
              role="img"
              aria-label={`${month.label} ${month.month.slice(0, 4)}: ${formatCents(month.totalCents)} from ${month.giftCount} gifts`}
              onMouseEnter={() => setActive(index)}
              onMouseLeave={() => setActive(null)}
              onFocus={() => setActive(index)}
              onBlur={() => setActive(null)}
              className="outline-none"
            >
              {/* Hit target is the whole column band, larger than the bar itself. */}
              <rect
                x={cx - band / 2}
                y={PAD.top}
                width={band}
                height={plotHeight}
                fill="transparent"
              />
              {height > 0 ? (
                <path
                  d={columnPath(cx - barWidth / 2, top, barWidth, height)}
                  fill={isActive ? CHART.seriesActive : CHART.series}
                />
              ) : null}
              {isActive ? (
                <rect
                  x={cx - band / 2 + 2}
                  y={PAD.top}
                  width={band - 4}
                  height={plotHeight}
                  fill="none"
                  stroke={CHART.axisText}
                  strokeWidth={1.5}
                />
              ) : null}
              {index === latest && month.totalCents > 0 ? (
                <text
                  x={cx}
                  y={top - 8}
                  textAnchor="middle"
                  fontSize={13}
                  fontWeight={600}
                  fill="#1c2321"
                >
                  {compactDollars(month.totalCents)}
                </text>
              ) : null}
              <text x={cx} y={HEIGHT - 8} textAnchor="middle" fontSize={13} fill={CHART.axisText}>
                {month.label}
              </text>
            </g>
          );
        })}
      </svg>

      {activeMonth ? (
        <div
          aria-hidden="true"
          className="border-line bg-surface pointer-events-none absolute top-0 rounded-md border px-3 py-2 text-sm shadow-sm"
          style={{
            left: `${((PAD.left + band * (active ?? 0) + band / 2) / WIDTH) * 100}%`,
            transform: `translateX(${(active ?? 0) > months.length / 2 ? "-105%" : "5%"})`,
          }}
        >
          <p className="font-medium">
            {activeMonth.label} {activeMonth.month.slice(0, 4)}
          </p>
          <p className="tabular">{formatCents(activeMonth.totalCents)}</p>
          <p className="text-ink-muted">
            {activeMonth.giftCount} {activeMonth.giftCount === 1 ? "gift" : "gifts"}
          </p>
        </div>
      ) : null}

      <details className="mt-3 text-sm">
        <summary className="text-ink-muted cursor-pointer">Show as table</summary>
        <table className="mt-2 w-full max-w-md text-left">
          <caption className="sr-only">Donations per month</caption>
          <thead>
            <tr className="border-line text-ink-muted border-b">
              <th scope="col" className="py-1 font-medium">
                Month
              </th>
              <th scope="col" className="py-1 text-right font-medium">
                Gifts
              </th>
              <th scope="col" className="py-1 text-right font-medium">
                Total
              </th>
            </tr>
          </thead>
          <tbody>
            {months.map((month) => (
              <tr key={month.month} className="border-line border-b last:border-0">
                <th scope="row" className="py-1 font-normal">
                  {month.label} {month.month.slice(0, 4)}
                </th>
                <td className="tabular py-1 text-right">{month.giftCount}</td>
                <td className="tabular py-1 text-right">{formatCents(month.totalCents)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}
