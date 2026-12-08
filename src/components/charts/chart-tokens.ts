/**
 * Chart colours. One series per chart, so one hue.
 * #16805f passes the chroma floor and has 3:1+ contrast on white (checked with a palette validator).
 * Text never uses the series colour; it uses the ink tokens.
 */
export const CHART = {
  series: "#16805f",
  seriesActive: "#0f5c44",
  grid: "#e4e7e3",
  axisText: "#4f5b57",
};

/** Compact dollar labels for axes: $0, $500, $1.5K, $12K. Input is cents. */
export function compactDollars(cents: number): string {
  const dollars = cents / 100;
  if (dollars >= 1000) {
    const thousands = dollars / 1000;
    return `$${Number.isInteger(thousands) ? thousands : thousands.toFixed(1)}K`;
  }
  return `$${Math.round(dollars)}`;
}

/** Picks a clean axis maximum and 4 evenly spaced ticks (in cents). */
export function niceTicks(maxCents: number, tickCount = 4): number[] {
  if (maxCents <= 0) return [0, 2500, 5000, 7500, 10000];
  const rawStep = maxCents / tickCount;
  const magnitude = 10 ** Math.floor(Math.log10(rawStep));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * magnitude).find((s) => s >= rawStep) ?? rawStep;
  return Array.from({ length: tickCount + 1 }, (_, i) => i * step);
}
